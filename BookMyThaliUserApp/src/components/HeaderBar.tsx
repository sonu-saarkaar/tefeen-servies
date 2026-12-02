import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { MealType } from '../types';
import { NativePopSheetBackdrop } from './PopSheetBackdrop';

interface Props {
  theme: AppThemeColors;
  mealType: MealType;
  statusBarHeightDp: number;
  location: string;
  fetchingLocation: boolean;
  isConnected: boolean;
  inboxCount: number;
  compact?: boolean;
  searchMode?: boolean;
  searchQuery?: string;
  autoFocusSearch?: boolean;
  onChangeSearchQuery?: (q: string) => void;
  onScrollBackTop?: () => void;
  onRefreshLocation: () => void;
  onChangeLocation: (loc: string) => void;
  onOpenInbox: () => void;
  onToggleMealType?: () => void;
}

export const HeaderBar: React.FC<Props> = ({
  theme,
  mealType,
  statusBarHeightDp,
  location,
  fetchingLocation,
  isConnected,
  inboxCount,
  compact = false,
  searchMode = false,
  searchQuery = '',
  autoFocusSearch = false,
  onChangeSearchQuery,
  onScrollBackTop,
  onRefreshLocation,
  onChangeLocation,
  onOpenInbox,
  onToggleMealType,
}) => {
  const [clockText, setClockText] = useState('');
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationDraft, setLocationDraft] = useState(location);
  const [mealSwitchModalVisible, setMealSwitchModalVisible] = useState(false);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setLocationDraft(location);
  }, [location]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 20000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    rotateAnim.setValue(0);
    pulseAnim.setValue(1);

    if (mealType === 'lunch') {
      const spin = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 18000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      spin.start();
      return () => spin.stop();
    } else {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.09,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [mealType, rotateAnim, pulseAnim]);

  const spinInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const isDark = theme.mode === 'dark';
  const popSheetBg = isDark ? '#26345A' : '#FF7B39';
  const sheetTitleColor = '#FFFFFF';
  const sheetSubColor = 'rgba(255, 255, 255, 0.92)';
  const handleColor = 'rgba(255, 255, 255, 0.85)';
  const effectiveTopPad = Math.max(statusBarHeightDp, StatusBar.currentHeight ?? 28);

  return (
    <View>
      {/* Top Pop Sheet with transparent inward cutout notch at bottom center */}
      <View
        style={[
          styles.popSheetWrap,
          {
            paddingTop: compact ? effectiveTopPad + 2 : effectiveTopPad + 10,
            paddingBottom: compact ? 0 : undefined,
          },
        ]}>
        {NativePopSheetBackdrop ? (
          <NativePopSheetBackdrop
            pointerEvents="none"
            sheetColor={popSheetBg}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: popSheetBg,
                borderBottomLeftRadius: 22,
                borderBottomRightRadius: 22,
              },
            ]}
          />
        )}

        {!compact && searchMode && (
          <View style={styles.stickySearchRow}>
            <View
              style={[
                styles.stickySearchBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.16)'
                    : 'rgba(255,255,255,0.95)',
                },
              ]}>
              <Text style={styles.stickySearchIcon}>🔍</Text>
              <TextInput
                value={searchQuery}
                onChangeText={onChangeSearchQuery}
                autoFocus={autoFocusSearch}
                placeholder="Search for food items..."
                placeholderTextColor={isDark ? '#CBD5E1' : '#6B7280'}
                style={[
                  styles.stickySearchInput,
                  { color: isDark ? '#FFFFFF' : '#1C1C1C' },
                ]}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => onChangeSearchQuery?.('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text
                    style={[
                      styles.stickyClear,
                      { color: isDark ? '#CBD5E1' : '#6B7280' },
                    ]}>
                    ✕
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {onScrollBackTop && (
              <TouchableOpacity
                onPress={onScrollBackTop}
                style={[
                  styles.topJumpBtn,
                  { backgroundColor: '#FFFFFF' },
                ]}>
                <Text style={[styles.topJumpText, { color: theme.primary }]}>
                  ↑
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!compact && !searchMode && (
          <View style={styles.sheetInfoRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setMealSwitchModalVisible(true)}
              style={styles.avatarWrap}>
            <Animated.View
              style={[
                styles.emblemBadge,
                {
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  borderWidth: 1.5,
                  borderColor: 'rgba(255,255,255,0.6)',
                  transform:
                    mealType === 'lunch'
                      ? [{ rotate: spinInterpolate }]
                      : [{ scale: pulseAnim }],
                },
              ]}>
              <Text style={styles.emblemText}>
                {mealType === 'lunch' ? '☀️' : '🌙'}
              </Text>
            </Animated.View>
            <View
              style={[
                styles.avatarStatusDot,
                { backgroundColor: isConnected ? '#22C55E' : '#F59E0B' },
              ]}
            />
          </TouchableOpacity>

          <View style={styles.infoColumn}>
            <Text
              numberOfLines={1}
              style={[styles.primaryTimeTitle, { color: sheetTitleColor }]}>
              {mealType === 'lunch' ? 'Lunch Time' : 'Dinner Time'} · {clockText}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setLocationModalOpen(true)}>
              <Text
                numberOfLines={1}
                style={[styles.plainLocationText, { color: sheetSubColor }]}>
                {fetchingLocation ? 'Fetching current location...' : `📍 ${location}`}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onOpenInbox}
            style={styles.inboxActionBtn}>
            <View style={styles.bellWrap}>
              <Text style={styles.bellIcon}>🔔</Text>
              {inboxCount > 0 && (
                <View style={styles.blueCountBadge}>
                  <Text style={styles.blueCountText}>{inboxCount}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.inboxText, { color: sheetTitleColor }]}>
              Inbox
            </Text>
          </TouchableOpacity>
        </View>
        )}

        {/* Line inside the transparent inverted cutout (no white background!) */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onOpenInbox}
          style={styles.cutoutLineSlot}>
          <View style={[styles.notchLine, { backgroundColor: handleColor }]} />
        </TouchableOpacity>
      </View>

      {/* Location Refresh / Edit Modal */}
      <Modal
        visible={locationModalOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setLocationModalOpen(false)}>
        <View style={styles.locOverlay}>
          <View style={[styles.locCard, { backgroundColor: theme.surfaceBg }]}>
            <Text style={[styles.locTitle, { color: theme.surfaceText }]}>
              📍 Current Location
            </Text>
            <TextInput
              value={locationDraft}
              onChangeText={setLocationDraft}
              placeholder="Enter delivery location"
              placeholderTextColor={theme.surfaceMuted}
              style={[styles.locInput, { color: theme.surfaceText }]}
            />
            <View style={styles.locActions}>
              <TouchableOpacity
                onPress={() => {
                  setLocationModalOpen(false);
                  onRefreshLocation();
                }}
                style={[styles.locBtn, { backgroundColor: '#16A34A' }]}>
                <Text style={styles.locBtnText}>📡 Fetch GPS</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const clean = locationDraft.trim();
                  if (clean) onChangeLocation(clean);
                  setLocationModalOpen(false);
                }}
                style={[styles.locBtn, { backgroundColor: theme.primary }]}>
                <Text style={styles.locBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              onPress={() => setLocationModalOpen(false)}
              style={styles.locCancel}>
              <Text style={{ color: theme.surfaceMuted, fontWeight: '600' }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Center Popup: Switch to Dinner / Lunch Mode */}
      <Modal
        visible={mealSwitchModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMealSwitchModalVisible(false)}>
        <View style={styles.locOverlay}>
          <View style={[styles.mealSwitchCard, { backgroundColor: theme.surfaceBg }]}>
            <View
              style={[
                styles.mealSwitchIconCircle,
                { backgroundColor: mealType === 'lunch' ? '#1E2746' : '#FF7B39' },
              ]}>
              <Text style={styles.mealSwitchEmoji}>
                {mealType === 'lunch' ? '🌙' : '☀️'}
              </Text>
            </View>
            <Text style={[styles.mealSwitchTitle, { color: theme.surfaceText }]}>
              {mealType === 'lunch'
                ? 'Switch to Dinner Mode?'
                : 'Switch to Lunch Mode?'}
            </Text>
            <Text style={[styles.mealSwitchDesc, { color: theme.surfaceMuted }]}>
              {mealType === 'lunch'
                ? 'App theme and menu will switch to Dinner (Dark) mode.'
                : 'App theme and menu will switch to Lunch (Orange) mode.'}
            </Text>
            <View style={styles.locActions}>
              <TouchableOpacity
                onPress={() => setMealSwitchModalVisible(false)}
                style={[styles.locBtn, { backgroundColor: '#E5E7EB' }]}>
                <Text style={{ color: '#374151', fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setMealSwitchModalVisible(false);
                  onToggleMealType?.();
                }}
                style={[styles.locBtn, { backgroundColor: theme.primary }]}>
                <Text style={styles.locBtnText}>
                  {mealType === 'lunch' ? 'Switch to Dinner' : 'Switch to Lunch'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  popSheetWrap: {
    width: '100%',
    paddingHorizontal: 16,
    paddingBottom: 0,
    position: 'relative',
    zIndex: 10,
  },
  sheetInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
  },
  cutoutLineSlot: {
    alignSelf: 'center',
    width: 44,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  notchLine: {
    width: 36,
    height: 3.5,
    borderRadius: 2,
    marginTop: 3,
  },
  avatarWrap: {
    position: 'relative',
  },
  emblemBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  emblemText: {
    fontSize: 21,
  },
  avatarStatusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  infoColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  primaryTimeTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  plainLocationText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  inboxActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  bellWrap: {
    position: 'relative',
  },
  bellIcon: {
    fontSize: 20,
  },
  blueCountBadge: {
    position: 'absolute',
    top: -4,
    right: -5,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#0070D1',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  blueCountText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  inboxText: {
    fontSize: 13,
    fontWeight: '800',
  },
  locOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  locCard: {
    borderRadius: 16,
    padding: 18,
  },
  locTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  locInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 12,
  },
  locActions: {
    flexDirection: 'row',
    gap: 10,
  },
  locBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  locBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  locCancel: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 6,
  },
  stickySearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 8,
    gap: 8,
  },
  stickySearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    paddingHorizontal: 12,
    height: 40,
  },
  stickySearchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  stickySearchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  stickyClear: {
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  topJumpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topJumpText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  mealSwitchCard: {
    width: '100%',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    elevation: 12,
  },
  mealSwitchIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  mealSwitchEmoji: { fontSize: 28 },
  mealSwitchTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  mealSwitchDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
});
