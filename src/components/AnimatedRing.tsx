import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

interface AnimatedRingProps {
  active: boolean;
  color: string;
  size?: number;
  ringCount?: number;
}

export default function AnimatedRing({ active, color, size = 180, ringCount = 3 }: AnimatedRingProps) {
  const anims = useRef(
    Array.from({ length: ringCount }, () => ({
      scale: new Animated.Value(1),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (active) {
      const animations = anims.map((anim, index) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(index * 400),
            Animated.parallel([
              Animated.timing(anim.scale, {
                toValue: 2.2,
                duration: 1800,
                useNativeDriver: true,
              }),
              Animated.sequence([
                Animated.timing(anim.opacity, {
                  toValue: 0.5,
                  duration: 300,
                  useNativeDriver: true,
                }),
                Animated.timing(anim.opacity, {
                  toValue: 0,
                  duration: 1500,
                  useNativeDriver: true,
                }),
              ]),
            ]),
            Animated.timing(anim.scale, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true,
            }),
          ])
        );
      });
      animations.forEach((a) => a.start());
      return () => animations.forEach((a) => a.stop());
    } else {
      anims.forEach((anim) => {
        anim.scale.setValue(1);
        anim.opacity.setValue(0);
      });
    }
  }, [active]);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {anims.map((anim, index) => (
        <Animated.View
          key={index}
          style={[
            styles.ring,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: color,
              opacity: anim.opacity,
              transform: [{ scale: anim.scale }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
});
