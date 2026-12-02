'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, RefreshCw, UserPlus, Trash2, Users } from 'lucide-react';

type ManagedUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  disabled: boolean;
  creationTime: string;
  lastSignInTime: string;
};

export function UsersManagement() {
  const auth = useAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const request = useCallback(async (method: string, body?: unknown) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Tu sesión no está disponible. Vuelve a iniciar sesión.');
    const token = await currentUser.getIdToken();
    const response = await fetch('/api/users', {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store',
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudo completar la operación.');
    return result;
  }, [auth]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await request('GET');
      setUsers(result.users || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar la lista de usuarios.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  const createUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const result = await request('POST', { email, password });
      setSuccess(result.message || 'Usuario creado correctamente.');
      setEmail('');
      setPassword('');
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear el usuario.');
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (user: ManagedUser) => {
    if (!user.email) return;
    if (!window.confirm(`¿Eliminar definitivamente la cuenta ${user.email} de Firebase Authentication? Esta acción no se puede deshacer.`)) return;
    setDeletingUid(user.uid);
    setError('');
    setSuccess('');
    try {
      const result = await request('DELETE', { uid: user.uid });
      setSuccess(result.message || 'Usuario eliminado.');
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo eliminar el usuario.');
    } finally {
      setDeletingUid(null);
    }
  };

  const dateLabel = (value?: string) => value ? new Date(value).toLocaleString('es-ES') : 'Nunca';

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" /> Crear usuario</CardTitle>
          <CardDescription>La cuenta se crea directamente en Firebase Authentication. La contraseña inicial debe tener al menos 8 caracteres.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createUser} className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="new-user-email">Correo electrónico</Label>
              <Input id="new-user-email" type="email" autoComplete="off" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="usuario@correo.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-user-password">Contraseña inicial</Label>
              <Input id="new-user-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo 8 caracteres" />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}{saving ? 'Creando usuario...' : 'Crear usuario'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Usuarios registrados</CardTitle>
            <CardDescription>{users.length} cuenta(s) en Firebase Authentication</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadUsers()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Actualizar</Button>
        </CardHeader>
        <CardContent>
          {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
          {success && <Alert className="mb-4"><AlertDescription>{success}</AlertDescription></Alert>}
          {loading ? <div className="flex items-center gap-2 py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando usuarios...</div> :
            users.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No hay usuarios registrados.</p> :
            <div className="divide-y">
              {users.map((user) => (
                <div key={user.uid} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all font-medium">{user.email || 'Cuenta sin correo'} {user.disabled && <span className="text-destructive">(deshabilitada)</span>}</p>
                    <p className="text-xs text-muted-foreground">Creación: {dateLabel(user.creationTime)} · Último acceso: {dateLabel(user.lastSignInTime)}</p>
                  </div>
                  <Button type="button" variant="destructive" size="sm" disabled={deletingUid === user.uid || user.uid === auth.currentUser?.uid} onClick={() => void deleteUser(user)}>
                    {deletingUid === user.uid ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    {user.uid === auth.currentUser?.uid ? 'Tu sesión' : 'Eliminar'}
                  </Button>
                </div>
              ))}
            </div>
          }
          <p className="mt-4 text-xs text-muted-foreground">Todos los usuarios autenticados pueden administrar cuentas. Por seguridad, no se permite eliminar la cuenta que está utilizando la sesión actual. Eliminar una cuenta no borra sus movimientos contables.</p>
        </CardContent>
      </Card>
    </div>
  );
}
