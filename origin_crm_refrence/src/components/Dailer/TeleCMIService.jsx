import PIOPIY from 'piopiyjs';

class TeleCMIService {
  constructor() {
    this.piopiy = null;
    this.subscribers = {
      login: [],
      loginFailed: [],
      error: [],
      ended: [],
      rejected: [],
      sbc_logout: [],
      answered: [],
      hangup: [],
      mediaFailed: [],
      inComingCall: [],
      ringing: [],
      trying: [],
      missed: [],
      hold: [],
      unhold: [],
      mute: [],
      unmute: [],
      logout: [],
      statusChange: []
    };
    this.eventListeners = {}; // Store event listeners
    this.callStatus = 'idle';
    this.isLoggedIn = false;
    this.isCallActive = false;
    this.isCallOnHold = false;
    this.isCallMuted = false;
    this.isIncomingCall = false;
    this.callStartTime = null;
    this.callDurationTimer = null;
    this.callDuration = 0;
  }

  initialize(config = {}) {
    const defaultConfig = {
      name: 'TeleCMI',
      debug: false,
      autoplay: true,
      autoReboot: false,
      ringTime: 60
    };

    const finalConfig = { ...defaultConfig, ...config };

    if (this.piopiy) {
      this.removeAllEventListeners();
    }

    this.piopiy = new PIOPIY(finalConfig);
    this.setupEventListeners();
    
    return this;
  }

  setupEventListeners() {
    const events = [
      'login',
      'loginFailed',
      'error',
      'ended',
      'rejected',
      'sbc_logout',
      'answered',
      'hangup',
      'mediaFailed',
      'inComingCall',
      'ringing',
      'trying',
      'missed',
      'hold',
      'unhold',
      'logout'
    ];

    events.forEach(event => {
      const listener = (data) => {
        console.log(`Event: ${event}`, data);

        switch (event) {
          case 'login':
            if (data.code === 200) {
              this.isLoggedIn = true;
              this.updateStatus('connected');
            }
            break;
          case 'loginFailed':
            this.isLoggedIn = false;
            this.updateStatus('disconnected');
            break;
          case 'logout':
          case 'sbc_logout':
            this.isLoggedIn = false;
            this.resetCallState();
            this.updateStatus('disconnected');
            break;
          case 'answered':
            if (data.code === 200) {
              this.isCallActive = true;
              this.isIncomingCall = false;
              this.updateStatus('connected');
              this.startCallDurationTimer();
            }
            break;
          case 'inComingCall':
            this.isIncomingCall = true;
            this.updateStatus('incoming');
            break;
          case 'ringing':
            if (data.code === 183) {
              this.updateStatus('ringing');
            }
            break;
          case 'trying':
            if (data.code === 100) {
              this.updateStatus('trying');
            }
            break;
          case 'hangup':
          case 'ended':
          case 'rejected':
          case 'mediaFailed':
          case 'missed':
            this.resetCallState();
            break;
          case 'hold':
            if (data.code === 200) {
              this.isCallOnHold = true;
              this.updateStatus('hold');
            }
            break;
          case 'unhold':
            if (data.code === 200) {
              this.isCallOnHold = false;
              this.updateStatus('connected');
            }
            break;
        }

        this.notifySubscribers(event, data);
      };

      this.eventListeners[event] = listener;
      this.piopiy.on(event, listener);
    });
  }

  login(username, password, server) {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    this.piopiy.login(username, password, server);
    return this;
  }

