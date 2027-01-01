// Dev: Vite proxy handles /api → localhost:3002
// Prod: same-origin by default. The backend ships as Vercel functions in
// this same project (api/index.ts), so /api/* is served by the same origin
// and no VITE_API_URL is needed. Set VITE_API_URL only if the backend lives
// on a different origin (e.g. a separate hosting project).
const API_BASE = import.meta.env.PROD
  ? import.meta.env.VITE_API_URL || ''
  : '';

if (import.meta.env.PROD && !API_BASE) {
  // Same-origin: expected when the backend is deployed as Vercel functions
  // in this project. If /api calls start 404ing, the backend isn't deployed
  // — set VITE_API_URL to the backend origin instead.
  console.info(
    '[ResumeAI] VITE_API_URL is not set: API calls go same-origin (Vercel functions in this project).',
  );
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
