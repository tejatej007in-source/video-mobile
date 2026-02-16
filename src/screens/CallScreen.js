import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { RtcSurfaceView, VideoSourceType } from 'react-native-agora';
import { useAgora } from '../hooks';
import { callAPI } from '../api';
import { socketService } from '../services';
import { useAuth } from '../store';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';

const CallScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();

  const {
    callId,
    channelName: routeChannelName,
    token: routeToken,
    recipientId,
    recipientName,
    isInitiator,
  } = route.params || {};

  const {
    engine,
    isInitialized,
    isJoined,
    remoteUid,
    isMuted,
    isVideoDisabled,
    isFrontCamera,
    joinChannel,
    leaveChannel,
    toggleAudio,
    toggleVideo,
    switchCamera,
  } = useAgora();

  const [callStatus, setCallStatus] = useState(isInitiator ? 'calling' : 'connecting');
  const [callDuration, setCallDuration] = useState(0);
  const [channelName, setChannelName] = useState(routeChannelName);
  const [token, setToken] = useState(routeToken);

  // Timer for call duration
  useEffect(() => {
    let interval;
    if (callStatus === 'connected') {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  // Setup socket listeners for call events
  useEffect(() => {
    if (isInitiator) {
      // Listen for call accepted by recipient
      socketService.onCallAccepted((data) => {
        console.log('Call accepted:', data);
        setCallStatus('connected');
      });

      // Listen for call rejected
      socketService.onCallRejected((data) => {
        console.log('Call rejected:', data);
        Alert.alert('Call Rejected', `${recipientName} declined your call`);
        handleEndCall();
      });
    } else {
      // For receiver, we're already connected
      setCallStatus('connected');
    }

    // Listen for call ended by other party
    socketService.onCallEnded((data) => {
      console.log('Call ended by other party:', data);
      Alert.alert('Call Ended', `${recipientName} ended the call`);
      handleEndCall();
    });

    return () => {
      socketService.off('call:accepted');
      socketService.off('call:rejected');
      socketService.off('call:ended');
    };
  }, []);

  // Initialize call
  useEffect(() => {
    const initCall = async () => {
      try {
        if (isInitiator) {
          // Get token from backend for a new channel
          const response = await callAPI.getToken(`call_${user._id}_${recipientId}`);
          setChannelName(response.channelName);
          setToken(response.token);

          // Join the channel
          await joinChannel(response.token, response.channelName, parseInt(user._id) || 0);

          // Emit call initiated event
          socketService.emitCallInitiated({
            recipientId,
            callerId: user._id,
            callerName: user.name,
            channelName: response.channelName,
            token: response.token,
          });
        } else {
          // Receiver joins with provided token/channel
          if (token && channelName) {
            await joinChannel(token, channelName, parseInt(user._id) || 0);
          }
        }
      } catch (e) {
        console.error('Failed to initialize call:', e);
        Alert.alert('Error', 'Failed to start call. Please try again.');
        navigation.goBack();
      }
    };

    if (isInitialized) {
      initCall();
    }
  }, [isInitialized, isInitiator]);

  // Handle remote user joined
  useEffect(() => {
    if (remoteUid > 0 && callStatus === 'calling') {
      setCallStatus('connected');
    }
  }, [remoteUid, callStatus]);

  // Handle end call
  const handleEndCall = useCallback(async () => {
    try {
      // Leave the channel
      await leaveChannel();

      // Notify other party
      socketService.emitCallEnded({
        recipientId,
        callerId: user._id,
      });

      // If there's a callId, update it on the backend
      if (callId) {
        await callAPI.endCall(callId);
      }

      // Go back
      navigation.goBack();
    } catch (e) {
      console.error('Error ending call:', e);
      navigation.goBack();
    }
  }, [leaveChannel, recipientId, user, callId, navigation]);

  // Format duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Render local video
  const renderLocalVideo = () => {
    if (!engine || Platform.OS !== 'android') {
      return (
        <View style={styles.localVideoPlaceholder}>
          <Text style={styles.videoPlaceholderText}>
            {isVideoDisabled ? 'Camera Off' : 'You'}
          </Text>
        </View>
      );
    }

    return (
      <RtcSurfaceView
        style={styles.localVideo}
        canvas={{
          uid: 0,
          sourceType: VideoSourceType.VideoSourceCamera,
        }}
      />
    );
  };

  // Render remote video
  const renderRemoteVideo = () => {
    if (!engine || remoteUid === 0) {
      return (
        <View style={styles.remoteVideoPlaceholder}>
          <Text style={styles.callerInitial}>
            {recipientName?.charAt(0)?.toUpperCase() || '?'}
          </Text>
          <Text style={styles.callerNameOverlay}>{recipientName}</Text>
        </View>
      );
    }

    if (Platform.OS !== 'android') {
      return (
        <View style={styles.remoteVideoPlaceholder}>
          <Text style={styles.videoPlaceholderText}>Remote User</Text>
        </View>
      );
    }

    return (
      <RtcSurfaceView
        style={styles.remoteVideo}
        canvas={{
          uid: remoteUid,
          sourceType: VideoSourceType.VideoSourceRemote,
        }}
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Remote Video (Full Screen) */}
      <View style={styles.remoteVideoContainer}>
        {renderRemoteVideo()}
      </View>

      {/* Local Video (Picture-in-Picture) */}
      <View style={styles.localVideoContainer}>
        {renderLocalVideo()}
        <TouchableOpacity
          style={styles.switchCameraButton}
          onPress={switchCamera}
        >
          <Text style={styles.switchCameraIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Call Info Overlay */}
      <View style={styles.callInfoOverlay}>
        <Text style={styles.recipientName}>{recipientName}</Text>
        <Text style={styles.callStatusText}>
          {callStatus === 'calling'
            ? 'Calling...'
            : callStatus === 'connected'
            ? formatDuration(callDuration)
            : 'Connecting...'}
        </Text>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, isMuted && styles.controlButtonActive]}
          onPress={toggleAudio}
        >
          <Text style={styles.controlIcon}>{isMuted ? '🔇' : '🎤'}</Text>
          <Text style={styles.controlLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, isVideoDisabled && styles.controlButtonActive]}
          onPress={toggleVideo}
        >
          <Text style={styles.controlIcon}>{isVideoDisabled ? '📷' : '📹'}</Text>
          <Text style={styles.controlLabel}>{isVideoDisabled ? 'Camera On' : 'Camera Off'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.endCallButton]}
          onPress={handleEndCall}
        >
          <Text style={styles.controlIcon}>📞</Text>
          <Text style={styles.controlLabel}>End Call</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.videoBg,
  },
  remoteVideoContainer: {
    flex: 1,
  },
  remoteVideo: {
    flex: 1,
  },
  remoteVideoPlaceholder: {
    flex: 1,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callerInitial: {
    fontSize: 80,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  callerNameOverlay: {
    fontSize: SIZES.xxl,
    fontWeight: '600',
    color: COLORS.text,
  },
  localVideoContainer: {
    position: 'absolute',
    top: SPACING.xxl,
    right: SPACING.base,
    width: 120,
    height: 160,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  localVideo: {
    flex: 1,
  },
  localVideoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlaceholderText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  switchCameraButton: {
    position: 'absolute',
    bottom: SPACING.sm,
    right: SPACING.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchCameraIcon: {
    fontSize: 16,
  },
  callInfoOverlay: {
    position: 'absolute',
    top: SPACING.xxl + 180,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  recipientName: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  callStatusText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  controlsContainer: {
    position: 'absolute',
    bottom: SPACING.xxl,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.lg,
    paddingHorizontal: SPACING.xl,
  },
  controlButton: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.base,
    borderRadius: RADIUS.lg,
    minWidth: 80,
  },
  controlButtonActive: {
    backgroundColor: COLORS.primary,
  },
  endCallButton: {
    backgroundColor: COLORS.error,
  },
  controlIcon: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  controlLabel: {
    fontSize: SIZES.xs,
    color: COLORS.text,
    fontWeight: '500',
  },
});

export default CallScreen;
