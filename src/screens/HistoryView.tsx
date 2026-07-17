/**
 * HistoryView — Therapy Session History
 *
 * Displays recorded therapy sessions from two sources:
 *   1. Real sessions persisted in AsyncStorage (via useSessionStore).
 *   2. Demo/mock data (MOCK_HISTORY) for development & therapist preview.
 *
 * Uses the project's existing design system (Colors, Typography, etc.)
 * and shared components (GlassCard) for visual consistency.
 */

import React, { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius, Shadows } from '../theme';
import GlassCard from '../components/GlassCard';
import { useSessionRecorder, RecordedSession } from '../store/useSessionRecorder';

// ── Types ───────────────────────────────────────────────────────

/** Represents a single completed therapy session (for demo/mock data). */
export interface TherapySession {
  id: string;
  date: string;
  durationMinutes: number;
  avgGripPressure: number;
  maxTremorIndex: number;
  incidentsTriggered: number;
  status: 'Improving' | 'Stagnant' | 'Regressing';
  therapistNote: string;
}

/**
 * Union display type: both real RecordedSessions and demo TherapySessions
 * get normalized into this shape for the FlatList renderer.
 */
interface DisplaySession {
  id: string;
  date: string;
  durationMinutes: number;
  avgGripPressure: number;
  maxTremorIndex: number;
  /** Only present on demo data. */
  incidentsTriggered?: number;
  /** Session completion status — adapts to both data sources. */
  statusLabel: string;
  statusColor: string;
  statusIcon: string;
  /** Optional clinical note (demo data only). */
  note?: string;
  /** Whether this row came from real BLE recordings. */
  isRecorded: boolean;
}

// ── Mock Data (15 sessions, oldest → newest) ────────────────────
// Recovery narrative: patient progresses from severe to near-healthy.

const today = new Date('2026-07-17');
const daysAgo = (n: number): string => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString();
};

