# ImmoAfrica

Front React + Vite + Tailwind, backend Express (stockage JSON, aucune base à installer).

## Lancer

```bash
npm install
npm run dev:server   # API sur http://localhost:4000
npm run dev          # site sur http://localhost:5500 (proxy /api -> 4000)
npm run test:api     # tests de bout en bout (API démarrée)
```

Production : `npm run build` puis `NODE_ENV=production ADMIN_PASSWORD=... npm start` (le backend sert aussi le site compilé).

## Variables d'environnement (toutes facultatives)

| Variable | Rôle |
|---|---|
| `PORT` | Port de l'API (4000) |
| `ADMIN_PASSWORD` | Mot de passe du compte admin créé au 1er démarrage (défaut `admin123`, à changer en production) |
| `CORS_ORIGIN` | Origines autorisées, séparées par des virgules (par défaut : toutes) |
| `DB_PATH` | Chemin du fichier de données |
| `TRUST_PROXY` | Mettre `1` derrière un proxy (Nginx, Render…) pour que la limitation de débit voie la vraie IP |
| `UPLOAD_DIR` | Dossier des photos envoyées (défaut `server/uploads`). Sur un hébergeur à disque éphémère, pointez vers un disque persistant |
| `DISABLE_RATE_LIMIT` | `1` pour désactiver la limitation de débit (tests) |

## Comptes de démonstration
admin@bsc.ci / admin123 · client@demo.ci, pro@demo.ci, entreprise@demo.ci / demo1234

## API (résumé)
- Auth : `POST /auth/register|login|logout|password`, `GET|PATCH /auth/me`
- Annonces : `GET /listings` (`kind, city, category, q, sort, limit, offset`), `GET /listings/mine`, `POST|PUT|DELETE /listings/:id`, `PATCH /listings/:id/verify` (admin)
- Devis, avis, signalements, favoris : voir `server/index.ts`
- Photos : `POST /uploads` (comptes pro/entreprise/admin, JPEG/PNG/WebP, 2 Mo max) → `{ url }` ; l'annonce stocke `images: [url…]` (6 max), servies sur `/uploads/…`. Les photos jamais rattachées à une annonce sont supprimées après 24 h.
- Contact (page Aide) : `POST /messages` (public) ; `GET /messages`, `PATCH /messages/:id/read`, `DELETE /messages/:id` (admin)
- Admin : `GET /users`, `PATCH /users/:email/suspend`, `GET /stats`

## Photos et images du site

- **Annonces** : un professionnel ajoute, supprime, réorganise les photos de ses services (galerie ou appareil photo du téléphone) depuis *Tableau de bord → Mes services → Gérer les photos*. La première photo sert de couverture (6 maximum).
- **Administrateur** : peut modifier les photos de toutes les annonces du serveur et changer les grandes images de l'accueil et de la page À propos (*Tableau de bord → Images du site*). API : `GET /api/settings`, `PUT /api/settings/images` (admin).
- **Simulateur** : la répartition du budget s'affiche en graphique circulaire.
