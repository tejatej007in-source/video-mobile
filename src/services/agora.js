import AgoraUIKit from 'react-native-agora';

// Agora App ID - will be injected from environment
const APP_ID = 'YOUR_AGORA_APP_ID';

class AgoraService {
  constructor() {
    this.engine = null;
    this.isInitialized = false;
    this.channelName = null;
    this.uid = 0; // 0 = let Agora assign
  }

  // Initialize Agora engine
  async initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      this.engine = await AgoraUIKit.create({
        appId: APP_ID,
      });

      this.isInitialized = true;
      console.log('Agora engine initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize Agora:', error);
      throw error;
    }
  }

  // Destroy engine
  async destroy() {
    if (this.engine) {
      await this.engine.destroy();
      this.engine = null;
      this.isInitialized = false;
      this.channelName = null;
    }
  }

  // Join a channel with token
  async joinChannel(token, channelName, uid = 0) {
    if (!this.engine) {
      await this.initialize();
    }

    try {
      this.channelName = channelName;
      this.uid = uid;

      await this.engine.joinChannel(token, channelName, null, uid);
      console.log('Joined channel:', channelName);
      return true;
    } catch (error) {
      console.error('Failed to join channel:', error);
      throw error;
    }
  }

  // Leave channel
  async leaveChannel() {
    if (this.engine) {
      try {
        await this.engine.leaveChannel();
        console.log('Left channel:', this.channelName);
        this.channelName = null;
      } catch (error) {
        console.error('Failed to leave channel:', error);
        throw error;
      }
    }
  }

  // Enable/disable local video
  async enableLocalVideo(enabled) {
    if (this.engine) {
      await this.engine.enableLocalVideo(enabled);
    }
  }

  // Enable/disable local audio
  async enableLocalAudio(enabled) {
    if (this.engine) {
      await this.engine.enableLocalAudio(enabled);
    }
  }

  // Mute local audio
  async muteLocalAudio(muted) {
    if (this.engine) {
      await this.engine.muteLocalAudioStream(muted);
    }
  }

  // Mute local video
  async muteLocalVideo(muted) {
    if (this.engine) {
      await this.engine.muteLocalVideoStream(muted);
    }
  }

  // Switch camera
  async switchCamera() {
    if (this.engine) {
      await this.engine.switchCamera();
    }
  }

  // Set video profile
  async setVideoProfile(profile) {
    if (this.engine) {
      await this.engine.setVideoProfile(profile);
    }
  }

  // Setup remote video
  async setupRemoteVideo(uid) {
    if (this.engine) {
      await this.engine.setupRemoteVideo(uid);
    }
  }

  // Event listeners
  on(event, callback) {
    if (this.engine) {
      this.engine.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.engine) {
      this.engine.off(event, callback);
    }
  }

  // Get engine instance for direct access
  getEngine() {
    return this.engine;
  }

  // Get current channel info
  getChannelInfo() {
    return {
      channelName: this.channelName,
      uid: this.uid,
      isInitialized: this.isInitialized,
    };
  }
}

export default new AgoraService();
