import { useEffect, useState } from 'react';

// Demo storage: everything lives in this browser's localStorage.
export type User = { name: string; email: string; verified: boolean };
export type Mode = 'business' | 'personal';
export type ChatMsg = { role: 'user' | 'assistant'; text: string; at: number };
export type StepState = 'pending' | 'running' | 'done' | 'failed';
export type Step = { label: string; state: StepState; detail?: string };
export type ProjectStatus = 'planning' | 'code written' | 'checks passed' | 'preview running' | 'failed';
export type Project = {
  id: string;
  title: string;
  prompt: string;
  html: string;
  status: ProjectStatus;
  steps: Step[];
  createdAt: number;
  updatedAt: number;
};
export type Conversation = { id: string; mode: Mode; projectId?: string; messages: ChatMsg[]; updatedAt: number };
export type VaultItem = { id: string; label: string; kind: 'password' | 'api key' | 'card' | 'note'; value: string; createdAt: number };
export type Connection = { id: string; connected: boolean; at?: number };

type DB = {
  user: User | null;
  projects: Project[];
  conversations: Conversation[];
  vault: VaultItem[];
  connections: Connection[];
};

const KEY = 'volition-demo-v1';
const empty: DB = { user: null, projects: [], conversations: [], vault: [], connections: [] };

function load(): DB {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...empty };
  }
}

let db: DB = load();
const listeners = new Set<() => void>();

export function getDB(): DB {
  return db;
}

export function update(fn: (d: DB) => void) {
  const next: DB = structuredClone(db);
  fn(next);
  db = next;
  localStorage.setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}

export function useDB(): DB {
  const [, set] = useState(0);
  useEffect(() => {
    const l = () => set((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return db;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function signOut() {
  update((d) => {
    d.user = null;
  });
}
