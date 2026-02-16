import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Avatar from './Avatar';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const CallCard = ({ call, onPress, style }) => {
  const getCallDuration = () => {
    if (!call.duration) return '0:00';
    const minutes = Math.floor(call.duration / 60);
    const seconds = call.duration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getCallStatus = () => {
    switch (call.status) {
      case 'missed':
        return { text: 'Missed', color: COLORS.error };
      case 'rejected':
        return { text: 'Declined', color: COLORS.warning };
      case 'ended':
        return { text: getCallDuration(), color: COLORS.textSecondary };
      default:
        return { text: call.status, color: COLORS.textSecondary };
    }
  };

  const getCallType = () => {
    return call.type === 'video' ? '📹 Video' : '📞 Audio';
  };

  const formatTime = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return d.toLocaleDateString([], { weekday: 'long' });
    } else {
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const status = getCallStatus();

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Avatar name={call.participant?.name || 'Unknown'} size="md" />
      <View style={styles.info}>
        <Text style={styles.name}>{call.participant?.name || 'Unknown'}</Text>
        <Text style={styles.type}>{getCallType()}</Text>
      </View>
      <View style={styles.meta}>
        <Text style={[styles.status, { color: status.color }]}>{status.text}</Text>
        <Text style={styles.time}>{formatTime(call.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.base,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
  },
  info: {
    flex: 1,
    marginLeft: SPACING.base,
  },
  name: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  type: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  meta: {
    alignItems: 'flex-end',
  },
  status: {
    fontSize: SIZES.sm,
    fontWeight: '500',
    marginBottom: 2,
  },
  time: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
  },
});

export default CallCard;
