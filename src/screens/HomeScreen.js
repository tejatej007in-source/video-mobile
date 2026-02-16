import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { UserCard, CallCard, LoadingSpinner, IncomingCallModal } from '../components';
import { useAuth } from '../store';
import { userAPI, callAPI } from '../api';
import useSocket from '../hooks/useSocket';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';

const HomeScreen = () => {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { socket, isConnected } = useSocket(user?._id);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentCalls, setRecentCalls] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [showIncomingModal, setShowIncomingModal] = useState(false);
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'history'

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Refresh on screen focus
  useFocusEffect(
    useCallback(() => {
      if (user?._id && socket) {
        socket.emit('user:online', { userId: user._id });
      }
      return () => {
        if (socket) {
          socket.emit('user:offline', { userId: user._id });
        }
      };
    }, [user?._id, socket])
  );

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // Incoming call
    socket.on('call:incoming', (callData) => {
      console.log('Incoming call:', callData);
      setIncomingCall(callData);
      setShowIncomingModal(true);
    });

    // Call rejected
    socket.on('call:rejected', ({ callId }) => {
      Alert.alert('Call Rejected', 'The other party declined your call');
    });

    // Call ended by remote
    socket.on('call:ended', ({ callId }) => {
      Alert.alert('Call Ended', 'The call has ended');
      navigation.goBack();
    });

    // Online users update
    socket.on('users:online', (users) => {
      setOnlineUsers(users.filter(u => u._id !== user?._id));
    });

    return () => {
      socket.off('call:incoming');
      socket.off('call:rejected');
      socket.off('call:ended');
      socket.off('users:online');
    };
  }, [socket, user?._id, navigation]);

  // Search users with debounce
  useEffect(() => {
    const debounceTimer = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setIsSearching(true);
        try {
          const response = await userAPI.search(searchQuery.trim());
          setSearchResults(response.data.data || []);
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [callsRes, usersRes] = await Promise.all([
        callAPI.getHistory(20),
        userAPI.getOnline(),
      ]);
      setRecentCalls(callsRes.data.data || []);
      setOnlineUsers((usersRes.data.data || []).filter(u => u._id !== user?._id));
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleStartCall = async (receiverId, callType = 'video') => {
    try {
      const response = await callAPI.initiate(receiverId, callType);
      const { call, agora } = response.data.data;

      // Notify via socket
      socket.emit('call:initiate', {
        receiverId,
        call: { ...call, caller: user },
      });

      // Navigate to call screen
      navigation.navigate('CallScreen', {
        callData: { call, isCaller: true },
        agoraConfig: {
          appId: agora.appId,
          channelName: agora.channelName,
          token: agora.callerToken,
        },
      });
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to start call';
      Alert.alert('Call Failed', message);
    }
  };

  const handleAcceptCall = async () => {
    if (!incomingCall) return;

    try {
      const response = await callAPI.accept(incomingCall._id);
      const { call, agora } = response.data.data;

      socket.emit('call:accepted', {
        callerId: incomingCall.caller._id,
        call,
      });

      setShowIncomingModal(false);
      setIncomingCall(null);

      navigation.navigate('CallScreen', {
        callData: { call, isCaller: false },
        agoraConfig: {
          appId: agora.appId,
          channelName: agora.channelName,
          token: agora.token,
        },
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to accept call');
    }
  };

  const handleRejectCall = async () => {
    if (!incomingCall) return;

    try {
      await callAPI.reject(incomingCall._id);
      socket.emit('call:rejected', {
        callerId: incomingCall.caller._id,
        callId: incomingCall._id,
      });
    } catch (error) {
      console.error('Reject error:', error);
    } finally {
      setShowIncomingModal(false);
      setIncomingCall(null);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online':
        return COLORS.success;
      case 'busy':
        return COLORS.error;
      default:
        return COLORS.textSecondary;
    }
  };

  const renderUserItem = ({ item }) => (
    <UserCard
      user={item}
      onVideoCall={() => handleStartCall(item._id, 'video')}
      onAudioCall={() => handleStartCall(item._id, 'audio')}
      statusColor={getStatusColor(item.status)}
    />
  );

  const renderCallItem = ({ item }) => (
    <CallCard
      call={item}
      currentUserId={user?._id}
      onPress={() => {
        const otherUser = item.caller._id === user?._id ? item.receiver : item.caller;
        handleStartCall(otherUser._id, item.type);
      }}
    />
  );

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.displayName?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.userName}>{user?.displayName}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
              <Text style={styles.statusText}>Online</Text>
              {isConnected && (
                <Ionicons name="radio" size={14} color={COLORS.success} style={{ marginLeft: 4 }} />
              )}
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialIcons name="logout" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrapper}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Ionicons
            name="people"
            size={20}
            color={activeTab === 'users' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Users Online
          </Text>
          {onlineUsers.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{onlineUsers.length}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Ionicons
            name="time"
            size={20}
            color={activeTab === 'history' ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'users' ? (
        // Search Results or Online Users
        searchQuery.length >= 2 ? (
          <FlatList
            data={searchResults}
            renderItem={renderUserItem}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="search" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>
                  {isSearching ? 'Searching...' : 'No users found'}
                </Text>
              </View>
            }
          />
        ) : (
          <FlatList
            data={onlineUsers}
            renderItem={renderUserItem}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.emptyText}>No users online</Text>
                <Text style={styles.emptySubtext}>Pull to refresh</Text>
              </View>
            }
          />
        )
      ) : (
        // Call History
        <FlatList
          data={recentCalls}
          renderItem={renderCallItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="call-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>No recent calls</Text>
              <Text style={styles.emptySubtext}>Your call history will appear here</Text>
            </View>
          }
        />
      )}

      {/* Incoming Call Modal */}
      <IncomingCallModal
        visible={showIncomingModal}
        call={incomingCall}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
  headerInfo: {
    marginLeft: SPACING.md,
  },
  userName: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.xs,
  },
  statusText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    padding: SPACING.sm,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: SIZES.md,
    color: COLORS.text,
    marginLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    gap: SPACING.xs,
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    marginLeft: SPACING.xs,
  },
  badgeText: {
    fontSize: SIZES.xs,
    color: COLORS.white,
    fontWeight: '600',
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    fontWeight: '500',
  },
  emptySubtext: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});

export default HomeScreen;
