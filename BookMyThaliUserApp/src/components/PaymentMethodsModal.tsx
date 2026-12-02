import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppThemeColors } from '../theme/themes';
import { ThemeBackground } from './ThemeBackground';

export interface CashfreeMethodOption {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  gatewayType: 'cashfree' | 'pay_after_delivery';
  section: 'UPI' | 'CARDS' | 'WALLETS' | 'NETBANKING' | 'PAY LATER' | 'CASH';
}

export const ALL_PAYMENT_OPTIONS: CashfreeMethodOption[] = [
  {
    id: 'upi_gpay',
    label: 'Google Pay (GPay)',
    subtitle: 'Instant UPI payment via Cashfree',
    icon: '🟢',
    gatewayType: 'cashfree',
    section: 'UPI',
  },
  {
    id: 'upi_phonepe',
    label: 'PhonePe UPI',
    subtitle: 'Fast 1-tap PhonePe UPI checkout',
    icon: '🟣',
    gatewayType: 'cashfree',
    section: 'UPI',
  },
  {
    id: 'upi_paytm',
    label: 'Paytm UPI',
    subtitle: 'Pay via Paytm UPI app',
    icon: '🔵',
    gatewayType: 'cashfree',
    section: 'UPI',
  },
  {
    id: 'upi_bhim',
    label: 'BHIM / Enter Any UPI ID',
    subtitle: 'Pay with any @upi handle',
    icon: '📲',
    gatewayType: 'cashfree',
    section: 'UPI',
  },
  {
    id: 'card_all',
    label: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay, Amex via Cashfree',
    icon: '💳',
    gatewayType: 'cashfree',
    section: 'CARDS',
  },
  {
    id: 'wallet_amazon',
    label: 'Amazon Pay Wallet',
    subtitle: 'Link & pay with Amazon Pay balance',
    icon: '🟠',
    gatewayType: 'cashfree',
    section: 'WALLETS',
  },
  {
    id: 'wallet_paytm',
    label: 'Paytm Wallet',
    subtitle: 'Quick checkout via Paytm Wallet',
    icon: '💼',
    gatewayType: 'cashfree',
    section: 'WALLETS',
  },
  {
    id: 'wallet_mobikwik',
    label: 'Mobikwik / Freecharge',
    subtitle: 'Pay using other supported wallets',
    icon: '👛',
    gatewayType: 'cashfree',
    section: 'WALLETS',
  },
  {
    id: 'nb_hdfc',
    label: 'HDFC / ICICI / SBI / Axis',
    subtitle: 'All major Indian banks Netbanking',
    icon: '🏦',
    gatewayType: 'cashfree',
    section: 'NETBANKING',
  },
  {
    id: 'paylater_cashfree',
    label: 'Cashfree Pay Later / EMI',
    subtitle: 'Simpl, LazyPay & No-Cost EMI',
    icon: '⏳',
    gatewayType: 'cashfree',
    section: 'PAY LATER',
  },
  {
    id: 'pay_after_delivery',
    label: 'Pay After Delivery (Cash / UPI)',
    subtitle: 'Pay directly when your meal arrives',
    icon: '💵',
    gatewayType: 'pay_after_delivery',
    section: 'CASH',
  },
];

const SECTIONS: CashfreeMethodOption['section'][] = [
  'UPI',
  'CARDS',
  'WALLETS',
  'NETBANKING',
  'PAY LATER',
  'CASH',
];

interface Props {
  visible: boolean;
  theme: AppThemeColors;
  selectedOptionId: string;
  defaultOptionId: string;
  amount: number;
  onClose: () => void;
  onSelectOption: (option: CashfreeMethodOption, saveAsDefault: boolean) => void;
}

export const PaymentMethodsModal: React.FC<Props> = ({
  visible,
  theme,
  selectedOptionId,
  defaultOptionId,
  amount,
  onClose,
  onSelectOption,
}) => {
  const [draftId, setDraftId] = useState(selectedOptionId);
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  const selectedObj =
    ALL_PAYMENT_OPTIONS.find(o => o.id === draftId) || ALL_PAYMENT_OPTIONS[0];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <ThemeBackground theme={theme}>
        <View
          style={[
            styles.root,
            { paddingTop: (StatusBar.currentHeight ?? 28) + 6 },
          ]}>
          {/* Top Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.backBtn}>
              <Text style={[styles.backIcon, { color: theme.textPrimary }]}>
                ←
              </Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                Payment Methods
              </Text>
              <Text style={[styles.headerSub, { color: theme.textSecondary }]}>
                Cashfree A-to-Z &amp; Pay on Delivery · ₹{amount.toFixed(0)}
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {SECTIONS.map(sec => {
              const items = ALL_PAYMENT_OPTIONS.filter(o => o.section === sec);
              return (
                <View key={sec} style={styles.sectionBlock}>
                  <Text
                    style={[
                      styles.sectionLabel,
                      { color: theme.textSecondary },
                    ]}>
                    {sec}
                  </Text>
                  <View
                    style={[
                      styles.sectionCard,
                      {
                        backgroundColor: theme.cardBg,
                        borderColor: theme.cardBorder,
                      },
                    ]}>
                    {items.map((opt, idx) => {
                      const active = draftId === opt.id;
                      const isDef = defaultOptionId === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          activeOpacity={0.8}
                          onPress={() => setDraftId(opt.id)}
                          style={[
                            styles.optionRow,
                            idx < items.length - 1 && styles.optionDivider,
                            active && {
                              backgroundColor: 'rgba(255, 107, 53, 0.14)',
                            },
                          ]}>
                          <Text style={styles.optIcon}>{opt.icon}</Text>
                          <View style={{ flex: 1 }}>
                            <View style={styles.optTitleRow}>
                              <Text
                                style={[
                                  styles.optTitle,
                                  { color: theme.textPrimary },
                                ]}>
                                {opt.label}
                              </Text>
                              {isDef && (
                                <View style={styles.defPill}>
                                  <Text style={styles.defPillText}>Default</Text>
                                </View>
                              )}
                            </View>
                            <Text
                              style={[
                                styles.optSub,
                                { color: theme.textSecondary },
                              ]}>
                              {opt.subtitle}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.radioOuter,
                              active && { borderColor: theme.primary },
                            ]}>
                            {active && (
                              <View
                                style={[
                                  styles.radioInner,
                                  { backgroundColor: theme.primary },
                                ]}
                              />
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Bottom Save & Confirm Bar */}
          <View style={styles.bottomBar}>
            <View style={styles.defaultToggleRow}>
              <Text style={styles.defaultToggleLabel}>
                Save as default payment method
              </Text>
              <Switch
                value={saveAsDefault}
                onValueChange={setSaveAsDefault}
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => onSelectOption(selectedObj, saveAsDefault)}
              style={[styles.confirmBtn, { backgroundColor: theme.primary }]}>
              <Text style={styles.confirmBtnText}>
                Use {selectedObj.label} · ₹{amount.toFixed(0)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ThemeBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 20,
    fontWeight: '800',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 20,
  },
  sectionBlock: {
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  optionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.16)',
  },
  optIcon: {
    fontSize: 20,
    width: 26,
    textAlign: 'center',
  },
  optTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  defPill: {
    backgroundColor: '#E8F7EE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  defPillText: {
    color: '#1E8E3E',
    fontSize: 10,
    fontWeight: '800',
  },
  optSub: {
    fontSize: 11,
    marginTop: 2,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 26,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    elevation: 14,
  },
  defaultToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  defaultToggleLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
  },
  confirmBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
