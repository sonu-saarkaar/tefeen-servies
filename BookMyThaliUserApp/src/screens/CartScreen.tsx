import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MyAddressesView } from '../components/MyAddressesView';
import {
  ALL_PAYMENT_OPTIONS,
  PaymentMethodsModal,
} from '../components/PaymentMethodsModal';
import { ThemeBackground } from '../components/ThemeBackground';
import { getFoodImageSource } from '../data/fallbackData';
import { ThaliNative } from '../native/ThaliNative';
import { MakeMyThaliApi } from '../services/api';
import { AppThemeColors } from '../theme/themes';
import { CartItem, MealType, UserProfile } from '../types';

export type CartPaymentMethod = 'cashfree' | 'pay_after_delivery';

interface Props {
  theme: AppThemeColors;
  mealType: MealType;
  apiUrl: string;
  cart: CartItem[];
  user: UserProfile;
  defaultAddress: string;
  liveLocation?: string;
  navBarHeightDp?: number;
  onBack: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onAddAddress: (type: string, address: string, isDefault: boolean) => Promise<void>;
  onDeleteAddress: (index: number) => Promise<void>;
  onSetDefaultAddress: (index: number) => Promise<void>;
  onCheckout: (params: {
    deliveryType: 'regular' | 'instant';
    promoCode: string;
    promoDiscount: number;
    finalTotal: number;
    paymentMethod: CartPaymentMethod;
  }) => Promise<void>;
}

