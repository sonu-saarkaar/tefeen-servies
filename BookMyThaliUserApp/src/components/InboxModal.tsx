import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ANNOUNCEMENTS } from '../data/fallbackData';
import { AppThemeColors } from '../theme/themes';
import { OfferItem, Order } from '../types';

interface Props {
  visible: boolean;
  theme: AppThemeColors;
  orders: Order[];
  offers: OfferItem[];
  onClose: () => void;
  onViewOrders: () => void;
}

export const InboxModal: React.FC<Props> = ({
  visible,
  theme,
  orders,
  offers,
  onClose,
  onViewOrders,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: theme.surfaceBg }]}>
          <View style={styles.handleBar} />
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.surfaceText }]}>
              🔔 Inbox & Notifications
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}>
            <Text style={[styles.sectionLabel, { color: theme.surfaceMuted }]}>
              RECENT ORDER UPDATES
            </Text>
            {orders.slice(0, 3).map(order => (
              <TouchableOpacity
                key={order._id}
                onPress={() => {
                  onClose();
                  onViewOrders();
                }}
                style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardIcon}>
                    {order.status === 'delivered'
                      ? '✅'
                      : order.status === 'on-the-way'
                      ? '🚚'
                      : '🍳'}
                  </Text>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
                      Order #{order._id} · {order.status.replace(/-/g, ' ').toUpperCase()}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.surfaceMuted }]}>
                      {order.order_items.map(i => `${i.name} x${i.quantity}`).join(', ')} · ₹{order.total_amount}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}

            <Text style={[styles.sectionLabel, { color: theme.surfaceMuted, marginTop: 12 }]}>
              OFFERS & PROMO CODES
            </Text>
            {offers.map(offer => (
              <View key={offer._id} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardIcon}>🎁</Text>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: theme.surfaceText }]}>
                      {offer.title}
                    </Text>
                    <Text style={[styles.cardSub, { color: theme.primary, fontWeight: '700' }]}>
                      Use Code: {offer.code}
                    </Text>
                  </View>
                </View>
              </View>
            ))}

            <Text style={[styles.sectionLabel, { color: theme.surfaceMuted, marginTop: 12 }]}>
              SERVICE ANNOUNCEMENTS
            </Text>
            {ANNOUNCEMENTS.map((item, idx) => (
              <View key={idx} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardIcon}>{item.icon}</Text>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardSub, { color: theme.surfaceText }]}>
                      {item.text}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128,128,128,0.35)',
    alignSelf: 'center',
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.16)',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(128,128,128,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6B7280',
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 38,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  card: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.18)',
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardIcon: {
    fontSize: 20,
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
