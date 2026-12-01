'use client';

import { useState, useEffect } from 'react';
import { DocumentReference, onSnapshot, DocumentData, FirestoreError, DocumentSnapshot } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

type WithId<T> = T & { id: string };
export interface UseDocResult<T> { data: WithId<T> | null; isLoading: boolean; error: FirestoreError | Error | null; }

/** Setup, listener, and snapshot-processing failures are contained and returned as state. */
export function useDoc<T = any>(memoizedDocRef: DocumentReference<DocumentData> | null | undefined): UseDocResult<T> {
  const [data, setData] = useState<WithId<T> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!memoizedDocRef) { setData(null); setIsLoading(false); setError(null); return; }
    let active = true;
    setIsLoading(true); setError(null);
    const path = memoizedDocRef.path || 'unknown-document';
    let unsubscribe: (() => void) | undefined;

    const handleFailure = (failure: unknown) => {
      if (!active) return;
      const normalized = failure instanceof Error ? failure : new Error(String(failure ?? 'Firestore document read failed'));
      setError(normalized); setData(null); setIsLoading(false);
      console.error('[CandelariaContable] Firestore document listener failed:', normalized);
      try { errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'get', path })); }
      catch (reportingError) { console.warn('[CandelariaContable] Could not emit Firestore diagnostic:', reportingError); }
    };

    try {
      unsubscribe = onSnapshot(memoizedDocRef,
        (snapshot: DocumentSnapshot<DocumentData>) => {
          if (!active) return;
          try {
            setData(snapshot.exists() ? { ...(snapshot.data() as T), id: snapshot.id } : null);
            setError(null); setIsLoading(false);
          } catch (processingError) { handleFailure(processingError); }
        }, handleFailure);
    } catch (setupError) { handleFailure(setupError); }

    return () => { active = false; unsubscribe?.(); };
  }, [memoizedDocRef]);

  return { data, isLoading, error };
}
