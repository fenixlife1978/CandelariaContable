'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[CandelariaContable] Unhandled root application error:', error);
  }, [error]);

  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#f5f7fa', color: '#20242b' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, boxSizing: 'border-box' }}>
          <section style={{ width: '100%', maxWidth: 460, border: '1px solid #d9dee7', borderRadius: 16, background: '#fff', padding: 24, boxSizing: 'border-box', boxShadow: '0 8px 30px rgba(0,0,0,.06)' }}>
            <h1 style={{ fontSize: 22, margin: '0 0 12px' }}>Candelaria Contable</h1>
            <p style={{ margin: '0 0 20px', lineHeight: 1.6 }}>
              Ocurrió un problema al iniciar la aplicación. Tus datos no se han eliminado. Puedes intentar recuperarla.
            </p>
            {error.digest ? <p style={{ fontSize: 12, color: '#687386' }}>Diagnóstico: {error.digest}</p> : null}
            <button type="button" onClick={() => reset()} style={{ border: 0, borderRadius: 8, background: '#2563eb', color: '#fff', padding: '12px 16px', fontWeight: 600, cursor: 'pointer' }}>
              Reintentar
            </button>
            <button type="button" onClick={() => window.location.reload()} style={{ marginLeft: 10, border: '1px solid #d9dee7', borderRadius: 8, background: '#fff', color: '#20242b', padding: '12px 16px', fontWeight: 600, cursor: 'pointer' }}>
              Recargar aplicación
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