export const MOCK_HISTORY: TherapySession[] = [
  {
    id: 'ses-001', date: daysAgo(30), durationMinutes: 12, avgGripPressure: 842,
    maxTremorIndex: 238.4, incidentsTriggered: 18, status: 'Regressing',
    therapistNote: 'Initial assessment session. Patient unable to maintain grip below death-grip threshold for more than 30 s. Severe resting tremor observed.',
  },
  {
    id: 'ses-002', date: daysAgo(28), durationMinutes: 15, avgGripPressure: 830,
    maxTremorIndex: 224.1, incidentsTriggered: 16, status: 'Regressing',
    therapistNote: 'Patient reported frustration and hand fatigue after 10 min. Prescribed wrist stretching exercises pre-session.',
  },
  {
    id: 'ses-003', date: daysAgo(26), durationMinutes: 18, avgGripPressure: 810,
    maxTremorIndex: 210.7, incidentsTriggered: 15, status: 'Stagnant',
    therapistNote: 'Slight reduction in peak tremor after warm-up stretches. Grip still defaults to excessive force during writing tasks.',
  },
  {
    id: 'ses-004', date: daysAgo(24), durationMinutes: 20, avgGripPressure: 795,
    maxTremorIndex: 198.3, incidentsTriggered: 13, status: 'Stagnant',
    therapistNote: 'Patient tolerated longer session. Biofeedback alerts seemed to help with grip self-correction in the last 5 min.',
  },
  {
    id: 'ses-005', date: daysAgo(22), durationMinutes: 22, avgGripPressure: 775,
    maxTremorIndex: 185.6, incidentsTriggered: 12, status: 'Improving',
    therapistNote: 'First session under 800 avg pressure. Patient demonstrated conscious grip release after buzzer events.',
  },
  {
    id: 'ses-006', date: daysAgo(20), durationMinutes: 25, avgGripPressure: 755,
    maxTremorIndex: 172.9, incidentsTriggered: 10, status: 'Improving',
    therapistNote: 'Grip pressure trending downward. Tremor still spikes during fine curve-drawing tasks. Medication dosage maintained.',
  },
  {
    id: 'ses-007', date: daysAgo(18), durationMinutes: 25, avgGripPressure: 742,
    maxTremorIndex: 162.4, incidentsTriggered: 9, status: 'Improving',
    therapistNote: 'Notable improvement — first session with pressure consistently below death-grip line. Tremor persists above 150 threshold.',
  },
  {
    id: 'ses-008', date: daysAgo(16), durationMinutes: 28, avgGripPressure: 720,
    maxTremorIndex: 155.0, incidentsTriggered: 8, status: 'Improving',
    therapistNote: 'Patient exhibited high fatigue in the last 5 minutes but maintained good form. Discussing reduced Levodopa dosage next visit.',
  },
  {
    id: 'ses-009', date: daysAgo(14), durationMinutes: 30, avgGripPressure: 698,
    maxTremorIndex: 148.2, incidentsTriggered: 7, status: 'Improving',
    therapistNote: 'Tremor index dropped below 150 for the first time — major milestone. Grip now comfortably in healthy range.',
  },
  {
    id: 'ses-010', date: daysAgo(12), durationMinutes: 30, avgGripPressure: 680,
    maxTremorIndex: 138.5, incidentsTriggered: 6, status: 'Improving',
    therapistNote: 'Sustained improvement. Patient practicing daily at home with the pen. Reduced Levodopa by 25 mg.',
  },
  {
    id: 'ses-011', date: daysAgo(10), durationMinutes: 35, avgGripPressure: 655,
    maxTremorIndex: 125.3, incidentsTriggered: 4, status: 'Improving',
    therapistNote: 'Excellent grip control today. Only 4 buzzer events — all during signature practice. Adjusting biofeedback thresholds.',
  },
  {
    id: 'ses-012', date: daysAgo(8), durationMinutes: 35, avgGripPressure: 635,
    maxTremorIndex: 112.8, incidentsTriggered: 3, status: 'Improving',
    therapistNote: 'Patient reports less hand cramping at home. Tremor well-controlled during straight-line tasks; minor spikes on spirals.',
  },
  {
    id: 'ses-013', date: daysAgo(5), durationMinutes: 40, avgGripPressure: 610,
    maxTremorIndex: 98.4, incidentsTriggered: 2, status: 'Improving',
    therapistNote: 'Best session to date. Patient completed full 40 min with minimal incidents. Considering further medication reduction.',
  },
  {
    id: 'ses-014', date: daysAgo(3), durationMinutes: 42, avgGripPressure: 585,
    maxTremorIndex: 88.1, incidentsTriggered: 2, status: 'Improving',
    therapistNote: 'Tremor nearly at resting-healthy threshold. Grip relaxed and consistent. Excellent session — patient very motivated.',
  },
  {
    id: 'ses-015', date: daysAgo(1), durationMinutes: 45, avgGripPressure: 560,
    maxTremorIndex: 76.2, incidentsTriggered: 1, status: 'Improving',
    therapistNote: 'Exceptional progress. Recommending transition to maintenance phase and bi-weekly check-ins. Medication stable.',
  },
];

// ── Helpers ─────────────────────────────────────────────────────

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDuration = (mins: number): string => {
  if (mins < 1) return `${Math.round(mins * 60)}s`;
  return `${Math.round(mins)} min`;
};

/** Convert a TherapySession (demo) into the unified DisplaySession. */
const fromDemo = (s: TherapySession): DisplaySession => {
  const colorMap = { Improving: Colors.success, Stagnant: Colors.warning, Regressing: Colors.error };
  const iconMap  = { Improving: '↗', Stagnant: '→', Regressing: '↘' };
  return {
    id: s.id,
    date: s.date,
    durationMinutes: s.durationMinutes,
    avgGripPressure: s.avgGripPressure,
    maxTremorIndex: s.maxTremorIndex,
    incidentsTriggered: s.incidentsTriggered,
    statusLabel: s.status,
    statusColor: colorMap[s.status],
    statusIcon: iconMap[s.status],
    note: s.therapistNote,
    isRecorded: false,
  };
};

