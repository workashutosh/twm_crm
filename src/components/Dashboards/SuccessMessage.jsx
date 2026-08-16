import React from 'react';

const SuccessMessage = () => {
  return (
    <div className="bg-green-50 border-l-4 border-green-400 p-6 rounded-lg shadow-md  mx-auto my-3">
      <div className="flex items-center mb-4">
        <svg 
          className="w-8 h-8 text-green-500 mr-3" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth="2" 
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          ></path>
        </svg>
        <h2 className="text-2xl font-bold text-green-800">Success!</h2>
      </div>
      
      <p className="text-green-700 text-lg leading-relaxed">
        We congratulate <span className="font-semibold text-green-900">Gagana Afsana</span> and <span className="font-semibold text-green-900">Noor</span> for successfully completing their <span className="font-semibold text-green-900">July Target</span>! 🎉
      </p>
      
      <div className="mt-5 pt-4 border-t border-green-200">
        <p className="text-green-600 text-sm italic">
          Keep up the excellent work!
        </p>
      </div>
    </div>
  );
};

export default SuccessMessage;