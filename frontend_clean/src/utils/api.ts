const configuredApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.trim();

const apiBaseUrl = (
  configuredApiBaseUrl ||
  (import.meta.env.DEV
    ? ''
    : 'https://aegishealth-lpiq.onrender.com')
).replace(/\/+$/, '');

export const apiUrl = (path: string): string =>
  `${apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
