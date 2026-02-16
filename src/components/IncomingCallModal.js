import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import Avatar from './Avatar';
import Button from './Button';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const IncomingCallModal = ({
  visible,
  caller,
  callType = 'video',
  onAccept,
  onReject,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.incomingText}>Incoming {callType} call</Text>
          </View>

          <View style={styles.callerInfo}>
            <Avatar name={caller?.name || 'Unknown'} size="xl" />
            <Text style={styles.callerName}>
              {caller?.name || caller?.username || 'Unknown'}
            </Text>
            <Text style={styles.callStatus}>
              {callType === 'video' ? '📹 Video Call' : '📞 Audio Call'}
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={onReject}
            >
              <Text style={styles.rejectIcon}>✕</Text>
              <Text style={styles.actionText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.acceptButton]}
              onPress={onAccept}
            >
              <Text style={styles.acceptIcon}>✓</Text>
              <Text style={styles.actionText}>Accept</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    width: '85%',
    alignItems: 'center',
  },
  header: {
    marginBottom: SPACING.xl,
  },
  incomingText: {
    fontSize: SIZES.lg,
    color: COLORS.textSecondary,
  },
  callerInfo: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  callerName: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: SPACING.base,
    marginBottom: SPACING.xs,
  },
  callStatus: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.xxl,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  rejectButton: {
    backgroundColor: COLORS.error,
  },
  acceptButton: {
    backgroundColor: COLORS.success,
  },
  rejectIcon: {
    fontSize: 32,
    color: '#fff',
    marginBottom: 4,
  },
  acceptIcon: {
    fontSize: 32,
    color: '#fff',
    marginBottom: 4,
  },
  actionText: {
    fontSize: SIZES.xs,
    color: '#fff',
    fontWeight: '500',
  },
});

export default IncomingCallModal;
