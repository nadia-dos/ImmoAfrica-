import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ContactMessage,
  Kind,
  Listing,
  PublicUser,
  Quote,
  Report,
  Review,
  Role,
  SessionRecord,
  User,
} from './types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db.json');
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 Mo par photo (le front les réduit déjà à ~200 Ko)
const MAX_PHOTOS_PER_LISTING = 6;
const PHOTO_URL = /^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/;
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const KINDS: Kind[] = ['pro', 'mat', 'equip', 'logi', 'immo'];
// Un utilisateur ne peut jamais s'auto-attribuer le rôle admin.
const SELF_ASSIGNABLE_ROLES: Role[] = ['particulier', 'professionnel', 'entreprise'];
const PRO_ROLES: Role[] = ['professionnel', 'entreprise', 'admin'];

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

// CORS_ORIGIN="https://monsite.ci,https://www.monsite.ci" pour restreindre en production.
const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    exposedHeaders: ['X-Total-Count'],
  }),
);
const jsonSmall = express.json({ limit: '1mb' });
const jsonPhoto = express.json({ limit: '4mb' }); // photo en base64 (~+33 %)
app.use((req, res, next) => (req.path === '/api/uploads' ? next() : jsonSmall(req, res, next)));

// En-têtes de sécurité de base.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Journal : chaque appel du front apparaît dans le terminal du serveur.
app.use('/api', (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`);
  });
  next();
});

/* ---------- Limitation de débit (en mémoire, par IP) ---------- */
function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; reset: number }>();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }, windowMs).unref();
  return (req: Request, res: Response, next: NextFunction) => {
    if (process.env.DISABLE_RATE_LIMIT === '1') return next();
    const key = req.ip || 'unknown';
    const now = Date.now();
    const rec = hits.get(key);
    if (!rec || rec.reset < now) {
      hits.set(key, { n: 1, reset: now + windowMs });
      return next();
    }
    rec.n += 1;
    if (rec.n > max) {
      res.setHeader('Retry-After', String(Math.ceil((rec.reset - now) / 1000)));
      res.status(429).json({ error: 'Trop de requêtes. Réessayez dans quelques minutes.' });
      return;
    }
    next();
  };
}
const authLimiter = rateLimit(60, 15 * 60 * 1000);
const publicWriteLimiter = rateLimit(40, 10 * 60 * 1000);
const uploadLimiter = rateLimit(60, 10 * 60 * 1000);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), uptime: Math.round(process.uptime()) });
});

/* ---------- Persistance JSON (cache mémoire + écriture atomique) ---------- */
interface DB {
  users: User[];
  listings: Listing[];
  quotes: Quote[];
  reviews: Review[];
  reports: Report[];
  messages: ContactMessage[];
  favorites: Record<string, string[]>;
  verifications: Record<string, boolean>;
  sessions: Record<string, SessionRecord>;
  settings: { images: Record<string, string> };
}

const emptyDB = (): DB => ({
  users: [],
  listings: [],
  quotes: [],
  reviews: [],
  reports: [],
  messages: [],
  favorites: {},
  verifications: {},
  sessions: {},
  settings: { images: {} },
});

let cache: DB | null = null;

function readDB(): DB {
  if (cache) return cache;
  if (!fs.existsSync(DB_PATH)) {
    cache = emptyDB();
    writeDB(cache);
    return cache;
  }
  try {
    cache = { ...emptyDB(), ...JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) };
  } catch {
    // Fichier corrompu : on le met de côté au lieu de tout écraser.
    fs.renameSync(DB_PATH, `${DB_PATH}.corrompu-${Date.now()}`);
    console.error('db.json illisible : sauvegardé en .corrompu et recréé.');
    cache = emptyDB();
    writeDB(cache);
  }
  return cache!;
}

function writeDB(db: DB) {
  cache = db;
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_PATH); // écriture atomique : jamais de fichier à moitié écrit
}

/* ---------- Utilitaires ---------- */
const today = () => new Date().toISOString().slice(0, 10);
const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const text = (v: unknown, max: number) => str(v).slice(0, max);
const isEmail = (v: string) => v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const strList = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v)
    ? v.map((x) => text(x, maxLen)).filter(Boolean).slice(0, maxItems)
    : [];

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

const DUMMY_HASH = hashPassword('mot-de-passe-factice');

function toPublic(user: User): PublicUser {
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

/* ---------- Comptes de démonstration (créés au premier démarrage) ---------- */
function seedDemoUsers() {
  const db = readDB();
  if (db.users.length > 0) return;
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const demo: Array<[string, string, string, Role, string, string, string]> = [
    ['admin@bsc.ci', adminPassword, 'Administrateur BSC', 'admin', 'Abidjan', '+225 07 00 00 00 00', '2026-01-15'],
    ['client@demo.ci', 'demo1234', 'Awa Koné', 'particulier', 'Abidjan', '+225 07 11 22 33 44', '2026-03-04'],
    ['pro@demo.ci', 'demo1234', 'Kouassi Yao', 'professionnel', 'Mankono', '+225 07 07 12 34 56', '2026-02-20'],
    ['entreprise@demo.ci', 'demo1234', 'SARL Bâtir Plus', 'entreprise', 'Bouaké', '+225 01 02 33 44 55', '2026-02-11'],
  ];
  db.users = demo.map(([email, password, name, role, city, phone, createdAt]) => ({
    id: newId('u'),
    email,
    passwordHash: hashPassword(password),
    name,
    role,
    city,
    phone,
    verified: true,
    suspended: false,
    createdAt,
  }));
  writeDB(db);
  console.log('Comptes de démonstration créés (admin@bsc.ci, client@demo.ci, pro@demo.ci, entreprise@demo.ci).');
  if (IS_PROD && !process.env.ADMIN_PASSWORD) {
    console.warn('⚠ Production : définissez ADMIN_PASSWORD avant le premier démarrage (mot de passe admin par défaut en place).');
  }
}
seedDemoUsers();

/* ---------- Sessions (persistantes, avec expiration) ---------- */
const sha = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

function createSession(email: string) {
  const token = crypto.randomBytes(24).toString('hex');
  const db = readDB();
  db.sessions[sha(token)] = { email, expires: Date.now() + SESSION_TTL_MS };
  writeDB(db);
  return token;
}

function purgeSessions() {
  const db = readDB();
  const now = Date.now();
  let changed = false;
  for (const [k, s] of Object.entries(db.sessions)) {
    if (s.expires < now) {
      delete db.sessions[k];
      changed = true;
    }
  }
  if (changed) writeDB(db);
}
purgeSessions();
setInterval(purgeSessions, 60 * 60 * 1000).unref();

interface AuthedRequest extends Request {
  user?: User;
  token?: string;
}

function tokenFrom(req: Request) {
  return (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
}

function userFromRequest(req: Request): User | undefined {
  const token = tokenFrom(req);
  if (!token) return undefined;
  const db = readDB();
  const session = db.sessions[sha(token)];
  if (!session || session.expires < Date.now()) return undefined;
  return db.users.find((u) => u.email === session.email);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = userFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  if (user.suspended) {
    res.status(403).json({ error: 'Compte suspendu.' });
    return;
  }
  req.user = user;
  req.token = tokenFrom(req);
  next();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const user = userFromRequest(req);
  if (user && !user.suspended) req.user = user;
  next();
}

function requireRole(roles: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Droits insuffisants.' });
      return;
    }
    next();
  };
}

const adminOnly = [requireAuth, requireRole(['admin'])];
const proOnly = [requireAuth, requireRole(PRO_ROLES)];

/* ---------- Auth ---------- */
app.post('/api/auth/register', authLimiter, (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  const name = text(req.body.name, 80);
  if (!isEmail(email) || password.length < 6 || password.length > 100 || !name) {
    res.status(400).json({ error: 'E-mail valide, nom et mot de passe (6 caractères min.) requis.' });
    return;
  }
  const db = readDB();
  if (db.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'Cet e-mail est déjà utilisé.' });
    return;
  }
  const role: Role = SELF_ASSIGNABLE_ROLES.includes(req.body.role) ? req.body.role : 'particulier';
  const user: User = {
    id: newId('u'),
    email,
    passwordHash: hashPassword(password),
    name,
    role,
    city: text(req.body.city, 60) || 'Abidjan',
    phone: text(req.body.phone, 30),
    verified: false,
    suspended: false,
    createdAt: today(),
  };
  db.users.push(user);
  writeDB(db);
  res.status(201).json({ token: createSession(user.email), user: toPublic(user) });
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = str(req.body.password);
  const user = readDB().users.find((u) => u.email === email);
  // Même durée de calcul que l'utilisateur existe ou non (évite de deviner les e-mails).
  const valid = verifyPassword(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) {
    res.status(401).json({ error: 'Identifiants incorrects.' });
    return;
  }
  if (user.suspended) {
    res.status(403).json({ error: 'Compte suspendu.' });
    return;
  }
  res.json({ token: createSession(user.email), user: toPublic(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json(toPublic(req.user!));
});

app.patch('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.email === req.user!.email)!;
  const name = text(req.body.name, 80);
  if (req.body.name !== undefined && !name) {
    res.status(400).json({ error: 'Le nom ne peut pas être vide.' });
    return;
  }
  if (name) user.name = name;
  if (req.body.city !== undefined) user.city = text(req.body.city, 60) || user.city;
  if (req.body.phone !== undefined) user.phone = text(req.body.phone, 30);
  writeDB(db);
  res.json(toPublic(user));
});

app.post('/api/auth/password', authLimiter, requireAuth, (req: AuthedRequest, res) => {
  const current = str(req.body.current);
  const next = str(req.body.password);
  if (!verifyPassword(current, req.user!.passwordHash)) {
    res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    return;
  }
  if (next.length < 6 || next.length > 100) {
    res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
    return;
  }
  const db = readDB();
  const user = db.users.find((u) => u.email === req.user!.email)!;
  user.passwordHash = hashPassword(next);
  // Toutes les autres sessions de ce compte sont fermées.
  const keep = sha(req.token!);
  for (const [k, s] of Object.entries(db.sessions)) {
    if (s.email === user.email && k !== keep) delete db.sessions[k];
  }
  writeDB(db);
  res.json({ ok: true });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  const db = readDB();
  delete db.sessions[sha(req.token!)];
  writeDB(db);
  res.json({ ok: true });
});

/* ---------- Utilisateurs (admin) ---------- */
app.get('/api/users', ...adminOnly, (_req, res) => {
  res.json(readDB().users.map(toPublic));
});

app.patch('/api/users/:email/suspend', ...adminOnly, (req: AuthedRequest, res) => {
  const email = String(req.params.email).toLowerCase();
  if (email === req.user!.email) {
    res.status(400).json({ error: 'Vous ne pouvez pas suspendre votre propre compte.' });
    return;
  }
  const db = readDB();
  const target = db.users.find((u) => u.email === email);
  if (!target) {
    res.status(404).json({ error: 'Utilisateur introuvable.' });
    return;
  }
  target.suspended = !target.suspended;
  writeDB(db);
  res.json(toPublic(target));
});

/* ---------- Photos ---------- */
/** Reconnaît le vrai format d'après les premiers octets (on ne se fie pas au type déclaré). */
function detectImage(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function removePhotos(urls: string[] | undefined) {
  for (const url of urls || []) {
    if (!PHOTO_URL.test(url)) continue;
    fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true }, () => undefined);
  }
}

// Photos envoyées mais jamais rattachées à une annonce (formulaire abandonné) : supprimées après 24 h.
function cleanOrphanPhotos() {
  const db = readDB();
  const used = new Set([
    ...db.listings.flatMap((l) => (l.images || []).map((u) => path.basename(u))),
    ...Object.values(db.settings?.images || {}).map((u) => path.basename(u)),
  ]);
  const limit = Date.now() - 24 * 60 * 60 * 1000;
  for (const file of fs.readdirSync(UPLOAD_DIR)) {
    const full = path.join(UPLOAD_DIR, file);
    try {
      if (!used.has(file) && fs.statSync(full).mtimeMs < limit) fs.rmSync(full, { force: true });
    } catch {
      /* fichier déjà supprimé */
    }
  }
}
cleanOrphanPhotos();
setInterval(cleanOrphanPhotos, 6 * 60 * 60 * 1000).unref();

// Le front envoie { data: "data:image/jpeg;base64,..." } ; le serveur enregistre un fichier et renvoie son URL.
app.post('/api/uploads', uploadLimiter, ...proOnly, jsonPhoto, (req: AuthedRequest, res) => {
  const data = typeof req.body?.data === 'string' ? req.body.data : '';
  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if (!match) {
    res.status(400).json({ error: 'Image invalide (JPEG, PNG ou WebP uniquement).' });
    return;
  }
  const buf = Buffer.from(match[1], 'base64');
  if (buf.length > MAX_PHOTO_BYTES) {
    res.status(413).json({ error: 'Photo trop lourde (2 Mo maximum).' });
    return;
  }
  const ext = detectImage(buf);
  if (!ext) {
    res.status(400).json({ error: 'Le fichier n’est pas une image valide.' });
    return;
  }
  const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  res.status(201).json({ url: `/uploads/${name}` });
});

/* ---------- Images du site (accueil, À propos) : modifiables par l'admin ---------- */
const SITE_IMAGE_SLOTS = ['hero', 'about'];

app.get('/api/settings', (_req, res) => {
  res.json({ images: readDB().settings?.images || {} });
});

app.put('/api/settings/images', ...adminOnly, (req: AuthedRequest, res) => {
  const slot = typeof req.body?.slot === 'string' ? req.body.slot : '';
  const url = req.body?.url;
  if (!SITE_IMAGE_SLOTS.includes(slot)) {
    res.status(400).json({ error: 'Emplacement d’image inconnu.' });
    return;
  }
  if (url !== null && !(typeof url === 'string' && PHOTO_URL.test(url))) {
    res.status(400).json({ error: 'Photo invalide : envoyez-la d’abord via /uploads.' });
    return;
  }
  const db = readDB();
  const images = { ...(db.settings?.images || {}) };
  const previous = images[slot];
  if (url) images[slot] = url;
  else delete images[slot];
  db.settings = { images };
  writeDB(db);
  if (previous && previous !== url && !Object.values(images).includes(previous)) removePhotos([previous]);
  res.json({ images });
});

/* ---------- Annonces ---------- */
type ListingInput = Omit<Listing, 'id' | 'provider' | 'verified' | 'rating' | 'reviewCount' | 'isCustom' | 'ownerEmail' | 'date'>;

/** Ne retient que les champs autorisés et les borne (aucun champ sensible n'est repris du client). */
function parseListing(body: Record<string, unknown>): { data?: ListingInput; error?: string } {
  const kind = body.kind as Kind;
  const title = text(body.title, 120);
  if (!KINDS.includes(kind) || !title) return { error: 'Type d’annonce et titre requis.' };
  const rawPrice = body.price;
  const price = rawPrice === null || rawPrice === '' || rawPrice === undefined ? null : Number(rawPrice);
  if (price !== null && (!Number.isFinite(price) || price < 0)) return { error: 'Prix invalide.' };
  const data: ListingInput = {
    kind,
    title,
    category: text(body.category, 60),
    city: text(body.city, 60),
    district: text(body.district, 60),
    price,
    priceLabel: text(body.priceLabel, 80),
    unit: text(body.unit, 30) || undefined,
    description: text(body.description, 2000),
    phone: text(body.phone, 30),
    whatsapp: text(body.whatsapp, 30),
    image: text(body.image, 300),
    images: Array.isArray(body.images)
      ? strList(body.images, MAX_PHOTOS_PER_LISTING, 80).filter((u) => PHOTO_URL.test(u))
      : undefined,
    tags: strList(body.tags, 10, 30),
    experience: text(body.experience, 60) || undefined,
    surface: text(body.surface, 60) || undefined,
    capacity: text(body.capacity, 60) || undefined,
    vehicles: text(body.vehicles, 60) || undefined,
    legalStatus: text(body.legalStatus, 80) || undefined,
    zones: Array.isArray(body.zones) ? strList(body.zones, 20, 40) : undefined,
    available: typeof body.available === 'boolean' ? body.available : undefined,
  };
  return { data };
}

app.get('/api/listings', (req, res) => {
  const { kind, city, category, q, sort } = req.query;
  let list = [...readDB().listings];
  if (kind) list = list.filter((l) => l.kind === kind);
  if (city) list = list.filter((l) => l.city === city);
  if (category) list = list.filter((l) => l.category === category);
  if (q) {
    const s = String(q).toLowerCase();
    list = list.filter((l) =>
      `${l.title} ${l.description} ${l.category} ${l.city}`.toLowerCase().includes(s),
    );
  }
  if (sort === 'price_asc') list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  else if (sort === 'price_desc') list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  res.setHeader('X-Total-Count', String(list.length));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const limit = Number(req.query.limit);
  if (limit > 0) list = list.slice(offset, offset + Math.min(limit, 200));
  else if (offset) list = list.slice(offset);
  res.json(list);
});

app.get('/api/listings/mine', requireAuth, (req: AuthedRequest, res) => {
  res.json(readDB().listings.filter((l) => l.ownerEmail === req.user!.email));
});

app.get('/api/listings/:id', (req, res) => {
  const item = readDB().listings.find((l) => l.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Annonce introuvable.' });
    return;
  }
  res.json(item);
});

app.post('/api/listings', ...proOnly, (req: AuthedRequest, res) => {
  const user = req.user!;
  const { data, error } = parseListing(req.body);
  if (!data) {
    res.status(400).json({ error });
    return;
  }
  const listing: Listing = {
    ...data,
    id: `${data.kind}_${Date.now()}`,
    provider: user.name,
    verified: user.role === 'admin',
    rating: 5,
    reviewCount: 0,
    isCustom: true,
    ownerEmail: user.email,
    date: today(),
  };
  const db = readDB();
  db.listings.unshift(listing);
  writeDB(db);
  res.status(201).json(listing);
});

app.put('/api/listings/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = readDB();
  const index = db.listings.findIndex((l) => l.id === req.params.id);
  if (index < 0) {
    res.status(404).json({ error: 'Annonce introuvable.' });
    return;
  }
  const current = db.listings[index];
  if (req.user!.role !== 'admin' && current.ownerEmail !== req.user!.email) {
    res.status(403).json({ error: 'Cette annonce ne vous appartient pas.' });
    return;
  }
  const { data, error } = parseListing({ ...req.body, kind: current.kind });
  if (!data) {
    res.status(400).json({ error });
    return;
  }
  // Sans champ `images` dans la requête, on garde les photos actuelles.
  if (data.images === undefined) data.images = current.images;
  // id, propriétaire, statut de vérification, note et date ne changent jamais ici.
  db.listings[index] = { ...current, ...data };
  writeDB(db);
  removePhotos((current.images || []).filter((u) => !(data.images || []).includes(u)));
  res.json(db.listings[index]);
});

app.delete('/api/listings/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = readDB();
  const item = db.listings.find((l) => l.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Annonce introuvable.' });
    return;
  }
  if (req.user!.role !== 'admin' && item.ownerEmail !== req.user!.email) {
    res.status(403).json({ error: 'Cette annonce ne vous appartient pas.' });
    return;
  }
  db.listings = db.listings.filter((l) => l.id !== item.id);
  writeDB(db);
  removePhotos(item.images);
  res.json({ ok: true });
});

// Vérification d'une annonce (y compris celles du catalogue intégré au front).
app.get('/api/verifications', (_req, res) => {
  res.json(readDB().verifications);
});

app.patch('/api/listings/:id/verify', ...adminOnly, (req, res) => {
  const db = readDB();
  const id = String(req.params.id);
  const own = db.listings.find((l) => l.id === id);
  const current = db.verifications[id] ?? own?.verified ?? false;
  db.verifications[id] = !current;
  writeDB(db);
  res.json({ id, verified: db.verifications[id] });
});

/* ---------- Devis ---------- */
app.post('/api/quotes', publicWriteLimiter, (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const name = text(req.body.name, 100);
  const message = text(req.body.message, 3000);
  if (!name || !isEmail(email) || !message) {
    res.status(400).json({ error: 'Nom, e-mail valide et message requis.' });
    return;
  }
  const quote: Quote = {
    id: `DV-${String(Date.now()).slice(-6)}${crypto.randomInt(10, 99)}`,
    name,
    email,
    phone: text(req.body.phone, 30),
    city: text(req.body.city, 60),
    category: text(req.body.category, 80),
    deadline: text(req.body.deadline, 40) || undefined,
    budget: text(req.body.budget, 60) || undefined,
    message,
    referenceListing: text(req.body.referenceListing, 80) || undefined,
    status: 'pending',
    date: today(),
  };
  const db = readDB();
  db.quotes.unshift(quote);
  writeDB(db);
  res.status(201).json(quote);
});

app.get('/api/quotes', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const { quotes } = readDB();
  res.json(PRO_ROLES.includes(user.role) ? quotes : quotes.filter((q) => q.email === user.email));
});

app.patch('/api/quotes/:id/toggle', ...proOnly, (req, res) => {
  const db = readDB();
  const quote = db.quotes.find((q) => q.id === req.params.id);
  if (!quote) {
    res.status(404).json({ error: 'Devis introuvable.' });
    return;
  }
  quote.status = quote.status === 'done' ? 'pending' : 'done';
  writeDB(db);
  res.json(quote);
});

app.delete('/api/quotes/:id', ...proOnly, (req, res) => {
  const db = readDB();
  if (!db.quotes.some((q) => q.id === req.params.id)) {
    res.status(404).json({ error: 'Devis introuvable.' });
    return;
  }
  db.quotes = db.quotes.filter((q) => q.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

/* ---------- Avis ---------- */
app.get('/api/reviews', (_req, res) => {
  res.json(readDB().reviews);
});

app.post('/api/reviews', publicWriteLimiter, optionalAuth, (req: AuthedRequest, res) => {
  const rating = Math.round(Number(req.body.rating));
  const author = req.user?.name || text(req.body.author, 80);
  const comment = text(req.body.comment, 1500);
  const listingKey = text(req.body.listingKey, 100);
  if (!listingKey || !author || !comment || !(rating >= 1 && rating <= 5)) {
    res.status(400).json({ error: 'Annonce, auteur, commentaire et note (1 à 5) requis.' });
    return;
  }
  const review: Review = { id: newId('rev'), listingKey, author, rating, comment, date: today() };
  const db = readDB();
  db.reviews.unshift(review);
  writeDB(db);
  res.status(201).json(review);
});

app.get('/api/reviews/:listingKey', (req, res) => {
  res.json(readDB().reviews.filter((r) => r.listingKey === req.params.listingKey));
});

app.delete('/api/reviews/:id', ...adminOnly, (req, res) => {
  const db = readDB();
  if (!db.reviews.some((r) => r.id === req.params.id)) {
    res.status(404).json({ error: 'Avis introuvable.' });
    return;
  }
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

/* ---------- Signalements ---------- */
app.post('/api/reports', publicWriteLimiter, (req, res) => {
  const targetKey = text(req.body.targetKey, 100);
  const reason = text(req.body.reason, 200);
  if (!targetKey || !reason) {
    res.status(400).json({ error: 'Cible et motif requis.' });
    return;
  }
  const report: Report = {
    id: `REP-${String(Date.now()).slice(-5)}${crypto.randomInt(10, 99)}`,
    target: text(req.body.target, 200) || targetKey,
    targetKey,
    reason,
    details: text(req.body.details, 2000) || undefined,
    status: 'pending',
    date: today(),
  };
  const db = readDB();
  db.reports.unshift(report);
  writeDB(db);
  res.status(201).json(report);
});

app.get('/api/reports', ...adminOnly, (_req, res) => {
  res.json(readDB().reports);
});

app.patch('/api/reports/:id/resolve', ...adminOnly, (req, res) => {
  const db = readDB();
  const report = db.reports.find((r) => r.id === req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Signalement introuvable.' });
    return;
  }
  report.status = 'resolved';
  writeDB(db);
  res.json(report);
});

/* ---------- Favoris ---------- */
app.get('/api/favorites', requireAuth, (req: AuthedRequest, res) => {
  res.json(readDB().favorites[req.user!.email] || []);
});

app.post('/api/favorites/:key', requireAuth, (req: AuthedRequest, res) => {
  const db = readDB();
  const email = req.user!.email;
  const list = db.favorites[email] || [];
  const key = String(req.params.key).slice(0, 100);
  db.favorites[email] = list.includes(key) ? list.filter((x) => x !== key) : [...list, key];
  writeDB(db);
  res.json(db.favorites[email]);
});

/* ---------- Messages de contact (page Aide) ---------- */
app.post('/api/messages', publicWriteLimiter, (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const name = text(req.body.name, 100);
  const message = text(req.body.message, 3000);
  if (!name || !isEmail(email) || message.length < 5) {
    res.status(400).json({ error: 'Nom, e-mail valide et message (5 caractères min.) requis.' });
    return;
  }
  const msg: ContactMessage = {
    id: `MSG-${String(Date.now()).slice(-6)}${crypto.randomInt(10, 99)}`,
    name,
    email,
    subject: text(req.body.subject, 120) || undefined,
    message,
    status: 'new',
    date: today(),
  };
  const db = readDB();
  db.messages.unshift(msg);
  writeDB(db);
  res.status(201).json(msg);
});

app.get('/api/messages', ...adminOnly, (_req, res) => {
  res.json(readDB().messages);
});

app.patch('/api/messages/:id/read', ...adminOnly, (req, res) => {
  const db = readDB();
  const msg = db.messages.find((m) => m.id === req.params.id);
  if (!msg) {
    res.status(404).json({ error: 'Message introuvable.' });
    return;
  }
  msg.status = msg.status === 'read' ? 'new' : 'read';
  writeDB(db);
  res.json(msg);
});

app.delete('/api/messages/:id', ...adminOnly, (req, res) => {
  const db = readDB();
  if (!db.messages.some((m) => m.id === req.params.id)) {
    res.status(404).json({ error: 'Message introuvable.' });
    return;
  }
  db.messages = db.messages.filter((m) => m.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

/* ---------- Statistiques (admin) ---------- */
app.get('/api/stats', ...adminOnly, (_req, res) => {
  const db = readDB();
  const byRole = db.users.reduce<Record<string, number>>((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});
  const byKind = db.listings.reduce<Record<string, number>>((acc, l) => {
    acc[l.kind] = (acc[l.kind] || 0) + 1;
    return acc;
  }, {});
  res.json({
    users: { total: db.users.length, byRole, suspended: db.users.filter((u) => u.suspended).length },
    listings: { total: db.listings.length, byKind },
    quotes: { total: db.quotes.length, pending: db.quotes.filter((q) => q.status === 'pending').length },
    reports: { total: db.reports.length, pending: db.reports.filter((r) => r.status === 'pending').length },
    messages: { total: db.messages.length, unread: db.messages.filter((m) => m.status === 'new').length },
    reviews: db.reviews.length,
  });
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false, dotfiles: 'deny' }));
app.use('/uploads', (_req, res) => {
  res.status(404).json({ error: 'Fichier introuvable.' });
});

/* ---------- Front compilé (npm run build) servi par le backend ---------- */
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

const DIST = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api(?:\/|$)|uploads(?:\/|$)).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

/* ---------- Erreurs ---------- */
app.use((err: Error & { type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Corps de requête JSON invalide.' });
    return;
  }
  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Requête trop volumineuse.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur.' });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => console.log(`API ImmoAfrica démarrée sur http://localhost:${PORT}`));
