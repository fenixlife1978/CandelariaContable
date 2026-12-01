'use client';

import { useEffect } from 'react';

export default function ApplicationError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[CandelariaContable] Unhandled page-level error:', error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <section className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-card-foreground shadow-sm">
        <h1 className="text-xl font-semibold">Ocurrió un problema</h1>
        <p className="text-sm text-muted-foreground">
          Una sección de la aplicación no pudo cargarse. Tus datos no se han borrado.
          Puedes intentar cargarla nuevamente.
        </p>
        {error.digest ? <p className="text-xs text-muted-foreground">Código de diagnóstico: {error.digest}</p> : null}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Reintentar
          </button>
          <a href="/" className="rounded-md border px-4 py-2 text-sm font-medium">
            Volver al inicio
          </a>
        </div>
      </section>
    </main>
  );
}
