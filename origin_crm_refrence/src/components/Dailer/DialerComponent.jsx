import React, { useState, useEffect, useContext } from 'react';
import { Phone, PhoneOff, Delete, Pause, Mic, MicOff, LogOut, PhoneIncoming, PhoneMissed, X } from 'lucide-react';
import { useDialer } from "@context/DialerContext";

const DialerComponent = ({ initialNumber }) => {
  const [number, setNumber] = useState(initialNumber || '');
  const {
    isLoggedIn,
    isCallActive,
    isCallOnHold,
    isCallMuted,
    isIncomingCall,
    callStatus,
    callDuration,
    makeCall: dialerMakeCall,
    hangupCall,
    toggleHold,
    toggleMute,
    answerCall,
    rejectCall,
    logoutSBC
  } = useDialer();

  useEffect(() => {
    if (initialNumber) {
      setNumber(initialNumber);
    }
  }, [initialNumber]);

  const dialNumber = (num) => {
    setNumber(prev => prev + num);
  };

  const deleteNumber = () => {
    setNumber(prev => prev.slice(0, -1));
  };

  const clearNumber = () => {
    setNumber('');
  };

  const makeCall = () => {
    if (!number.trim()) {
      alert('Please enter a number to call');
      return;
    }
    dialerMakeCall(number);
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
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        placeholder="Enter number"
        className="w-full p-4 text-2xl bg-gray-50 rounded-lg text-center mb-5 outline-none"
      />

      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((num) => (
          <button
            key={num}
            onClick={() => dialNumber(num)}
            className="aspect-square rounded-full bg-gray-100 text-2xl hover:bg-gray-200 active:scale-95 transition"
          >
            {num}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-3 mt-5">
        <button
          onClick={makeCall}
          className={`flex justify-center items-center rounded-lg p-3 ${isCallActive && !isIncomingCall ? 'hidden' : 'bg-green-500 text-white hover:bg-green-600'}`}
        >
          <Phone size={20} />
        </button>
        <button
          onClick={deleteNumber}
          className="flex justify-center items-center rounded-lg p-3 bg-red-500 text-white hover:bg-red-600"
        >
          <Delete size={20} />
        </button>
        <button
          onClick={clearNumber}
          className="flex justify-center items-center rounded-lg p-3 bg-gray-500 text-white hover:bg-gray-600"
        >
          <X size={20} />
        </button>
        <button
          onClick={hangupCall}
          className={`flex justify-center items-center rounded-lg p-3 ${isCallActive && !isIncomingCall ? 'bg-red-500 text-white hover:bg-red-600' : 'hidden'}`}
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
    </div>
  );
};

export default DialerComponent;