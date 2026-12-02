import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { UserProfile } from '../types';

interface Props {
  theme: AppThemeColors;
  user: UserProfile;
  liveLocation?: string;
  onBack: () => void;
  onAddAddress: (type: string, address: string, isDefault: boolean) => Promise<void>;
  onDeleteAddress: (index: number) => Promise<void>;
  onSetDefaultAddress: (index: number) => Promise<void>;
  onSelectAddress?: (index: number) => Promise<void> | void;
}

export const MyAddressesView: React.FC<Props> = ({
  theme,
  user,
  liveLocation,
  onBack,
  onAddAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onSelectAddress,
}) => {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addrType, setAddrType] = useState<'home' | 'work' | 'other'>('home');
  const [addrText, setAddrText] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);

  const typeLabel = (type: string) => {
    const t = type.toLowerCase();
    if (t === 'home') return 'Home';
    if (t === 'work') return 'Work';
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  const typeIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t === 'home') return '🏠';
    if (t === 'work') return '💼';
    return '📍';
  };

  const openAddWithPrefill = (prefill?: string) => {
    setAddrType('home');
    setAddrText(prefill ?? '');
    setAddrDefault(user.addresses.length === 0 || true);
    setAddModalOpen(true);
  };

  const handleSave = async () => {
    if (!addrText.trim()) return;
    await onAddAddress(addrType, addrText.trim(), addrDefault);
    setAddrText('');
    setAddModalOpen(false);
  };

  const accentRed = theme.mode === 'dark' ? '#A5B4FC' : '#C82333';

  return (
    <View style={styles.root}>
      {/* Header matching Zomato My Addresses on app theme */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.backBtn}>
          <Text style={[styles.backChevron, { color: theme.textPrimary }]}>
            ⌄
          </Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          My Addresses
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Top Action Card: + Add Address & Use Current GPS Location */}
        <View
          style={[
            styles.topActionCard,
            { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
          ]}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openAddWithPrefill('')}
            style={styles.topActionRow}>
            <Text style={[styles.plusIcon, { color: accentRed }]}>+</Text>
            <Text style={[styles.addAddrTitle, { color: accentRed }]}>
              Add Address
            </Text>
            <Text style={[styles.chevronRight, { color: theme.textSecondary }]}>
              ›
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() =>
              openAddWithPrefill(
                liveLocation && liveLocation !== 'Fetching location...'
                  ? liveLocation
                  : '',
              )
            }
            style={styles.topActionRow}>
            <View style={styles.gpsBadge}>
              <Text style={styles.gpsBadgeText}>📍</Text>
            </View>
            <Text style={[styles.gpsActionTitle, { color: accentRed }]}>
              Use Current GPS Location
            </Text>
            <Text style={[styles.chevronRight, { color: theme.textSecondary }]}>
              ›
            </Text>
          </TouchableOpacity>
        </View>

        {/* Section Heading */}
        <Text style={[styles.sectionHeading, { color: theme.textSecondary }]}>
          SAVED ADDRESSES
        </Text>

        {/* Saved Address Cards */}
        {user.addresses.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
            ]}>
            <Text style={styles.emptyEmoji}>📍</Text>
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              No saved addresses yet
            </Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Tap "+ Add Address" above to save your Home or Work address.
            </Text>
          </View>
        ) : (
          user.addresses.map((addr, idx) => (
            <View
              key={idx}
              style={[
                styles.addrCard,
                { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.addrCardRow}>
                {/* Left Icon + Distance/Default Tag */}
                <View style={styles.leftIconCol}>
                  <Text style={styles.leftTypeIcon}>{typeIcon(addr.type)}</Text>
                  <Text
                    style={[styles.leftMetaText, { color: theme.textSecondary }]}>
                    {addr.is_default ? '0 m' : 'Saved'}
                  </Text>
                </View>

                {/* Right Details */}
                <View style={styles.rightCol}>
                  <View style={styles.titleLine}>
                    <Text
                      style={[
                        styles.addrTypeTitle,
                        { color: theme.textPrimary },
                      ]}>
                      {typeLabel(addr.type)}
                    </Text>
                    {addr.is_default && (
                      <View style={styles.defaultPill}>
                        <Text style={styles.defaultPillText}>Default</Text>
                      </View>
                    )}
                  </View>

                  <Text
                    style={[
                      styles.addrDetailText,
                      { color: theme.textSecondary },
                    ]}>
                    {user.name ? `${user.name}, ` : ''}
                    {addr.address}
                  </Text>

                  <Text
                    style={[styles.phoneText, { color: theme.textSecondary }]}>
                    Phone number: {user.phone || '+91-9876543210'}
                  </Text>

                  {/* 3 Circular Action Buttons matching screenshot */}
                  <View style={styles.circleActionsRow}>
                    <TouchableOpacity
                      accessibilityLabel="Set as default"
                      onPress={async () => {
                        await onSetDefaultAddress(idx);
                        if (onSelectAddress) await onSelectAddress(idx);
                      }}
                      style={[
                        styles.circleBtn,
                        { borderColor: theme.cardBorder },
                      ]}>
                      <Text
                        style={[styles.circleBtnText, { color: accentRed }]}>
                        ⋯
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityLabel="Share address"
                      onPress={() => {
                        Share.share({
                          message: `${typeLabel(addr.type)} Address: ${user.name ? user.name + ', ' : ''}${addr.address} (${user.phone})`,
                        }).catch(() => {});
                      }}
                      style={[
                        styles.circleBtn,
                        { borderColor: theme.cardBorder },
                      ]}>
                      <Text
                        style={[styles.circleBtnText, { color: accentRed }]}>
                        ↪
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityLabel="Delete address"
                      onPress={() => onDeleteAddress(idx)}
                      style={[
                        styles.circleBtn,
                        { borderColor: theme.cardBorder },
                      ]}>
                      <Text style={[styles.circleBtnText, { color: '#E23744' }]}>
                        🗑️
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Address Modal Sheet */}
      <Modal
        visible={addModalOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="slide"
        onRequestClose={() => setAddModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setAddModalOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add New Address</Text>

            <View style={styles.chipRow}>
              {(['home', 'work', 'other'] as const).map(t => {
                const active = addrType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setAddrType(t)}
                    style={[
                      styles.typeChip,
                      active && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.typeChipText,
                        active && { color: '#FFFFFF' },
                      ]}>
                      {typeIcon(t)} {typeLabel(t)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              value={addrText}
              onChangeText={setAddrText}
              multiline
              placeholder="House / Flat No., Building, Street, Area, Landmark..."
              placeholderTextColor="#9CA3AF"
              style={styles.addrInput}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Set as default address</Text>
              <Switch value={addrDefault} onValueChange={setAddrDefault} />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                onPress={() => setAddModalOpen(false)}
                style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
                <Text style={styles.saveBtnText}>Save Address</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1C1C1C',
    marginTop: -6,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1C1C1C',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 40,
  },
  topActionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAECEF',
    marginBottom: 20,
    overflow: 'hidden',
  },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  plusIcon: {
    fontSize: 22,
    fontWeight: '600',
    color: '#E23744',
    width: 26,
    textAlign: 'center',
  },
  addAddrTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#E23744',
  },
  gpsBadge: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#FFF3CD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBadgeText: {
    fontSize: 14,
  },
  gpsActionTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#E23744',
  },
  chevronRight: {
    fontSize: 20,
    color: '#696E79',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F1F4',
    marginHorizontal: 14,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#696E79',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAECEF',
  },
  emptyEmoji: { fontSize: 34, marginBottom: 6 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#1C1C1C' },
  emptySub: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },
  addrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EAECEF',
  },
  addrCardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  leftIconCol: {
    alignItems: 'center',
    width: 36,
    paddingTop: 2,
  },
  leftTypeIcon: {
    fontSize: 20,
  },
  leftMetaText: {
    fontSize: 11,
    color: '#696E79',
    marginTop: 3,
    fontWeight: '600',
  },
  rightCol: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  addrTypeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1C1C1C',
  },
  defaultPill: {
    backgroundColor: '#E8F7EE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  defaultPillText: {
    color: '#1E8E3E',
    fontSize: 10,
    fontWeight: '800',
  },
  addrDetailText: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 19,
  },
  phoneText: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
    fontWeight: '500',
  },
  circleActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  circleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  circleBtnText: {
    fontSize: 14,
    color: '#E23744',
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 30,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1C1C',
    marginBottom: 12,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  addrInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    minHeight: 82,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#1C1C1C',
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
