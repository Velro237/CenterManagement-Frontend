/**
 * Offline queue for writes that must not be lost on a bad connection (attendance, assignment submissions).
 * Jobs are persisted (AsyncStorage) and replayed in order when the device is back online.
 * Handlers must be idempotent: save_attendance upserts, a submission is re-saved on its own row.
 */
export interface Job<P = unknown> {
  id: string;
  kind: string;
  payload: P;
  createdAt: string;
  attempts: number;
  lastError?: string;
}
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}
type Handler = (payload: never) => Promise<unknown>;

/** fetch failures (no network, DNS, timeout) as opposed to server answers (RLS, validation). */
export function isNetworkError(e: unknown): boolean {
  const m = String((e as { message?: string })?.message ?? e).toLowerCase();
  return (
    /network request failed|failed to fetch|fetch failed|networkerror|\bload failed|timeout|offline|network error|connection (lost|failed)/.test(
      m,
    )
  );
}

export const MAX_ATTEMPTS = 8;

/**
 * keepKinds: jobs that are never dropped after MAX_ATTEMPTS (e.g. cash payments taken offline); they stay
 * with their last error until someone removes them on purpose.
 */
export function createQueue(opts: {
  storage: KeyValueStorage;
  key?: string;
  handlers: Record<string, Handler>;
  now?: () => Date;
  keepKinds?: string[];
  canReplay?: () => boolean;
}) {
  const key = opts.key ?? "offline-queue:v1";
  const listeners = new Set<(jobs: Job[]) => void>();
  let flushing: Promise<{ done: number; failed: number }> | null = null;

  const read = async (): Promise<Job[]> => {
    const jobs: unknown = JSON.parse((await opts.storage.getItem(key)) ?? "[]");
    if (!Array.isArray(jobs)) throw new Error("Invalid offline queue");
    return jobs as Job[];
  };
  const write = async (jobs: Job[]) => {
    await opts.storage.setItem(key, JSON.stringify(jobs));
    listeners.forEach((l) => l(jobs));
  };

  // Serialize only storage updates. Network calls must not block new entries.
  let tail = Promise.resolve();
  const update = (apply: (jobs: Job[]) => Job[]) => {
    const result = tail.then(async () => write(apply(await read())));
    tail = result.catch(() => undefined);
    return result;
  };

  const enqueue = async <P>(kind: string, payload: P): Promise<Job<P>> => {
    if (!opts.handlers[kind]) throw new Error(`no handler for ${kind}`);
    const job: Job<P> = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      kind,
      payload,
      createdAt: (opts.now?.() ?? new Date()).toISOString(),
      attempts: 0,
    };
    await update((jobs) => [...jobs, job]);
    return job;
  };

  /**
   * One pass over the queue in order. A network error stops the pass (still offline) and keeps the rest.
   * A server error keeps the job for the next pass with attempts+1 and drops it after MAX_ATTEMPTS.
   * Jobs enqueued while a pass runs are kept (state is merged by id after every job).
   */
  const flush = () => {
    if (flushing) return flushing;
    flushing = (async () => {
      let done = 0;
      let failed = 0;
      for (const job of await read()) {
        if (opts.canReplay && !opts.canReplay()) break;
        let replacement: Job | null = null;
        try {
          await opts.handlers[job.kind](job.payload as never);
          done++;
        } catch (e) {
          if (isNetworkError(e)) break;
          failed++;
          const attempts = job.attempts + 1;
          replacement =
            attempts >= MAX_ATTEMPTS && !opts.keepKinds?.includes(job.kind)
              ? null
              : {
                  ...job,
                  attempts,
                  lastError: String((e as Error).message ?? e),
                };
        }
        await update((jobs) => jobs.flatMap((j) => j.id !== job.id ? [j] : replacement ? [replacement] : []));
      }
      return { done, failed };
    })().finally(() => {
      flushing = null;
    });
    return flushing;
  };

  /** Try now; on a network error keep the write for later instead of failing. */
  const runOrQueue = async <P>(
    kind: string,
    payload: P,
  ): Promise<{ queued: boolean }> => {
    try {
      await opts.handlers[kind](payload as never);
      return { queued: false };
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      await enqueue(kind, payload);
      return { queued: true };
    }
  };

  const subscribe = (l: (jobs: Job[]) => void) => {
    listeners.add(l);
    void read().then((jobs) => { if (listeners.has(l)) l(jobs); }).catch(() => undefined);
    return () => listeners.delete(l);
  };

  /** Remove one job on purpose (staff decision), e.g. a payment that the server refuses. */
  const remove = async (id: string) => {
    await update((jobs) => jobs.filter((j) => j.id !== id));
  };

  return { enqueue, flush, runOrQueue, list: read, subscribe, remove };
}
