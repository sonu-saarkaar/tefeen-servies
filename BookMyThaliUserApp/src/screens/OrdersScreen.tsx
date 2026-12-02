import React, { useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { OrderDetailsModal } from '../components/OrderDetailsModal';
import { RaiseComplaintModal } from '../components/RaiseComplaintModal';
import { ThaliNative } from '../native/ThaliNative';
import { AppThemeColors } from '../theme/themes';
import { MealType, Order, OrderStatus, UserProfile } from '../types';

interface Props {
  theme: AppThemeColors;
  mealType: MealType;
  orders: Order[];
  user: UserProfile;
  fallbackAddress: string;
  favoriteOrderIds: string[];
  orderComplaints: Record<string, { ticketId: string; reason: string }>;
  refreshing: boolean;
  onRefresh: () => void;
  onBrowseMenu: () => void;
  onToggleFavorite: (orderId: string) => void;
  onReorder: (order: Order) => void;
  onSubmitComplaint: (orderId: string, reason: string, details: string) => void;
  onShowBanner: (msg: string) => void;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function formatTimeOnly(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

export const OrdersScreen: React.FC<Props> = ({
  theme,
  mealType,
  orders,
  user,
  fallbackAddress,
  favoriteOrderIds,
  orderComplaints,
  refreshing,
  onRefresh,
  onBrowseMenu,
  onToggleFavorite,
  onReorder,
  onSubmitComplaint,
  onShowBanner,
}) => {
  const [filter, setFilter] = useState<'all' | MealType>('all');
  const [menuOrder, setMenuOrder] = useState<Order | null>(null);
  const [detailsOrder, setDetailsOrder] = useState<Order | null>(null);
  const [complaintOrder, setComplaintOrder] = useState<Order | null>(null);

  const visibleOrders = useMemo(() => {
    const list =
      filter === 'all' ? orders : orders.filter(o => o.meal_type === filter);
    const extractOrderNum = (id: string): number => {
      const m = String(id).match(/\d+/);
      return m ? Number(m[0]) : 0;
    };
    return [...list].sort((a, b) => {
      const numA = extractOrderNum(a._id);
      const numB = extractOrderNum(b._id);
      if (numA !== numB) {
        return numB - numA;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }, [orders, filter]);

  const statusColor = (status: OrderStatus) => {
    if (status === 'delivered') return theme.statusDelivered;
    if (status === 'on-the-way') return theme.statusOnTheWay;
    return theme.statusPreparing;
  };

  const stepIndex = (status: OrderStatus) => {
    if (status === 'delivered') return 3;
    if (status === 'on-the-way') return 2;
    return 1;
  };

  return (
    <View style={styles.container}>
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }>
      <Text style={[styles.pageTitle, { color: theme.textPrimary }]}>
        Your {filter === 'all' ? '' : filter === 'lunch' ? 'Lunch ' : 'Dinner '}
        Orders
      </Text>

      <View style={styles.filterRow}>
        {[
          { key: 'all' as const, label: 'All Orders' },
          { key: 'lunch' as const, label: '☀️ Lunch' },
          { key: 'dinner' as const, label: '🌙 Dinner' },
        ].map(tab => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.primary : theme.cardBg,
                  borderColor: theme.cardBorder,
                },
              ]}>
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : theme.textPrimary },
                ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {visibleOrders.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
          ]}>
          <Text style={styles.emptyIcon}>🛍️</Text>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            No orders yet
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            Place your first {mealType} order or build a custom thali!
          </Text>
          <TouchableOpacity
            onPress={onBrowseMenu}
            style={[styles.orderNowBtn, { backgroundColor: theme.primary }]}>
            <Text style={styles.orderNowBtnText}>Order Now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        visibleOrders.map(order => {
          const currentStep = stepIndex(order.status);
          const isFav = favoriteOrderIds.includes(order._id);
          const complaint = orderComplaints[order._id];
          const isMenuOpen = menuOrder?._id === order._id;
          return (
            <View
              key={order._id}
              style={[
                styles.orderCard,
                {
                  backgroundColor: theme.cardBg,
                  borderColor: theme.cardBorder,
                  zIndex: isMenuOpen ? 50 : 1,
                },
              ]}>
              {/* Order Header */}
              <View style={styles.orderHeader}>
                <View style={styles.orderTitleCol}>
                  <View style={styles.orderIdLine}>
                    <Text style={[styles.orderId, { color: theme.textPrimary }]}>
                      Order #{order._id}
                    </Text>
                    {isFav && <Text style={styles.favHeart}>❤️</Text>}
                  </View>
                  <Text
                    style={[styles.orderDate, { color: theme.textSecondary }]}>
                    {formatDateTime(order.created_at)} ·{' '}
                    {order.meal_type.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.headerRight}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusColor(order.status) },
                    ]}>
                    <Text style={styles.statusText}>
                      {order.status.replace(/-/g, ' ').toUpperCase()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityLabel={`More options for order ${order._id}`}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={() => {
                      ThaliNative.triggerHaptic('tap');
                      setMenuOrder(prev =>
                        prev?._id === order._id ? null : order,
                      );
                    }}
                    style={styles.dotsBtn}>
                    <Text style={[styles.dotsText, { color: theme.textPrimary }]}>
                      ⋮
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Compact Dropdown Box under 3 dots */}
              {isMenuOpen && (
                <View style={styles.dropdownBox}>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setMenuOrder(null);
                      ThaliNative.triggerHaptic('tap');
                      onToggleFavorite(order._id);
                    }}>
                    <Text style={styles.dropdownIcon}>
                      {isFav ? '💔' : '❤️'}
                    </Text>
                    <Text style={styles.dropdownLabel}>
                      {isFav ? 'Remove Fav' : 'Add Fav'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setMenuOrder(null);
                      ThaliNative.triggerHaptic('success');
                      onReorder(order);
                    }}>
                    <Text style={styles.dropdownIcon}>🔄</Text>
                    <Text style={styles.dropdownLabel}>Re-Order</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      setMenuOrder(null);
                      ThaliNative.triggerHaptic('tap');
                      setDetailsOrder(order);
                    }}>
                    <Text style={styles.dropdownIcon}>🧾</Text>
                    <Text style={styles.dropdownLabel}>Order Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.dropdownItem, styles.dropdownItemLast]}
                    onPress={() => {
                      setMenuOrder(null);
                      ThaliNative.triggerHaptic('tap');
                      setComplaintOrder(order);
                    }}>
                    <Text style={styles.dropdownIcon}>⚠️</Text>
                    <Text style={[styles.dropdownLabel, { color: '#D93025' }]}>
                      Raise Complaint
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {complaint ? (
                <View style={styles.complaintBadge}>
                  <Text style={styles.complaintBadgeText}>
                    ⚠️ Complaint #{complaint.ticketId} · {complaint.reason}
                  </Text>
                </View>
              ) : null}

              {/* Items */}
              <View style={styles.itemsBox}>
                {order.order_items.map((item, idx) => (
                  <View key={idx} style={styles.itemRow}>
                    <View style={styles.itemLeft}>
                      <Text
                        style={[styles.itemName, { color: theme.textPrimary }]}>
                        {item.name}
                      </Text>
                      <Text
                        style={[styles.itemQty, { color: theme.textSecondary }]}>
                        Quantity: {item.quantity}
                      </Text>
                    </View>
                    <Text
                      style={[styles.itemPrice, { color: theme.priceColor }]}>
                      ₹{(item.price * item.quantity).toFixed(0)}
                    </Text>
                  </View>
                ))}
              </View>

              {/* 3-Step Order Tracking matching orders.html */}
              <View style={styles.trackerRow}>
                {[
                  { step: 1, icon: '🍴', label: 'Preparing' },
                  { step: 2, icon: '🚚', label: 'On the way' },
                  { step: 3, icon: '✓', label: 'Delivered' },
                ].map((s, idx) => {
                  const completed =
                    order.status === 'delivered' || currentStep > s.step;
                  const active = currentStep === s.step && order.status !== 'delivered';
                  return (
                    <React.Fragment key={s.step}>
                      <View style={styles.stepItem}>
                        <View
                          style={[
                            styles.stepCircle,
                            {
                              backgroundColor: completed
                                ? '#27AE60'
                                : active
                                ? '#FFA726'
                                : 'rgba(255,255,255,0.25)',
                            },
                          ]}>
                          <Text style={styles.stepIcon}>{s.icon}</Text>
                        </View>
                        <Text
                          style={[
                            styles.stepLabel,
                            { color: theme.textPrimary },
                          ]}>
                          {s.label}
                        </Text>
                      </View>
                      {idx < 2 && (
                        <View
                          style={[
                            styles.stepLine,
                            {
                              backgroundColor:
                                currentStep > s.step
                                  ? '#27AE60'
                                  : 'rgba(255,255,255,0.28)',
                            },
                          ]}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>

              {/* Footer */}
              <View style={styles.orderFooter}>
                <Text style={[styles.orderTotal, { color: theme.textPrimary }]}>
                  Total: ₹{order.total_amount}
                </Text>
                <Text style={[styles.etaText, { color: theme.textSecondary }]}>
                  ETA: {formatTimeOnly(order.estimated_delivery)}
                </Text>
              </View>
              {order.delivery_address ? (
                <Text style={[styles.addrText, { color: theme.textMuted }]}>
                  📍 {order.delivery_address}
                </Text>
              ) : null}
            </View>
          );
        })
      )}
    </ScrollView>

      {/* Themed Order Details Modal */}
      <OrderDetailsModal
        visible={detailsOrder !== null}
        theme={theme}
        order={detailsOrder}
        user={user}
        fallbackAddress={fallbackAddress}
        onClose={() => setDetailsOrder(null)}
        onRaiseComplaint={order => {
          setDetailsOrder(null);
          setComplaintOrder(order);
        }}
        onCopyOrderId={orderId => {
          ThaliNative.triggerHaptic('tap');
          onShowBanner(`Order ID #${orderId} copied!`);
        }}
      />

      {/* Raise Complaint Sheet */}
      <RaiseComplaintModal
        visible={complaintOrder !== null}
        order={complaintOrder}
        onClose={() => setComplaintOrder(null)}
        onSubmitComplaint={(orderId, reason, details) => {
          setComplaintOrder(null);
          onSubmitComplaint(orderId, reason, details);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 110 },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: 44, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  orderNowBtn: {
    paddingHorizontal: 26,
    paddingVertical: 11,
    borderRadius: 22,
  },
  orderNowBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  orderCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 14,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderTitleCol: {
    flex: 1,
    paddingRight: 8,
  },
  orderIdLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  favHeart: {
    fontSize: 13,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dotsBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  dotsText: {
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
  },
  complaintBadge: {
    backgroundColor: 'rgba(217, 48, 37, 0.14)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  complaintBadgeText: {
    color: '#D93025',
    fontSize: 11,
    fontWeight: '700',
  },
  orderId: { fontSize: 16, fontWeight: '800' },
  orderDate: { fontSize: 12, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  statusText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  itemsBox: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 8,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  itemLeft: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '700' },
  itemQty: { fontSize: 12 },
  itemPrice: { fontSize: 14, fontWeight: '800' },
  trackerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIcon: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  stepLabel: { fontSize: 11, fontWeight: '700' },
  stepLine: { flex: 1, height: 2, marginHorizontal: 6, marginBottom: 16 },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: { fontSize: 16, fontWeight: '800' },
  etaText: { fontSize: 12, fontWeight: '600' },
  addrText: { fontSize: 11, marginTop: 6 },
  dropdownBox: {
    position: 'absolute',
    top: 48,
    right: 12,
    width: 186,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 4,
    zIndex: 100,
    elevation: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dropdownItemLast: {
    borderBottomWidth: 0,
  },
  dropdownIcon: {
    fontSize: 15,
    width: 20,
    textAlign: 'center',
  },
  dropdownLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1C1C',
  },
});
