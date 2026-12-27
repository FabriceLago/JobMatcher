import { useState, useEffect } from 'react';
import {
  db,
  auth,
  handleFirestoreError,
  OperationType
} from '../firebase';
import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  limit,
  onSnapshot,
  deleteDoc
} from 'firebase/firestore';
import { UserProfile, JobOffer } from '../types';
import { UserAccount } from '../types/auth';

export type FirestoreSyncStatus =
  | 'connected'
  | 'syncing'
  | 'quota_exhausted'
  | 'local_session'
  | 'offline';

export interface FirestoreStatusInfo {
  status: FirestoreSyncStatus;
  message: string;
  isQuotaExhausted: boolean;
  lastSyncTime?: string;
}

function isQuotaExhausted(): boolean {
  if (typeof window !== 'undefined') {
    return (
      window.sessionStorage.getItem('firestore_quota_exhausted') === 'true' ||
      window.localStorage.getItem('firestore_quota_exhausted') === 'true'
    );
  }
  return false;
}

type StatusListener = (info: FirestoreStatusInfo) => void;
const listeners = new Set<StatusListener>();

let currentStatusInfo: FirestoreStatusInfo = {
  status: isQuotaExhausted() ? 'quota_exhausted' : 'connected',
  message: isQuotaExhausted()
    ? 'Quota Firestore atteint (Mode local-first actif)'
    : 'Cloud Firestore connecté',
  isQuotaExhausted: isQuotaExhausted(),
};

export function updateFirestoreStatus(newInfo: Partial<FirestoreStatusInfo>) {
  currentStatusInfo = { ...currentStatusInfo, ...newInfo };
  listeners.forEach(fn => fn(currentStatusInfo));
}