export const CartScreen: React.FC<Props> = ({
  theme,
  mealType,
  apiUrl,
  cart,
  user,
  defaultAddress,
  liveLocation,
  navBarHeightDp = 0,
  onBack,
  onUpdateQty,
  onRemoveItem,
  onAddAddress,
  onDeleteAddress,
  onSetDefaultAddress,
  onCheckout,
}) => {
  const [addressModalVisible, setAddressModalVisible] = useState(false);
  const [deliveryType, setDeliveryType] = useState<'regular' | 'instant'>('regular');
  const [selectedPayOptionId, setSelectedPayOptionId] = useState('upi_gpay');
  const [defaultPayOptionId, setDefaultPayOptionId] = useState('upi_gpay');
  const [paymentMethod, setPaymentMethod] = useState<CartPaymentMethod>('cashfree');
  const [paymentPickerVisible, setPaymentPickerVisible] = useState(false);

  useEffect(() => {
    ThaliNative.getStorageItem('bookmythali_default_pay_option').then(saved => {
      if (saved) {
        const found = ALL_PAYMENT_OPTIONS.find(o => o.id === saved);
        if (found) {
          setSelectedPayOptionId(found.id);
          setDefaultPayOptionId(found.id);
          setPaymentMethod(found.gatewayType);
        }
      }
    });
  }, []);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [freeDeliveryApplied, setFreeDeliveryApplied] = useState(false);
  const [promoStatus, setPromoStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const deliveryFee =
    deliveryType === 'instant' && !freeDeliveryApplied ? 50 : 0;

  const finalTotal = Math.max(0, subtotal + deliveryFee - promoDiscount);

  const applyPromo = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    if (!code) return;
    setPromoInput(code);

    try {
      const res = await MakeMyThaliApi.validateOffer(apiUrl, {
        code,
        subtotal,
        delivery_type: deliveryType,
      });
      if (res.valid) {
        setAppliedPromoCode(code);
        setFreeDeliveryApplied(res.free_delivery);
        setPromoDiscount(res.free_delivery ? 0 : res.discount);
        setPromoStatus({ ok: true, message: res.message });
      } else {
        setAppliedPromoCode('');
        setFreeDeliveryApplied(false);
        setPromoDiscount(0);
        setPromoStatus({ ok: false, message: res.message });
      }
    } catch {
      // Offline fallback matching cart.html logic
      if (code === 'WELCOME20') {
        const discount = Math.min(100, subtotal * 0.2);
        setAppliedPromoCode(code);
        setFreeDeliveryApplied(false);
        setPromoDiscount(Number(discount.toFixed(2)));
        setPromoStatus({
          ok: true,
          message: 'Promo code applied! 20% off (max ₹100)',
        });
      } else if (code === 'FREEDEL') {
        if (subtotal < 299) {
          setAppliedPromoCode('');
          setFreeDeliveryApplied(false);
          setPromoDiscount(0);
          setPromoStatus({
            ok: false,
            message: 'Minimum order ₹299 required for FREEDEL',
          });
        } else {
          setAppliedPromoCode(code);
          setFreeDeliveryApplied(true);
          setPromoDiscount(0);
          setPromoStatus({ ok: true, message: 'Free delivery applied!' });
        }
      } else {
        setAppliedPromoCode('');
        setFreeDeliveryApplied(false);
        setPromoDiscount(0);
        setPromoStatus({ ok: false, message: 'Invalid promo code' });
      }
    }
  };

  const handleCheckoutPress = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      await onCheckout({
        deliveryType,
        promoCode: appliedPromoCode,
        promoDiscount,
        finalTotal,
        paymentMethod,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isDark = theme.mode === 'dark';
  const pillBg = isDark ? 'rgba(22, 30, 56, 0.88)' : 'rgba(255, 255, 255, 0.88)';
  const pillBorder = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.85)';
  const payBtnBg = isDark ? 'rgba(99, 102, 241, 0.92)' : 'rgba(234, 88, 12, 0.92)';
  const selectedPayOption =
    ALL_PAYMENT_OPTIONS.find(o => o.id === selectedPayOptionId) ||
    ALL_PAYMENT_OPTIONS[0];

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: cart.length > 0 ? Math.max(120, navBarHeightDp + 100) : 40 },
        ]}
        showsVerticalScrollIndicator={false}>
      {/* Cart Hero Header matching cart.html */}
      <View
        style={[
          styles.cartHero,
          { backgroundColor: theme.primary },
        ]}>
        <Text style={styles.cartHeroTitle}>Your Cart</Text>
        <Text style={styles.cartHeroSub}>
          Regular:{' '}
          {mealType === 'lunch' ? '12:00 PM - 2:00 PM' : '8:00 PM - 10:00 PM'} ·
          ⚡ Instant: 30 mins
        </Text>
      </View>

      {cart.length === 0 ? (
        <View
          style={[
            styles.surfaceCard,
            { backgroundColor: theme.surfaceBg },
          ]}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={[styles.emptyTitle, { color: theme.surfaceText }]}>
            Your cart is empty
          </Text>
          <Text style={[styles.emptySub, { color: theme.surfaceMuted }]}>
            Add some delicious food items or build your custom thali!
          </Text>
          <TouchableOpacity
            onPress={onBack}
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.primaryBtnText}>Continue Shopping</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Cart Items */}
          <View
            style={[
              styles.surfaceCard,
              { backgroundColor: theme.surfaceBg },
            ]}>
            <Text style={[styles.cardHeading, { color: theme.surfaceText }]}>
              Cart Items ({cart.reduce((s, i) => s + i.quantity, 0)})
            </Text>
            {cart.map(item => (
              <View key={item.id} style={styles.cartItemRow}>
                <Image
                  source={getFoodImageSource(item.name, undefined, apiUrl)}
                  style={styles.itemImg}
                />
                <View style={styles.itemMeta}>
                  <Text style={[styles.itemName, { color: theme.surfaceText }]}>
                    {item.name}
                  </Text>
                  {item.thaliSummary ? (
                    <Text
                      style={[styles.thaliBreakdown, { color: theme.surfaceMuted }]}>
                      {item.thaliSummary}
                    </Text>
                  ) : null}
                  <Text style={[styles.itemUnitPrice, { color: theme.primary }]}>
                    ₹{item.price.toFixed(0)} each
                  </Text>
                </View>

                <View style={styles.qtyControls}>
                  <TouchableOpacity
                    onPress={() => onUpdateQty(item.id, -1)}
                    style={styles.qtyBtn}>
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={[styles.qtyVal, { color: theme.surfaceText }]}>
                    {item.quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onUpdateQty(item.id, 1)}
                    style={styles.qtyBtn}>
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => onRemoveItem(item.id)}
                  style={styles.trashBtn}>
                  <Text style={styles.trashText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* Delivery Address Box above Delivery Options */}
          <View
            style={[
              styles.surfaceCard,
              { backgroundColor: theme.surfaceBg },
            ]}>
            {user.addresses.length === 0 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setAddressModalVisible(true)}
                style={styles.addAddressBox}>
                <Text style={styles.addAddrPlus}>+</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.addAddrBoxTitle, { color: theme.primary }]}>
                    Add Address
                  </Text>
                  <Text style={[styles.addAddrBoxSub, { color: theme.surfaceMuted }]}>
                    Add your delivery address to continue
                  </Text>
                </View>
                <Text style={[styles.addAddrChevron, { color: theme.surfaceMuted }]}>
                  ›
                </Text>
              </TouchableOpacity>
            ) : (
              (() => {
                const activeAddr =
                  user.addresses.find(a => a.is_default) || user.addresses[0];
                const t = activeAddr.type.toLowerCase();
                const typeIcon = t === 'home' ? '🏠' : t === 'work' ? '💼' : '📍';
                const typeLabel =
                  t === 'home'
                    ? 'Home'
                    : t === 'work'
                    ? 'Work'
                    : activeAddr.type.charAt(0).toUpperCase() +
                      activeAddr.type.slice(1);
                return (
                  <View>
                    <View style={styles.addrTopRow}>
                      <Text
                        style={[styles.addrUserLine, { color: theme.surfaceText }]}
                        numberOfLines={1}>
                        {[user.name, user.phone].filter(Boolean).join(' · ')}
                      </Text>
                      <TouchableOpacity
                        onPress={() => setAddressModalVisible(true)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text
                          style={[styles.changeAddrText, { color: theme.primary }]}>
                          Change
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text
                      style={[styles.addrTypeLine, { color: theme.surfaceText }]}>
                      {typeIcon} {typeLabel}
                    </Text>
                    <Text
                      style={[styles.addrFullText, { color: theme.surfaceMuted }]}>
                      {activeAddr.address}
                    </Text>
                  </View>
                );
              })()
            )}
          </View>

          {/* Delivery Options matching cart.html */}
          <View
            style={[
              styles.surfaceCard,
              { backgroundColor: theme.surfaceBg },
            ]}>
            <Text style={[styles.cardHeading, { color: theme.surfaceText }]}>
              Delivery Options
            </Text>
            <Text style={[styles.addressPreview, { color: theme.surfaceMuted }]}>
              Delivering to: {defaultAddress}
            </Text>

            <TouchableOpacity
              onPress={() => setDeliveryType('regular')}
              style={[
                styles.radioCard,
                deliveryType === 'regular' && { borderColor: theme.primary },
              ]}>
              <View
                style={[
                  styles.radioDot,
                  deliveryType === 'regular' && { backgroundColor: theme.primary },
                ]}
              />
              <View style={styles.radioMeta}>
                <Text style={[styles.radioTitle, { color: theme.surfaceText }]}>
                  🕒 Regular Delivery (Free)
                </Text>
                <Text style={[styles.radioSub, { color: theme.surfaceMuted }]}>
                  {mealType === 'lunch'
                    ? '12:00 PM - 2:00 PM'
                    : '8:00 PM - 10:00 PM'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setDeliveryType('instant')}
              style={[
                styles.radioCard,
                deliveryType === 'instant' && { borderColor: theme.primary },
              ]}>
              <View
                style={[
                  styles.radioDot,
                  deliveryType === 'instant' && { backgroundColor: theme.primary },
                ]}
              />
              <View style={styles.radioMeta}>
                <Text style={[styles.radioTitle, { color: theme.surfaceText }]}>
                  ⚡ Instant Delivery (+₹50)
                </Text>
                <Text style={[styles.radioSub, { color: theme.surfaceMuted }]}>
                  Up to 30 minutes express delivery
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Promo Code */}
          <View
            style={[
              styles.surfaceCard,
              { backgroundColor: theme.surfaceBg },
            ]}>
            <Text style={[styles.cardHeading, { color: theme.surfaceText }]}>
              Promo Code
            </Text>
            <View style={styles.promoInputRow}>
              <TextInput
                value={promoInput}
                onChangeText={setPromoInput}
                autoCapitalize="characters"
                placeholder="Enter promo code (e.g. WELCOME20)"
                placeholderTextColor={theme.surfaceMuted}
                style={[
                  styles.promoInput,
                  { color: theme.surfaceText, borderColor: '#D1D5DB' },
                ]}
              />
              <TouchableOpacity
                onPress={() => applyPromo()}
                style={[styles.applyBtn, { backgroundColor: theme.primary }]}>
                <Text style={styles.applyBtnText}>Apply</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.quickPromos}>
              {['WELCOME20', 'FREEDEL'].map(code => (
                <TouchableOpacity
                  key={code}
                  onPress={() => applyPromo(code)}
                  style={styles.promoPill}>
                  <Text style={[styles.promoPillText, { color: theme.primary }]}>
                    Tap to use {code}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {promoStatus && (
              <Text
                style={[
                  styles.promoMsg,
                  { color: promoStatus.ok ? '#16A34A' : '#DC2626' },
                ]}>
                {promoStatus.message}
              </Text>
            )}
          </View>

          {/* Order Summary */}
          <View
            style={[
              styles.surfaceCard,
              { backgroundColor: theme.surfaceBg },
            ]}>
            <Text style={[styles.cardHeading, { color: theme.surfaceText }]}>
              Order Summary
            </Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.surfaceMuted }]}>
                Subtotal
              </Text>
              <Text style={[styles.summaryVal, { color: theme.surfaceText }]}>
                ₹{subtotal.toFixed(0)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.surfaceMuted }]}>
                Delivery Fee
              </Text>
              <Text style={[styles.summaryVal, { color: theme.surfaceText }]}>
                ₹{deliveryFee}
              </Text>
            </View>
            {promoDiscount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: '#16A34A' }]}>
                  Promo Discount ({appliedPromoCode})
                </Text>
                <Text style={[styles.summaryVal, { color: '#16A34A' }]}>
                  −₹{promoDiscount.toFixed(0)}
                </Text>
              </View>
            )}
            <View style={styles.totalDivider} />
            <View style={styles.summaryRow}>
              <Text style={[styles.totalLabel, { color: theme.surfaceText }]}>
                Total
              </Text>
              <Text style={[styles.totalVal, { color: theme.primary }]}>
                ₹{finalTotal.toFixed(0)}
              </Text>
            </View>
          </View>
        </>
      )}
      </ScrollView>

      {/* Fixed Translucent 2-Section Footer matching CurvedBottomNav */}
      {cart.length > 0 && (
        <View
          pointerEvents="box-none"
          style={[
            styles.floatingFooter,
            { paddingBottom: Math.max(14, navBarHeightDp + 8) },
          ]}>
          <View style={styles.footerRow}>
            {/* Left Section: Payment Method Selector */}
            <TouchableOpacity
              activeOpacity={0.86}
              onPress={() => setPaymentPickerVisible(true)}
              style={[
                styles.methodPill,
                {
                  backgroundColor: pillBg,
                  borderColor: pillBorder,
                },
              ]}>
              <Text
                numberOfLines={1}
                style={[styles.methodCaption, { color: theme.surfaceMuted }]}>
                Payment Method ▾
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.methodName, { color: theme.surfaceText }]}>
                {selectedPayOption.icon} {selectedPayOption.label}
              </Text>
            </TouchableOpacity>

            {/* Right Section: Proceed to Pay */}
            <TouchableOpacity
              activeOpacity={0.88}
              disabled={submitting}
              onPress={handleCheckoutPress}
              style={[
                styles.proceedPill,
                {
                  backgroundColor: payBtnBg,
                  borderColor: pillBorder,
                  opacity: submitting ? 0.72 : 1,
                },
              ]}>
              <Text numberOfLines={1} style={styles.proceedTitle}>
                {submitting ? 'Processing...' : 'Proceed to Pay'}
              </Text>
              <Text numberOfLines={1} style={styles.proceedAmount}>
                ₹{finalTotal.toFixed(0)} →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* My Addresses Full-Screen Modal for Add / Change */}
      <Modal
        visible={addressModalVisible}
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setAddressModalVisible(false)}>
        <ThemeBackground theme={theme}>
          <View style={{ flex: 1, paddingTop: 28 }}>
            <MyAddressesView
              theme={theme}
              user={user}
              liveLocation={liveLocation}
              onBack={() => setAddressModalVisible(false)}
              onAddAddress={onAddAddress}
              onDeleteAddress={onDeleteAddress}
              onSetDefaultAddress={onSetDefaultAddress}
              onSelectAddress={() => setAddressModalVisible(false)}
            />
          </View>
        </ThemeBackground>
      </Modal>

      {/* Full-Page Cashfree A-to-Z & Pay After Delivery Selector */}
      <PaymentMethodsModal
        visible={paymentPickerVisible}
        theme={theme}
        selectedOptionId={selectedPayOptionId}
        defaultOptionId={defaultPayOptionId}
        amount={finalTotal}
        onClose={() => setPaymentPickerVisible(false)}
        onSelectOption={(option, saveAsDefault) => {
          setSelectedPayOptionId(option.id);
          setPaymentMethod(option.gatewayType);
          if (saveAsDefault) {
            setDefaultPayOptionId(option.id);
            ThaliNative.saveStorageItem('bookmythali_default_pay_option', option.id);
          }
          setPaymentPickerVisible(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 110 },
  cartHero: {
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  cartHeroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  cartHeroSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  surfaceCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    elevation: 3,
  },
  emptyIcon: { fontSize: 48, textAlign: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  primaryBtn: {
    paddingVertical: 12,
    borderRadius: 22,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cardHeading: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.16)',
    gap: 10,
  },
  itemImg: { width: 52, height: 52, borderRadius: 10 },
  itemMeta: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '700' },
  thaliBreakdown: { fontSize: 11, marginTop: 2 },
  itemUnitPrice: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  qtyVal: { minWidth: 20, textAlign: 'center', fontWeight: '700', fontSize: 14 },
  trashBtn: { padding: 4 },
  trashText: { fontSize: 16 },
  addressPreview: { fontSize: 12, marginBottom: 10 },
  addAddressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  addAddrPlus: {
    fontSize: 24,
    fontWeight: '700',
    color: '#E23744',
    width: 28,
    textAlign: 'center',
  },
  addAddrBoxTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  addAddrBoxSub: {
    fontSize: 12,
    marginTop: 2,
  },
  addAddrChevron: {
    fontSize: 22,
    fontWeight: '600',
  },
  addrTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  addrUserLine: {
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
    paddingRight: 8,
  },
  changeAddrText: {
    fontSize: 13,
    fontWeight: '800',
  },
  addrTypeLine: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  addrFullText: {
    fontSize: 12,
    lineHeight: 17,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(128,128,128,0.25)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#9CA3AF',
  },
  radioMeta: { flex: 1 },
  radioTitle: { fontSize: 14, fontWeight: '700' },
  radioSub: { fontSize: 12, marginTop: 2 },
  promoInputRow: { flexDirection: 'row', gap: 8 },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  applyBtn: {
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  quickPromos: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  promoPill: {
    backgroundColor: 'rgba(255,107,53,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  promoPillText: { fontSize: 11, fontWeight: '700' },
  promoMsg: { marginTop: 8, fontSize: 12, fontWeight: '600' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: { fontSize: 14 },
  summaryVal: { fontSize: 14, fontWeight: '700' },
  totalDivider: {
    height: 1,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginVertical: 8,
  },
  totalLabel: { fontSize: 17, fontWeight: '800' },
  totalVal: { fontSize: 20, fontWeight: '800' },
  floatingFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingTop: 8,
    backgroundColor: 'transparent',
    zIndex: 30,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodPill: {
    flex: 1.15,
    height: 62,
    borderRadius: 34,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  methodCaption: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  methodName: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  proceedPill: {
    flex: 1,
    height: 62,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  proceedTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  proceedAmount: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    padding: 20,
    elevation: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  methodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  methodOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  methodOptionIcon: {
    fontSize: 22,
  },
  methodOptionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  methodOptionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  radioCircle: {
    fontSize: 18,
    fontWeight: '800',
    marginLeft: 8,
  },
  modalCloseBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginTop: 4,
  },
  modalCloseText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
