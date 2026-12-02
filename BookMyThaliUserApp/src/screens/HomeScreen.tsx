import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ANTYKITCH_ITEMS,
  getFoodImageSource,
  THALI_COMBO_ITEMS,
} from '../data/fallbackData';
import { AppThemeColors } from '../theme/themes';
import { FoodItem, HomeScreenConfig, MealType, OfferItem } from '../types';

interface Props {
  theme: AppThemeColors;
  mealType: MealType;
  apiUrl: string;
  isConnected?: boolean;
  foodItems: FoodItem[];
  offers?: OfferItem[];
  homeConfig?: HomeScreenConfig | null;
  searchQuery: string;
  isSearchActive?: boolean;
  scrollCommand?: { y: number; seq: number } | null;
  refreshing: boolean;
  onRefresh: () => void;
  onAddToCart: (item: FoodItem) => void;
  onOpenThaliBuilder: (sabjiItem?: FoodItem) => void;
  onChangeSearchQuery: (q: string) => void;
  onSearchFocusJump: () => void;
  onScrollY?: (offsetY: number) => void;
}

type HomeSwitchMode = 'thali' | 'meal' | 'antykitch';

type QuickCategory =
  | ''
  | 'thali'
  | 'bihari'
  | 'biryani-rice'
  | 'punjabi'
  | 'north-indian'
  | 'south-indian'
  | 'gujarati';

