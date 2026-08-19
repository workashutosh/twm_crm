import React, { useState } from 'react';
import { X } from 'lucide-react';
import LeadUpdate from '../LeadTagging/LeadUpdate';

const Rsidebar = ({ isOpen, onClose, lead_id , user_id ,  title = "Sidebar" }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-y-0 right-0 w-[600px] bg-white shadow-lg  z-50 border-l border-gray-200">
      {/* Header with close button */}
      <div className="flex justify-between items-center p-3 border-b border-gray-200">
        <h2 className="text-md font-semibold">{title}</h2>
        <button 
          onClick={onClose}
          className="p-1 rounded-full cursor-pointer hover:bg-gray-100 transition-colors"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      </div>
      
      {/* Content area */}
      <div className=" overflow-y-auto p-1">
        <LeadUpdate 
        lead_id={lead_id}
        user_id={user_id} />
      </div>
    </div>
  );
};

export default Rsidebar;