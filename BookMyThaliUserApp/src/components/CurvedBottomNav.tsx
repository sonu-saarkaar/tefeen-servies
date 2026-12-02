import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { AppTab } from '../types';

interface Props {
  theme: AppThemeColors;
  activeTab: AppTab;
  isCartActive: boolean;
  isSearching?: boolean;
  cartCount: number;
  navBarHeightDp: number;
  visible?: boolean;
  onSelectHome: () => void;
  onSelectCart: () => void;
  onSelectProfile: () => void;
  onPressBmg: () => void;
}

export const CurvedBottomNav: React.FC<Props> = ({
  theme,
  activeTab,
  isCartActive,
  isSearching = false,
  cartCount,
  navBarHeightDp,
  visible = true,
  onSelectHome,
  onSelectCart,
  onSelectProfile,
  onPressBmg,
}) => {
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible, anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [110, 0],
  });
  const isDark = theme.mode === 'dark';
  const pillBg = isDark ? 'rgba(22, 30, 56, 0.88)' : 'rgba(255, 255, 255, 0.88)';
  const pillBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.85)';
  const activeOvalBg = isDark
    ? 'rgba(99, 102, 241, 0.28)'
    : 'rgba(255, 107, 53, 0.14)';
  const activeText = isDark ? '#A5B4FC' : '#E23744';
  const inactiveText = isDark ? '#CBD5E1' : '#4B5563';

  const isHomeActive = !isCartActive && !isSearching && activeTab === 'home';
  const isProfileActive = !isCartActive && activeTab === 'profile';

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[
        styles.floatingRoot,
        {
          paddingBottom: Math.max(14, navBarHeightDp + 8),
          opacity: anim,
          transform: [{ translateY }],
        },
      ]}>
      <View style={styles.rowWrap}>
        {/* Left Zomato-style translucent pill with 3 buttons: Make Thali (Home), Cart, Profile */}
        <View
          style={[
            styles.navPill,
            {
              backgroundColor: pillBg,
              borderColor: pillBorder,
            },
          ]}>
          {/* 1. Make Thali (Home) */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onSelectHome}
            style={[
              styles.pillItem,
              isHomeActive && { backgroundColor: activeOvalBg },
            ]}>
            <Text style={styles.itemIcon}>🍛</Text>
            <Text
              numberOfLines={1}
              style={[
                styles.itemLabel,
                { color: isHomeActive ? activeText : inactiveText },
              ]}>
              Make Thali
            </Text>
          </TouchableOpacity>

          {/* 2. Cart */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onSelectCart}
            style={[
              styles.pillItem,
              isCartActive && { backgroundColor: activeOvalBg },
            ]}>
            <View style={styles.iconWrap}>
              <Text style={styles.itemIcon}>🛒</Text>
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.itemLabel,
                { color: isCartActive ? activeText : inactiveText },
              ]}>
              Cart
            </Text>
          </TouchableOpacity>

          {/* 3. Profile */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onSelectProfile}
            style={[
              styles.pillItem,
              isProfileActive && { backgroundColor: activeOvalBg },
            ]}>
            <Text style={styles.itemIcon}>👤</Text>
            <Text
              numberOfLines={1}
              style={[
                styles.itemLabel,
                { color: isProfileActive ? activeText : inactiveText },
              ]}>
              Profile
            </Text>
          </TouchableOpacity>
        </View>

        {/* Right Purple Pill: BMG + bookmygadi tagline */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onPressBmg}
          style={styles.bmgPill}>
          <Text style={styles.bmgTitle}>BMG ↗</Text>
          <Text style={styles.bmgTagline}>bookmygadi</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  floatingRoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingLeft: 10,
    paddingRight: 0,
    paddingTop: 8,
    backgroundColor: 'transparent',
    zIndex: 30,
  },
  rowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navPill: {
    flex: 1,
    height: 62,
    borderRadius: 34,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  pillItem: {
    flex: 1,
    height: '100%',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconWrap: {
    position: 'relative',
  },
  itemIcon: {
    fontSize: 18,
    marginBottom: 1,
  },
  itemLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: '#E23744',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  bmgPill: {
    height: 62,
    paddingLeft: 18,
    paddingRight: 14,
    borderTopLeftRadius: 32,
    borderBottomLeftRadius: 32,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    backgroundColor: '#F44600',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#F44600',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bmgTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  bmgTagline: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
});
