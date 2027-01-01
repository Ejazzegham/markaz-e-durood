import { markRecitedToday } from './reminder';

// Offline Durood queue. Every send is saved on the device FIRST, then sent.
// Without internet it stays saved and goes up by itself later. Each send has
// a clientId, so the server never counts the same one twice.

export interface DuroodPayload {
  userName?: string;
  duroodCount: number;
  duroodType: string;
  isAnonymous?: boolean;
}
export interface QueuedDurood extends DuroodPayload {
  clientId: string;
  recitedAt: number;
  error?: string; // set if the server refused it; kept until the person removes it
}
export type SendResult =
  | { status: 'sent'; data: any }
  | { status: 'queued'; reason: 'offline' | 'busy' | 'server' }
  | { status: 'rejected'; error: string };

const KEY = 'markaz-durood-queue';
const GAP_MS = 3500; // the server accepts one send per 3 seconds
const TIMEOUT_MS = 15000;

function load(): QueuedDurood[] {
  return JSON.parse(localStorage.getItem(KEY) || '[]');
}
function save(items: QueuedDurood[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  copyForBackground(items).catch(() => {});
}

// A copy for the service worker, so it can send even after the site is closed
// (Chrome, Edge and Android). The clientId stops anything being counted twice.
async function copyForBackground(items: QueuedDurood[]) {
  if (!('caches' in window) || !('serviceWorker' in navigator)) return;
  const cache = await caches.open('durood-queue');
  await cache.put('/__durood-queue', new Response(JSON.stringify(items)));
  if (!items.some((i) => !i.error)) return;
  const registration: any = await navigator.serviceWorker.ready;
  await registration.sync?.register('send-durood');
}

// Changes run one at a time so two of them never overwrite each other.
let chain: Promise<unknown> = Promise.resolve();
const inFlight = new Set<string>(); // being sent right now, so not "waiting"
const visible = (q: QueuedDurood[]) => q.filter((i) => !inFlight.has(i.clientId));
const listeners = new Set<(items: QueuedDurood[]) => void>();
function change(fn: (items: QueuedDurood[]) => QueuedDurood[]): Promise<void> {
  const next = chain.then(async () => {
    const items = fn(await load());
    await save(items);
    listeners.forEach((l) => l(visible(items)));
  });
  chain = next.catch(() => {});
  return next;
}

export function subscribeQueue(listener: (items: QueuedDurood[]) => void) {
  listeners.add(listener);
  Promise.resolve(load()).then((q) => listener(visible(q))).catch(() => {});
  return () => {
    listeners.delete(listener);
  };
}

const remove = (id: string) => change((q) => q.filter((i) => i.clientId !== id));
export const clearRejected = () => change((q) => q.filter((i) => !i.error));

async function post(item: QueuedDurood): Promise<SendResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { error: _error, ...body } = item;
    const res = await fetch('/api/durood/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data: any = await res.json().catch(() => null);
    // Only a real reply from our server counts (not a Wi-Fi login page).
    if (res.ok && (data?.submission || data?.duplicate)) return { status: 'sent', data };
    if (res.status === 400) return { status: 'rejected', error: data?.error || 'Could not submit.' };
    // try again later, and remember why
    return { status: 'queued', reason: res.status === 429 ? 'busy' : res.ok ? 'offline' : 'server' };
  } catch {
    return { status: 'queued', reason: 'offline' }; // no internet
  } finally {
    clearTimeout(timer);
  }
}

const random = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

/** The one function every Send button uses. */
export async function sendDurood(payload: DuroodPayload): Promise<SendResult> {
  const item: QueuedDurood = {
    ...payload,
    clientId: `${Date.now().toString(36)}-${random()}-${random()}`,
    recitedAt: Date.now(),
  };
  inFlight.add(item.clientId);
  try {
    let saved = true;
    await change((q) => [...q, item]).catch(() => {
      saved = false;
    });
    const result = await post(item);
    if (result.status !== 'queued') await remove(item.clientId).catch(() => {});
    else if (!saved) return { status: 'rejected', error: 'No internet, and this device could not save it.' };
    // Sent (or safely saved to send later): today's Durood reminder is done.
    if (result.status !== 'rejected') markRecitedToday();
    // refused only for being too quick: try again in a few seconds
    if (result.status === 'queued' && result.reason === 'busy') setTimeout(flushQueue, GAP_MS);
    return result;
  } finally {
    inFlight.delete(item.clientId);
    change((q) => q).catch(() => {}); // refresh the waiting notice
  }
}

let flushing = false;
export async function flushQueue() {
  if (flushing) return;
  flushing = true;
  try {
    for (;;) {
      const item = (await load()).find((i) => !i.error && !inFlight.has(i.clientId));
      if (!item) break;
      const result = await post(item);
      if (result.status === 'queued') break;
      if (result.status === 'sent') await remove(item.clientId);
      else await change((q) => q.map((i) => (i.clientId === item.clientId ? { ...i, error: result.error } : i)));
      await new Promise((r) => setTimeout(r, GAP_MS));
    }
  } catch {
    // storage problem: try again on the next trigger
  } finally {
    flushing = false;
  }
}

// Sends waiting Durood when the page opens, the internet returns, the tab is
// shown again, and every 30 seconds as a backup.
export function startQueueSync() {
  flushQueue();
  const onVisible = () => {
    if (!document.hidden) flushQueue();
  };
  window.addEventListener('online', flushQueue);
  document.addEventListener('visibilitychange', onVisible);
  const timer = setInterval(flushQueue, 30000);
  return () => {
    window.removeEventListener('online', flushQueue);
    document.removeEventListener('visibilitychange', onVisible);
    clearInterval(timer);
  };
}
