import React from 'react';
import { HeartHandshake } from 'lucide-react';

const HeartHandshakeButton = ({ data, currentIndex, onClick }) => {
  // Determine if client is converted based on data[currentIndex]?.lead_id
  const isConverted = data[currentIndex]?.lead_id === data[currentIndex]?.converted_lead_id;
  const color = isConverted ? '#4CAF50' : '#f1643f';

  return (
    <button
      onClick={onClick}
      className={`relative flex items-center rounded-3xl bg-white text-[#121212] shadow-lg shadow-black/5 overflow-hidden cursor-pointer border-none ${
        isConverted ? 'animate-pulse' : ''
      }`}
      disabled={isConverted} 
    >
      <div
        className={`absolute inset-0 transform ${
          isConverted ? 'translate-x-0' : '-translate-x-full'
        } transition-transform duration-300 hover:translate-x-0 z-0`}
        style={{ backgroundColor: color }}
      />
      <div className="relative flex items-center font-semibold overflow-hidden">
        <div
          className="w-12 h-10 grid place-items-center"
          style={{ backgroundColor: color }}
        >
          <HeartHandshake className="w-6 h-6 text-white" />
        </div>
        <span
          className={`inline-block px-3 pl-2 overflow-hidden whitespace-nowrap text-ellipsis transition-colors duration-200 group-hover:text-white ${
            isConverted ? 'text-green-300' : ''
          }`}
        >
          {isConverted ? 'Client Converted' : 'Paid Client'}
        </span>
      </div>
    </button>
  );
};

export default HeartHandshakeButton;