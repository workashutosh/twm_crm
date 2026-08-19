import React, { useState } from "react";
import AddClientModal from "./AddClientModal"; // Adjust the import path as needed

const AddClientButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="inline-flex items-center h-8 px-4 text-xs font-medium text-white bg-[#0052CC] rounded hover:bg-[#0044AA] focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200"
        >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4 mr-2"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6v6m0 0v6m0-6h6m-6 0H6"
          />
        </svg>
        Add Lead
      </button>
      
      <AddClientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};

export default AddClientButton;