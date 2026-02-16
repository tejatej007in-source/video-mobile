import { useEffect, useRef, useCallback } from 'react';
import socketService from '../services/socket';

export const useSocket = (userId) => {
  const isConnectedRef = useRef(false);

  // Connect on mount
  useEffect(() => {
    if (!userId) return;

    const connect = async () => {
      try {
        await socketService.connect();
        socketService.joinRoom(userId);
        isConnectedRef.current = true;
        console.log('Socket connected for user:', userId);
      } catch (e) {
        console.error('Socket connection error:', e);
      }
    };

    connect();

    return () => {
      socketService.leaveRoom(userId);
      socketService.disconnect();
    };
  }, [userId]);

  // Listen for incoming calls
  const onIncomingCall = useCallback((callback) => {
    socketService.onIncomingCall(callback);
  }, []);

  // Listen for call accepted
  const onCallAccepted = useCallback((callback) => {
    socketService.onCallAccepted(callback);
  }, []);

  // Listen for call rejected
  const onCallRejected = useCallback((callback) => {
    socketService.onCallRejected(callback);
  }, []);

  // Listen for call ended
  const onCallEnded = useCallback((callback) => {
    socketService.onCallEnded(callback);
  }, []);

  // Emit call initiated
  const emitCallInitiated = useCallback((data) => {
    socketService.emitCallInitiated(data);
  }, []);

  // Emit call accepted
  const emitCallAccepted = useCallback((data) => {
    socketService.emitCallAccepted(data);
  }, []);

  // Emit call rejected
  const emitCallRejected = useCallback((data) => {
    socketService.emitCallRejected(data);
  }, []);

  // Emit call ended
  const emitCallEnded = useCallback((data) => {
    socketService.emitCallEnded(data);
  }, []);

  return {
    isConnected: isConnectedRef.current,
    onIncomingCall,
    onCallAccepted,
    onCallRejected,
    onCallEnded,
    emitCallInitiated,
    emitCallAccepted,
    emitCallRejected,
    emitCallEnded,
  };
};

export default useSocket;
