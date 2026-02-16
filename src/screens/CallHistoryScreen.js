import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { LoadingSpinner } from '../components';
import { useAuth } from '../store';
import { callAPI } from '../api';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';
import { Ionicons } from '@expo/vector-icons';

const CallHistoryScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadCalls();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCalls();
    }, [])
  );

  const loadCalls = async () => {
    try {
      setLoading(true);
      const response = await callAPI.getHistory(50);
      setCalls(response.data.data || []);
    } catch (error) {
      console.error('Failed to load calls:', error);
      Alert.alert('Error', 'Failed to load call history');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCalls();
    setRefreshing(false);
  };

  const handleCallBack = (call) => {
    const otherUser = call.caller._id === user?._id ? call.receiver : call.caller;
    Alert.alert(
      `Call ${otherUser.displayName}`,
      'Choose call type',
      [
        {
          text: 'Video Call',
          onPress: () => navigation.navigate('Home', { startCall: { userId: otherUser._id, type: 'video' } }),
        },
        {
          text: 'Audio Call',
          onPress: () => navigation.navigate('Home', { startCall: { userId: otherUser._id, type: 'audio' } }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const getFilteredCalls = () => {
    switch (filter) {
      case 'missed':
        return calls.filter((call) => call.status === 'missed' || call.status === 'rejected');
      case 'outgoing':
        return calls.filter((call) => call.caller._id === user?._id);
      case 'incoming':
        return calls.filter((call) => call.caller._id !== user?._id);
      default:
        return calls;
    }
  };

  const getCallStats = () => {
    const total = calls.length;
    const missed = calls.filter((c) => c.status === 'missed' || c.status === 'rejected').length;
    const outgoing = calls.filter((c) => c.caller._id === user?._id).length;
    const incoming = calls.filter((c) => c.caller._id !== user?._id).length;
    const totalDuration = calls.reduce((sum, c) => sum + (c.duration || 0), 0);
    return { total, missed, outgoing, incoming, totalDuration };
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    if (mins > 0) return `${mins}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const renderCallItem = ({ item }) => {
    const isOutgoing = item.caller._id === user?._id;
    const otherUser = isOutgoing ? item.receiver : item.caller;
    const isMissed = item.status === 'missed' || item.status === 'rejected';

    return (
      <TouchableOpacity style={styles.callItem} onPress={() => handleCallBack(item)}>
        <View style={styles.callItemLeft}>
          <View style={[styles.avatar, isMissed && styles.avatarMissed]}>
            <Text style={styles.avatarText}>
              {otherUser?.displayName?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.callInfo}>
            <Text style={[styles.callerName, isMissed && styles.missedText]}>
              {otherUser?.displayName}
            </Text>
            <View style={styles.callMeta}>
              <Ionicons
                name={item.type === 'video' ? 'videocam' : 'call'}
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.callType}>{item.type === 'video' ? 'Video' : 'Audio'}</Text>
              <Ionicons
                name={isOutgoing ? 'call-outgoing' : isMissed ? 'call-missed' : 'call-incoming'}
                size={14}
                color={isMissed ? COLORS.error : isOutgoing ? COLORS.primary : COLORS.success}
              />
              <Text style={[styles.callStatus, isMissed && styles.missedText]}>
                {isOutgoing ? 'Outgoing' : isMissed ? 'Missed' : 'Incoming'}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.callItemRight}>
          <Text style={styles.callTime}>
            {new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {item.duration > 0 && (
            <Text style={styles.callDuration}>{formatDuration(item.duration)}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return <LoadingSpinner message="Loading call history..." />;
  }

  const stats = getCallStats();
  const filteredCalls = getFilteredCalls();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Call History</Text>
        <TouchableOpacity onPress={loadCalls}>
          <Ionicons name="refresh" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="call" size={20} color={COLORS.primary} />
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="close-circle" size={20} color={COLORS.error} />
          <Text style={styles.statValue}>{stats.missed}</Text>
          <Text style={styles.statLabel}>Missed</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="time" size={20} color={COLORS.success} />
          <Text style={styles.statValue}>{formatDuration(stats.totalDuration)}</Text>
          <Text style={styles.statLabel}>Talk Time</Text>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'all' && styles.filterBtnActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterBtnText, filter === 'all' && styles.filterBtnTextActive]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'missed' && styles.filterBtnActive]}
          onPress={() => setFilter('missed')}
        >
          <Text style={[styles.filterBtnText, filter === 'missed' && styles.filterBtnTextActive]}>Missed</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'outgoing' && styles.filterBtnActive]}
          onPress={() => setFilter('outgoing')}
        >
          <Text style={[styles.filterBtnText, filter === 'outgoing' && styles.filterBtnTextActive]}>Outgoing</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'incoming' && styles.filterBtnActive]}
          onPress={() => setFilter('incoming')}
        >
          <Text style={[styles.filterBtnText, filter === 'incoming' && styles.filterBtnTextActive]}>Incoming</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredCalls}
        renderItem={renderCallItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="call-outline" size={48} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No calls found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  headerTitle: { fontSize: SIZES.xxl, fontWeight: '700', color: COLORS.text },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statValue: { fontSize: SIZES.xl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.xs },
  statLabel: { fontSize: SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  filterBtn: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
  },
  filterBtnActive: { backgroundColor: COLORS.primary },
  filterBtnText: { fontSize: SIZES.sm, color: COLORS.textSecondary },
  filterBtnTextActive: { color: COLORS.white, fontWeight: '600' },
  listContent: { paddingHorizontal: SPACING.md, paddingBottom: 100 },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  callItemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMissed: { backgroundColor: COLORS.error },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.white },
  callInfo: { marginLeft: SPACING.md, flex: 1 },
  callerName: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  missedText: { color: COLORS.error },
  callMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 },
  callType: { fontSize: SIZES.xs, color: COLORS.textSecondary, marginLeft: 4 },
  callStatus: { fontSize: SIZES.xs, color: COLORS.textSecondary, marginLeft: 4 },
  callItemRight: { alignItems: 'flex-end' },
  callTime: { fontSize: SIZES.xs, color: COLORS.textSecondary },
  callDuration: { fontSize: SIZES.xs, color: COLORS.primary, marginTop: 2 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.md, color: COLORS.textSecondary, marginTop: SPACING.md },
});

export default CallHistoryScreen;
