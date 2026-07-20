import { AppState } from 'react-native';
import { create } from 'zustand';

import * as auth from './auth';
import * as db from './db';
import { todayStr } from './seed';
import { startSyncLoop } from './sync';
import type { IssueTag, JobDetails, PhotoKind, ReadingKind, TaskTemplate } from './types';

interface PoolProofState {
  ready: boolean;
  user: auth.AppUser | null;
  date: string;
  day: JobDetails[];
  templates: TaskTemplate[];
  pending: number;
  online: boolean;

  init: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => void;
  setOnline: (online: boolean) => void;
  resetDemo: () => void;

  toggleTask: (taskId: string, done: boolean) => void;
  setReading: (jobId: string, kind: ReadingKind, value: number) => void;
  capturePhoto: (jobId: string, kind: PhotoKind, uri?: string) => string;
  deletePhoto: (photoId: string) => void;
  flagIssue: (jobId: string, tag: IssueTag, note: string, photoUri: string | null) => void;
  setIssueHandled: (issueId: string) => void;
  startJob: (jobId: string) => void;
  finishJob: (jobId: string) => void;
  bookJob: (date: string, window: string) => string;

  addTemplateTask: (label: string) => void;
  renameTemplateTask: (id: string, label: string) => void;
  removeTemplateTask: (id: string) => void;
}

// Demo mode "camera": each tap attaches the next staged shot for that kind.
const DEMO_ROLL: Record<PhotoKind, string[]> = {
  before: ['demo:before-2', 'demo:before-3', 'demo:before-1'],
  after: ['demo:after-1', 'demo:after-2', 'demo:after-3'],
  issue: ['demo:issue-2', 'demo:issue-1'],
};
const rollIndex: Record<PhotoKind, number> = { before: 0, after: 0, issue: 0 };

export const useStore = create<PoolProofState>((set, get) => {
  const reload = () => {
    set({
      day: db.loadDay(get().date),
      templates: db.taskTemplates(),
      pending: db.pendingSyncCount(),
    });
  };

  return {
    ready: false,
    user: null,
    date: todayStr(),
    day: [],
    templates: [],
    pending: 0,
    online: true,

    init: () => {
      if (get().ready) return;
      db.getDb(); // opens + migrates + seeds on first run

      // Comet-style freshness: a day seeded before today, or a demo session
      // idle for 30 minutes, rebuilds itself. Active users are never yanked.
      const refreshIfStale = () => {
        if (db.isStale(get().user?.role === 'demo')) {
          db.resetDemo();
          reload();
        }
      };

      reload();
      startSyncLoop(
        () => get().online,
        // Shared demo account never touches the cloud: no rows, no emails.
        () => get().user?.role === 'demo',
        (pending) => set({ pending })
      );
      // Restore a persisted session, then unlock the UI on fresh data.
      auth.currentUser()
        .then((user) => {
          set({ user });
          refreshIfStale();
          set({ ready: true });
        })
        .catch(() => set({ ready: true }));
      // Phones get handed around at pitches: re-check whenever the app wakes.
      AppState.addEventListener('change', (state) => {
        if (state === 'active' && get().ready) refreshIfStale();
      });
    },

    signIn: async (email, password) => {
      const user = await auth.signIn(email, password);
      // The shared demo account always lands on a fresh mid-route day.
      if (user.role === 'demo') db.resetDemo();
      set({ user });
      reload();
    },

    signUp: async (name, email, password) => {
      const user = await auth.signUp(name, email, password);
      set({ user });
    },

    signOut: async () => {
      await auth.signOut();
      set({ user: null });
    },

    refresh: reload,
    setOnline: (online) => set({ online }),

    resetDemo: () => {
      db.resetDemo();
      reload();
    },

    toggleTask: (taskId, done) => {
      db.setTaskDone(taskId, done);
      reload();
    },

    setReading: (jobId, kind, value) => {
      db.setReadingValue(jobId, kind, value);
      reload();
    },

    capturePhoto: (jobId, kind, uri) => {
      let photoUri = uri;
      if (!photoUri) {
        const roll = DEMO_ROLL[kind];
        photoUri = roll[rollIndex[kind] % roll.length];
        rollIndex[kind] += 1;
      }
      const photo = db.addPhoto(jobId, kind, photoUri);
      reload();
      return photo.uri;
    },

    deletePhoto: (photoId) => {
      db.removePhoto(photoId);
      reload();
    },

    flagIssue: (jobId, tag, note, photoUri) => {
      db.addIssue(jobId, tag, note, photoUri);
      reload();
    },

    setIssueHandled: (issueId) => {
      db.setIssueStatus(issueId, 'handled');
      reload();
    },

    startJob: (jobId) => {
      db.startJob(jobId);
      reload();
    },

    finishJob: (jobId) => {
      db.finishJob(jobId);
      reload();
    },

    bookJob: (date, window) => {
      const id = db.bookJob(date, window);
      reload();
      return id;
    },

    addTemplateTask: (label) => {
      db.addTemplateTask(label);
      reload();
    },

    renameTemplateTask: (id, label) => {
      db.renameTemplateTask(id, label);
      reload();
    },

    removeTemplateTask: (id) => {
      db.removeTemplateTask(id);
      reload();
    },
  };
});

export function useJob(jobId: string | undefined): JobDetails | undefined {
  return useStore((s) => s.day.find((j) => j.job.id === jobId));
}

/** True when the shared demo account is signed in — turns on the guidance. */
export function useIsDemo(): boolean {
  return useStore((s) => s.user?.role === 'demo');
}
