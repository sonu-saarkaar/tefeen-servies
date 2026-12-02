import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getFoodImageSource } from '../data/fallbackData';
import { ThaliNative } from '../native/ThaliNative';
import { AppThemeColors } from '../theme/themes';
import { FoodItem, OrderItem, ThaliComponent, ThaliSelectedEntry } from '../types';

interface Props {
  visible: boolean;
  theme: AppThemeColors;
  apiUrl: string;
  components: ThaliComponent[];
  initialSabjiHint?: string | null;
  initialSabjiItem?: FoodItem | null;
  onClose: () => void;
  onAddThaliToCart: (
    thaliName: string,
    totalPrice: number,
    items: Record<string, ThaliSelectedEntry>,
  ) => void;
  onOrderThaliNow: (thaliName: string, orderItems: OrderItem[]) => void;
}

export function calculateComponentPrice(
  comp: ThaliComponent,
  quantity: number,
): number {
  if (!quantity || quantity <= 0) return 0;
  if (comp.is_customizable_quantity) {
    if (comp.quantity_unit === 'gm') {
      return (comp.base_price / 100) * quantity;
    }
    return comp.base_price * quantity;
  }
  return comp.base_price;
}

export const ThaliBuilderModal: React.FC<Props> = ({
  visible,
  theme,
  apiUrl,
  components,
  initialSabjiHint,
  initialSabjiItem,
  onClose,
  onAddThaliToCart,
  onOrderThaliNow,
}) => {
  const [thaliName, setThaliName] = useState('Make My Thali');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState('Make My Thali');
  const [selectedSabjiId, setSelectedSabjiId] = useState<string | null>(null);
  const [showSabjiPicker, setShowSabjiPicker] = useState(false);
  const [selectedItems, setSelectedItems] = useState<
    Record<string, ThaliSelectedEntry>
  >({});

  const sabjiComponents = useMemo(
    () => components.filter(c => c.category === 'Sabji'),
    [components],
  );
  const otherComponents = useMemo(
    () => components.filter(c => c.category !== 'Sabji'),
    [components],
  );

  useEffect(() => {
    if (!visible) return;
    setThaliName('Make My Thali');
    setDraftName('Make My Thali');
    setIsEditingName(false);
    setSelectedItems({});
    setSelectedSabjiId(null);

    const hintSource = initialSabjiItem?.name || initialSabjiHint;
    if (hintSource) {
      const hint = hintSource.toLowerCase();
      const matched = sabjiComponents.find(
        c =>
          c.name.toLowerCase().includes(hint) ||
          hint.includes(c.name.toLowerCase()),
      );
      const targetSabji: ThaliComponent | null =
        matched ||
        (initialSabjiItem
          ? {
              _id: `home_${initialSabjiItem._id}`,
              name: initialSabjiItem.name,
              description: initialSabjiItem.description || 'Added from menu',
              category: 'Sabji',
              base_price: initialSabjiItem.price,
              default_quantity: 1,
              is_customizable_quantity: false,
              quantity_unit: 'bowl',
              is_veg: initialSabjiItem.is_veg ?? true,
              image_url: initialSabjiItem.image_url,
              is_available: true,
            }
          : null);

      if (targetSabji) {
        const qty = targetSabji.default_quantity || 1;
        const price = calculateComponentPrice(targetSabji, qty);
        setSelectedSabjiId(targetSabji._id);
        setSelectedItems({
          [targetSabji._id]: { component: targetSabji, quantity: qty, price },
        });
        setShowSabjiPicker(false);
        return;
      }
    }
    setShowSabjiPicker(true);
  }, [visible, initialSabjiHint, initialSabjiItem, sabjiComponents]);

  const selectSabji = (sabji: ThaliComponent) => {
    ThaliNative.triggerHaptic('tap');
    setSelectedItems(prev => {
      const next = { ...prev };
      if (selectedSabjiId && next[selectedSabjiId]) {
        delete next[selectedSabjiId];
      }
      const qty = sabji.default_quantity || 1;
      next[sabji._id] = {
        component: sabji,
        quantity: qty,
        price: calculateComponentPrice(sabji, qty),
      };
      return next;
    });
    setSelectedSabjiId(sabji._id);
    setShowSabjiPicker(false);
  };

  const updateQty = (comp: ThaliComponent, nextQty: number) => {
    ThaliNative.triggerHaptic('tap');
    const clamped = Math.max(0, nextQty);
    setSelectedItems(prev => {
      const next = { ...prev };
      if (clamped <= 0) {
        delete next[comp._id];
        if (selectedSabjiId === comp._id) setSelectedSabjiId(null);
      } else {
        next[comp._id] = {
          component: comp,
          quantity: clamped,
          price: calculateComponentPrice(comp, clamped),
        };
      }
      return next;
    });
  };

  const toggleFixedItem = (comp: ThaliComponent) => {
    ThaliNative.triggerHaptic('tap');
    setSelectedItems(prev => {
      const next = { ...prev };
      if (next[comp._id]) {
        delete next[comp._id];
      } else {
        const qty = comp.default_quantity || 1;
        next[comp._id] = {
          component: comp,
          quantity: qty,
          price: calculateComponentPrice(comp, qty),
        };
      }
      return next;
    });
  };

  const removeCompartment = (compId: string) => {
    ThaliNative.triggerHaptic('tap');
    setSelectedItems(prev => {
      const next = { ...prev };
      delete next[compId];
      return next;
    });
    if (selectedSabjiId === compId) {
      setSelectedSabjiId(null);
      setShowSabjiPicker(true);
    }
  };

  const totalBill = useMemo(
    () =>
      Object.values(selectedItems).reduce((sum, entry) => sum + entry.price, 0),
    [selectedItems],
  );

  const selectedSabjiEntry = selectedSabjiId
    ? selectedItems[selectedSabjiId]
    : undefined;
  const peripheralEntries = useMemo(
    () =>
      Object.values(selectedItems).filter(
        entry => entry.component.category !== 'Sabji',
      ),
    [selectedItems],
  );

  const isComplete =
    Boolean(selectedSabjiEntry) && peripheralEntries.length > 0;

  const PLATE_SIZE = 250;
  const CENTER_SIZE = 84;
  const PERIPH_SIZE =
    peripheralEntries.length <= 2 ? 70 : peripheralEntries.length <= 4 ? 62 : 56;

  const getResolvedThaliName = () => {
    const activeName = isEditingName ? draftName.trim() : thaliName.trim();
    return activeName || 'Make My Thali';
  };

  const handleSaveThaliName = () => {
    const next = draftName.trim() || 'Make My Thali';
    setThaliName(next);
    setDraftName(next);
    setIsEditingName(false);
    ThaliNative.triggerHaptic('tap');
  };

  const handleAddToCart = () => {
    if (!isComplete) {
      ThaliNative.showToast('Please select a sabji and at least one other item');
      return;
    }
    ThaliNative.triggerHaptic('success');
    onAddThaliToCart(
      getResolvedThaliName(),
      Number(totalBill.toFixed(2)),
      selectedItems,
    );
    onClose();
  };

  const handleOrderNow = () => {
    if (!isComplete) {
      ThaliNative.showToast('Please select a sabji and at least one other item');
      return;
    }
    ThaliNative.triggerHaptic('success');
    const orderItems: OrderItem[] = Object.values(selectedItems).map(entry => ({
      name:
        entry.component.is_customizable_quantity
          ? `${entry.component.name} (${entry.quantity}${entry.component.quantity_unit || ''})`
          : entry.component.name,
      price: Number(entry.price.toFixed(2)),
      quantity: 1,
    }));
    onOrderThaliNow(getResolvedThaliName(), orderItems);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {/* PART 1: Top Pop Sheet (Status Bar + Real-time Live Thali Plate ONLY) */}
        <View
          style={[
            styles.topPopSheet,
            {
              backgroundColor: theme.mode === 'dark' ? '#26345A' : '#FF7B39',
              paddingTop: (StatusBar.currentHeight ?? 30) + 6,
            },
          ]}>
          <View style={styles.topPopHeader}>
            {isEditingName ? (
              <View style={styles.topEditRow}>
                <TextInput
                  value={draftName}
                  onChangeText={setDraftName}
                  placeholder="Enter thali name"
                  placeholderTextColor="rgba(255,255,255,0.7)"
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleSaveThaliName}
                  style={styles.topNameInput}
                />
                <TouchableOpacity
                  onPress={handleSaveThaliName}
                  style={styles.topSaveBtn}>
                  <Text style={styles.topSaveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.topTitleGroup}>
                <Text numberOfLines={1} style={styles.topPopTitle}>
                  🍽️ {thaliName}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setDraftName(thaliName);
                    setIsEditingName(true);
                  }}
                  style={styles.topEditBtn}>
                  <Text style={styles.topEditBtnText}>✏️ Edit</Text>
                </TouchableOpacity>
              </View>
            )}
            <TouchableOpacity onPress={onClose} style={styles.topCloseBtn}>
              <Text style={styles.topCloseBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Visual Circular Thali Plate updating in real time */}
          <View style={styles.plateSection}>
            <View
              style={[
                styles.plateCircle,
                {
                  width: PLATE_SIZE,
                  height: PLATE_SIZE,
                  borderRadius: PLATE_SIZE / 2,
                },
              ]}>
                {/* Center Sabji Compartment */}
                {selectedSabjiEntry ? (
                  <View
                    style={[
                      styles.centerSlot,
                      styles.centerSlotFilled,
                      {
                        width: CENTER_SIZE,
                        height: CENTER_SIZE,
                        borderRadius: CENTER_SIZE / 2,
                        left: PLATE_SIZE / 2 - CENTER_SIZE / 2 - 6,
                        top: PLATE_SIZE / 2 - CENTER_SIZE / 2 - 6,
                      },
                    ]}>
                    <Image
                      source={getFoodImageSource(
                        selectedSabjiEntry.component.name,
                        selectedSabjiEntry.component.image_url,
                        apiUrl,
                      )}
                      style={styles.compImg}
                    />
                    <Text numberOfLines={1} style={styles.compLabel}>
                      {selectedSabjiEntry.component.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        removeCompartment(selectedSabjiEntry.component._id)
                      }
                      style={[styles.removeCircle, styles.centerRemoveCircle]}>
                      <Text style={styles.removeX}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => setShowSabjiPicker(true)}
                    style={[
                      styles.centerSlot,
                      styles.centerSlotEmpty,
                      {
                        width: CENTER_SIZE,
                        height: CENTER_SIZE,
                        borderRadius: CENTER_SIZE / 2,
                        left: PLATE_SIZE / 2 - CENTER_SIZE / 2 - 6,
                        top: PLATE_SIZE / 2 - CENTER_SIZE / 2 - 6,
                      },
                    ]}>
                    <Text style={styles.emptySabjiLabel}>Sabji</Text>
                  </TouchableOpacity>
                )}

                {/* Dynamic Peripheral Compartments arranged in circle */}
                {peripheralEntries.map((entry, idx) => {
                  const total = peripheralEntries.length;
                  const angleStep = 360 / total;
                  const angleDeg = angleStep * idx - 90;
                  const rad = (angleDeg * Math.PI) / 180;
                  const radiusPct = total <= 2 ? 0.31 : 0.35;
                  const centerCoord = PLATE_SIZE / 2 - 6;
                  const x =
                    centerCoord +
                    PLATE_SIZE * radiusPct * Math.cos(rad) -
                    PERIPH_SIZE / 2;
                  const y =
                    centerCoord +
                    PLATE_SIZE * radiusPct * Math.sin(rad) -
                    PERIPH_SIZE / 2;

                  return (
                    <View
                      key={entry.component._id}
                      style={[
                        styles.periphSlot,
                        {
                          width: PERIPH_SIZE,
                          height: PERIPH_SIZE,
                          left: x,
                          top: y,
                        },
                      ]}>
                      <Image
                        source={getFoodImageSource(
                          entry.component.name,
                          entry.component.image_url,
                          apiUrl,
                        )}
                        style={styles.compImg}
                      />
                      <Text numberOfLines={1} style={styles.compLabel}>
                        {entry.component.name}
                      </Text>
                      <TouchableOpacity
                        onPress={() => removeCompartment(entry.component._id)}
                        style={styles.removeCircle}>
                        <Text style={styles.removeX}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

        {/* PART 2: Bottom Customization Sheet + Dedicated Action Buttons */}
        <View style={styles.bottomSheet}>
          <View style={styles.bottomHandle} />
          <ScrollView
            style={{ flex: 1 }}
            nestedScrollEnabled
            overScrollMode="always"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}>

            {/* Selected Sabji Card */}
            {selectedSabjiEntry && (
              <View style={styles.selectedSabjiBox}>
                <View style={styles.selectedSabjiHead}>
                  <Text style={styles.selectedSabjiTitle}>Selected Sabji</Text>
                  <TouchableOpacity
                    onPress={() => setShowSabjiPicker(p => !p)}
                    style={styles.changeBtn}>
                    <Text style={styles.changeBtnText}>⇄ Change</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.sabjiRow}>
                  <Image
                    source={getFoodImageSource(
                      selectedSabjiEntry.component.name,
                      selectedSabjiEntry.component.image_url,
                      apiUrl,
                    )}
                    style={styles.sabjiThumb}
                  />
                  <View style={styles.sabjiMeta}>
                    <Text style={styles.sabjiName}>
                      {selectedSabjiEntry.component.name}
                    </Text>
                    <Text style={styles.sabjiDesc}>
                      {selectedSabjiEntry.component.description}
                    </Text>
                    <Text style={styles.sabjiPrice}>
                      = ₹{selectedSabjiEntry.price.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Sabji Selector */}
            {(showSabjiPicker || !selectedSabjiEntry) && (
              <View style={styles.sabjiPickerBox}>
                <Text style={styles.sectionTitle}>Select Sabji</Text>
                {sabjiComponents.map(sabji => (
                  <View key={sabji._id} style={styles.sabjiOptionCard}>
                    <Image
                      source={getFoodImageSource(
                        sabji.name,
                        sabji.image_url,
                        apiUrl,
                      )}
                      style={styles.sabjiOptionImg}
                    />
                    <View style={styles.sabjiOptionInfo}>
                      <Text style={styles.sabjiName}>{sabji.name}</Text>
                      <Text style={styles.sabjiDesc}>{sabji.description}</Text>
                      <Text style={styles.sabjiPrice}>₹{sabji.base_price}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => selectSabji(sabji)}
                      style={styles.selectSabjiBtn}>
                      <Text style={styles.selectSabjiBtnText}>Select</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Other Thali Components */}
            <Text style={styles.sectionTitle}>Customize Items</Text>
            {otherComponents.map(comp => {
              const entry = selectedItems[comp._id];
              const isSelected = Boolean(entry);
              const qty = entry ? entry.quantity : 0;
              const step = comp.quantity_unit === 'gm' ? 50 : 1;
              const max =
                comp.quantity_unit === 'gm'
                  ? 500
                  : comp.quantity_unit === 'pics'
                  ? 10
                  : 5;
              const price = calculateComponentPrice(comp, qty);

              return (
                <View key={comp._id} style={styles.compRow}>
                  <View style={styles.compInfo}>
                    <Text
                      style={[
                        styles.compName,
                        isSelected && { color: '#27AE60' },
                      ]}>
                      {comp.name} {isSelected ? '✓' : ''}
                    </Text>
                    <Text style={styles.compSub}>
                      {comp.description} · ₹{comp.base_price}
                      {comp.is_customizable_quantity
                        ? ` / ${
                            comp.quantity_unit === 'gm' ? '100gm' : comp.quantity_unit
                          }`
                        : ''}
                    </Text>
                  </View>

                  {comp.is_customizable_quantity ? (
                    <View style={styles.stepperGroup}>
                      <TouchableOpacity
                        onPress={() => updateQty(comp, qty - step)}
                        style={styles.roundStepBtn}>
                        <Text style={styles.roundStepText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyReadout}>
                        {qty}
                        {comp.quantity_unit || ''}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          updateQty(comp, Math.min(max, qty === 0 ? comp.default_quantity : qty + step))
                        }
                        style={[styles.roundStepBtn, { borderColor: theme.primary }]}>
                        <Text style={[styles.roundStepText, { color: theme.primary }]}>
                          +
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => toggleFixedItem(comp)}
                      style={[
                        styles.toggleItemBtn,
                        isSelected && {
                          backgroundColor: theme.primary,
                          borderColor: theme.primary,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.toggleItemBtnText,
                          isSelected && { color: '#FFFFFF' },
                        ]}>
                        {isSelected ? '−' : '+'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  <Text style={styles.compPriceCol}>₹{price.toFixed(0)}</Text>
                </View>
              );
            })}

          </ScrollView>

          {/* Dedicated Bottom Action Pop Bar */}
          <View style={styles.bottomActionBar}>
            {isComplete ? (
              <View style={styles.billBox}>
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>
                    Total{' '}
                    <Text style={styles.billNameHighlight}>
                      {thaliName || 'Our 1st Thali'}
                    </Text>
                  </Text>
                  <Text style={[styles.billTotal, { color: theme.primary }]}>
                    ₹{totalBill.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={handleAddToCart}
                    style={[styles.actionBtn, { backgroundColor: '#3498DB' }]}>
                    <Text style={styles.actionBtnText}>🛒 Add to Cart</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleOrderNow}
                    style={[styles.actionBtn, { backgroundColor: '#E74C3C' }]}>
                    <Text style={styles.actionBtnText}>✓ Order Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.hintBox}>
                <Text style={styles.hintText}>
                  Select a Sabji and at least one item (Rice, Roti, Daal, Salad,
                  or Papad) to complete your thali.
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'space-between',
  },
  topPopSheet: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingBottom: 14,
    paddingHorizontal: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  topPopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  topTitleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topPopTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  topEditBtn: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  topEditBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topEditRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topNameInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 15,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  topSaveBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  topSaveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
  },
  topCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCloseBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomSheet: {
    flex: 1,
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
    elevation: 12,
  },
  bottomHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  bottomActionBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#F0F1F4',
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 16,
  },
  plateSection: {
    alignItems: 'center',
    marginBottom: 2,
  },
  plateCircle: {
    borderWidth: 6,
    borderColor: '#E74C3C',
    backgroundColor: '#F3F4F6',
    position: 'relative',
    elevation: 4,
  },
  centerSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centerSlotEmpty: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#9CA3AF',
    backgroundColor: 'rgba(229,231,235,0.7)',
  },
  centerSlotFilled: {
    borderWidth: 3,
    borderColor: '#E74C3C',
    backgroundColor: '#FFFFFF',
    elevation: 4,
  },
  emptySabjiLabel: {
    color: '#6B7280',
    fontWeight: '700',
    fontSize: 13,
  },
  periphSlot: {
    position: 'absolute',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FF6B35',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 3,
  },
  compImg: {
    width: '100%',
    height: '66%',
    resizeMode: 'cover',
  },
  compLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#1F2937',
    paddingHorizontal: 3,
    textAlign: 'center',
  },
  removeCircle: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#E74C3C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerRemoveCircle: {
    top: 8,
    right: 8,
  },
  removeX: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  thaliNameInput: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 14,
  },
  selectedSabjiBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#27AE60',
    padding: 12,
    marginBottom: 14,
  },
  selectedSabjiHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedSabjiTitle: {
    color: '#27AE60',
    fontWeight: '700',
    fontSize: 14,
  },
  changeBtn: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  changeBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  sabjiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sabjiThumb: {
    width: 58,
    height: 58,
    borderRadius: 8,
  },
  sabjiMeta: {
    flex: 1,
  },
  sabjiName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  sabjiDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  sabjiPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#27AE60',
    marginTop: 2,
  },
  sabjiPickerBox: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    padding: 12,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  sabjiOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  sabjiOptionImg: {
    width: 48,
    height: 48,
    borderRadius: 8,
  },
  sabjiOptionInfo: {
    flex: 1,
  },
  selectSabjiBtn: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
  },
  selectSabjiBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  compRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 11,
    marginBottom: 8,
    gap: 8,
  },
  compInfo: {
    flex: 1,
  },
  compName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  compSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roundStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundStepText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    lineHeight: 18,
  },
  qtyReadout: {
    minWidth: 44,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  toggleItemBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleItemBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#374151',
  },
  compPriceCol: {
    minWidth: 42,
    textAlign: 'right',
    fontWeight: '700',
    fontSize: 13,
    color: '#1F2937',
  },
  billBox: {
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  billLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  billNameHighlight: {
    color: '#E74C3C',
    fontWeight: '700',
  },
  billTotal: {
    fontSize: 20,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  hintBox: {
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
  },
  hintText: {
    fontSize: 12,
    color: '#92400E',
    textAlign: 'center',
    fontWeight: '600',
  },
});
