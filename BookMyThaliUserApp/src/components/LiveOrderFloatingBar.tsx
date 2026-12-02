import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { Order } from '../types';

interface Props {
  theme: AppThemeColors;
  order: Order;
  navVisible: boolean;
  navBarHeightDp: number;
  onPressTrack: () => void;
}

function formatEta(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return 'Soon';
  }
}

export const LiveOrderFloatingBar: React.FC<Props> = ({
  theme,
  order,
  navVisible,
  navBarHeightDp,
  onPressTrack,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.14,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const isDark = theme.mode === 'dark';
  const isOnTheWay = order.status === 'on-the-way';
  const cardBg = isDark
    ? 'rgba(20, 28, 52, 0.86)'
    : 'rgba(255, 255, 255, 0.88)';
  const borderCol = isDark
    ? 'rgba(255, 255, 255, 0.22)'
    : 'rgba(255, 255, 255, 0.9)';
  const statusAccent = isOnTheWay ? '#0EA5E9' : '#F59E0B';
  // Always sit cleanly above whichever bottom bar is visible (CurvedBottomNav when navVisible, floatingCartBar when scrolled)
  const bottomOffset = navVisible
    ? Math.max(92, navBarHeightDp + 80)
    : Math.max(navBarHeightDp, 12) + 82;

  const itemCount = order.order_items.reduce((s, i) => s + i.quantity, 0);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPressTrack}
      style={[
        styles.wrap,
        {
          bottom: bottomOffset,
          backgroundColor: cardBg,
          borderColor: borderCol,
        },
      ]}>
      <View style={styles.topRow}>
        <Animated.View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isOnTheWay
                ? 'rgba(14, 165, 233, 0.18)'
                : 'rgba(245, 158, 11, 0.18)',
              transform: [{ scale: pulseAnim }],
            },
          ]}>
          <Text style={styles.statusEmoji}>{isOnTheWay ? '🛵' : '🍳'}</Text>
        </Animated.View>

        <View style={styles.textCol}>
          <View style={styles.titleRow}>
            <View
              style={[styles.liveDot, { backgroundColor: statusAccent }]}
            />
            <Text
              numberOfLines={1}
              style={[styles.title, { color: theme.surfaceText }]}>
              {isOnTheWay
                ? 'Order is on the way to you!'
                : 'Kitchen is preparing your food'}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[styles.sub, { color: theme.surfaceMuted }]}>
            #{order._id} · {itemCount} item{itemCount === 1 ? '' : 's'} · ETA{' '}
            {formatEta(order.estimated_delivery)}
          </Text>
        </View>

        <View style={[styles.trackPill, { backgroundColor: statusAccent }]}>
          <Text style={styles.trackText}>Track ›</Text>
        </View>
      </View>

      {/* Live Progress Track */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: isOnTheWay ? '76%' : '42%',
              backgroundColor: statusAccent,
            },
          ]}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    zIndex: 28,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusEmoji: {
    fontSize: 20,
  },
  textCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  sub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  trackPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  trackText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128, 128, 128, 0.2)',
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
