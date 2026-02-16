import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Avatar from './Avatar';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const UserCard = ({
  user,
  onPress,
  showOnline = true,
  showLastSeen = false,
  style,
}) => {
  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Avatar
        name={user.name || user.username}
        online={showOnline && user.isOnline}
        size="lg"
      />
      <View style={styles.info}>
        <Text style={styles.name}>{user.name || user.username}</Text>
        {user.email && <Text style={styles.email}>{user.email}</Text>}
        {showLastSeen && user.lastSeen && !user.isOnline && (
          <Text style={styles.lastSeen}>
            Last seen {new Date(user.lastSeen).toLocaleDateString()}
          </Text>
        )}
        {showOnline && (
          <Text style={[styles.status, user.isOnline ? styles.online : styles.offline]}>
            {user.isOnline ? 'Online' : 'Offline'}
          </Text>
        )}
      </View>
      <View style={styles.actions}>
        <View style={styles.callButton}>
          <Text style={styles.callIcon}>📹</Text>
        </View>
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
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  email: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  lastSeen: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
  },
  status: {
    fontSize: SIZES.xs,
    fontWeight: '500',
  },
  online: {
    color: COLORS.success,
  },
  offline: {
    color: COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callIcon: {
    fontSize: 20,
  },
});

export default UserCard;
