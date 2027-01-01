// Dev: Vite proxy handles /api → localhost:3002
// Prod: frontend needs absolute backend URL (see .env.example / README "部署")
const API_BASE = import.meta.env.PROD
  ? import.meta.env.VITE_API_URL || ''
  : '';

if (import.meta.env.PROD && !API_BASE) {
  // Without a backend the app can still render, but every /api call 404s.
  // Deploy the Express server (server/) somewhere public and set
  // VITE_API_URL to its origin — see README "部署" and vercel.json.
  console.warn(
    '[ResumeAI] VITE_API_URL is not set in production: API calls will go to the static host and fail. ' +
      'Set VITE_API_URL to your deployed backend URL.',
  );
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}
