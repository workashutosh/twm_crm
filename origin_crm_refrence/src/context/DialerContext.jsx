import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppContext } from './AppContext';
import apiInstance from '@api/apiInstance';
import PIOPIY from 'piopiyjs';

const DialerContext = createContext();

export const DialerProvider = ({ children }) => {
  const [showDialer, setShowDialer] = useState(false);
  const [numberToCall, setNumberToCall] = useState(null);
  const [hasDialerCredentials, setHasDialerCredentials] = useState(false);
  const { activeUserData } = useContext(AppContext);
  
  // Dialer state
  const piopiyRef = useRef(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isCallOnHold, setIsCallOnHold] = useState(false);
  const [isCallMuted, setIsCallMuted] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [callStatus, setCallStatus] = useState('Disconnected');
  const [callDuration, setCallDuration] = useState('');
  const timerRef = useRef(null);
  const [systemState, setSystemState] = useState({
    isLoading: true,
    error: null,
    connectionStatus: 'connecting',
    serverMessage: 'Initializing system...'
  });

  const resetCallState = () => {
    setIsCallActive(false);
    setIsCallOnHold(false);
    setIsCallMuted(false);
    setIsIncomingCall(false);
    setCallStatus('Call Ended');
    setCallDuration('');
    setNumberToCall(null);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Initialize PIOPIY client
  useEffect(() => {
    const initializeDialer = async () => {
      if (!activeUserData?.user_id) return;
      
      // If already logged in and have a client, don't reinitialize
      if (piopiyRef.current && isLoggedIn) {
        setSystemState(prev => ({
          ...prev,
          isLoading: false,
          connectionStatus: 'connected',
          serverMessage: 'Phone system connected',
          error: null
        }));
        return;
      }
      
      setSystemState(prev => ({
        ...prev,
        isLoading: true,
        serverMessage: 'Connecting to phone system...'
      }));

      try {
        const user_id = activeUserData.user_id.replace("LNUSR", "");
        const response = await apiInstance(`/dailerCred.php?user_id=${user_id}`, 'GET');
        
        if (response.data.status === 'success') {
          const { dailer_id, dailer_password } = response.data.data;
          setHasDialerCredentials(true);
          
          // Only create a new client if we don't have one
          if (!piopiyRef.current) {
            const client = new PIOPIY({
              name: 'TWM CRM',
              debug: false,
              autoplay: true,
              autoReboot: true,
              ringTime: 60,
              iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
              ],
              mediaConstraints: {
                audio: true,
                video: false
              }
            });
            
            piopiyRef.current = client;

            // Set up event listeners
            client.on('login', () => {
              setIsLoggedIn(true);
              setCallStatus('Connected');
              setSystemState(prev => ({
                ...prev,
                connectionStatus: 'connected',
                serverMessage: 'Phone system connected successfully',
                error: null,
                isLoading: false
              }));
            });

            client.on('logout', () => {
              setIsLoggedIn(false);
              setCallStatus('Disconnected');
              resetCallState();
              setSystemState(prev => ({
                ...prev,
                connectionStatus: 'error',
                serverMessage: 'Phone system disconnected',
                error: 'Connection lost with phone system'
              }));
            });

            client.on('loginFailed', () => {
              setCallStatus('Login Failed');
              setSystemState(prev => ({
                ...prev,
                connectionStatus: 'error',
                serverMessage: 'Phone system login failed',
                error: 'Unable to connect to phone system. Please check credentials.'
              }));
            });

            client.on('ended', () => resetCallState());
            client.on('rejected', () => resetCallState());
            client.on('sbc_logout', () => {
              setCallStatus('SBC Logged Out');
              resetCallState();
            });
            
            client.on('answered', () => {
              setCallStatus('Call Connected');
              setIsCallActive(true);
              startCallDuration();
            });
            
            client.on('hangup', () => resetCallState());
            client.on('mediaFailed', () => resetCallState());
            
            client.on('inComingCall', (obj) => {
              setNumberToCall(obj.from || 'Unknown');
              setCallStatus('Incoming Call');
              setIsIncomingCall(true);
              setIsCallActive(true);
            });
            
            client.on('ringing', () => setCallStatus('Ringing...'));
            client.on('trying', () => setCallStatus('Trying...'));
            client.on('missed', () => resetCallState());
            
            client.on('hold', () => {
              setIsCallOnHold(true);
              setCallStatus('Call On Hold');
            });
            
            client.on('unhold', () => {
              setIsCallOnHold(false);
              setCallStatus('Call Active');
            });

            client.on('error', (error) => {
              setCallStatus(`Error: ${error.message || 'Unknown error'}`);
              setSystemState(prev => ({
                ...prev,
                connectionStatus: 'error',
                serverMessage: `Error: ${error.message || 'Unknown error'}`,
                error: error.message
              }));
            });
          }

          // Only attempt login if not already logged in
          if (!isLoggedIn) {
            piopiyRef.current.login(dailer_id, dailer_password, 'sbcind.telecmi.com');
          }
        } else {
          setHasDialerCredentials(false);
          throw new Error('Failed to fetch dialer credentials');
        }
      } catch (error) {
        console.error('Dialer initialization error:', error);
        setSystemState(prev => ({
          ...prev,
          connectionStatus: 'error',
          serverMessage: 'Failed to initialize phone system',
          error: error.message,
          isLoading: false
        }));
      }
    };

    initializeDialer();

    // Cleanup function
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      // Don't reset call state or logout on unmount
    };
  }, [activeUserData]);

  const startCallDuration = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;
      setCallDuration(`${minutes}:${seconds < 10 ? '0' + seconds : seconds}`);
    }, 1000);
  };

  // Format phone number for dialing
  const formatPhoneForDialing = (phone) => {
    if (!phone) return null;
    
    // Remove any non-digit characters
    const cleanNumber = phone.replace(/\D/g, '');
    
    // If it's an extension (less than 5 digits), return as is
    if (cleanNumber.length < 5) {
      return cleanNumber;
    }

    // If number already starts with 91 and has correct length
    if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
      return cleanNumber;
    }

    // If number is 10 digits, add 91
    if (cleanNumber.length === 10) {
      return `91${cleanNumber}`;
    }

    // If number starts with 91 but total length is wrong
    if (cleanNumber.startsWith('91')) {
      const withoutPrefix = cleanNumber.slice(2);
      if (withoutPrefix.length === 10) {
        return cleanNumber;
      }
    }

    // Return null for invalid numbers
    return null;
  };

  const makeCall = (phoneNumber) => {
    if (!piopiyRef.current || !isLoggedIn) {
      alert('Please wait until the system is connected.');
      return false;
    }

    const formattedNumber = formatPhoneForDialing(phoneNumber || numberToCall);
    
    if (!formattedNumber) {
      alert('Invalid phone number format. Please check the number.');
      return false;
    }

    try {
      piopiyRef.current.call(formattedNumber);
      setCallStatus('Calling...');
      setIsCallActive(true);
      return true;
    } catch (error) {
      console.error('Error making call:', error);
      alert('Failed to initiate call. Please try again.');
      setIsCallActive(false);
      return false;
    }
  };

  const hangupCall = () => {
    if (!piopiyRef.current || !isLoggedIn) return false;
    piopiyRef.current.terminate();
    resetCallState();
    return true;
  };

  const toggleHold = () => {
    if (!piopiyRef.current || !isLoggedIn) return false;
    if (isCallOnHold) {
      piopiyRef.current.unHold();
      setIsCallOnHold(false);
      setCallStatus('Call Active');
    } else {
      piopiyRef.current.hold();
      setIsCallOnHold(true);
      setCallStatus('Call On Hold');
    }
    return true;
  };

  const toggleMute = () => {
    if (!piopiyRef.current || !isLoggedIn) return false;
    if (isCallMuted) {
      piopiyRef.current.unMute();
      setIsCallMuted(false);
    } else {
      piopiyRef.current.mute();
      setIsCallMuted(true);
    }
    return true;
  };

  const answerCall = () => {
    if (!piopiyRef.current || !isLoggedIn) return false;
    piopiyRef.current.answer();
    setIsIncomingCall(false);
    setCallStatus('Call Connected');
    setIsCallActive(true);
    startCallDuration();
    return true;
  };

  const rejectCall = () => {
    if (!piopiyRef.current || !isLoggedIn) return false;
    piopiyRef.current.reject();
    resetCallState();
    return true;
  };

  const logoutSBC = () => {
    if (!piopiyRef.current) return false;
    piopiyRef.current.logout();
    setCallStatus('Logged Out');
    setIsLoggedIn(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return true;
  };

  const triggerCall = (number) => {
    setNumberToCall(number);
    setShowDialer(true);
  };

  // Hook for components to use
  const useTriggerCall = () => {
    return triggerCall;
  };

  return (
    <DialerContext.Provider value={{ 
      // UI State
      showDialer, 
      setShowDialer, 
      numberToCall, 
      setNumberToCall,
      
      // Dialer Credentials
      hasDialerCredentials,
      
      // Call Status
      isLoggedIn,
      isCallActive,
      isCallOnHold,
      isCallMuted,
      isIncomingCall,
      callStatus,
      callDuration,
      systemState,
      
      // Methods
      makeCall,
      hangupCall,
      toggleHold,
      toggleMute,
      answerCall,
      rejectCall,
      logoutSBC,
      triggerCall,
      useTriggerCall,
      formatPhoneForDialing
    }}>
      {children}
    </DialerContext.Provider>
  );
};

export const useDialer = () => {
  const context = useContext(DialerContext);
  if (!context) {
    throw new Error('useDialer must be used within a DialerProvider');
  }
  return context;
};

export const useTriggerCall = () => {
  const { triggerCall } = useDialer();
  return triggerCall;
}; 