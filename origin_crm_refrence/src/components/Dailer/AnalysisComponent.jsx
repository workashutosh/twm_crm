import React, { useState, useEffect } from 'react';
import axios from 'axios';
import IncomingAnswered from './CallLogs/IncomingAns';
import IncomingMissed from './CallLogs/IncomingMissed';
import OutgoingAnswered from './CallLogs/OutgoingAns';
import OutgoingMissed from './CallLogs/OutgoingMissed';

const CallAnalysis = ({ appId, secret }) => {
  const [callData, setCallData] = useState({ total: 0, answered: 0, missed: 0 });
  const [error, setError] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState('incoming_answered');

  const fetchCallData = async () => {
    try {
      // Create dates in Asia/Kolkata time zone
      const now = new Date();
      // Convert current time to Asia/Kolkata time zone string
      const kolkataTimeString = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
      const kolkataNow = new Date(kolkataTimeString);
      
      // For start date, default to 24 hours ago in Kolkata time
      let start;
      if (startDate) {
        // Convert user-provided start date to Kolkata time zone
        const startInKolkata = new Date(startDate).toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
        start = new Date(startInKolkata).getTime();
      } else {
        // Set to 24 hours before current Kolkata time
        start = new Date(kolkataNow.getTime() - 24 * 60 * 60 * 1000).getTime();
      }
      
      // For end date, default to current time in Kolkata
      let end;
      if (endDate) {
        // Convert user-provided end date to Kolkata time zone
        const endInKolkata = new Date(endDate).toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
        end = new Date(endInKolkata).getTime();
      } else {
        end = kolkataNow.getTime();
      }
  
      const response = await axios.post('https://rest.telecmi.com/v2/analysis', {
        appid: Number(appId),
        secret,
        start_date: start,
        end_date: end,
      });
  
      if (response.data.code === 200) {
        setCallData({
          total: response.data?.total || 0,
          answered: response.data.answered || 0,
          missed: response.data.missed || 0,
        });
        setError(null);
      } else {
        setError('Failed to fetch call data: ' + response.data.msg);
      }
    } catch (err) {
      setError('Error fetching call data: ' + (err.response?.data?.msg || err.message));
    }
  };
  
  useEffect(() => {
    fetchCallData();
  }, [startDate, endDate]);

  return (
    <div className="space-y-4">
      <div className="flex space-x-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 block w-40 border border-gray-300 rounded-md p-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 block w-40 border border-gray-300 rounded-md p-2 text-sm"
          />
        </div>
      </div>
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-md p-4 text-center">
          <h3 className="text-sm font-medium text-gray-700">Total Calls</h3>
          <p className="text-2xl font-semibold text-gray-900">{callData.total}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-md p-4 text-center">
          <h3 className="text-sm font-medium text-gray-700">Answered Calls</h3>
          <p className="text-2xl font-semibold text-gray-900">{callData.answered}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-md p-4 text-center">
          <h3 className="text-sm font-medium text-gray-700">Missed Calls</h3>
          <p className="text-2xl font-semibold text-gray-900">{callData.missed}</p>
        </div>
      </div>
      <div className="flex border-b border-gray-200">
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'incoming_answered'
              ? 'border-b-2 border-blue-600 text-[#0052CC]'
              : 'text-gray-600 hover:text-blue-600'
          }`}
          onClick={() => setActiveTab('incoming_answered')}
        >
          Incoming Answered
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'incoming_missed'
              ? 'border-b-2 border-blue-600 text-[#0052CC]'
              : 'text-gray-600 hover:text-blue-600'
          }`}
          onClick={() => setActiveTab('incoming_missed')}
        >
          Incoming Missed
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'outgoing_answered'
              ? 'border-b-2 border-blue-600 text-[#0052CC]'
              : 'text-gray-600 hover:text-blue-600'
          }`}
          onClick={() => setActiveTab('outgoing_answered')}
        >
          Outgoing Answered
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'outgoing_missed'
              ? 'border-b-2 border-blue-600 text-[#0052CC]'
              : 'text-gray-600 hover:text-blue-600'
          }`}
          onClick={() => setActiveTab('outgoing_missed')}
        >
          Outgoing Missed
        </button>
      </div>
      <div className="bg-white border border-gray-200 rounded-md p-4">
        {activeTab === 'incoming_answered' && (
          <IncomingAnswered appId={appId} secret={secret} />
        )}
        {activeTab === 'incoming_missed' && (
          <IncomingMissed appId={appId} secret={secret} />
        )}
        {activeTab === 'outgoing_answered' && (
          <OutgoingAnswered appId={appId} secret={secret} />
          )}
        {activeTab === 'outgoing_missed' && (
          <OutgoingMissed appId={appId} secret={secret} />
        )}
      </div>
    </div>
  );
};

export default CallAnalysis;