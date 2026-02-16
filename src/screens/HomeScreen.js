import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Avatar, UserCard, IncomingCallModal, LoadingSpinner } from '../components';
import { useAuth } from '../store';
import { useSocket } from '../hooks';
import { userAPI, callAPI } from '../api';
import { requestMediaPermissions } from '../services/permissions';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const HomeScreen = () => {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { onIncomingCall, emitCallAccepted, emitCallRejected } = useSocket(user?._id);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Incoming call state
  const [incomingCall, setIncomingCall] = useState(null);
  const [incomingCallVisible, setIncomingCallVisible] = useState(false);

  // Fetch users
  const fetchUsers = async () => {
    try {
      const response = await userAPI.getAllUsers();
      // Filter out current user
      const filteredUsers = (response.users || response).filter(
        (u) => u._id !== user?._id
      );
      setUsers(filteredUsers);
    } catch (e) {
      console.error('Failed to fetch users:', e);
      Alert.alert('Error', 'Failed to load contacts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUsers();
    }
  }, [user]);

  // Listen for incoming calls
  useEffect(() => {
    onIncomingCall((data) => {
      console.log('Incoming call:', data);
      setIncomingCall(data);
      setIncomingCallVisible(true);
    });
  }, [onIncomingCall]);

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchUsers();
  };

  // Handle user selection (start call)
  const handleUserPress = async (selectedUser) => {
    // Request permissions first
    const hasPermissions = await requestMediaPermissions();
    if (!hasPermissions) {
      Alert.alert(
        'Permissions Required',
        'Camera and microphone permissions are required for video calls.'
      );
      return;
    }

    // Navigate to call screen with user info
    navigation.navigate('CallScreen', {
      recipientId: selectedUser._id,
      recipientName: selectedUser.name || selectedUser.username,
      isInitiator: true,
    });
  };

  // Handle accepting incoming call
  const handleAcceptCall = async () => {
    if (!incomingCall) return;

    setIncomingCallVisible(false);

    // Request permissions
    const hasPermissions = await requestMediaPermissions();
    if (!hasPermissions) {
      Alert.alert('Permissions Required', 'Camera and microphone permissions required.');
      emitCallRejected({ callId: incomingCall.callId, callerId: incomingCall.callerId });
      return;
    }

    // Emit call accepted
    emitCallAccepted({
      callId: incomingCall.callId,
      callerId: incomingCall.callerId,
    });

    // Navigate to call screen
    navigation.navigate('CallScreen', {
      callId: incomingCall.callId,
      channelName: incomingCall.channelName,
      token: incomingCall.token,
      recipientId: incomingCall.callerId,
      recipientName: incomingCall.callerName,
      isInitiator: false,
    });

    setIncomingCall(null);
  };

  // Handle rejecting incoming call
  const handleRejectCall = () => {
    if (!incomingCall) return;

    emitCallRejected({
      callId: incomingCall.callId,
      callerId: incomingCall.callerId,
    });

    setIncomingCallVisible(false);
    setIncomingCall(null);
  };

  // Handle logout
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: logout },
      ]
    );
  };

  // Render user item
  const renderUser = ({ item }) => (
    <UserCard
      user={item}
      onPress={() => handleUserPress(item)}
      showOnline
    />
  );

  if (loading) {
    return <LoadingSpinner message="Loading contacts..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar name={user?.name || user?.username} size="md" />
          <View style={styles.headerInfo}>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('CallHistory')}
          >
            <Text style={styles.iconButtonText}>📋</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={handleLogout}>
            <Text style={styles.iconButtonText}>🚪</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Contacts List */}
      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Contacts</Text>
        <FlatList
          data={users}
          renderItem={renderUser}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyText}>No contacts yet</Text>
              <Text style={styles.emptySubtext}>
                Other users will appear here once they sign up
              </Text>
            </View>
          }
        />
      </View>

      {/* Incoming Call Modal */}
      <IncomingCallModal
        visible={incomingCallVisible}
        caller={incomingCall?.caller || { name: incomingCall?.callerName }}
        callType="video"
        onAccept={handleAcceptCall}
        onReject={handleRejectCall}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.base,
    paddingTop: SPACING.xxl,
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  headerInfo: {},
  greeting: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  userName: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerRight: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonText: {
    fontSize: 18,
  },
  content: {
    flex: 1,
    padding: SPACING.base,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: SPACING.xxl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: SPACING.base,
  },
  emptyText: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});

export default HomeScreen;
