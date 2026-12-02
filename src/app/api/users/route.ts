import { NextRequest } from 'next/server';
import { apiError, requireAuthenticatedAdminRequest } from '@/lib/firebase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { auth } = await requireAuthenticatedAdminRequest(request);
    const users: Array<{ uid: string; email: string | null; displayName: string | null; disabled: boolean; creationTime: string; lastSignInTime: string }> = [];
    let pageToken: string | undefined;

    do {
      const result = await auth.listUsers(1000, pageToken);
      users.push(...result.users.map((user) => ({
        uid: user.uid,
        email: user.email || null,
        displayName: user.displayName || null,
        disabled: user.disabled,
        creationTime: user.metadata.creationTime,
        lastSignInTime: user.metadata.lastSignInTime,
      })));
      pageToken = result.pageToken;
    } while (pageToken);

    users.sort((a, b) => (a.email || '').localeCompare(b.email || ''));
    return Response.json({ users });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { auth } = await requireAuthenticatedAdminRequest(request);
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: 'Introduce un correo electrónico válido.' }, { status: 400 });
    }
    if (password.length < 8) {
      return Response.json({ error: 'La contraseña inicial debe tener al menos 8 caracteres.' }, { status: 400 });
    }

    const user = await auth.createUser({ email, password, emailVerified: false, disabled: false });
    return Response.json({
      user: { uid: user.uid, email: user.email || email, displayName: user.displayName || null },
      message: 'Usuario creado correctamente en Firebase Authentication.',
    }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { auth, decoded } = await requireAuthenticatedAdminRequest(request);
    const body = await request.json();
    const uid = typeof body.uid === 'string' ? body.uid : '';
    if (!uid) return Response.json({ error: 'Falta el identificador del usuario.' }, { status: 400 });
    if (uid === decoded.uid) {
      return Response.json({ error: 'No puedes eliminar la cuenta con la que tienes iniciada esta sesión.' }, { status: 400 });
    }

    await auth.deleteUser(uid);
    return Response.json({ message: 'Usuario eliminado de Firebase Authentication.' });
  } catch (error) {
    return apiError(error);
  }
}