export const HomeScreen: React.FC<Props> = ({
  theme,
  mealType,
  apiUrl,
  isConnected = true,
  foodItems,
  offers = [],
  homeConfig,
  searchQuery,
  isSearchActive = false,
  scrollCommand,
  refreshing,
  onRefresh,
  onAddToCart,
  onOpenThaliBuilder,
  onChangeSearchQuery,
  onSearchFocusJump,
  onScrollY,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const [homeMode, setHomeMode] = useState<HomeSwitchMode>(
    homeConfig?.default_home_mode || 'meal',
  );
  const [selectedCategory, setSelectedCategory] = useState<QuickCategory>('');

  useEffect(() => {
    if (homeConfig?.default_home_mode) {
      setHomeMode(homeConfig.default_home_mode);
    }
  }, [homeConfig?.default_home_mode]);

  const sections = homeConfig?.sections;
  const activeBanner =
    mealType === 'lunch'
      ? homeConfig?.banners?.lunch
      : homeConfig?.banners?.dinner;
  const activeAnnouncements = useMemo(
    () => (homeConfig?.announcements || []).filter(a => a.is_active),
    [homeConfig?.announcements],
  );
  const homeOffers = useMemo(
    () => offers.filter(o => o.is_active && o.show_on_home !== false),
    [offers],
  );

  useEffect(() => {
    if (scrollCommand) {
      scrollRef.current?.scrollTo({ y: scrollCommand.y, animated: true });
    }
  }, [scrollCommand]);
  const [selectedVeg, setSelectedVeg] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [under150, setUnder150] = useState(false);

  const mealItems = useMemo(
    () => foodItems.filter(item => item.meal_type === mealType && item.is_available !== false),
    [foodItems, mealType],
  );

  const modeSourceItems = useMemo(() => {
    if (!isConnected) return [];
    switch (homeMode) {
      case 'thali': {
        return foodItems.filter(
          item =>
            item.is_available !== false &&
            (item.cuisine_type.toLowerCase().includes('thali') ||
              item.name.toLowerCase().includes('thali')),
        );
      }
      case 'antykitch': {
        return foodItems.filter(
          item =>
            item.is_available !== false &&
            (item.cuisine_type.toLowerCase().includes('antykitch') ||
              item.cuisine_type.toLowerCase().includes('bihari')),
        );
      }
      case 'meal':
      default:
        return mealItems;
    }
  }, [isConnected, homeMode, foodItems, mealItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modeSourceItems.filter(item => {
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (selectedVeg === 'veg' && !item.is_veg) {
        return false;
      }
      if (selectedVeg === 'non-veg' && item.is_veg) {
        return false;
      }
      if (under150 && item.price > 150) {
        return false;
      }
      if (selectedCategory) {
        const nameLower = item.name.toLowerCase();
        const descLower = item.description.toLowerCase();
        if (selectedCategory === 'thali') {
          if (!nameLower.includes('thali') && !descLower.includes('thali')) return false;
        } else if (selectedCategory === 'biryani-rice') {
          if (
            !nameLower.includes('biryani') &&
            !nameLower.includes('rice') &&
            !nameLower.includes('chawal')
          ) {
            return false;
          }
        } else if (item.cuisine_type !== selectedCategory) {
          return false;
        }
      }
      return true;
    });
  }, [modeSourceItems, searchQuery, selectedCategory, selectedVeg, under150]);

  const isAllActive =
    selectedVeg === 'all' && selectedCategory === '' && !under150;

  const resetFilters = () => {
    onChangeSearchQuery('');
    setSelectedVeg('all');
    setSelectedCategory('');
    setUnder150(false);
  };

  const formatCuisine = (slug: string) =>
    slug
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
      removeClippedSubviews
      overScrollMode="always"
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={32}
      onScroll={e => onScrollY?.(e.nativeEvent.contentOffset.y)}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }>
      {/* Announcement Strip */}
      {!isSearchActive && (sections?.show_announcements ?? true) && activeAnnouncements.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.announcementRow}>
          {activeAnnouncements.map(ann => (
            <View
              key={ann.id}
              style={[
                styles.announcementPill,
                { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}>
              <Text style={styles.announcementIcon}>{ann.icon}</Text>
              <Text style={[styles.announcementText, { color: theme.textPrimary }]}>
                {ann.text}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Hero Banner matching lunch-banner.svg / dinner-banner.svg */}
      {!isSearchActive && (sections?.show_banner ?? true) && (
      <View
        style={[
          styles.bannerCard,
          {
            backgroundColor:
              theme.bannerBg || (mealType === 'lunch' ? '#FF7B39' : '#26345A'),
            borderColor: theme.cardBorder,
          },
        ]}>
        <View style={styles.bannerBadgeRow}>
          <Text style={styles.bannerEmoji}>
            {mealType === 'lunch' ? '☀️' : '🌙'}
          </Text>
          <Text style={styles.bannerPill}>
            {activeBanner?.pill ||
              (mealType === 'lunch' ? 'LUNCH SPECIAL' : 'DINNER SPECIAL')}
          </Text>
        </View>
        <Text style={styles.bannerTitle}>
          {activeBanner?.title || 'Tefeen Service'}
        </Text>
        <Text style={styles.bannerSubtitle}>
          {activeBanner?.subtitle ||
            (mealType === 'lunch'
              ? 'Fresh Home-Style Indian Meals'
              : 'Premium Indian Cuisine Delivered Fresh')}
        </Text>
        <Text style={styles.bannerHours}>
          Delivery Time:{' '}
          {activeBanner?.hours ||
            (mealType === 'lunch' ? '12:00 PM - 2:00 PM' : '8:00 PM - 10:00 PM')}
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onOpenThaliBuilder()}
          style={styles.bannerCta}>
          <Text
            style={[
              styles.bannerCtaText,
              { color: mealType === 'lunch' ? '#FF6B35' : '#1E2746' },
            ]}>
            {activeBanner?.cta_text || 'Order Now'}
          </Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Active Offers Strip */}
      {!isSearchActive && (sections?.show_offers_strip ?? true) && homeOffers.length > 0 && (
        <View style={{ marginBottom: 10 }}>
          {homeConfig?.offers_section_title ? (
            <Text style={[styles.offersSectionTitle, { color: theme.textPrimary }]}>
              {homeConfig.offers_section_title}
            </Text>
          ) : null}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.offersStripRow}>
          {homeOffers.map(offer => (
            <View
              key={offer._id}
              style={[
                styles.offerChipCard,
                { backgroundColor: theme.cardBg, borderColor: theme.primary },
              ]}>
              <Text style={[styles.offerChipTitle, { color: theme.textPrimary }]}>
                🎁 {offer.title}
              </Text>
              <Text style={[styles.offerChipCode, { color: theme.primary }]}>
                Code: {offer.code}
                {offer.min_order_amount > 0
                  ? ` · Min ₹${offer.min_order_amount}`
                  : ''}
              </Text>
            </View>
          ))}
          </ScrollView>
        </View>
      )}

      {/* Search Bar matching index.html */}
      {!isSearchActive && (sections?.show_search ?? true) && (
      <View
        style={[
          styles.searchBar,
          { backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
        ]}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          value={searchQuery}
          onChangeText={onChangeSearchQuery}
          onFocus={onSearchFocusJump}
          placeholder="Search for food items..."
          placeholderTextColor={theme.textMuted}
          style={[styles.searchInput, { color: theme.textPrimary }]}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onChangeSearchQuery('')}>
            <Text style={[styles.clearSearch, { color: theme.textMuted }]}>
              ✕
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onRefresh}
          style={[styles.searchBtn, { backgroundColor: theme.primary }]}>
          <Text style={styles.searchBtnText}>Search</Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Single-line Bihar-focused Filters below Search */}
      {(isSearchActive || (sections?.show_filters ?? true)) && (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}>
        {(sections?.show_all_filter ?? true) && (
        <TouchableOpacity
          onPress={resetFilters}
          style={[
            styles.chip,
            {
              backgroundColor: isAllActive ? theme.primary : theme.cardBg,
              borderColor: theme.cardBorder,
            },
          ]}>
          <Text
            style={[
              styles.chipText,
              { color: isAllActive ? '#FFFFFF' : theme.textPrimary },
            ]}>
            All
          </Text>
        </TouchableOpacity>
        )}

        {(sections?.show_veg_filter ?? true) && (
        <TouchableOpacity
          onPress={() => setSelectedVeg(prev => (prev === 'veg' ? 'all' : 'veg'))}
          style={[
            styles.chip,
            {
              backgroundColor:
                selectedVeg === 'veg' ? '#16A34A' : theme.cardBg,
              borderColor: theme.cardBorder,
            },
          ]}>
          <Text
            style={[
              styles.chipText,
              { color: selectedVeg === 'veg' ? '#FFFFFF' : theme.textPrimary },
            ]}>
            🟢 Veg
          </Text>
        </TouchableOpacity>
        )}

        {(sections?.show_non_veg_filter ?? true) && (
        <TouchableOpacity
          onPress={() =>
            setSelectedVeg(prev => (prev === 'non-veg' ? 'all' : 'non-veg'))
          }
          style={[
            styles.chip,
            {
              backgroundColor:
                selectedVeg === 'non-veg' ? '#DC2626' : theme.cardBg,
              borderColor: theme.cardBorder,
            },
          ]}>
          <Text
            style={[
              styles.chipText,
              {
                color:
                  selectedVeg === 'non-veg' ? '#FFFFFF' : theme.textPrimary,
              },
            ]}>
            🔴 Non-Veg
          </Text>
        </TouchableOpacity>
        )}

        {(sections?.show_under150_filter ?? true) && (
        <TouchableOpacity
          onPress={() => setUnder150(prev => !prev)}
          style={[
            styles.chip,
            {
              backgroundColor: under150 ? theme.secondary : theme.cardBg,
              borderColor: theme.cardBorder,
            },
          ]}>
          <Text
            style={[
              styles.chipText,
              { color: under150 ? '#FFFFFF' : theme.textPrimary },
            ]}>
            💰 Under ₹150
          </Text>
        </TouchableOpacity>
        )}

        {(
          [
            { key: 'thali', label: '🍛 Thali' },
            { key: 'bihari', label: '🍲 Bihari' },
            { key: 'biryani-rice', label: '🍚 Biryani & Rice' },
            { key: 'punjabi', label: '🧈 Punjabi' },
            { key: 'north-indian', label: '🥘 North Indian' },
            { key: 'south-indian', label: '🌶️ South Indian' },
            { key: 'gujarati', label: '🥬 Gujarati' },
          ] as const
        )
          .filter(
            cat =>
              !homeConfig?.visible_categories ||
              homeConfig.visible_categories.includes(cat.key),
          )
          .map(cat => {
          const active = selectedCategory === cat.key;
          return (
            <TouchableOpacity
              key={cat.key}
              onPress={() =>
                setSelectedCategory(active ? '' : cat.key)
              }
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.cardBg,
                  borderColor: theme.cardBorder,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? '#FFFFFF' : theme.textPrimary },
                ]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      )}

      {/* Transparent 3-Option Switch: Make My Thali | Lunch/Dinner | Antykitch */}
      {!isSearchActive && (sections?.show_mode_switch ?? true) && (
      <View
        style={[
          styles.modeSwitchWrap,
          {
            backgroundColor:
              theme.mode === 'dark'
                ? 'rgba(255, 255, 255, 0.10)'
                : 'rgba(255, 255, 255, 0.28)',
            borderColor:
              theme.mode === 'dark'
                ? 'rgba(255, 255, 255, 0.18)'
                : 'rgba(255, 255, 255, 0.55)',
          },
        ]}>
        {(
          [
            {
              key: 'thali' as const,
              label: homeConfig?.mode_labels?.thali || '🍴 Make My Thali',
            },
            {
              key: 'meal' as const,
              label:
                mealType === 'lunch'
                  ? homeConfig?.mode_labels?.meal_lunch || '☀️ Lunch'
                  : homeConfig?.mode_labels?.meal_dinner || '🌙 Dinner',
            },
            {
              key: 'antykitch' as const,
              label: homeConfig?.mode_labels?.antykitch || '🍲 Antykitch',
            },
          ]
        )
          .filter(
            opt =>
              !homeConfig?.enabled_modes ||
              homeConfig.enabled_modes[opt.key] !== false,
          )
          .map(opt => {
          const active = homeMode === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.85}
              onPress={() => setHomeMode(opt.key)}
              style={[
                styles.modeSwitchBtn,
                active && { backgroundColor: theme.primary },
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.modeSwitchText,
                  { color: active ? '#FFFFFF' : theme.textPrimary },
                ]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      )}

      {homeMode === 'thali' && (sections?.show_thali_cta ?? true) && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => onOpenThaliBuilder()}
          style={[
            styles.customThaliBanner,
            { backgroundColor: theme.primary },
          ]}>
          <Text style={styles.customThaliBannerText}>
            ✨ Build Your Own Custom Thali →
          </Text>
        </TouchableOpacity>
      )}

      {/* Menu Section Header */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
          {homeMode === 'thali'
            ? 'Make My Thali'
            : homeMode === 'antykitch'
            ? 'Antykitch · Ghar Ka Khana'
            : mealType === 'lunch'
            ? 'Lunch Menu'
            : 'Dinner Menu'}
        </Text>
        <Text style={[styles.countLabel, { color: theme.textSecondary }]}>
          {filteredItems.length} items
        </Text>
      </View>

      {/* Menu Cards */}
      {filteredItems.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            {!isConnected ? '📡 Backend Server Offline' : 'No food items found'}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {!isConnected
              ? 'Backend connect nahi hai. Items load karne ke liye Retry dabao.'
              : 'Try clearing your search or changing filters.'}
          </Text>
          {!isConnected && (
            <TouchableOpacity
              onPress={onRefresh}
              style={[
                styles.retryBtn,
                { backgroundColor: theme.primary, marginTop: 12 },
              ]}>
              <Text style={styles.retryBtnText}>🔄 Retry Connection</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        filteredItems.map(item => (
          <View
            key={item._id}
            style={[
              styles.foodCard,
              { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.imageWrapper}>
              <Image
                source={getFoodImageSource(item.name, item.image_url, apiUrl)}
                style={styles.foodImage}
              />
              <View
                style={[
                  styles.vegBadge,
                  {
                    borderColor: item.is_veg ? '#16A34A' : '#DC2626',
                  },
                ]}>
                <View
                  style={[
                    styles.vegDot,
                    {
                      backgroundColor: item.is_veg ? '#16A34A' : '#DC2626',
                    },
                  ]}
                />
              </View>
              <View style={styles.cuisineTag}>
                <Text style={styles.cuisineTagText}>
                  {formatCuisine(item.cuisine_type)}
                </Text>
              </View>
            </View>

            <View style={styles.foodBody}>
              <View style={styles.foodTitleRow}>
                <Text style={[styles.foodName, { color: theme.textPrimary }]}>
                  {item.name}
                </Text>
                <Text style={[styles.foodPrice, { color: theme.priceColor }]}>
                  ₹{item.price}
                </Text>
              </View>

              <Text style={[styles.foodDesc, { color: theme.textSecondary }]}>
                {item.description}
              </Text>
              <Text style={[styles.foodSize, { color: theme.textMuted }]}>
                Size: {item.size}
              </Text>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onAddToCart(item)}
                  style={[styles.cardBtn, { backgroundColor: theme.primary }]}>
                  <Text style={styles.cardBtnText}>+ Add to Cart</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onOpenThaliBuilder(item)}
                  style={[styles.cardBtn, { backgroundColor: theme.secondary }]}>
                  <Text style={styles.cardBtnText}>🍽️ Make My Thali</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 110,
  },
  bannerCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
    elevation: 4,
  },
  bannerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  bannerEmoji: {
    fontSize: 16,
  },
  bannerPill: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  bannerSubtitle: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  bannerHours: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 4,
  },
  bannerCta: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 26,
    paddingVertical: 10,
    borderRadius: 22,
    elevation: 2,
  },
  bannerCtaText: {
    fontSize: 14,
    fontWeight: '800',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 26,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 5,
    marginBottom: 12,
    gap: 8,
  },
  searchIcon: {
    fontSize: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  clearSearch: {
    fontSize: 15,
    paddingHorizontal: 6,
  },
  searchBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  searchBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modeSwitchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 4,
    gap: 5,
    marginBottom: 14,
  },
  modeSwitchBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  modeSwitchText: {
    fontSize: 12,
    fontWeight: '800',
  },
  customThaliBanner: {
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
    elevation: 3,
  },
  customThaliBannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: '800',
  },
  countLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    marginTop: 4,
  },
  foodCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  imageWrapper: {
    height: 168,
    position: 'relative',
  },
  foodImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  vegBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  cuisineTag: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cuisineTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  foodBody: {
    padding: 14,
  },
  foodTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  foodName: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  foodPrice: {
    fontSize: 18,
    fontWeight: '800',
  },
  foodDesc: {
    fontSize: 13,
    marginTop: 4,
  },
  foodSize: {
    fontSize: 12,
    marginTop: 3,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  cardBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  announcementRow: {
    gap: 8,
    paddingBottom: 10,
  },
  announcementPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  announcementIcon: {
    fontSize: 13,
  },
  announcementText: {
    fontSize: 12,
    fontWeight: '600',
  },
  offersSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  offersStripRow: {
    gap: 10,
    paddingBottom: 4,
  },
  offerChipCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    minWidth: 190,
  },
  offerChipTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  offerChipCode: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
