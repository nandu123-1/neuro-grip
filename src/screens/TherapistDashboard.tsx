import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import { useBleStore } from '../store/useBleStore';
import { useSessionRecorder } from '../store/useSessionRecorder';
import { Colors, Typography, Spacing, Radius, Shadows } from '../theme';
import StatusBadge from '../components/StatusBadge';
import GlassCard from '../components/GlassCard';
import MetricCard from '../components/MetricCard';
import GradientButton from '../components/GradientButton';

const screenWidth = Dimensions.get('window').width;

export default function TherapistDashboard() {
  const { pressure, tremor, interventions, status, resetInterventions } = useBleStore();
  const { isRecording, startSession, stopSession, loadHistory } = useSessionRecorder();
  const insets = useSafeAreaInsets();

  // Load session history from AsyncStorage on mount.
  useEffect(() => { loadHistory(); }, []);

  // Maintain local history arrays for charting (up to 20 data points)
  const [pressureHistory, setPressureHistory] = useState<number[]>(Array(20).fill(0));
  const [tremorHistory, setTremorHistory] = useState<number[]>(Array(20).fill(0));

  // Session timer
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status === 'Connected') {
      setPressureHistory((prev) => [...prev.slice(1), pressure]);
      setTremorHistory((prev) => [...prev.slice(1), tremor]);
    }
  }, [pressure, tremor, status]);

  // Session timer management
  useEffect(() => {
    if (status === 'Connected') {
      timerRef.current = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setSessionSeconds(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getStatusColor = () => {
    switch (status) {
      case 'Connected': return Colors.connected;
      case 'Connecting': return Colors.connecting;
      case 'Scanning': return Colors.scanning;
      default: return Colors.disconnected;
    }
  };

  const darkChartConfig = {
    backgroundColor: 'transparent',
    backgroundGradientFrom: Colors.surface,
    backgroundGradientTo: Colors.surfaceLight,
    decimalCount: 0,
    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.6})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity * 0.4})`,
    propsForDots: { r: '0' },
    propsForBackgroundLines: {
      strokeDasharray: '4 6',
      stroke: 'rgba(255,255,255,0.06)',
    },
    fillShadowGradientFrom: '#00000000',
    fillShadowGradientTo: '#00000000',
    strokeWidth: 2.5,
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Therapist Dashboard</Text>
          <Text style={styles.subtitle}>Session Analytics</Text>
        </View>
        <StatusBadge status={status} color={getStatusColor()} />
      </View>

      {/* Session info card */}
      <GlassCard style={styles.sessionCard}>
        <View style={styles.sessionRow}>
          <View style={styles.sessionItem}>
            <Text style={styles.sessionIcon}>⏱️</Text>
            <Text style={styles.sessionValue}>{formatTime(sessionSeconds)}</Text>
            <Text style={styles.sessionLabel}>Duration</Text>
          </View>
          <View style={styles.sessionDivider} />
          <View style={styles.sessionItem}>
            <Text style={styles.sessionIcon}>⚡</Text>
            <Text style={styles.sessionValue}>{interventions}</Text>
            <Text style={styles.sessionLabel}>Interventions</Text>
          </View>
          <View style={styles.sessionDivider} />
          <View style={styles.sessionItem}>
            <Text style={styles.sessionIcon}>{status === 'Connected' ? '🟢' : '🔴'}</Text>
            <Text style={styles.sessionValue}>{status === 'Connected' ? 'Live' : 'Off'}</Text>
            <Text style={styles.sessionLabel}>Feed</Text>
          </View>
        </View>
      </GlassCard>

      {/* Metric cards */}
      <View style={styles.metricsRow}>
        <MetricCard
          icon="✊"
          label="Pressure"
          value={pressure}
          accentColor={pressure > 3000 ? Colors.warning : Colors.accent}
          subtitle={pressure > 3000 ? 'HIGH' : 'Normal'}
        />
        <MetricCard
          icon="〰️"
          label="Tremor"
          value={tremor}
          accentColor={tremor > 16000 ? Colors.error : Colors.info}
          subtitle={tremor > 16000 ? 'HIGH' : 'Normal'}
        />
        <MetricCard
          icon="🔔"
          label="Alerts"
          value={interventions}
          accentColor={Colors.warning}
        />
      </View>

      {/* Pressure chart */}
      <View style={styles.chartSection}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Grip Pressure</Text>
          <Text style={styles.chartRange}>0 — 4000</Text>
        </View>
        <View style={styles.chartWrapper}>
          <LineChart
            data={{ labels: [], datasets: [{ data: pressureHistory }] }}
            width={screenWidth - 48}
            height={180}
            chartConfig={{
              ...darkChartConfig,
              color: (o = 1) => `rgba(255, 99, 132, ${o})`,
            }}
            bezier
            style={styles.chart}
            withDots={false}
            withHorizontalLabels={false}
            withVerticalLabels={false}
            withInnerLines={false}
            withOuterLines={false}
          />
        </View>
      </View>

      {/* Tremor chart */}
      <View style={styles.chartSection}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Tremor Intensity</Text>
          <Text style={styles.chartRange}>0 — 20000</Text>
        </View>
        <View style={styles.chartWrapper}>
          <LineChart
            data={{ labels: [], datasets: [{ data: tremorHistory }] }}
            width={screenWidth - 48}
            height={180}
            chartConfig={{
              ...darkChartConfig,
              color: (o = 1) => `rgba(100, 181, 246, ${o})`,
            }}
            bezier
            style={styles.chart}
            withDots={false}
            withHorizontalLabels={false}
            withVerticalLabels={false}
            withInnerLines={false}
            withOuterLines={false}
          />
        </View>
      </View>

      {/* Recording + Reset actions */}
      <View style={styles.actionsRow}>
        {status === 'Connected' && !isRecording && (
          <GradientButton
            title="Start Session"
            icon="🔴"
            onPress={startSession}
            variant="accent"
          />
        )}
        {isRecording && (
          <GradientButton
            title="End Session"
            icon="⏹️"
            onPress={() => stopSession()}
            variant="danger"
          />
        )}
      </View>
      {isRecording && (
        <View style={styles.recordingIndicator}>
          <Text style={styles.recordingDot}>●</Text>
          <Text style={styles.recordingLabel}>RECORDING</Text>
        </View>
      )}
      <View style={styles.actionsRow}>
        <GradientButton title="Reset Count" icon="🔄" onPress={resetInterventions} variant="cool" />
      </View>

      <View style={{ height: Spacing.xxl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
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

  // Session card
  sessionCard: {
    marginBottom: Spacing.lg,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  sessionItem: {
    alignItems: 'center',
    flex: 1,
  },
  sessionIcon: {
    fontSize: 22,
    marginBottom: Spacing.xs,
  },
  sessionValue: {
    ...Typography.heading,
    color: Colors.textPrimary,
  },
  sessionLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  sessionDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.glassBorder,
  },

  // Metrics
  metricsRow: {
    flexDirection: 'row',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },

  // Charts
  chartSection: {
    marginBottom: Spacing.xl,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.sm,
  },
  chartTitle: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  chartRange: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  chartWrapper: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadows.subtle,
  },
  chart: {
    borderRadius: Radius.lg,
    paddingRight: 0,
  },

  // Actions
  actionsRow: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  recordingDot: {
    color: Colors.error,
    fontSize: 12,
    marginRight: Spacing.xs,
  },
  recordingLabel: {
    ...Typography.small,
    color: Colors.error,
    fontWeight: '700',
    letterSpacing: 2,
  },
});