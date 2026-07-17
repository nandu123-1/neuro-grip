import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBleStore } from '../store/useBleStore';
import { Colors, Typography, Spacing, Radius, Shadows } from '../theme';

const { width, height } = Dimensions.get('window');

// ── State configs ───────────────────────────────────────────────
interface StateConfig {
  emoji: string;
  message: string;
  submessage: string;
  bgColors: readonly [string, string];
  accentColor: string;
}

const STATE_CONFIGS: Record<string, StateConfig> = {
  disconnected: {
    emoji: '🔌',
    message: 'Connect Your Pen',
    submessage: 'Go to the Hub tab to pair your Smart Pen',
    bgColors: ['#1a1a2e', '#16213e'],
    accentColor: Colors.textMuted,
  },
  good: {
    emoji: '🌟',
    message: 'Amazing Work!',
    submessage: 'Your writing is super smooth — keep going!',
    bgColors: ['#0d2818', '#1a4731'],
    accentColor: Colors.success,
  },
  pressure: {
    emoji: '🎈',
    message: 'Gentle Hands!',
    submessage: 'Try to relax your grip a little bit',
    bgColors: ['#2d1810', '#4a2c1a'],
    accentColor: Colors.warning,
  },
  tremor: {
    emoji: '🌬️',
    message: 'Deep Breath...',
    submessage: 'Breathe in... breathe out... nice and slow',
    bgColors: ['#0d1b2a', '#1b2d4f'],
    accentColor: Colors.info,
  },
};

// ── Component ───────────────────────────────────────────────────
export default function ChildView() {
  const { pressure, tremor, status } = useBleStore();
  const insets = useSafeAreaInsets();

  // Determine state
  let stateKey = 'good';
  if (status !== 'Connected') stateKey = 'disconnected';
  else if (pressure > 3000) stateKey = 'pressure';
  else if (tremor > 16000) stateKey = 'tremor';

  const config = STATE_CONFIGS[stateKey];

  // Animations
  const emojiScale = useRef(new Animated.Value(1)).current;
  const emojiBounce = useRef(new Animated.Value(0)).current;
  const messageOpacity = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [prevState, setPrevState] = useState(stateKey);

  // Stars tracking
  const [stars, setStars] = useState(0);
  const goodStreakRef = useRef(0);

  // Bounce emoji on state change
  useEffect(() => {
    if (stateKey !== prevState) {
      setPrevState(stateKey);
      Animated.sequence([
        Animated.timing(messageOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.parallel([
          Animated.sequence([
            Animated.spring(emojiScale, { toValue: 1.3, useNativeDriver: true, tension: 100, friction: 4 }),
            Animated.spring(emojiScale, { toValue: 1, useNativeDriver: true, tension: 80, friction: 6 }),
          ]),
          Animated.timing(messageOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]),
      ]).start();
    }
  }, [stateKey]);

  // Gentle floating emoji animation
  useEffect(() => {
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(emojiBounce, { toValue: -8, duration: 1500, useNativeDriver: true }),
        Animated.timing(emojiBounce, { toValue: 8, duration: 1500, useNativeDriver: true }),
      ])
    );
    float.start();
    return () => float.stop();
  }, []);

  // Pressure progress bar
  useEffect(() => {
    const normalizedPressure = Math.min(pressure / 4000, 1);
    Animated.timing(progressAnim, { toValue: normalizedPressure, duration: 300, useNativeDriver: false }).start();
  }, [pressure]);

  // Stars: earn a star for every 10 ticks of good writing
  useEffect(() => {
    if (stateKey === 'good') {
      goodStreakRef.current += 1;
      if (goodStreakRef.current >= 10) {
        setStars((s) => s + 1);
        goodStreakRef.current = 0;
      }
    } else {
      goodStreakRef.current = 0;
    }
  }, [pressure, tremor, stateKey]);

  const progressBarWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const progressBarColor = progressAnim.interpolate({
    inputRange: [0, 0.5, 0.75, 1],
    outputRange: [Colors.success, Colors.accent, Colors.warning, Colors.error],
  });

  return (
    <View style={[styles.container, { backgroundColor: config.bgColors[0], paddingTop: insets.top + Spacing.xl }]}>
      {/* Background gradient simulation */}
      <View style={[styles.bgGradient, { backgroundColor: config.bgColors[1] }]} />

      {/* Stars row */}
      {status === 'Connected' && (
        <View style={styles.starsRow}>
          <Text style={styles.starsIcon}>⭐</Text>
          <Text style={styles.starsCount}>{stars}</Text>
          <Text style={styles.starsLabel}>stars earned</Text>
        </View>
      )}

      {/* Central emoji */}
      <View style={styles.emojiArea}>
        {/* Glow behind emoji */}
        <View style={[styles.emojiGlow, { backgroundColor: config.accentColor }]} />
        <Animated.Text
          style={[
            styles.emoji,
            {
              transform: [
                { scale: emojiScale },
                { translateY: emojiBounce },
              ],
            },
          ]}
        >
          {config.emoji}
        </Animated.Text>
      </View>

      {/* Message */}
      <Animated.View style={[styles.messageBox, { opacity: messageOpacity }]}>
        <Text style={[styles.message, { color: config.accentColor }]}>{config.message}</Text>
        <Text style={styles.submessage}>{config.submessage}</Text>
      </Animated.View>

      {/* Pressure meter (only when connected) */}
      {status === 'Connected' && (
        <View style={styles.meterContainer}>
          <View style={styles.meterLabelRow}>
            <Text style={styles.meterLabel}>Grip Pressure</Text>
            <Text style={styles.meterValue}>{pressure}</Text>
          </View>
          <View style={styles.meterTrack}>
            <Animated.View
              style={[
                styles.meterFill,
                { width: progressBarWidth, backgroundColor: progressBarColor },
              ]}
            />
          </View>
        </View>
      )}

      {/* Decorative floating dots */}
      {stateKey === 'good' && <FloatingDots color={Colors.success} />}
    </View>
  );
}

