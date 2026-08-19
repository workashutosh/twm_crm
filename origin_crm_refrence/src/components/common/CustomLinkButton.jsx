import React, { useState } from 'react';
import { Link2, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import axios from 'axios';

const CustomLinkButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [newAmount , setNewAmount] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');

  const handleCreateLink = async () => {
    const numAmount = Number(amount) * 100; 
    console.log(numAmount)
    if (isNaN(numAmount)) {
      alert('Please enter a valid amount');
      return;
    }

    try {
      const result = await axios.post('https://tradedge-server.onrender.com/api/paymentURL', {
        amount,
        redirectUrl: `https://twmresearchalert.com/`,
      });
      const response = result.data;
      setGeneratedLink(response.redirectUrl);
    } catch (error) {
      console.error('Error generating link:', error);
      alert('Failed to generate link. Please try again later.');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedLink)
      .then(() => alert('Link copied to clipboard!'))
      .catch(err => console.error('Failed to copy:', err));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group rounded-md relative flex select-none items-center bg-[#0052CC] border border-gray-200 py-1 px-2 shadow-md text-white"
      >
        <Link2 size={20} className="mr-2" />
        <span className="mr-1">Create Link</span>
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg border border-gray-200 p-4 z-50">
          <div className="space-y-4">
            <div>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
            <button
              onClick={handleCreateLink}
              className="w-full bg-[#0052CC] text-white py-2 px-4 rounded-md hover:bg-[#0043A4]"
            >
              Create
            </button>
            {generatedLink && (
              <div className="mt-2">
                <div className="flex items-center justify-between bg-gray-100 p-2 rounded-md">
                  <div className="truncate flex-1 mr-2">{generatedLink}</div>
                  <button
                    onClick={handleCopy}
                    className="text-[#0052CC] hover:text-[#0043A4]"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomLinkButton; 