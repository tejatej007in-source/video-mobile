import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { RtcSurfaceView, VideoSourceType, RenderModeType } from 'react-native-agora';
import useAgora from '../hooks/useAgora';
import useSocket from '../hooks/useSocket';
import { callAPI } from '../api';
import { useAuth } from '../store';
import { COLORS, SIZES, SPACING, RADIUS } from '../constants';
import { MaterialIcons, Ionicons, Feather } from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CallScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { callData, agoraConfig } = route.params;
  const { call, isCaller } = callData;
  const { appId, channelName, token } = agoraConfig;

  const { socket } = useSocket(user?._id);

  const [callDuration, setCallDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const timerRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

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
  } = useAgora(appId);

  const otherUser = isCaller ? call.receiver : call.caller;
  const otherUserName = otherUser?.displayName || 'User';

  // Join channel when initialized
  useEffect(() => {
    if (!isInitialized || !engine) return;

    const joinCall = async () => {
      try {
        await joinChannel(token, channelName, user?._id || 0);
      } catch (error) {
        console.error('Failed to join channel:', error);
        Alert.alert('Error', 'Failed to join call', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    };

    joinCall();
  }, [isInitialized, engine]);

  // Start call timer when joined
  useEffect(() => {
    if (isJoined) {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isJoined]);

  // Auto-hide controls
  useEffect(() => {
    let hideTimer;
    if (showControls) {
      hideTimer = setTimeout(() => {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => setShowControls(false));
      }, 5000);
    }

    return () => clearTimeout(hideTimer);
  }, [showControls]);

  // Socket events
  useEffect(() => {
    if (!socket) return;

    socket.on('call:ended', ({ callId }) => {
      if (callId === call._id) {
        handleEndCall(true);
      }
    });

    return () => {
      socket.off('call:ended');
    };
  }, [socket, call._id]);

  const toggleControls = () => {
    if (!showControls) {
      fadeAnim.setValue(1);
      setShowControls(true);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEndCall = async (remoteEnded = false) => {
    try {
      if (!remoteEnded) {
        await callAPI.end(call._id);
        socket?.emit('call:ended', {
          receiverId: isCaller ? call.receiver._id : call.caller._id,
          callId: call._id,
        });
      }
      await leaveChannel();
    } catch (error) {
      console.error('Error ending call:', error);
    } finally {
      navigation.goBack();
    }
  };

  const handleToggleSpeaker = async () => {
    if (!engine) return;
    try {
      await engine.setEnableSpeakerphone(!isSpeakerOn);
      setIsSpeakerOn(!isSpeakerOn);
    } catch (error) {
      console.error('Failed to toggle speaker:', error);
    }
  };

  const renderLocalVideo = () => {
    if (!engine) return null;

    return (
      <RtcSurfaceView
        style={styles.localVideo}
        canvas={{
          uid: 0,
          sourceType: VideoSourceType.VideoSourceCamera,
          renderMode: RenderModeType.RenderModeFit,
          mirrorMode: 1, // Mirror local video
        }}
      />
    );
  };

  const renderRemoteVideo = () => {
    if (!remoteUid || !engine) return null;

    return (
      <RtcSurfaceView
        style={styles.remoteVideo}
        canvas={{
          uid: remoteUid,
          sourceType: VideoSourceType.VideoSourceRemote,
          renderMode: RenderModeType.RenderModeFit,
        }}
      />
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={toggleControls}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.black} />

      {/* Remote Video (Full Screen) */}
      <View style={styles.videoContainer}>
        {remoteUid ? (
          renderRemoteVideo()
        ) : (
          <View style={styles.waitingContainer}>
            <View style={styles.avatarLarge}>
              <Text style={styles.avatarTextLarge}>
                {otherUserName?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            </View>
            <Text style={styles.waitingText}>Waiting for {otherUserName}...</Text>
            <Text style={styles.waitingSubtext}>
              {isJoined ? 'Connected' : 'Connecting...'}
            </Text>
          </View>
        )}

        {/* Local Video (Picture-in-Picture) */}
        <View style={styles.pipContainer}>
          {isVideoDisabled ? (
            <View style={styles.localVideoPlaceholder}>
              <Feather name="video-off" size={24} color={COLORS.textSecondary} />
            </View>
          ) : (
            renderLocalVideo()
          )}
        </View>
      </View>

      {/* Call Info Overlay */}
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <View style={styles.callInfoContainer}>
          <Text style={styles.callerName}>{otherUserName}</Text>
          <View style={styles.callStatusRow}>
            <View style={[styles.statusDot, { backgroundColor: isJoined ? COLORS.success : COLORS.warning }]} />
            <Text style={styles.callStatus}>
              {isJoined ? formatDuration(callDuration) : 'Connecting...'}
            </Text>
          </View>
        </View>

        {/* Call Controls */}
        <View style={styles.controlsContainer}>
          {/* Mute Button */}
          <TouchableOpacity
            style={[styles.controlButton, isMuted && styles.controlButtonActive]}
            onPress={toggleAudio}
          >
            <Ionicons
              name={isMuted ? 'mic-off' : 'mic'}
              size={24}
              color={isMuted ? COLORS.white : COLORS.text}
            />
          </TouchableOpacity>

          {/* Speaker Button */}
          <TouchableOpacity
            style={[styles.controlButton, isSpeakerOn && styles.controlButtonActive]}
            onPress={handleToggleSpeaker}
          >
            <Ionicons
              name={isSpeakerOn ? 'volume-high' : 'volume-low'}
              size={24}
              color={isSpeakerOn ? COLORS.white : COLORS.text}
            />
          </TouchableOpacity>

          {/* Video Toggle Button */}
          <TouchableOpacity
            style={[styles.controlButton, isVideoDisabled && styles.controlButtonActive]}
            onPress={toggleVideo}
          >
            <Feather
              name={isVideoDisabled ? 'video-off' : 'video'}
              size={24}
              color={isVideoDisabled ? COLORS.white : COLORS.text}
            />
          </TouchableOpacity>

          {/* Switch Camera Button */}
          <TouchableOpacity
            style={styles.controlButton}
            onPress={switchCamera}
          >
            <Ionicons name="camera-reverse" size={24} color={COLORS.text} />
          </TouchableOpacity>

          {/* End Call Button */}
          <TouchableOpacity
            style={styles.endCallButton}
            onPress={() => handleEndCall()}
          >
            <MaterialIcons name="call-end" size={28} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  remoteVideo: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  localVideo: {
    width: '100%',
    height: '100%',
  },
  pipContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: SPACING.md,
    width: 120,
    height: 160,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  localVideoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  waitingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  avatarLarge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  avatarTextLarge: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.white,
  },
  waitingText: {
    fontSize: SIZES.xl,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  waitingSubtext: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  callInfoContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  callerName: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  callStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: SPACING.sm,
  },
  callStatus: {
    fontSize: SIZES.md,
    color: COLORS.white,
    fontWeight: '500',
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: COLORS.primary,
  },
  endCallButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
});

export default CallScreen;
