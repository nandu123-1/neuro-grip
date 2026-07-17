/**
 * useSessionStore — Live Session Recording Engine
 *
 * Manages the full lifecycle of a therapy recording session:
 *   1. START  → timestamps the session, begins buffering BLE samples.
 *   2. SAMPLE → pushes each incoming (pressure, tremor) pair into memory.
 *   3. END    → aggregates metrics, persists to AsyncStorage, resets buffers.
 *
 * Also handles hydration of past sessions from AsyncStorage on app start,
 * and provides a `clearHistory` action for development/testing.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Constants ───────────────────────────────────────────────────

/** AsyncStorage key under which all session history is persisted. */
const STORAGE_KEY = '@NeuroGrip_History';

// ── Types ───────────────────────────────────────────────────────

/** A completed (or interrupted) therapy session, ready for display. */
export interface RecordedSession {
  /** UUID-style unique identifier. */
  id: string;
  /** ISO-8601 timestamp of when the session started. */
  date: string;
  /** Total session length in minutes (fractional). */
  durationMinutes: number;
  /** Mean FSR grip-pressure value across all samples. */
  avgGripPressure: number;
  /** Peak angular-velocity tremor reading (°/s) during the session. */
  maxTremorIndex: number;
  /** Whether the session ended via user action or device disconnect. */
  status: 'Complete' | 'Interrupted';
}

/** Internal shape of the in-progress recording buffer. */
interface LiveBuffer {
  /** ISO timestamp when recording started. */
  startTime: string;
  /** Every pressure sample received while recording. */
  pressureSamples: number[];
  /** Every tremor sample received while recording. */
  tremorSamples: number[];
}

/** Full Zustand store shape. */
interface SessionState {
  /** True while actively recording BLE data. */
  isRecording: boolean;
  /** In-memory buffer for the current live session (null when idle). */
  liveBuffer: LiveBuffer | null;
  /** All persisted past sessions (newest-first after hydration). */
  history: RecordedSession[];
  /** True while the store is loading from AsyncStorage on mount. */
  isHydrating: boolean;

  // ── Actions ─────────────────────────────────────────────────
  /** Load saved sessions from AsyncStorage into state. */
  hydrate: () => Promise<void>;
  /** Begin a new recording session (timestamp + empty buffers). */
  startSession: () => void;
  /** Push a single BLE data point into the live buffer. */
  pushSample: (pressure: number, tremor: number) => void;
  /**
   * End the current session, aggregate metrics, persist to storage.
   * @param wasInterrupted – true if ended by BLE disconnect rather than user.
   */
  endSession: (wasInterrupted?: boolean) => Promise<void>;
  /** Delete all saved history from state and AsyncStorage. */
  clearHistory: () => Promise<void>;
}

// ── Helpers ─────────────────────────────────────────────────────

/** Generate a simple unique ID (no external dependency needed). */
const generateId = (): string =>
  `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Persist the full history array to AsyncStorage. */
const persistHistory = async (history: RecordedSession[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (err) {
    console.error('[SessionStore] Failed to persist history:', err);
  }
};

// ── Store ───────────────────────────────────────────────────────

export const useSessionStore = create<SessionState>((set, get) => ({
  isRecording: false,
  liveBuffer: null,
  history: [],
  isHydrating: true,

  // ── hydrate ─────────────────────────────────────────────────
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: RecordedSession[] = JSON.parse(raw);
        set({ history: parsed, isHydrating: false });
      } else {
        set({ isHydrating: false });
      }
    } catch (err) {
      console.error('[SessionStore] Hydration failed:', err);
      set({ isHydrating: false });
    }
  },

  // ── startSession ────────────────────────────────────────────
  startSession: () => {
    set({
      isRecording: true,
      liveBuffer: {
        startTime: new Date().toISOString(),
        pressureSamples: [],
        tremorSamples: [],
      },
    });
  },

  // ── pushSample ──────────────────────────────────────────────
  pushSample: (pressure: number, tremor: number) => {
    const { liveBuffer, isRecording } = get();
    if (!isRecording || !liveBuffer) return;

    // Mutate-in-place for performance (high-frequency BLE data).
    // We still call set() with a shallow copy of the buffer object
    // so Zustand subscribers see the update.
    liveBuffer.pressureSamples.push(pressure);
    liveBuffer.tremorSamples.push(tremor);
    set({ liveBuffer: { ...liveBuffer } });
  },

  // ── endSession ──────────────────────────────────────────────
  endSession: async (wasInterrupted = false) => {
    const { liveBuffer, history } = get();
    if (!liveBuffer) return;

    // Stop recording immediately so no more samples are accepted.
    set({ isRecording: false });

    // ── Aggregate metrics from the raw sample arrays ──────────
    const { pressureSamples, tremorSamples, startTime } = liveBuffer;
    const endTime = Date.now();
    const startMs = new Date(startTime).getTime();
    const durationMinutes = Math.max(
      (endTime - startMs) / 60_000,
      0.01, // guard against zero-length sessions
    );

    const avgGripPressure =
      pressureSamples.length > 0
        ? pressureSamples.reduce((sum, v) => sum + v, 0) / pressureSamples.length
        : 0;

    const maxTremorIndex =
      tremorSamples.length > 0
        ? Math.max(...tremorSamples)
        : 0;

    // ── Build the persisted session object ─────────────────────
    const newSession: RecordedSession = {
      id: generateId(),
      date: startTime,
      durationMinutes: parseFloat(durationMinutes.toFixed(2)),
      avgGripPressure: parseFloat(avgGripPressure.toFixed(1)),
      maxTremorIndex: parseFloat(maxTremorIndex.toFixed(1)),
      status: wasInterrupted ? 'Interrupted' : 'Complete',
    };

    // Prepend newest session and persist.
    const updatedHistory = [newSession, ...history];
    set({ history: updatedHistory, liveBuffer: null });
    await persistHistory(updatedHistory);
  },

  // ── clearHistory ────────────────────────────────────────────
  clearHistory: async () => {
    set({ history: [] });
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error('[SessionStore] Failed to clear history:', err);
    }
  },
}));
