import React, { useRef } from 'react';
import { TouchableOpacity, Text, Animated, StyleSheet, View } from 'react-native';
import { Colors, Typography, Radius, Spacing, Shadows } from '../theme';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'accent' | 'danger' | 'cool';
  icon?: string;
}

const VARIANTS = {
  accent: { bg: Colors.accent, bgDark: Colors.accentDark, text: '#0d0f1e' },
  danger: { bg: Colors.error, bgDark: Colors.errorDark, text: '#ffffff' },
  cool:   { bg: '#667eea', bgDark: '#5a67d8', text: '#ffffff' },
};

export default function GradientButton({ title, onPress, variant = 'accent', icon }: GradientButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const v = VARIANTS[variant];

  const onPressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true, tension: 100, friction: 8 }).start();
  };
  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 100, friction: 8 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.button, { backgroundColor: v.bg }, Shadows.glow(v.bg)]}
      >
        {icon && <Text style={styles.icon}>{icon}</Text>}
        <Text style={[styles.text, { color: v.text }]}>{title}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.pill,
    minWidth: 200,
  },
  icon: {
    fontSize: 20,
    marginRight: Spacing.sm,
  },
  text: {
    ...Typography.bodyBold,
    fontSize: 17,
    letterSpacing: 0.8,
  },
});