export function subscribeFirestoreStatus(callback: StatusListener): () => void {
  callback(currentStatusInfo);
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Strictly verifies that the user has a verified Firebase Authentication session matching userId.
 * Zero unauthenticated/demo bypasses allowed.
 */
function canSyncWithFirestore(userId: string | undefined): boolean {
  if (!userId || isQuotaExhausted()) return false;
  return Boolean(
    auth.currentUser &&
      auth.currentUser.uid === userId &&
      auth.currentUser.emailVerified
  );
}

export function useFirestoreSyncStatus(currentUserId?: string): FirestoreStatusInfo {
  const [status, setStatus] = useState<FirestoreStatusInfo>(() => {
    if (isQuotaExhausted()) {
      return {
        status: 'quota_exhausted',
        message: 'Quota journalier Firestore atteint (Mode local-first actif)',
        isQuotaExhausted: true
      };
    }
    if (!canSyncWithFirestore(currentUserId)) {
      return {
        status: 'local_session',
        message: 'Session serveur chiffrée active',
        isQuotaExhausted: false
      };
    }
    return currentStatusInfo;
  });

  useEffect(() => {
    const unsub = subscribeFirestoreStatus(setStatus);

    const handleQuotaEvent = () => {
      setStatus({
        status: 'quota_exhausted',
        message: 'Quota journalier Firestore atteint (Mode local-first actif)',
        isQuotaExhausted: true,
        lastSyncTime: currentStatusInfo.lastSyncTime
      });
    };

    const handleOnline = () => {
      if (!isQuotaExhausted()) {
        updateFirestoreStatus({ status: 'connected', message: 'Cloud Firestore reconnecté' });
      }
    };

    const handleOffline = () => {
      updateFirestoreStatus({ status: 'offline', message: 'Réseau hors-ligne • Cache actif' });
    };

    window.addEventListener('firestore-quota-change', handleQuotaEvent);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsub();
      window.removeEventListener('firestore-quota-change', handleQuotaEvent);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isQuotaExhausted()) {
    return {
      status: 'quota_exhausted',
      message: 'Quota journalier Firestore atteint • Données préservées en local',
      isQuotaExhausted: true,
      lastSyncTime: status.lastSyncTime
    };
  }

  if (!canSyncWithFirestore(currentUserId)) {
    return {
      status: 'local_session',
      message: 'Session serveur chiffrée active',
      isQuotaExhausted: false,
      lastSyncTime: status.lastSyncTime
    };
  }

  return status;
}

export const firestoreSyncService = {
  // 0. Save or Update User Account Identity in /users/{userId} (strict schema: never writes role/subscriptionPlan)
  async saveUserAccount(account: UserAccount): Promise<void> {
    if (!canSyncWithFirestore(account.id)) return;
    const docPath = `users/${account.id}`;
    try {
      const docRef = doc(db, 'users', account.id);
      const existing = await getDoc(docRef);
      const nowIso = new Date().toISOString();
      if (!existing.exists()) {
        await setDoc(docRef, {
          uid: account.id,
          email: account.email.slice(0, 256),
          fullName: (account.fullName || 'Candidat').slice(0, 128),
          createdAt: account.createdAt || nowIso,
          updatedAt: nowIso,
          trialStartedAt: account.trialStartedAt || nowIso,
          trialExpiresAt: account.trialExpiresAt || nowIso
        });
      } else {
        await setDoc(
          docRef,
          {
            fullName: (account.fullName || 'Candidat').slice(0, 128),
            updatedAt: nowIso
          },
          { merge: true }
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  async getUserAccount(userId: string): Promise<UserAccount | null> {
    if (!canSyncWithFirestore(userId)) return null;
    const docPath = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as UserAccount;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
      return null;
    }
  },

  // 1. Save or Update User Candidate Profile
  async saveUserProfile(userId: string, profile: UserProfile): Promise<void> {
    if (!canSyncWithFirestore(userId)) return;
    const docPath = `users/${userId}/profiles/main`;
    try {
      const docRef = doc(db, 'users', userId, 'profiles', 'main');
      const payload = stripUndefined({
        ...profile,
        userId,
        fullName: (profile.fullName || 'Candidat').slice(0, 128),
        summary: (profile.summary || '').slice(0, 4000),
        updatedAt: new Date().toISOString()
      });
      await setDoc(docRef, payload, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    if (!canSyncWithFirestore(userId)) return null;
    const docPath = `users/${userId}/profiles/main`;
    try {
      const docRef = doc(db, 'users', userId, 'profiles', 'main');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as UserProfile;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
      return null;
    }
  },

  subscribeToProfile(
    userId: string,
    onData: (profile: UserProfile) => void
  ): () => void {
    if (!canSyncWithFirestore(userId)) return () => {};
    const docPath = `users/${userId}/profiles/main`;
    const docRef = doc(db, 'users', userId, 'profiles', 'main');

    return onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onData(snapshot.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, docPath);
      }
    );
  },

  async saveJobOffer(userId: string, job: JobOffer): Promise<void> {
    if (!canSyncWithFirestore(userId)) return;
    const docPath = `users/${userId}/jobs/${job.id}`;
    try {
      const jobDocRef = doc(db, 'users', userId, 'jobs', job.id);
      const payload = stripUndefined({
        ...job,
        userId,
        title: (job.title || 'Poste').slice(0, 256),
        company: (job.company || 'Entreprise').slice(0, 256),
        url: (job.url || '').slice(0, 2048),
        rawText: (job.rawText || '').slice(0, 40000),
        theWhy: (job.theWhy || '').slice(0, 2000),
        updatedAt: new Date().toISOString()
      });
      await setDoc(jobDocRef, payload, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, docPath);
    }
  },

  async deleteJobOffer(userId: string, jobId: string): Promise<void> {
    if (!canSyncWithFirestore(userId)) return;
    const docPath = `users/${userId}/jobs/${jobId}`;
    try {
      const jobDocRef = doc(db, 'users', userId, 'jobs', jobId);
      await deleteDoc(jobDocRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  },

  subscribeToJobs(
    userId: string,
    onData: (jobs: JobOffer[]) => void
  ): () => void {
    if (!canSyncWithFirestore(userId)) return () => {};
    const collectionPath = `users/${userId}/jobs`;
    const collRef = collection(db, 'users', userId, 'jobs');
    const boundedQuery = query(collRef, limit(100));

    return onSnapshot(
      boundedQuery,
      (snapshot) => {
        const jobs: JobOffer[] = [];
        snapshot.forEach((d) => {
          jobs.push(d.data() as JobOffer);
        });
        if (jobs.length > 0) {
          onData(jobs);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      }
    );
  }
};
