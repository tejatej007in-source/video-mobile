import { Platform, PermissionsAndroid, Alert, Linking } from 'react-native';

/**
 * Request camera and microphone permissions
 * Required for video calling functionality
 */
export const requestMediaPermissions = async () => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      ]);

      const cameraGranted = 
        granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.GRANTED;
      const audioGranted = 
        granted['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.GRANTED;

      if (cameraGranted && audioGranted) {
        return true;
      } else {
        // Check if we should show rationale (user denied but didn't check "Don't ask again")
        const showRationale = 
          granted['android.permission.CAMERA'] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
          granted['android.permission.RECORD_AUDIO'] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;

        if (showRationale) {
          Alert.alert(
            'Permissions Required',
            'Camera and microphone permissions are required for video calls. Please enable them in Settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ]
          );
        }
        return false;
      }
    } catch (err) {
      console.error('Permission request error:', err);
      return false;
    }
  } else {
    // iOS - permissions are requested automatically by Agora SDK
    // Or can be requested manually with react-native-permissions
    return true;
  }
};

/**
 * Check if media permissions are granted
 */
export const checkMediaPermissions = async () => {
  if (Platform.OS === 'android') {
    const camera = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
    const audio = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    return camera && audio;
  }
  // iOS - assume granted if we got here
  return true;
};

export default {
  requestMediaPermissions,
  checkMediaPermissions,
};