  logout() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    this.piopiy.logout();
    return this;
  }

  makeCall(number) {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isLoggedIn) {
      throw new Error('Not logged in');
    }
    this.piopiy.call(number);
    this.updateStatus('calling');
    return this;
  }

  answerCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isIncomingCall) {
      throw new Error('No incoming call');
    }
    this.piopiy.answer();
    this.isIncomingCall = false;
    this.isCallActive = true;
    this.updateStatus('connected');
    this.startCallDurationTimer();
    return this;
  }

  rejectCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isIncomingCall) {
      throw new Error('No incoming call');
    }
    this.piopiy.reject();
    this.isIncomingCall = false;
    this.resetCallState();
    return this;
  }

  hangupCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    this.piopiy.terminate();
    this.resetCallState();
    return this;
  }

  toggleHold() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }

    if (this.isCallOnHold) {
      this.unholdCall();
    } else {
      this.holdCall();
    }
    return this;
  }

  holdCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }
    this.piopiy.hold();
    return this;
  }

  unholdCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }
    this.piopiy.unHold();
    return this;
  }

  toggleMute() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }

    if (this.isCallMuted) {
      this.unmuteCall();
    } else {
      this.muteCall();
    }
    return this;
  }

  muteCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }
    this.piopiy.mute();
    this.isCallMuted = true;
    this.notifySubscribers('mute', { muted: true });
    return this;
  }

  unmuteCall() {
    if (!this.piopiy) {
      throw new Error('TeleCMI service not initialized');
    }
    if (!this.isCallActive) {
      throw new Error('No active call');
    }
    this.piopiy.unMute();
    this.isCallMuted = false;
    this.notifySubscribers('unmute', { muted: false });
    return this;
  }

  subscribe(event, callback) {
    if (!this.subscribers[event]) {
      console.warn(`Unknown event: ${event}`);
      return this;
    }
    this.subscribers[event].push(callback);
    return this;
  }

  unsubscribe(event, callback) {
    if (!this.subscribers[event]) {
      return this;
    }
    this.subscribers[event] = this.subscribers[event].filter(cb => cb !== callback);
    return this;
  }

  notifySubscribers(event, data) {
    if (!this.subscribers[event]) {
      return;
    }
    this.subscribers[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in ${event} subscriber:`, error);
      }
    });
  }

  removeAllEventListeners() {
    if (this.piopiy && typeof this.piopiy.off === 'function') {
      Object.keys(this.eventListeners).forEach(event => {
        if (event !== 'statusChange' && event !== 'mute' && event !== 'unmute') {
          this.piopiy.off(event, this.eventListeners[event]);
        }
      });
    }
    this.eventListeners = {};
  }

  updateStatus(status) {
    this.callStatus = status;
    this.notifySubscribers('statusChange', {
      status: this.callStatus,
      isLoggedIn: this.isLoggedIn,
      isCallActive: this.isCallActive,
      isCallOnHold: this.isCallOnHold,
      isCallMuted: this.isCallMuted,
      isIncomingCall: this.isIncomingCall,
      callDuration: this.callDuration
    });
  }

  resetCallState() {
    this.isCallActive = false;
    this.isCallOnHold = false;
    this.isCallMuted = false;
    this.isIncomingCall = false;
    this.stopCallDurationTimer();
    this.updateStatus('idle');
  }

  startCallDurationTimer() {
    this.callStartTime = Date.now();
    this.callDuration = 0;

    if (this.callDurationTimer) {
      clearInterval(this.callDurationTimer);
    }

    this.callDurationTimer = setInterval(() => {
      const now = Date.now();
      this.callDuration = Math.floor((now - this.callStartTime) / 1000);
      this.notifySubscribers('statusChange', {
        status: this.callStatus,
        isLoggedIn: this.isLoggedIn,
        isCallActive: this.isCallActive,
        isCallOnHold: this.isCallOnHold,
        isCallMuted: this.isCallMuted,
        isIncomingCall: this.isIncomingCall,
        callDuration: this.callDuration
      });
    }, 1000);
  }

  stopCallDurationTimer() {
    if (this.callDurationTimer) {
      clearInterval(this.callDurationTimer);
      this.callDurationTimer = null;
    }
    this.callStartTime = null;
    this.callDuration = 0;
  }

  getStatus() {
    return {
      isLoggedIn: this.isLoggedIn,
      isCallActive: this.isCallActive,
      isCallOnHold: this.isCallOnHold,
      isCallMuted: this.isCallMuted,
      isIncomingCall: this.isIncomingCall,
      callStatus: this.callStatus,
      callDuration: this.callDuration
    };
  }

  getCallDuration() {
    return this.callDuration;
  }

  getFormattedCallDuration() {
    const minutes = Math.floor(this.callDuration / 60);
    const seconds = this.callDuration % 60;
    return `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
  }

  destroy() {
    this.stopCallDurationTimer();
    this.removeAllEventListeners();
    Object.keys(this.subscribers).forEach(event => {
      this.subscribers[event] = [];
    });
    this.piopiy = null;
  }
}

const teleCMIService = new TeleCMIService();

export default teleCMIService;