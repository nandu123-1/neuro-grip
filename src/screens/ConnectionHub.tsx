import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBleStore } from '../store/useBleStore';
import { Colors, Typography, Spacing, Radius, Shadows } from '../theme';
import StatusBadge from '../components/StatusBadge';
import GlassCard from '../components/GlassCard';
import GradientButton from '../components/GradientButton';
import AnimatedRing from '../components/AnimatedRing';

const { width } = Dimensions.get('window');

export default function ConnectionHub() {
  const { status, pressure, tremor, connectAndStartListening, disconnect } = useBleStore();
  const insets = useSafeAreaInsets();

  // Central icon animation
  const iconScale = useRef(new Animated.Value(1)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (status === 'Connected') {
      Animated.spring(iconScale, { toValue: 1.15, useNativeDriver: true, tension: 60, friction: 6 }).start();
    } else {
      Animated.spring(iconScale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 6 }).start();
    }
  }, [status]);

  useEffect(() => {
    if (status === 'Scanning' || status === 'Connecting') {
      const spin = Animated.loop(
        Animated.timing(iconRotate, { toValue: 1, duration: 3000, useNativeDriver: true })
      );
      spin.start();
      return () => spin.stop();
    } else {
      iconRotate.setValue(0);
    }
  }, [status]);

  const getStatusColor = () => {
    switch (status) {
      case 'Connected': return Colors.connected;
      case 'Connecting': return Colors.connecting;
      case 'Scanning': return Colors.scanning;
      default: return Colors.disconnected;
    }
  };

  const getIcon = () => {
    switch (status) {
      case 'Connected': return '✅';
      case 'Connecting': return '🔗';
      case 'Scanning': return '📡';
      default: return '🖊️';
    }
  };

  const spinInterpolation = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const isScanning = status === 'Scanning' || status === 'Connecting';
  const isConnected = status === 'Connected';

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.lg }]}>
      {/* Header */}
      <Text style={styles.title}>Smart Pen Hub</Text>
      <Text style={styles.subtitle}>Bluetooth Connection Manager</Text>

      {/* Central ring + icon area */}
      <View style={styles.centerArea}>
        <AnimatedRing active={isScanning} color={getStatusColor()} size={180} />

        <Animated.View
          style={[
            styles.iconCircle,
            {
              borderColor: getStatusColor(),
              transform: [
                { scale: iconScale },
                { rotate: isScanning ? spinInterpolation : '0deg' },
              ],
            },
            isConnected && Shadows.glow(Colors.connected),
          ]}
        >
          <Text style={styles.iconText}>{getIcon()}</Text>
        </Animated.View>
      </View>

      {/* Status badge */}
      <View style={styles.badgeRow}>
        <StatusBadge status={status} color={getStatusColor()} />
      </View>

      {/* Live data cards (visible when connected) */}
      {isConnected && (
        <View style={styles.dataRow}>
          <GlassCard style={styles.dataCard} accentColor={Colors.accent}>
            <Text style={styles.dataLabel}>Pressure</Text>
            <Text style={styles.dataValue}>{pressure}</Text>
          </GlassCard>
          <GlassCard style={styles.dataCard} accentColor={Colors.info}>
            <Text style={styles.dataLabel}>Tremor</Text>
            <Text style={styles.dataValue}>{tremor}</Text>
          </GlassCard>
        </View>
      )}

      {/* Action button */}
      <View style={styles.buttonArea}>
        {status === 'Disconnected' ? (
          <GradientButton
            title="Scan & Connect"
            icon="📡"
            onPress={connectAndStartListening}
            variant="accent"
          />
        ) : status === 'Connected' ? (
          <GradientButton
            title="Disconnect"
            icon="⛔"
            onPress={disconnect}
            variant="danger"
          />
        ) : (
          <View style={styles.scanningLabel}>
            <Text style={styles.scanningText}>
              {status === 'Scanning' ? 'Searching for SmartPen…' : 'Establishing connection…'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  title: {
    ...Typography.hero,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  centerArea: {
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.xl,
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.surface,
    borderWidth: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 48,
  },
  badgeRow: {
    marginBottom: Spacing.xl,
  },
  dataRow: {
    flexDirection: 'row',
    width: '100%',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  dataCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  dataLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dataValue: {
    ...Typography.heading,
    color: Colors.textPrimary,
  },
  buttonArea: {
    marginTop: 'auto',
    marginBottom: Spacing.xxxl,
    alignItems: 'center',
  },
  scanningLabel: {
    paddingVertical: Spacing.lg,
  },
  scanningText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
});