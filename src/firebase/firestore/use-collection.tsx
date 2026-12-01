'use client';

import { useState, useEffect } from 'react';
import { Query, onSnapshot, DocumentData, FirestoreError, QuerySnapshot, CollectionReference } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export type WithId<T> = T & { id: string };
export interface UseCollectionResult<T> { data: WithId<T>[] | null; isLoading: boolean; error: FirestoreError | Error | null; }
export interface InternalQuery extends Query<DocumentData> { _query: { path: { canonicalString(): string; toString(): string } } }

function getQueryPath(target: CollectionReference<DocumentData> | Query<DocumentData>): string {
  try {
    return target.type === 'collection' ? (target as CollectionReference).path : (target as InternalQuery)._query.path.canonicalString();
  } catch { return 'unknown-collection'; }
}

/** Listener/setup/processing errors are returned in hook state and never thrown into React render. */
export function useCollection<T = any>(
  memoizedTargetRefOrQuery: ((CollectionReference<DocumentData> | Query<DocumentData>) & {__memo?: boolean}) | null | undefined,
): UseCollectionResult<T> {
  const [data, setData] = useState<WithId<T>[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!memoizedTargetRefOrQuery) { setData(null); setIsLoading(false); setError(null); return; }
    let active = true;
    setIsLoading(true);
    setError(null);
    const path = getQueryPath(memoizedTargetRefOrQuery);
    let unsubscribe: (() => void) | undefined;

    const handleFailure = (failure: unknown) => {
      if (!active) return;
      const normalized = failure instanceof Error ? failure : new Error(String(failure ?? 'Firestore query failed'));
      setError(normalized); setData(null); setIsLoading(false);
      console.error('[CandelariaContable] Firestore collection listener failed:', normalized);
      try { errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'list', path })); }
      catch (reportingError) { console.warn('[CandelariaContable] Could not emit Firestore diagnostic:', reportingError); }
    };

    try {
      unsubscribe = onSnapshot(memoizedTargetRefOrQuery,
        (snapshot: QuerySnapshot<DocumentData>) => {
          if (!active) return;
          try {
            const results: WithId<T>[] = snapshot.docs.map(document => ({ ...(document.data() as T), id: document.id }));
            setData(results); setError(null); setIsLoading(false);
          } catch (processingError) { handleFailure(processingError); }
        }, handleFailure);
    } catch (setupError) { handleFailure(setupError); }

    return () => { active = false; unsubscribe?.(); };
  }, [memoizedTargetRefOrQuery]);

  // Non-memoized input is diagnosed but is no longer fatal to the session.
  if (memoizedTargetRefOrQuery && !memoizedTargetRefOrQuery.__memo) {
    console.warn('[CandelariaContable] useCollection received an un-memoized Firestore query/reference; continuing safely.');
  }
  return { data, isLoading, error };
}
