import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "@/auth/AuthProvider";
import { SUPABASE_URL } from "@/config";
import { recordStudentPayment, type CollectPayment } from "@/api/fees";
import { correctWriting } from "@/api/learning";
import { saveSubmission } from "@/api/student";
import { saveAttendance } from "@/api/teacher";
import { createQueue, type Job } from "@/lib/offlineQueue";
import { uploadFile, type PickedFile } from "@/lib/upload";

export interface AttendanceJob {
  sessionId: string;
  rows: Parameters<typeof saveAttendance>[1];
}
export interface SubmissionJob {
  id?: string;
  assignment_id: string;
  student_id: string;
  folder: string;
  text: string | null;
  photos: PickedFile[];
  audio: PickedFile | null;
  files: string[];
  audio_path: string | null;
  /** writing_ai assignment: request the AI pre-correction after saving (UI language) */
  ai_lang?: string | null;
}

/** Upload files first (paths are kept on the job only once uploaded), then save the submission row. */
export async function sendSubmission(j: SubmissionJob) {
  const files = j.photos.length
    ? await Promise.all(
        j.photos.map((p) => uploadFile("submissions", j.folder, p)),
      )
    : j.files;
  const audio = j.audio
    ? await uploadFile("submissions", j.folder, j.audio)
    : j.audio_path;
  const saved = await saveSubmission({
    id: j.id,
    assignment_id: j.assignment_id,
    student_id: j.student_id,
    text: j.text,
    files,
    audio_path: audio,
  });
  // AI pre-correction for the teacher: best effort, the hand-in itself must not fail because of it
  if (j.ai_lang && j.text && j.text.trim().split(/\s+/).length >= 3) {
    await correctWriting({ submission_id: saved.id, lang: j.ai_lang }).catch(
      () => undefined,
    );
  }
  return saved;
}

export function makeQueue(key: string) {
  let active = false;
  const queue = createQueue({
    key,
    canReplay: () => active,
    storage: AsyncStorage,
    handlers: {
      attendance: (j: AttendanceJob) => saveAttendance(j.sessionId, j.rows),
      submission: (j: SubmissionJob) => sendSubmission(j),
      // idempotent on the server through the client key: a replay after a lost answer is not booked twice
      payment: (j: CollectPayment) => recordStudentPayment(j),
    },
    // money taken at the desk is never dropped silently
    keepKinds: ["payment"],
  });

  return { ...queue, activate: (value: boolean) => { active = value; } };
}

type Queue = ReturnType<typeof makeQueue>;
export const OfflineContext = createContext<Queue | null>(null);

export function useSessionQueue() {
  const { active, session, ready, contextError } = useAuth();
  const key = ready && !contextError && session && active && active.centre_status !== "suspended"
    ? ["offline-queue:v2", SUPABASE_URL, session.user.id, active.centre_id, active.id, active.role].join(":")
    : null;
  return useMemo(() => key ? makeQueue(key) : null, [key]);
}

export function useOfflineQueue() {
  const queue = useContext(OfflineContext);
  if (!queue) throw new Error("No active offline queue");
  return queue;
}

// No third-party reachability pings (privacy, and they fail behind captive portals): connection state + our own retries are enough.
NetInfo.configure({ reachabilityShouldRun: () => false });

export async function hasLegacyJobs() {
  // Earlier versions stored no user ID. Never attribute those jobs to whoever signs in next.
  const raw = await AsyncStorage.getItem("offline-queue:v1");
  return !!raw && raw !== "[]";
}

export const RETRY_MS = 30_000;

/** Mounted once: replays the queue when the connection comes back (and every 30 s while jobs wait). */
export function useOfflineSync(): Job[] {
  const offlineQueue = useOfflineQueue();
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    offlineQueue.activate(true);
    const unsub = offlineQueue.subscribe(setJobs);
    const unnet = NetInfo.addEventListener((s) => {
      if (s.isConnected) void offlineQueue.flush().catch(() => undefined);
    });
    // On web, NetInfo does not always report the return of the connection;
    // the browser's own `online` event does.
    const onOnline = () => void offlineQueue.flush().catch(() => undefined);
    const win =
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
        ? window
        : null;
    win?.addEventListener("online", onOnline);
    void offlineQueue.flush().catch(() => undefined);
    return () => {
      offlineQueue.activate(false);
      unsub();
      unnet();
      win?.removeEventListener("online", onOnline);
    };
  }, [offlineQueue]);
  useEffect(() => {
    if (!jobs.length) return;
    const id = setInterval(() => void offlineQueue.flush().catch(() => undefined), RETRY_MS);
    return () => clearInterval(id);
  }, [jobs.length, offlineQueue]);
  return jobs;
}
