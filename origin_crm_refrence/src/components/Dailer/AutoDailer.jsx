import React, { useState, useEffect, useRef } from 'react';
import PIOPIY from 'piopiyjs';
import { Phone, PhoneOff, Delete, Pause, Mic, MicOff, LogOut, PhoneIncoming, PhoneMissed, Play, SkipForward, StopCircle } from 'lucide-react';

const AutoDialerComponent = ({ agentId, password, server, phoneNumbers }) => {
  const [currentNumber, setCurrentNumber] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isCallOnHold, setIsCallOnHold] = useState(false);
  const [isCallMuted, setIsCallMuted] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [callStatus, setCallStatus] = useState('Disconnected');
  const [callDuration, setCallDuration] = useState('');
  const [piopiy, setPiopiy] = useState(null);
  const [isAutoDialing, setIsAutoDialing] = useState(false);
  const [currentNumberIndex, setCurrentNumberIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);
  const autoDialTimeoutRef = useRef(null);

  useEffect(() => {
    const client = new PIOPIY({
      name: 'TeleCMI',
      debug: false,
      autoplay: true,
      autoReboot: false,
      ringTime: 60
    });
    setPiopiy(client);

    client.login(agentId, password, server);

    client.on('login', () => {
      setIsLoggedIn(true);
      setCallStatus('Connected');
    });

    client.on('logout', () => {
      setIsLoggedIn(false);
      setCallStatus('Disconnected');
      resetCallState();
    });

    client.on('loginFailed', () => {
      setCallStatus('Login Failed');
      alert('Login failed. Please check your credentials.');
    });

    client.on('error', (obj) => {
      setCallStatus(`Error: ${obj.message || 'Unknown error'}`);
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
    });

    client.on('ended', () => resetCallState());
    client.on('rejected', () => {
      resetCallState();
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
    });
    client.on('sbc_logout', () => {
      setCallStatus('SBC Logged Out');
      resetCallState();
    });
    client.on('answered', () => {
      setCallStatus('Call Connected');
      setIsCallActive(true);
      startCallDuration();
    });
    client.on('hangup', () => {
      resetCallState();
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
    });
    client.on('mediaFailed', () => {
      resetCallState();
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
    });
    client.on('inComingCall', (obj) => {
      setCurrentNumber(obj.from || 'Unknown');
      setCallStatus('Incoming Call');
      setIsIncomingCall(true);
      setIsCallActive(true);
    });
    client.on('ringing', () => setCallStatus('Ringing...'));
    client.on('trying', () => setCallStatus('Trying...'));
    client.on('missed', () => {
      resetCallState();
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
    });
    client.on('hold', () => {
      setIsCallOnHold(true);
      setCallStatus('Call On Hold');
    });
    client.on('unhold', () => {
      setIsCallOnHold(false);
      setCallStatus('Call Active');
    });

    return () => {
      client.logout();
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoDialTimeoutRef.current) clearTimeout(autoDialTimeoutRef.current);
    };
  }, [agentId, password, server]);

  const startCallDuration = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;
      setCallDuration(`Call duration: ${minutes}:${seconds < 10 ? '0' + seconds : seconds}`);
    }, 1000);
  };

  const resetCallState = () => {
    setIsCallActive(false);
    setIsCallOnHold(false);
    setIsCallMuted(false);
    setIsIncomingCall(false);
    setCallStatus('Call Ended');
    setCallDuration('');
    setCurrentNumber('');
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const proceedToNextNumber = () => {
    if (currentNumberIndex + 1 < phoneNumbers.length) {
      setCurrentNumberIndex(prev => prev + 1);
      setCurrentNumber(phoneNumbers[currentNumberIndex + 1]);
      autoDialTimeoutRef.current = setTimeout(() => {
        if (!isPaused && isAutoDialing) {
          makeCall(phoneNumbers[currentNumberIndex + 1]);
        }
      }, 2000); // 2-second delay before next call
    } else {
      setIsAutoDialing(false);
      setCallStatus('All numbers dialed');
      setCurrentNumberIndex(0);
    }
  };

  const makeCall = (number) => {
    if (!isLoggedIn) {
      alert('Please wait until you are logged in to make a call.');
      return;
    }
    if (!number.trim()) {
      if (isAutoDialing && !isPaused) {
        proceedToNextNumber();
      }
      return;
    }
    piopiy.call(number);
    setCallStatus('Calling...');
    setIsCallActive(true);
  };

  const startAutoDialing = () => {
    if (phoneNumbers.length === 0) {
      alert('No phone numbers provided');
      return;
    }
    setIsAutoDialing(true);
    setIsPaused(false);
    setCurrentNumberIndex(0);
    setCurrentNumber(phoneNumbers[0]);
    makeCall(phoneNumbers[0]);
  };

  const pauseAutoDialing = () => {
    setIsPaused(true);
    setCallStatus('Auto-dialing Paused');
    if (autoDialTimeoutRef.current) {
      clearTimeout(autoDialTimeoutRef.current);
    }
  };

  const resumeAutoDialing = () => {
    setIsPaused(false);
    setCallStatus('Auto-dialing Resumed');
    makeCall(phoneNumbers[currentNumberIndex]);
  };

  const stopAutoDialing = () => {
    setIsAutoDialing(false);
    setIsPaused(false);
    setCurrentNumberIndex(0);
    setCurrentNumber('');
    setCallStatus('Auto-dialing Stopped');
    if (autoDialTimeoutRef.current) {
      clearTimeout(autoDialTimeoutRef.current);
    }
    if (isCallActive) {
      piopiy.terminate();
      resetCallState();
    }
  };

  const skipCurrentNumber = () => {
    if (isCallActive) {
      piopiy.terminate();
      resetCallState();
    }
    proceedToNextNumber();
  };

  const hangupCall = () => {
    piopiy.terminate();
    resetCallState();
    if (isAutoDialing && !isPaused) {
      proceedToNextNumber();
    }
  };

  const toggleHold = () => {
    if (isCallOnHold) {
      piopiy.unHold();
      setIsCallOnHold(false);
      setCallStatus('Call Active');
    } else {
      piopiy.hold();
      setIsCallOnHold(true);
      setCallStatus('Call On Hold');
    }
  };

  const toggleMute = () => {
    if (isCallMuted) {
      piopiy.unMute();
      setIsCallMuted(false);
    } else {
      piopiy.mute();
      setIsCallMuted(true);
    }
  };

  const answerCall = () => {
    piopiy.answer();
    setIsIncomingCall(false);
    setCallStatus('Call Connected');
    setIsCallActive(true);
    startCallDuration();
  };

  const rejectCall = () => {
    piopiy.reject();
    resetCallState();
    if (isAutoDialing && !isPaused) {
      proceedToNextNumber();
    }
  };

  const logoutSBC = () => {
    piopiy.logout();
    setCallStatus('Logged Out');
    setIsLoggedIn(false);
    setIsAutoDialing(false);
    setIsPaused(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (autoDialTimeoutRef.current) clearTimeout(autoDialTimeoutRef.current);
  };

  return (
    <div className="w-[340px] bg-white rounded-2xl shadow-xl p-6">
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${isLoggedIn ? 'bg-green-500' : 'bg-gray-400'}`}></span>
          <span className="text-sm text-gray-600">{callStatus}</span>
        </div>
        <button onClick={logoutSBC} className="flex items-center gap-1 px-2 py-1 bg-gray-100 rounded hover:bg-gray-200 text-sm">
          <LogOut size={16} />
          Logout
        </button>
      </div>

      <input
        type="text"
        value={currentNumber}
        readOnly
        placeholder="Current number"
        className="w-full p-4 text-2xl bg-gray-50 rounded-lg text-center mb-5 outline-none"
      />

      <div className="grid grid-cols-3 gap-3 mt-5">
        <button
          onClick={startAutoDialing}
          className={`flex justify-center items-center rounded-lg p-3 ${isAutoDialing ? 'hidden' : 'bg-green-500 text-white hover:bg-green-600'}`}
        >
          <Play size={20} />
        </button>
        <button
          onClick={isPaused ? resumeAutoDialing : pauseAutoDialing}
          className={`flex justify-center items-center rounded-lg p-3 ${isAutoDialing && !isIncomingCall ? 'bg-yellow-500 text-white hover:bg-yellow-600' : 'hidden'}`}
        >
          {isPaused ? <Play size={20} /> : <Pause size={20} />}
        </button>
        <button
          onClick={stopAutoDialing}
          className={`flex justify-center items-center rounded-lg p-3 ${isAutoDialing && !isIncomingCall ? 'bg-red-500 text-white hover:bg-red-600' : 'hidden'}`}
        >
          <StopCircle size={20} />
        </button>
        <button
          onClick={skipCurrentNumber}
          className={`flex justify-center items-center rounded-lg p-3 ${isAutoDialing && !isIncomingCall ? 'bg-orange-500 text-white hover:bg-orange-600' : 'hidden'}`}
        >
          <SkipForward size={20} />
        </button>
        <button
          onClick={hangupCall}
          className={`flex justify-center items-center rounded-lg p-3 ${isCallActive && !isIncomingCall && !isAutoDialing ? 'bg-red-500 text-white hover:bg-red-600' : 'hidden'}`}
        >
          <PhoneOff size={20} />
        </button>
      </div>

      <div className={`grid grid-cols-2 gap-3 mt-4 ${isCallActive && !isIncomingCall ? 'block' : 'hidden'}`}>
        <button
          onClick={toggleHold}
          className={`flex justify-center items-center rounded-lg p-2 ${isCallOnHold ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
        >
          <Pause size={16} />
          <span className="ml-1 text-sm">{isCallOnHold ? 'Unhold' : 'Hold'}</span>
        </button>
        <button
          onClick={toggleMute}
          className={`flex justify-center items-center rounded-lg p-2 ${isCallMuted ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
        >
          {isCallMuted ? <MicOff size={16} /> : <Mic size={16} />}
          <span className="ml-1 text-sm">{isCallMuted ? 'Unmute' : 'Mute'}</span>
        </button>
      </div>

      <div className={`grid grid-cols-2 gap-3 mt-4 ${isIncomingCall ? 'block' : 'hidden'}`}>
        <button onClick={answerCall} className="flex justify-center items-center rounded-lg p-3 bg-green-500 text-white hover:bg-green-600">
          <PhoneIncoming size={16} />
          <span className="ml-1 text-sm">Answer</span>
        </button>
        <button onClick={rejectCall} className="flex justify-center items-center rounded-lg p-3 bg-red-500 text-white hover:bg-red-600">
          <PhoneMissed size={16} />
          <span className="ml-1 text-sm">Reject</span>
        </button>
      </div>

      <div className={`text-center mt-3 p-2 rounded-lg bg-gray-50 ${callStatus ? 'block' : 'hidden'}`}>
        Call Status: <span>{callStatus}</span>
      </div>

      <p className="text-center text-xs text-gray-500 mt-2">{callDuration}</p>
      {isAutoDialing && (
        <p className="text-center text-xs text-gray-500 mt-1">
          Number {currentNumberIndex + 1} of {phoneNumbers.length}
        </p>
      )}
    </div>
  );
};

export default AutoDialerComponent;