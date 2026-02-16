import { useState, useEffect, useRef, useCallback } from 'react';
import {
  createAgoraRtcEngine,
  RtcSurfaceView,
  RtcConnection,
  VideoSourceType,
  RenderModeType,
  ChannelProfileType,
  ClientRoleType,
} from 'react-native-agora';
import { Platform } from 'react-native';

const APP_ID = 'YOUR_AGORA_APP_ID'; // Will be replaced from env

export const useAgora = (appId = APP_ID) => {
  const engineRef = useRef(null);
  const [isJoined, setIsJoined] = useState(false);
  const [remoteUid, setRemoteUid] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoDisabled, setIsVideoDisabled] = useState(false);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize Agora engine
  useEffect(() => {
    const initEngine = async () => {
      try {
        const engine = createAgoraRtcEngine();
        
        await engine.initialize({
          appId,
          // Add log config for debugging
          logConfig: {
            level: 3, // warn level
          },
        });

        engineRef.current = engine;
        setIsInitialized(true);

        // Register event handlers
        engine.on('onJoinChannelSuccess', (connection, elapsed) => {
          console.log('Joined channel successfully');
          setIsJoined(true);
        });

        engine.on('onUserJoined', (connection, remoteUid, elapsed) => {
          console.log('Remote user joined:', remoteUid);
          setRemoteUid(remoteUid);
        });

        engine.on('onUserOffline', (connection, remoteUid, reason) => {
          console.log('Remote user offline:', remoteUid, reason);
          setRemoteUid(0);
        });

        engine.on('onLeaveChannel', (connection, stats) => {
          console.log('Left channel');
          setIsJoined(false);
          setRemoteUid(0);
        });

        engine.on('onError', (err, msg) => {
          console.error('Agora error:', err, msg);
        });

      } catch (e) {
        console.error('Failed to initialize Agora engine:', e);
      }
    };

    initEngine();

    return () => {
      // Cleanup
      if (engineRef.current) {
        engineRef.current.leaveChannel();
        engineRef.current.release();
        engineRef.current = null;
      }
    };
  }, [appId]);

  // Join channel
  const joinChannel = useCallback(async (token, channelName, uid = 0) => {
    if (!engineRef.current || !isInitialized) {
      console.error('Engine not initialized');
      return false;
    }

    try {
      // Enable video
      await engineRef.current.enableVideo();
      
      // Start preview
      await engineRef.current.startPreview();

      // Set channel profile
      await engineRef.current.setChannelProfile(
        ChannelProfileType.ChannelProfileCommunication
      );

      // Set client role
      await engineRef.current.setClientRole(ClientRoleType.ClientRoleBroadcaster);

      // Join the channel
      await engineRef.current.joinChannel(token, channelName, uid, {
        channelProfile: ChannelProfileType.ChannelProfileCommunication,
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: true,
        autoSubscribeAudio: true,
        autoSubscribeVideo: true,
      });

      return true;
    } catch (e) {
      console.error('Failed to join channel:', e);
      throw e;
    }
  }, [isInitialized]);

  // Leave channel
  const leaveChannel = useCallback(async () => {
    if (!engineRef.current) return;

    try {
      await engineRef.current.stopPreview();
      await engineRef.current.leaveChannel();
      setIsJoined(false);
      setRemoteUid(0);
    } catch (e) {
      console.error('Failed to leave channel:', e);
    }
  }, []);

  // Toggle audio (mute/unmute)
  const toggleAudio = useCallback(async () => {
    if (!engineRef.current) return;

    try {
      await engineRef.current.muteLocalAudioStream(!isMuted);
      setIsMuted(!isMuted);
    } catch (e) {
      console.error('Failed to toggle audio:', e);
    }
  }, [isMuted]);

  // Toggle video (enable/disable camera)
  const toggleVideo = useCallback(async () => {
    if (!engineRef.current) return;

    try {
      await engineRef.current.muteLocalVideoStream(!isVideoDisabled);
      setIsVideoDisabled(!isVideoDisabled);
    } catch (e) {
      console.error('Failed to toggle video:', e);
    }
  }, [isVideoDisabled]);

  // Switch camera
  const switchCamera = useCallback(async () => {
    if (!engineRef.current) return;

    try {
      await engineRef.current.switchCamera();
      setIsFrontCamera(!isFrontCamera);
    } catch (e) {
      console.error('Failed to switch camera:', e);
    }
  }, [isFrontCamera]);

  // Get engine for direct access (e.g., for video views)
  const getEngine = useCallback(() => engineRef.current, []);

  return {
    engine: engineRef.current,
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
    getEngine,
  };
};

export default useAgora;
