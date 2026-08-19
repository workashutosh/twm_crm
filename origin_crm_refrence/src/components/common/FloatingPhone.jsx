import React from 'react';
import { Phone, X } from 'lucide-react';
import DialerComponent from '../Dailer/DialerComponent';
import { useDialer } from '@context/DialerContext';

const FloatingPhone = () => {
  const { showDialer, setShowDialer, numberToCall, hasDialerCredentials, isLoggedIn } = useDialer();

  if (!hasDialerCredentials) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => setShowDialer(!showDialer)}
        className={`fixed bottom-6 right-6 z-50 ${isLoggedIn ? 'bg-[#0052CC]' : 'bg-gray-400'} text-white p-4 rounded-full shadow-lg hover:brightness-110 transition-all duration-300 flex items-center justify-center`}
        style={{
          width: '60px',
          height: '60px',
        }}
        title={showDialer ? "Close Dialer" : isLoggedIn ? "Open Dialer" : "Dialer Disconnected"}
      >
        {showDialer ? <X size={24} /> : <Phone size={24} />}
      </button>

      {showDialer && (
        <div className="fixed bottom-24 right-6 z-50">
          <DialerComponent initialNumber={numberToCall} />
        </div>
      )}
    </>
  );
};

export default FloatingPhone;
