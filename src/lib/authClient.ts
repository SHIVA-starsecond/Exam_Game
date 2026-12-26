import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();

export interface CloudUser {
  id: string;
  name: string;
  email: string;
}

export async function fetchCloudProgress(): Promise<{ state: unknown | null; updatedAt: string | null }> {
  const res = await fetch('/api/sync', { credentials: 'include' });
  if (res.status === 401) return { state: null, updatedAt: null };
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not load cloud progress.');
  return { state: data.state ?? null, updatedAt: data.updatedAt ?? null };
}

export async function pushCloudProgress(state: unknown): Promise<{ ok: boolean; updatedAt: string | null }> {
  const res = await fetch('/api/sync', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ state }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not save progress to cloud.');
  return { ok: true, updatedAt: data.updatedAt ?? null };
}
