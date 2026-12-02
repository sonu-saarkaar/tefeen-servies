import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import { AppThemeColors } from '../theme/themes';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const STAR_COORDS = [
  { x: 0.08, y: 0.08, s: 3 },
  { x: 0.22, y: 0.14, s: 2 },
  { x: 0.37, y: 0.06, s: 4 },
  { x: 0.54, y: 0.12, s: 2 },
  { x: 0.72, y: 0.07, s: 3 },
  { x: 0.88, y: 0.16, s: 3 },
  { x: 0.14, y: 0.28, s: 2 },
  { x: 0.44, y: 0.24, s: 3 },
  { x: 0.67, y: 0.31, s: 2 },
  { x: 0.91, y: 0.34, s: 4 },
  { x: 0.06, y: 0.48, s: 3 },
  { x: 0.31, y: 0.44, s: 2 },
  { x: 0.58, y: 0.52, s: 3 },
  { x: 0.82, y: 0.49, s: 2 },
  { x: 0.19, y: 0.66, s: 4 },
  { x: 0.48, y: 0.69, s: 2 },
  { x: 0.75, y: 0.63, s: 3 },
  { x: 0.92, y: 0.74, s: 2 },
  { x: 0.12, y: 0.84, s: 3 },
  { x: 0.61, y: 0.86, s: 3 },
];

interface Props {
  theme: AppThemeColors;
  children: React.ReactNode;
}

export const ThemeBackground: React.FC<Props> = ({ theme, children }) => {
  const twinkleAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleAnim, {
          toValue: 1,
          duration: 1900,
          useNativeDriver: true,
        }),
        Animated.timing(twinkleAnim, {
          toValue: 0.35,
          duration: 1900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [twinkleAnim]);

  const isDark = theme.mode === 'dark';

  return (
    <View style={[styles.root, { backgroundColor: theme.gradientColors[0] }]}>
      {/* Layered diagonal gradient simulation matching orange_theme.css / dark_theme.css */}
      <View
        pointerEvents="none"
        style={[
          styles.midLayer,
          { backgroundColor: theme.gradientColors[1] },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.bottomLayer,
          { backgroundColor: theme.gradientColors[2] },
        ]}
      />

      {/* Ambient glow circles */}
      {!isDark ? (
        <>
          <View pointerEvents="none" style={styles.sunHaloTop} />
          <View pointerEvents="none" style={styles.sunHaloBottom} />
        </>
      ) : (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={styles.nightGlowTop} />
          {STAR_COORDS.map((star, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.starDot,
                {
                  left: star.x * SCREEN_WIDTH,
                  top: star.y * SCREEN_HEIGHT,
                  width: star.s,
                  height: star.s,
                  borderRadius: star.s / 2,
                  opacity: idx % 2 === 0 ? twinkleAnim : 0.75,
                },
              ]}
            />
          ))}
        </View>
      )}

      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  midLayer: {
    position: 'absolute',
    top: '28%',
    left: -60,
    right: -60,
    bottom: 0,
    borderTopLeftRadius: 220,
    opacity: 0.85,
  },
  bottomLayer: {
    position: 'absolute',
    top: '62%',
    left: -80,
    right: -40,
    bottom: 0,
    borderTopRightRadius: 240,
    opacity: 0.78,
  },
  sunHaloTop: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  sunHaloBottom: {
    position: 'absolute',
    bottom: 60,
    left: -70,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  nightGlowTop: {
    position: 'absolute',
    top: -50,
    right: -30,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
  },
  starDot: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
});
