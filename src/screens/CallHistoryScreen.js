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
import { CallCard, LoadingSpinner } from '../components';
import { callAPI } from '../api';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const CallHistoryScreen = () => {
  const navigation = useNavigation();
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch call history
  const fetchCallHistory = async () => {
    try {
      const response = await callAPI.getCallHistory();
      setCalls(response.calls || response || []);
    } catch (e) {
      console.error('Failed to fetch call history:', e);
      Alert.alert('Error', 'Failed to load call history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCallHistory();
  }, []);

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchCallHistory();
  };

  // Handle call press - could redial or show details
  const handleCallPress = (call) => {
    Alert.alert(
      'Call Details',
      `Call with ${call.participant?.name || 'Unknown'}\n` +
        `Type: ${call.type || 'video'}\n` +
        `Status: ${call.status}\n` +
        `Duration: ${call.duration ? `${Math.floor(call.duration / 60)}m ${call.duration % 60}s` : 'N/A'}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Back',
          onPress: () => {
            // Navigate to call screen to redial
            if (call.participant?._id) {
              navigation.navigate('Home');
              // Note: In a real app, you'd trigger the call from here
            }
          },
        },
      ]
    );
  };

  // Render call item
  const renderCall = ({ item }) => (
    <CallCard call={item} onPress={() => handleCallPress(item)} />
  );

  if (loading) {
    return <LoadingSpinner message="Loading call history..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Call History</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Call List */}
      <FlatList
        data={calls}
        renderItem={renderCall}
        keyExtractor={(item) => item._id || item.id}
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
            <Text style={styles.emptyIcon}>📞</Text>
            <Text style={styles.emptyText}>No calls yet</Text>
            <Text style={styles.emptySubtext}>
              Your call history will appear here
            </Text>
          </View>
        }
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
    padding: SPACING.base,
    paddingTop: SPACING.xxl,
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: COLORS.text,
  },
  headerTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerSpacer: {
    width: 40,
  },
  listContent: {
    padding: SPACING.base,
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

export default CallHistoryScreen;