// ── Floating particles for "good" state ─────────────────────────
function FloatingDots({ color }: { color: string }) {
  const dots = useRef(
    Array.from({ length: 6 }, () => ({
      x: new Animated.Value(Math.random() * width),
      y: new Animated.Value(height),
      opacity: new Animated.Value(0),
      size: 4 + Math.random() * 6,
    }))
  ).current;

  useEffect(() => {
    const animations = dots.map((dot) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(Math.random() * 3000),
          Animated.parallel([
            Animated.timing(dot.y, {
              toValue: -20,
              duration: 4000 + Math.random() * 2000,
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(dot.opacity, { toValue: 0.6, duration: 500, useNativeDriver: true }),
              Animated.timing(dot.opacity, { toValue: 0, duration: 3500, useNativeDriver: true }),
            ]),
          ]),
          Animated.timing(dot.y, { toValue: height, duration: 0, useNativeDriver: true }),
        ])
      );
    });
    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, []);

  return (
    <>
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: dot.size,
            height: dot.size,
            borderRadius: dot.size / 2,
            backgroundColor: color,
            opacity: dot.opacity,
            transform: [{ translateX: dot.x }, { translateY: dot.y }],
          }}
        />
      ))}
    </>
  );
}

// ── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    overflow: 'hidden',
  },
  bgGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    opacity: 0.7,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.glassBg,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  starsIcon: {
    fontSize: 18,
    marginRight: Spacing.xs,
  },
  starsCount: {
    ...Typography.bodyBold,
    color: Colors.warning,
    marginRight: Spacing.sm,
  },
  starsLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  emojiArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    maxHeight: 280,
  },
  emojiGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.08,
  },
  emoji: {
    fontSize: 120,
  },
  messageBox: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    marginBottom: Spacing.xxxl,
  },
  message: {
    ...Typography.hero,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  submessage: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  meterContainer: {
    width: '85%',
    marginBottom: Spacing.xxxl,
  },
  meterLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  meterLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  meterValue: {
    ...Typography.caption,
    color: Colors.textPrimary,
  },
  meterTrack: {
    height: 8,
    backgroundColor: Colors.glassBg,
    borderRadius: 4,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 4,
  },
});