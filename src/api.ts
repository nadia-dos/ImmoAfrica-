const TOKEN_KEY = 'ia_token';

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // stockage indisponible : la session ne survivra pas au rechargement
  }
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** status 0 = le serveur est injoignable (API non démarrée). */
export async function api<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown } = {}
): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Serveur injoignable. Démarrez l’API (npm run dev:server).', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error || `Erreur ${res.status}`, res.status);
  }
  return data as T;
}

/** Envoie une photo (data URL JPEG déjà réduite) et renvoie son URL côté serveur. */
export async function uploadPhoto(dataUrl: string): Promise<string> {
  const { url } = await api<{ url: string }>('/uploads', { method: 'POST', body: { data: dataUrl } });
  return url;
}
