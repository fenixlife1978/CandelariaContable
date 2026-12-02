import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function getAdminAuth() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) {
    throw new Error('Falta configurar FIREBASE_SERVICE_ACCOUNT_JSON en el entorno del servidor.');
  }

  let serviceAccount: Record<string, unknown>;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON no contiene JSON válido.');
  }

  const app = getApps().find((item) => item.name === 'candelaria-admin')
    ?? initializeApp({
      credential: cert(serviceAccount as Parameters<typeof cert>[0]),
      projectId: String(serviceAccount.project_id || 'studio-7121676828-d1908'),
    }, 'candelaria-admin');

  return getAuth(app);
}

export async function requireAuthenticatedAdminRequest(request: Request) {
  const authorization = request.headers.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const error = new Error('Debes iniciar sesión para administrar usuarios.');
    Object.assign(error, { status: 401 });
    throw error;
  }

  try {
    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(match[1], true);
    return { auth, decoded };
  } catch (cause) {
    const error = new Error('La sesión no es válida o ha expirado. Vuelve a iniciar sesión.');
    Object.assign(error, { status: 401, cause });
    throw error;
  }
}

export function apiError(error: unknown) {
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? Number((error as { status: number }).status)
    : 500;
  const message = error instanceof Error ? error.message : 'Error interno al administrar usuarios.';
  return Response.json({ error: message }, { status });
}