/** Convert a RecordedSession (real BLE recording) into the unified DisplaySession. */
const fromRecorded = (s: RecordedSession): DisplaySession => ({
  id: s.id,
  date: s.date,
  durationMinutes: s.durationMinutes,
  avgGripPressure: s.avgGripPressure,
  maxTremorIndex: s.maxTremorIndex,
  statusLabel: 'Recorded',
  statusColor: Colors.accent,
  statusIcon: '✓',
  isRecorded: true,
});

// ── Component ───────────────────────────────────────────────────

type ViewMode = 'all' | 'recorded' | 'demo';

export default function HistoryView() {
  const insets = useSafeAreaInsets();
  const { history, loadHistory, isLoading, clearHistory } = useSessionRecorder();
  const [viewMode, setViewMode] = useState<ViewMode>('all');

  // Load from AsyncStorage on mount.
  useEffect(() => { loadHistory(); }, []);

  // ── Combine & sort sessions ─────────────────────────────────
  const sessions = useMemo(() => {
    const recorded = history.map(fromRecorded);
    const demo = MOCK_HISTORY.map(fromDemo);

    let combined: DisplaySession[];
    switch (viewMode) {
      case 'recorded':
        combined = recorded;
        break;
      case 'demo':
        combined = demo;
        break;
      default:
        combined = [...recorded, ...demo];
    }

    return combined.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [history, viewMode]);

  // ── Summary calculations ────────────────────────────────────
  const summary = useMemo(() => {
    if (sessions.length === 0) {
      return {
        earlyTremor: 0, recentTremor: 0, tremorChange: 0,
        earlyPressure: 0, recentPressure: 0, pressureChange: 0,
        totalSessions: 0, recordedCount: history.length,
      };
    }

    // Sort chronologically for first/last comparison.
    const sorted = [...sessions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    const first3 = sorted.slice(0, Math.min(3, sorted.length));
    const last3  = sorted.slice(-Math.min(3, sorted.length));

    const avg = (arr: DisplaySession[], key: 'maxTremorIndex' | 'avgGripPressure') =>
      arr.reduce((sum, s) => sum + s[key], 0) / arr.length;

    const earlyTremor    = avg(first3, 'maxTremorIndex');
    const recentTremor   = avg(last3, 'maxTremorIndex');
    const earlyPressure  = avg(first3, 'avgGripPressure');
    const recentPressure = avg(last3, 'avgGripPressure');

    const tremorChange   = earlyTremor > 0 ? ((earlyTremor - recentTremor) / earlyTremor) * 100 : 0;
    const pressureChange = earlyPressure > 0 ? ((earlyPressure - recentPressure) / earlyPressure) * 100 : 0;

    return {
      earlyTremor, recentTremor, tremorChange,
      earlyPressure, recentPressure, pressureChange,
      totalSessions: sessions.length,
      recordedCount: history.length,
    };
  }, [sessions, history.length]);

  // ── Entry animation ─────────────────────────────────────────
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerSlide   = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(headerSlide,   { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Clear history handler ───────────────────────────────────
  const handleClearHistory = useCallback(() => {
    Alert.alert(
      'Clear Recorded Sessions?',
      'This will permanently delete all BLE-recorded sessions. Demo data will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete All', style: 'destructive', onPress: () => clearHistory() },
      ],
    );
  }, [clearHistory]);

  // ── Renderers ───────────────────────────────────────────────

  const renderSummaryHeader = () => (
    <Animated.View
      style={[
        styles.summaryContainer,
        { opacity: headerOpacity, transform: [{ translateY: headerSlide }] },
      ]}
    >
      {/* Screen title */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Session History</Text>
          <Text style={styles.subtitle}>Patient Recovery Timeline</Text>
        </View>
        <View style={styles.sessionCountBadge}>
          <Text style={styles.sessionCountText}>{summary.totalSessions}</Text>
          <Text style={styles.sessionCountLabel}>sessions</Text>
        </View>
      </View>

      {/* View mode segmented control */}
      <View style={styles.segmentedControl}>
        {(['all', 'recorded', 'demo'] as ViewMode[]).map((mode) => {
          const labels = { all: 'All', recorded: `Recorded (${summary.recordedCount})`, demo: 'Demo' };
          const isActive = viewMode === mode;
          return (
            <TouchableOpacity
              key={mode}
              style={[styles.segmentButton, isActive && styles.segmentButtonActive]}
              onPress={() => setViewMode(mode)}
              activeOpacity={0.7}
            >
              <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
                {labels[mode]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Progress overview card (only when we have enough data) */}
      {sessions.length >= 3 && (
        <GlassCard style={styles.progressCard} accentColor={Colors.accent}>
          <Text style={styles.progressTitle}>Recovery Progress</Text>
          <Text style={styles.progressCaption}>
            Comparing first 3 vs. last 3 sessions
          </Text>

          {/* Tremor comparison */}
          <View style={styles.compareRow}>
            <View style={styles.compareItem}>
              <Text style={styles.compareLabel}>Early Avg Tremor</Text>
              <Text style={[styles.compareValue, { color: Colors.error }]}>
                {summary.earlyTremor.toFixed(1)}°/s
              </Text>
            </View>
            <View style={styles.compareArrow}>
              <Text style={styles.compareArrowText}>→</Text>
            </View>
            <View style={styles.compareItem}>
              <Text style={styles.compareLabel}>Recent Avg Tremor</Text>
              <Text style={[styles.compareValue, { color: Colors.success }]}>
                {summary.recentTremor.toFixed(1)}°/s
              </Text>
            </View>
          </View>
          <View style={styles.improvementRow}>
            <View style={styles.improvementBarTrack}>
              <View
                style={[
                  styles.improvementBarFill,
                  {
                    width: `${Math.min(Math.max(summary.tremorChange, 0), 100)}%`,
                    backgroundColor: Colors.accent,
                  },
                ]}
              />
            </View>
            <Text style={styles.improvementText}>
              {summary.tremorChange >= 0 ? '↓' : '↑'} {Math.abs(summary.tremorChange).toFixed(1)}%
            </Text>
          </View>

          {/* Pressure comparison */}
          <View style={[styles.compareRow, { marginTop: Spacing.lg }]}>
            <View style={styles.compareItem}>
              <Text style={styles.compareLabel}>Early Avg Pressure</Text>
              <Text style={[styles.compareValue, { color: Colors.warning }]}>
                {summary.earlyPressure.toFixed(0)}
              </Text>
            </View>
            <View style={styles.compareArrow}>
              <Text style={styles.compareArrowText}>→</Text>
            </View>
            <View style={styles.compareItem}>
              <Text style={styles.compareLabel}>Recent Avg Pressure</Text>
              <Text style={[styles.compareValue, { color: Colors.success }]}>
                {summary.recentPressure.toFixed(0)}
              </Text>
            </View>
          </View>
          <View style={styles.improvementRow}>
            <View style={styles.improvementBarTrack}>
              <View
                style={[
                  styles.improvementBarFill,
                  {
                    width: `${Math.min(Math.max(summary.pressureChange, 0), 100)}%`,
                    backgroundColor: Colors.info,
                  },
                ]}
              />
            </View>
            <Text style={[styles.improvementText, { color: Colors.info }]}>
              {summary.pressureChange >= 0 ? '↓' : '↑'} {Math.abs(summary.pressureChange).toFixed(1)}%
            </Text>
          </View>
        </GlassCard>
      )}

      {/* Quick stats row */}
      <View style={styles.quickStatsRow}>
        <View style={styles.quickStat}>
          <Text style={styles.quickStatValue}>{summary.recordedCount}</Text>
          <Text style={styles.quickStatLabel}>Recorded</Text>
        </View>
        <View style={styles.quickStatDivider} />
        <View style={styles.quickStat}>
          <Text style={[styles.quickStatValue, { color: Colors.accent }]}>
            {summary.tremorChange >= 0 ? '✓' : '✗'}
          </Text>
          <Text style={styles.quickStatLabel}>Tremor Trend</Text>
        </View>
        <View style={styles.quickStatDivider} />
        <View style={styles.quickStat}>
          <Text style={[styles.quickStatValue, { color: Colors.info }]}>
            {summary.pressureChange >= 0 ? '✓' : '✗'}
          </Text>
          <Text style={styles.quickStatLabel}>Pressure Trend</Text>
        </View>
      </View>

      {/* Clear recorded sessions (only when there are real recordings) */}
      {history.length > 0 && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClearHistory}
          activeOpacity={0.7}
        >
          <Text style={styles.clearButtonText}>Clear Recorded History</Text>
        </TouchableOpacity>
      )}

      {/* Section label */}
      <View style={styles.sectionLabelRow}>
        <Text style={styles.sectionLabel}>All Sessions</Text>
        <Text style={styles.sectionLabelSub}>newest first</Text>
      </View>
    </Animated.View>
  );

  const renderSessionCard = ({ item }: { item: DisplaySession }) => {
    const tremorColor   = item.maxTremorIndex > 150 ? Colors.error : Colors.success;
    const pressureColor = item.avgGripPressure < 700 ? Colors.success : Colors.warning;
    const isDangerGrip  = item.avgGripPressure > 750;

    return (
      <GlassCard style={styles.sessionCard} accentColor={item.statusColor}>
        {/* Card header */}
        <View style={styles.cardHeader}>
          <View>
            <View style={styles.cardDateRow}>
              <Text style={styles.cardDate}>{formatDate(item.date)}</Text>
              {item.isRecorded && (
                <View style={styles.recordedBadge}>
                  <Text style={styles.recordedBadgeText}>LIVE</Text>
                </View>
              )}
            </View>
            <Text style={styles.cardDuration}>
              {formatDuration(item.durationMinutes)} session
            </Text>
          </View>
          <View
            style={[styles.statusBadge, { backgroundColor: item.statusColor + '1A' }]}
          >
            <Text style={[styles.statusIcon, { color: item.statusColor }]}>
              {item.statusIcon}
            </Text>
            <Text style={[styles.statusText, { color: item.statusColor }]}>
              {item.statusLabel}
            </Text>
          </View>
        </View>

        {/* Metrics grid */}
        <View style={styles.metricsGrid}>
          {/* Tremor */}
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Peak Tremor</Text>
            <Text style={[styles.metricValue, { color: tremorColor }]}>
              {item.maxTremorIndex.toFixed(1)}
            </Text>
            <Text style={[styles.metricUnit, { color: tremorColor }]}>°/sec</Text>
            {item.maxTremorIndex > 150 && (
              <View style={styles.warningTag}>
                <Text style={styles.warningTagText}>SEVERE</Text>
              </View>
            )}
          </View>

          {/* Grip Pressure */}
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Avg Pressure</Text>
            <Text style={[styles.metricValue, { color: pressureColor }]}>
              {item.avgGripPressure.toFixed(0)}
            </Text>
            <Text style={[styles.metricUnit, { color: pressureColor }]}>FSR</Text>
            {isDangerGrip && (
              <View style={[styles.warningTag, { backgroundColor: Colors.error + '20' }]}>
                <Text style={[styles.warningTagText, { color: Colors.error }]}>
                  DEATH GRIP
                </Text>
              </View>
            )}
          </View>

          {/* Incidents / Duration */}
          <View style={styles.metricBox}>
            {item.incidentsTriggered !== undefined ? (
              <>
                <Text style={styles.metricLabel}>Alerts</Text>
                <Text
                  style={[
                    styles.metricValue,
                    {
                      color:
                        item.incidentsTriggered > 10
                          ? Colors.error
                          : item.incidentsTriggered > 5
                            ? Colors.warning
                            : Colors.accent,
                    },
                  ]}
                >
                  {item.incidentsTriggered}
                </Text>
                <Text style={styles.metricUnit}>buzzer</Text>
              </>
            ) : (
              <>
                <Text style={styles.metricLabel}>Duration</Text>
                <Text style={[styles.metricValue, { color: Colors.accent }]}>
                  {formatDuration(item.durationMinutes)}
                </Text>
                <Text style={styles.metricUnit}>total</Text>
              </>
            )}
          </View>
        </View>

        {/* Therapist note (demo data only) */}
        {item.note && (
          <View style={styles.noteContainer}>
            <Text style={styles.noteIcon}>📋</Text>
            <Text style={styles.noteText}>{item.note}</Text>
          </View>
        )}
      </GlassCard>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📝</Text>
      <Text style={styles.emptyTitle}>No Sessions Yet</Text>
      <Text style={styles.emptySubtitle}>
        {viewMode === 'recorded'
          ? 'Connect the Smart Pen and tap "Start Session" on the Stats tab to begin recording.'
          : 'No session data to display.'}
      </Text>
    </View>
  );

  // ── Main render ─────────────────────────────────────────────

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { paddingTop: insets.top }]}>
        <Text style={styles.loadingText}>Loading sessions…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        renderItem={renderSessionCard}
        ListHeaderComponent={renderSummaryHeader}
        ListEmptyComponent={renderEmptyState}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
      />
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Layout
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textMuted,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.heading,
    color: Colors.textPrimary,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  sessionCountBadge: {
    alignItems: 'center',
    backgroundColor: Colors.glassBg,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  sessionCountText: {
    ...Typography.heading,
    color: Colors.accent,
  },
  sessionCountLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },

  // Segmented control (view mode filter)
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: Colors.glassBg,
    borderRadius: Radius.md,
    padding: 3,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  segmentButtonActive: {
    backgroundColor: Colors.surfaceLight,
  },
  segmentText: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  segmentTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },

  // Summary / progress card
  summaryContainer: {},
  progressCard: {
    marginBottom: Spacing.lg,
  },
  progressTitle: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  progressCaption: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.lg,
  },

  // Compare rows
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compareItem: {
    flex: 1,
    alignItems: 'center',
  },
  compareLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  compareValue: {
    ...Typography.heading,
  },
  compareArrow: {
    paddingHorizontal: Spacing.sm,
  },
  compareArrowText: {
    ...Typography.heading,
    color: Colors.textMuted,
  },

  // Improvement bar
  improvementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  improvementBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.glassBg,
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: Spacing.md,
  },
  improvementBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  improvementText: {
    ...Typography.caption,
    color: Colors.accent,
    fontWeight: '700',
    minWidth: 60,
    textAlign: 'right',
  },

  // Quick stats
  quickStatsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.glassBg,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.subtle,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatValue: {
    ...Typography.heading,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  quickStatLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },
  quickStatDivider: {
    width: 1,
    height: 36,
    backgroundColor: Colors.glassBorder,
  },

  // Clear button
  clearButton: {
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.error + '40',
  },
  clearButtonText: {
    ...Typography.small,
    color: Colors.error,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // Section label
  sectionLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  sectionLabelSub: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
  },

  // Session cards
  sessionCard: {
    marginBottom: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
  },
  cardDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardDate: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  recordedBadge: {
    marginLeft: Spacing.sm,
    backgroundColor: Colors.error + '20',
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 1,
  },
  recordedBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.error,
    letterSpacing: 1,
  },
  cardDuration: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  statusIcon: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: Spacing.xs,
  },
  statusText: {
    ...Typography.small,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  // Metrics grid (3 columns)
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  metricLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: Spacing.xs,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricUnit: {
    ...Typography.small,
    color: Colors.textMuted,
    marginTop: 2,
  },
  warningTag: {
    marginTop: Spacing.xs,
    backgroundColor: Colors.warning + '20',
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  warningTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.warning,
    letterSpacing: 1,
  },

  // Therapist note
  noteContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  noteIcon: {
    fontSize: 14,
    marginRight: Spacing.sm,
    marginTop: 1,
  },
  noteText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    ...Typography.heading,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
});
