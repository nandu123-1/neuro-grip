/**
 * useSessionRecorder — Local Recording Engine
 *
 * A Zustand store that manages the full lifecycle of a BLE therapy session:
 *
 *   startSession()             → timestamps the session, opens memory buffers
 *   recordTick(grip, tremor)   → pushes a single BLE data point into the buffers
 *   stopSession()              → aggregates metrics, persists to AsyncStorage
 *
 * Persists an array of `RecordedSession` objects under `@NeuroGrip_History`.
 * Provides `loadHistory()` to hydrate state from disk on app mount and
 * `clearHistory()` for dev/testing convenience.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Constants ───────────────────────────────────────────────────

/** AsyncStorage key where all completed sessions are persisted. */
const STORAGE_KEY = '@NeuroGrip_History';

// ── Types ───────────────────────────────────────────────────────

/**
 * A completed therapy session with aggregated metrics.
 * This is what gets saved to AsyncStorage and displayed in HistoryView.
 */
export interface RecordedSession {
  /** Unique identifier (timestamp-based, no UUID library needed). */
  id: string;
  /** ISO-8601 timestamp of when the session started. */
  date: string;
  /** Total session length in minutes (fractional, 2 decimal places). */
  durationMinutes: number;
  /** Mean grip-pressure reading across all recorded ticks. */
  avgGripPressure: number;
  /** Peak tremor-index reading (°/s) observed during the session. */
  maxTremorIndex: number;
}

/** Shape of the in-memory buffer used while a session is actively recording. */
interface LiveBuffer {
  /** ISO timestamp captured at startSession(). */
  startTime: string;
  /** Raw grip-pressure values received via recordTick(). */
  gripSamples: number[];
  /** Raw tremor-index values received via recordTick(). */
  tremorSamples: number[];
}

/** Full Zustand store interface. */
interface SessionRecorderState {
  // ── State ───────────────────────────────────────────────────
  /** True while a session is actively being recorded. */
  isRecording: boolean;
  /** In-memory buffer (null when idle). */
  liveBuffer: LiveBuffer | null;
  /** All past sessions loaded from AsyncStorage (newest-first). */
  history: RecordedSession[];
  /** True during initial AsyncStorage hydration. */
  isLoading: boolean;

  // ── Actions ─────────────────────────────────────────────────
  /** Load saved sessions from AsyncStorage into state. Call once on mount. */
  loadHistory: () => Promise<void>;
  /** Begin a new recording session (records start time, opens buffers). */
  startSession: () => void;
  /** Feed a single BLE data tick into the recording buffer. */
  recordTick: (grip: number, tremor: number) => void;
  /** Stop recording, aggregate metrics, and persist to AsyncStorage. */
  stopSession: () => Promise<void>;
  /** Delete all persisted sessions from state and AsyncStorage. */
  clearHistory: () => Promise<void>;
}

// ── Helpers ─────────────────────────────────────────────────────

/** Lightweight unique ID generator (no external dependency). */
const generateId = (): string =>
  `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Persist the full history array to AsyncStorage. */
const persist = async (history: RecordedSession[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (err) {
    console.error('[SessionRecorder] Failed to persist:', err);
  }
};

// ── Store ───────────────────────────────────────────────────────

export const useSessionRecorder = create<SessionRecorderState>((set, get) => ({
  isRecording: false,
  liveBuffer: null,
  history: [],
  isLoading: true,

  // ── loadHistory ─────────────────────────────────────────────
  loadHistory: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: RecordedSession[] = JSON.parse(raw);
        set({ history: parsed, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      console.error('[SessionRecorder] Hydration failed:', err);
      set({ isLoading: false });
    }
  },

  // ── startSession ────────────────────────────────────────────
  startSession: () => {
    set({
      isRecording: true,
      liveBuffer: {
        startTime: new Date().toISOString(),
        gripSamples: [],
        tremorSamples: [],
      },
    });
  },

  // ── recordTick ──────────────────────────────────────────────
  recordTick: (grip: number, tremor: number) => {
    const { liveBuffer, isRecording } = get();
    if (!isRecording || !liveBuffer) return;

    // Mutate arrays in-place for BLE throughput (data arrives ~20-50 Hz).
    // Shallow-copy the buffer object so Zustand notifies subscribers.
    liveBuffer.gripSamples.push(grip);
    liveBuffer.tremorSamples.push(tremor);
    set({ liveBuffer: { ...liveBuffer } });
  },

  // ── stopSession ─────────────────────────────────────────────
  stopSession: async () => {
    const { liveBuffer, history } = get();
    if (!liveBuffer) return;

    // Immediately stop accepting new ticks.
    set({ isRecording: false });

    const { gripSamples, tremorSamples, startTime } = liveBuffer;

    // ── Duration ──────────────────────────────────────────────
    const startMs = new Date(startTime).getTime();
    const durationMinutes = Math.max(
      (Date.now() - startMs) / 60_000,
      0.01, // guard against zero-length sessions
    );

    // ── Aggregation ───────────────────────────────────────────
    const avgGripPressure =
      gripSamples.length > 0
        ? gripSamples.reduce((sum, v) => sum + v, 0) / gripSamples.length
        : 0;

    const maxTremorIndex =
      tremorSamples.length > 0
        ? Math.max(...tremorSamples)
        : 0;

    // ── Build the RecordedSession ──────────────────────────────
    const session: RecordedSession = {
      id: generateId(),
      date: startTime,
      durationMinutes: parseFloat(durationMinutes.toFixed(2)),
      avgGripPressure: parseFloat(avgGripPressure.toFixed(1)),
      maxTremorIndex: parseFloat(maxTremorIndex.toFixed(1)),
    };

    // Prepend (newest-first) and persist.
    const updated = [session, ...history];
    set({ history: updated, liveBuffer: null });
    await persist(updated);
  },

  // ── clearHistory ────────────────────────────────────────────
  clearHistory: async () => {
    set({ history: [] });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error('[SessionRecorder] Failed to clear:', err);
    }
  },
}));
