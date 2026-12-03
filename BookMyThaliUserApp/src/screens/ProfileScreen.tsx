import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MyAddressesView } from '../components/MyAddressesView';
import { AppThemeColors } from '../theme/themes';
import {
  PaymentMethodItem,
  SubScreen,
  UserPreferences,
  UserProfile,
} from '../types';

interface Props {
  theme: AppThemeColors;
  user: UserProfile;
  subScreen: SubScreen;
  paymentMethods: PaymentMethodItem[];
  liveLocation?: string;
  onChangeSubScreen: (s: SubScreen) => void;
  onOpenOrders: () => void;
  onSaveProfile: (name: string, email: string, phone: string) => Promise<void>;
  onSavePreferences: (prefs: UserPreferences) => Promise<void>;
  onAddAddress: (type: string, address: string, isDefault: boolean) => Promise<void>;
  onDeleteAddress: (index: number) => Promise<void>;
  onSetDefaultAddress: (index: number) => Promise<void>;
  onAddPaymentMethod: (pm: Omit<PaymentMethodItem, 'id'>) => void;
  onDeletePaymentMethod: (id: string) => void;
}

const CUISINE_CHOICES = [
  { key: 'punjabi', label: 'Punjabi' },
  { key: 'south-indian', label: 'South Indian' },
  { key: 'gujarati', label: 'Gujarati' },
  { key: 'north-indian', label: 'North Indian' },
  { key: 'chinese', label: 'Chinese' },
  { key: 'italian', label: 'Italian' },
];

