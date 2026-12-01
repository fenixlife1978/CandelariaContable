'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Global Firestore error observer.
 *
 * IMPORTANT: Firestore permission/network errors are recoverable operational errors.
 * They must never be thrown during render: doing so turns an individual failed
 * request into a full client-side application crash (Next.js client exception).
 * Keep the observer non-fatal and let the feature-level UI handle failed reads
 * and writes; log diagnostics for troubleshooting.
 */
export function FirebaseErrorListener() {
  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      console.warn('[CandelariaContable] Firestore operation failed (non-fatal):', error);
    };

    errorEmitter.on('permission-error', handleError);
    return () => errorEmitter.off('permission-error', handleError);
  }, []);

  return null;
}
