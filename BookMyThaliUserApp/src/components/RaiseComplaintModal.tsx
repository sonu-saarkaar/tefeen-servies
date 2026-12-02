import React, { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Order } from '../types';

interface Props {
  visible: boolean;
  order: Order | null;
  onClose: () => void;
  onSubmitComplaint: (orderId: string, reason: string, details: string) => void;
}

const COMPLAINT_REASONS = [
  'Food quality issue',
  'Missing item',
  'Late delivery',
  'Wrong item delivered',
  'Packaging damaged',
  'Other',
];

export const RaiseComplaintModal: React.FC<Props> = ({
  visible,
  order,
  onClose,
  onSubmitComplaint,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(COMPLAINT_REASONS[0]);
  const [details, setDetails] = useState<string>('');

  if (!order) return null;

  const handleSubmit = () => {
    onSubmitComplaint(order._id, selectedReason, details.trim());
    setDetails('');
    setSelectedReason(COMPLAINT_REASONS[0]);
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Raise Complaint</Text>
          <Text style={styles.sub}>
            Order #{order._id} · ₹{order.total_amount}
          </Text>

          <Text style={styles.sectionLabel}>Select Issue</Text>
          <View style={styles.chipWrap}>
            {COMPLAINT_REASONS.map(reason => {
              const active = selectedReason === reason;
              return (
                <TouchableOpacity
                  key={reason}
                  onPress={() => setSelectedReason(reason)}
                  style={[
                    styles.chip,
                    active && styles.chipActive,
                  ]}>
                  <Text
                    style={[
                      styles.chipText,
                      active && styles.chipTextActive,
                    ]}>
                    {reason}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Describe the issue (optional)</Text>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Write details so our support team can resolve it fast..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={3}
            style={styles.input}
          />

          <View style={styles.btnRow}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSubmit} style={styles.submitBtn}>
              <Text style={styles.submitText}>Submit Complaint</Text>
            </TouchableOpacity>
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
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1C1C1C',
  },
  sub: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  chipActive: {
    backgroundColor: '#FFF1EB',
    borderColor: '#F44600',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextActive: {
    color: '#F44600',
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    minHeight: 78,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#1C1C1C',
    backgroundColor: '#F9FAFB',
    marginBottom: 16,
  },
  btnRow: {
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
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  submitBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#F44600',
    alignItems: 'center',
  },
  submitText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