export const ProfileScreen: React.FC<Props> = ({
  theme,
  user,
  subScreen,
  paymentMethods,
  liveLocation,
  onChangeSubScreen,
  onOpenOrders,
  onSaveProfile,
  onSavePreferences,
  onAddAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onAddPaymentMethod,
  onDeletePaymentMethod,
}) => {
  // Edit profile state
  const [nameDraft, setNameDraft] = useState(user.name);
  const [emailDraft, setEmailDraft] = useState(user.email);
  const [phoneDraft, setPhoneDraft] = useState(user.phone);

  // Preferences state
  const [vegDraft, setVegDraft] = useState(user.preferences.veg);
  const [cuisinesDraft, setCuisinesDraft] = useState<string[]>(
    user.preferences.favorite_cuisines,
  );
  const [allergiesDraft, setAllergiesDraft] = useState(
    user.preferences.allergies.join(', '),
  );

  // Address state
  const [addrType, setAddrType] = useState<'home' | 'work' | 'other'>('home');
  const [addrText, setAddrText] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);

  // Payment modal state
  const [addPayModal, setAddPayModal] = useState<'card' | 'upi' | 'netbanking' | null>(null);
  const [payTitle, setPayTitle] = useState('');
  const [paySub, setPaySub] = useState('');
  const [payMeta, setPayMeta] = useState('');

  const openEditProfile = () => {
    setNameDraft(user.name);
    setEmailDraft(user.email);
    setPhoneDraft(user.phone);
    onChangeSubScreen('editProfile');
  };

  const openPreferences = () => {
    setVegDraft(user.preferences.veg);
    setCuisinesDraft(user.preferences.favorite_cuisines);
    setAllergiesDraft(user.preferences.allergies.join(', '));
    onChangeSubScreen('preferences');
  };

  if (subScreen === 'editProfile') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TouchableOpacity
          onPress={() => onChangeSubScreen('none')}
          style={[styles.backBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Text style={[styles.backBtnText, { color: theme.textPrimary }]}>
            ← Back to Profile
          </Text>
        </TouchableOpacity>
        <View style={[styles.surfaceCard, { backgroundColor: theme.surfaceBg }]}>
          <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
            Edit Profile
          </Text>
          <Text style={[styles.label, { color: theme.surfaceMuted }]}>Name *</Text>
          <TextInput
            value={nameDraft}
            onChangeText={setNameDraft}
            style={[styles.input, { color: theme.surfaceText }]}
          />
          <Text style={[styles.label, { color: theme.surfaceMuted }]}>Email *</Text>
          <TextInput
            value={emailDraft}
            onChangeText={setEmailDraft}
            keyboardType="email-address"
            style={[styles.input, { color: theme.surfaceText }]}
          />
          <Text style={[styles.label, { color: theme.surfaceMuted }]}>Phone *</Text>
          <TextInput
            value={phoneDraft}
            onChangeText={setPhoneDraft}
            keyboardType="phone-pad"
            style={[styles.input, { color: theme.surfaceText }]}
          />
          <TouchableOpacity
            onPress={async () => {
              await onSaveProfile(nameDraft, emailDraft, phoneDraft);
              onChangeSubScreen('none');
            }}
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.saveBtnText}>💾 Save Changes</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (subScreen === 'preferences') {
    const toggleCuisine = (c: string) => {
      setCuisinesDraft(prev =>
        prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c],
      );
    };
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TouchableOpacity
          onPress={() => onChangeSubScreen('none')}
          style={[styles.backBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Text style={[styles.backBtnText, { color: theme.textPrimary }]}>
            ← Back to Profile
          </Text>
        </TouchableOpacity>
        <View style={[styles.surfaceCard, { backgroundColor: theme.surfaceBg }]}>
          <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
            Food Preferences
          </Text>

          <View style={styles.switchRow}>
            <View>
              <Text style={[styles.switchTitle, { color: theme.surfaceText }]}>
                Vegetarian Only
              </Text>
              <Text style={[styles.switchSub, { color: theme.surfaceMuted }]}>
                Prefer pure veg meals & thalis
              </Text>
            </View>
            <Switch value={vegDraft} onValueChange={setVegDraft} />
          </View>

          <Text style={[styles.label, { color: theme.surfaceMuted, marginTop: 12 }]}>
            Favorite Cuisines
          </Text>
          <View style={styles.chipWrap}>
            {CUISINE_CHOICES.map(c => {
              const selected = cuisinesDraft.includes(c.key);
              return (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => toggleCuisine(c.key)}
                  style={[
                    styles.prefChip,
                    selected && { backgroundColor: theme.primary, borderColor: theme.primary },
                  ]}>
                  <Text
                    style={[
                      styles.prefChipText,
                      { color: selected ? '#FFFFFF' : theme.surfaceText },
                    ]}>
                    {selected ? '✓ ' : ''}
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { color: theme.surfaceMuted, marginTop: 12 }]}>
            Allergies (comma-separated)
          </Text>
          <TextInput
            value={allergiesDraft}
            onChangeText={setAllergiesDraft}
            placeholder="e.g., nuts, dairy, gluten"
            placeholderTextColor={theme.surfaceMuted}
            style={[styles.input, { color: theme.surfaceText }]}
          />

          <TouchableOpacity
            onPress={async () => {
              const allergies = allergiesDraft
                .split(',')
                .map(s => s.trim())
                .filter(Boolean);
              await onSavePreferences({
                veg: vegDraft,
                favorite_cuisines: cuisinesDraft,
                allergies,
              });
              onChangeSubScreen('none');
            }}
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.saveBtnText}>💾 Save Preferences</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (subScreen === 'addresses') {
    return (
      <MyAddressesView
        theme={theme}
        user={user}
        liveLocation={liveLocation}
        onBack={() => onChangeSubScreen('none')}
        onAddAddress={onAddAddress}
        onDeleteAddress={onDeleteAddress}
        onSetDefaultAddress={onSetDefaultAddress}
      />
    );
  }

  if (subScreen === 'payments') {
    const openModal = (type: 'card' | 'upi' | 'netbanking') => {
      setPayTitle(
        type === 'card' ? 'RuPay Card' : type === 'upi' ? 'UPI ID' : 'HDFC NetBanking',
      );
      setPaySub('');
      setPayMeta(type === 'card' ? 'Expires 12/28' : 'Active');
      setAddPayModal(type);
    };

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TouchableOpacity
          onPress={() => onChangeSubScreen('none')}
          style={[styles.backBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Text style={[styles.backBtnText, { color: theme.textPrimary }]}>
            ← Back to Profile
          </Text>
        </TouchableOpacity>

        <View style={[styles.surfaceCard, { backgroundColor: theme.surfaceBg }]}>
          <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
            Your Payment Methods
          </Text>
          {paymentMethods.map(pm => (
            <View key={pm.id} style={styles.addressCard}>
              <View style={styles.addrHeader}>
                <Text style={[styles.addrType, { color: theme.surfaceText }]}>
                  {pm.type === 'upi' ? '📱' : pm.type === 'netbanking' ? '🏦' : '💳'}{' '}
                  {pm.title}
                </Text>
                <TouchableOpacity onPress={() => onDeletePaymentMethod(pm.id)}>
                  <Text style={{ color: '#DC2626', fontWeight: '700', fontSize: 12 }}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.addrBody, { color: theme.surfaceMuted }]}>
                {pm.subtitle} · {pm.meta}
              </Text>
            </View>
          ))}

          <Text style={[styles.label, { color: theme.surfaceMuted, marginTop: 12 }]}>
            Add New Payment Method
          </Text>
          <View style={styles.chipWrap}>
            <TouchableOpacity
              onPress={() => openModal('card')}
              style={[styles.prefChip, { borderColor: theme.primary }]}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>
                + Add Card
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openModal('upi')}
              style={[styles.prefChip, { borderColor: theme.primary }]}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>
                + Add UPI
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => openModal('netbanking')}
              style={[styles.prefChip, { borderColor: theme.primary }]}>
              <Text style={{ color: theme.primary, fontWeight: '700' }}>
                + Net Banking
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Modal
          visible={addPayModal !== null}
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="fade"
          onRequestClose={() => setAddPayModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: theme.surfaceBg }]}>
              <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
                Add {addPayModal?.toUpperCase()}
              </Text>
              <TextInput
                value={payTitle}
                onChangeText={setPayTitle}
                placeholder="Label (e.g. Visa Card)"
                placeholderTextColor={theme.surfaceMuted}
                style={[styles.input, { color: theme.surfaceText }]}
              />
              <TextInput
                value={paySub}
                onChangeText={setPaySub}
                placeholder={
                  addPayModal === 'upi'
                    ? 'Enter UPI ID (e.g. name@okaxis)'
                    : 'Card / Account ending (e.g. **** 4321)'
                }
                placeholderTextColor={theme.surfaceMuted}
                style={[styles.input, { color: theme.surfaceText }]}
              />
              <View style={styles.modalBtns}>
                <TouchableOpacity
                  onPress={() => setAddPayModal(null)}
                  style={styles.cancelModalBtn}>
                  <Text style={{ color: '#374151', fontWeight: '700' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (!paySub.trim() || !addPayModal) return;
                    onAddPaymentMethod({
                      type: addPayModal,
                      title: payTitle.trim() || addPayModal.toUpperCase(),
                      subtitle: paySub.trim(),
                      meta: payMeta || 'Active',
                    });
                    setAddPayModal(null);
                  }}
                  style={[styles.saveModalBtn, { backgroundColor: theme.primary }]}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    );
  }

  const defaultAddr =
    user.addresses.find(a => a.is_default)?.address ||
    user.addresses[0]?.address ||
    'No default address set';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {/* Profile Hero Card matching profile.html */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
        ]}>
        <View style={[styles.avatarLg, { backgroundColor: theme.primary }]}>
          <Text style={styles.avatarLgText}>
            {(user.name || 'U').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.userName, { color: theme.textPrimary }]}>
          {user.name}
        </Text>
        <Text style={[styles.userContact, { color: theme.textSecondary }]}>
          {[user.email, user.phone].filter(Boolean).join(' · ') || 'Guest mode'}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              {user.total_orders}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Orders
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statVal, { color: theme.textPrimary }]}>
              ₹{user.total_spent}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Total Spent
            </Text>
          </View>
        </View>
      </View>

      {/* Navigation List */}
      <View style={[styles.surfaceCard, { backgroundColor: theme.surfaceBg }]}>
        {[
          { icon: '✏️', title: 'Edit Profile', onPress: openEditProfile },
          { icon: '❤️', title: 'Food Preferences', onPress: openPreferences },
          {
            icon: '📍',
            title: 'Manage Addresses',
            onPress: () => onChangeSubScreen('addresses'),
          },
          {
            icon: '💳',
            title: 'Payment Methods',
            onPress: () => onChangeSubScreen('payments'),
          },
          { icon: '🛍️', title: 'Order History', onPress: onOpenOrders },
        ].map((row, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={row.onPress}
            style={styles.navRow}>
            <Text style={styles.navIcon}>{row.icon}</Text>
            <Text style={[styles.navTitle, { color: theme.surfaceText }]}>
              {row.title}
            </Text>
            <Text style={[styles.chevron, { color: theme.surfaceMuted }]}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 110 },
  backBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
  },
  backBtnText: { fontSize: 13, fontWeight: '700' },
  heroCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarLg: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarLgText: { color: '#FFFFFF', fontSize: 28, fontWeight: '800' },
  userName: { fontSize: 20, fontWeight: '800' },
  userContact: { fontSize: 12, marginTop: 3 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    width: '100%',
    justifyContent: 'space-around',
  },
  statBox: { alignItems: 'center' },
  statVal: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 12 },
  statDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.3)' },
  surfaceCard: {
    borderRadius: 16,
    padding: 15,
    marginBottom: 14,
    elevation: 3,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.14)',
    gap: 12,
  },
  navIcon: { fontSize: 17 },
  navTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  chevron: { fontSize: 20, fontWeight: '700' },
  detailLine: { fontSize: 13, marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 12,
  },
  saveBtn: {
    marginTop: 4,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 6,
  },
  switchTitle: { fontSize: 14, fontWeight: '700' },
  switchSub: { fontSize: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  prefChip: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  prefChipText: { fontSize: 12, fontWeight: '700' },
  addressCard: {
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.2)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  addrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  addrType: { fontSize: 13, fontWeight: '800' },
  defaultBadge: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  defaultBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  addrBody: { fontSize: 13 },
  addrActions: { flexDirection: 'row', gap: 14, marginTop: 8 },
  smallBtn: { paddingVertical: 2 },
  smallBtnText: { fontSize: 12, fontWeight: '700' },
  serverHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { borderRadius: 16, padding: 18 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelModalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
  },
  saveModalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
});
