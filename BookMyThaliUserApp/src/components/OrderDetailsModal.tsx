import React from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { Order, UserProfile } from '../types';
import { NativePopSheetBackdrop } from './PopSheetBackdrop';
import { ThemeBackground } from './ThemeBackground';

interface Props {
  visible: boolean;
  theme: AppThemeColors;
  order: Order | null;
  user: UserProfile;
  fallbackAddress: string;
  onClose: () => void;
  onRaiseComplaint: (order: Order) => void;
  onCopyOrderId: (orderId: string) => void;
}

function formatFullDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const datePart = d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return `${datePart} at ${timePart}`;
  } catch {
    return iso;
  }
}

function maskPhone(phone?: string): string {
  if (!phone) return '970829XXXX';
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 10) {
    return `${digits.slice(0, 6)}XXXX`;
  }
  return phone;
}

export const OrderDetailsModal: React.FC<Props> = ({
  visible,
  theme,
  order,
  user,
  fallbackAddress,
  onClose,
  onRaiseComplaint,
  onCopyOrderId,
}) => {
  if (!order) return null;

  const isDark = theme.mode === 'dark';
  const popSheetBg = isDark ? '#26345A' : '#FF7B39';

  const itemTotal = order.order_items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const gst = Number((itemTotal * 0.05).toFixed(2));
  const packagingFee = 15.0;
  const deliveryFee = order.delivery_type === 'instant' ? 35.0 : 20.0;
  const platformFee = 6.0;
  const computedTotal = Number(
    (itemTotal + gst + packagingFee + deliveryFee + platformFee).toFixed(2),
  );
  const paidAmount =
    order.total_amount > 0 ? Number(order.total_amount.toFixed(2)) : computedTotal;
  const adjustment = Number((paidAmount - computedTotal).toFixed(2));

  const statusMeta = (() => {
    if (order.status === 'delivered') {
      return { icon: '🛍️', label: 'Order was delivered', bg: 'rgba(34,197,94,0.2)' };
    }
    if (order.status === 'on-the-way') {
      return { icon: '🚚', label: 'Order is on the way', bg: 'rgba(59,130,246,0.2)' };
    }
    return { icon: '🍳', label: 'Order is being prepared', bg: 'rgba(245,158,11,0.2)' };
  })();

  const customerName = order.user_name || user.name || 'MakeMyThali User';
  const deliveryAddr = order.delivery_address || fallbackAddress;

  const cardThemeStyle = {
    backgroundColor: theme.cardBg,
    borderColor: theme.cardBorder,
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <ThemeBackground theme={theme}>
        <View style={styles.root}>
          {/* Top Pop Sheet Header matching app theme & status bar */}
          <View
            style={[
              styles.popHeaderWrap,
              { paddingTop: (StatusBar.currentHeight ?? 28) + 8 },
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

            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={styles.backBtn}>
                <Text style={styles.backIcon}>←</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Order Details</Text>
              <TouchableOpacity
                onPress={() => onRaiseComplaint(order)}
                style={styles.supportBtn}>
                <Text style={styles.supportIcon}>💬</Text>
                <Text style={styles.supportText}>Support</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cutoutSlot}>
              <View style={styles.notchLine} />
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            nestedScrollEnabled
            overScrollMode="always"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* 1. Status Card */}
            <View style={[styles.card, cardThemeStyle]}>
              <View style={styles.statusRow}>
                <View style={[styles.iconCircle, { backgroundColor: statusMeta.bg }]}>
                  <Text style={styles.statusEmoji}>{statusMeta.icon}</Text>
                </View>
                <Text style={[styles.statusLabel, { color: theme.textPrimary }]}>
                  {statusMeta.label}
                </Text>
              </View>
            </View>

            {/* 2. Kitchen & Items Card */}
            <View style={[styles.card, cardThemeStyle]}>
              <View style={styles.kitchenRow}>
                <View style={styles.kitchenThumb}>
                  <Text style={styles.kitchenThumbEmoji}>🍛</Text>
                </View>
                <View style={styles.kitchenInfo}>
                  <Text style={[styles.kitchenName, { color: theme.textPrimary }]}>
                    {order.thali_name || 'MakeMyThali Fresh Kitchen'}
                  </Text>
                  <Text
                    style={[styles.kitchenAddr, { color: theme.textSecondary }]}
                    numberOfLines={1}>
                    {deliveryAddr}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => Linking.openURL('tel:+919876543210').catch(() => {})}
                  style={styles.callBtn}>
                  <Text style={styles.callIcon}>📞</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.divider} />

              <TouchableOpacity
                onPress={() => onCopyOrderId(order._id)}
                activeOpacity={0.7}
                style={styles.orderIdRow}>
                <Text style={[styles.orderIdText, { color: theme.textSecondary }]}>
                  Order ID: #{order._id}
                </Text>
                <Text style={[styles.copyIcon, { color: theme.textSecondary }]}>
                  ❐
                </Text>
              </TouchableOpacity>

              {order.order_items.map((item, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <View style={styles.vegBox}>
                      <View style={styles.vegDot} />
                    </View>
                    <Text style={[styles.itemName, { color: theme.textPrimary }]}>
                      {item.quantity} x {item.name}
                    </Text>
                  </View>
                  <Text style={[styles.itemPrice, { color: theme.priceColor }]}>
                    ₹{(item.price * item.quantity).toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>

            {/* 3. Bill Summary Card */}
            <View style={[styles.card, cardThemeStyle]}>
              <View style={styles.billHeaderRow}>
                <View style={styles.billIconCircle}>
                  <Text style={styles.billIcon}>🧾</Text>
                </View>
                <Text style={[styles.billTitle, { color: theme.textPrimary }]}>
                  Bill Summary
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                  Item total
                </Text>
                <Text style={[styles.billVal, { color: theme.textPrimary }]}>
                  ₹{itemTotal.toFixed(2)}
                </Text>
              </View>

              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                  GST (govt. taxes)
                </Text>
                <Text style={[styles.billVal, { color: theme.textPrimary }]}>
                  ₹{gst.toFixed(2)}
                </Text>
              </View>

              <View style={styles.billRow}>
                <View style={styles.billSubWrap}>
                  <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                    Kitchen packaging charges
                  </Text>
                  <Text style={[styles.billSub, { color: theme.textSecondary }]}>
                    This is decided &amp; charged by the kitchen
                  </Text>
                </View>
                <Text style={[styles.billVal, { color: theme.textPrimary }]}>
                  ₹{packagingFee.toFixed(2)}
                </Text>
              </View>

              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                  Delivery partner fee
                </Text>
                <Text style={[styles.billVal, { color: theme.textPrimary }]}>
                  ₹{deliveryFee.toFixed(2)}
                </Text>
              </View>

              <View style={styles.billRow}>
                <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                  Platform fee
                </Text>
                <Text style={[styles.billVal, { color: theme.textPrimary }]}>
                  ₹{platformFee.toFixed(2)}
                </Text>
              </View>

              {Math.abs(adjustment) >= 0.01 && (
                <View style={styles.billRow}>
                  <Text style={[styles.billLabel, { color: theme.textPrimary }]}>
                    {adjustment < 0 ? 'Offer / Discount applied' : 'Rounding / Extras'}
                  </Text>
                  <Text
                    style={[
                      styles.billVal,
                      { color: adjustment < 0 ? '#16A34A' : theme.textPrimary },
                    ]}>
                    {adjustment < 0
                      ? `-₹${Math.abs(adjustment).toFixed(2)}`
                      : `₹${adjustment.toFixed(2)}`}
                  </Text>
                </View>
              )}

              <View style={styles.divider} />

              <View style={styles.paidRow}>
                <Text style={[styles.paidLabel, { color: theme.textPrimary }]}>
                  Paid
                </Text>
                <Text style={[styles.paidVal, { color: theme.priceColor }]}>
                  ₹{paidAmount.toFixed(2)}
                </Text>
              </View>
            </View>

            {/* 4. Customer, Payment & Delivery Info Card */}
            <View style={[styles.card, cardThemeStyle]}>
              <View style={styles.customerRow}>
                <View
                  style={[styles.avatarCircle, { backgroundColor: theme.primary }]}>
                  <Text style={styles.avatarText}>
                    {customerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.customerName, { color: theme.textPrimary }]}>
                    {customerName}
                  </Text>
                  <Text
                    style={[styles.customerPhone, { color: theme.textSecondary }]}>
                    {maskPhone(user.phone)}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.metaRow}>
                <Text style={styles.metaIcon}>💳</Text>
                <View style={styles.metaBody}>
                  <Text style={[styles.metaTitle, { color: theme.textPrimary }]}>
                    Payment method
                  </Text>
                  <Text style={[styles.metaSub, { color: theme.textSecondary }]}>
                    Paid via: UPI / Cashfree
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaIcon}>📅</Text>
                <View style={styles.metaBody}>
                  <Text style={[styles.metaTitle, { color: theme.textPrimary }]}>
                    Payment date
                  </Text>
                  <Text style={[styles.metaSub, { color: theme.textSecondary }]}>
                    {formatFullDateTime(order.created_at)}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <Text style={styles.metaIcon}>📍</Text>
                <View style={styles.metaBody}>
                  <Text style={[styles.metaTitle, { color: theme.textPrimary }]}>
                    Delivery address
                  </Text>
                  <Text style={[styles.metaSub, { color: theme.textSecondary }]}>
                    {deliveryAddr}
                  </Text>
                </View>
              </View>
            </View>

            {/* 5. FSSAI Footer */}
            <View style={styles.fssaiWrap}>
              <Text style={[styles.fssaiLogo, { color: theme.textSecondary }]}>
                fssai
              </Text>
              <Text style={[styles.fssaiLic, { color: theme.textSecondary }]}>
                Lic. No. 23326011002547
              </Text>
            </View>
          </ScrollView>
        </View>
      </ThemeBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  popHeaderWrap: {
    paddingHorizontal: 14,
    paddingBottom: 2,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  supportIcon: {
    fontSize: 13,
  },
  supportText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cutoutSlot: {
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notchLine: {
    width: 44,
    height: 4,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 80,
  },
  card: {
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusEmoji: {
    fontSize: 18,
  },
  statusLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  kitchenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  kitchenThumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kitchenThumbEmoji: {
    fontSize: 22,
  },
  kitchenInfo: {
    flex: 1,
  },
  kitchenName: {
    fontSize: 16,
    fontWeight: '800',
  },
  kitchenAddr: {
    fontSize: 12,
    marginTop: 2,
  },
  callBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  callIcon: {
    fontSize: 15,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginVertical: 12,
  },
  orderIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  orderIdText: {
    fontSize: 13,
    fontWeight: '600',
  },
  copyIcon: {
    fontSize: 13,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  vegBox: {
    width: 15,
    height: 15,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: '#1E8E3E',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#1E8E3E',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '800',
  },
  billHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  billIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  billIcon: {
    fontSize: 16,
  },
  billTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 5,
  },
  billSubWrap: {
    flex: 1,
    paddingRight: 10,
  },
  billLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  billSub: {
    fontSize: 12,
    marginTop: 2,
  },
  billVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  paidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paidLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  paidVal: {
    fontSize: 17,
    fontWeight: '900',
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
  },
  customerPhone: {
    fontSize: 13,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  metaIcon: {
    fontSize: 16,
    marginTop: 2,
  },
  metaBody: {
    flex: 1,
  },
  metaTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  metaSub: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  fssaiWrap: {
    marginTop: 6,
    paddingHorizontal: 4,
  },
  fssaiLogo: {
    fontSize: 22,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.5,
  },
  fssaiLic: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
