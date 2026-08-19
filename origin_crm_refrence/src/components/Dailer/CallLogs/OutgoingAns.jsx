import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';

const OutgoingAnswered = ({ appId, secret }) => {
  // Set default dates to current month in Asia/Kolkata
  const today = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const firstDayOfMonth = new Date(
    new Date(today).getFullYear(),
    new Date(today).getMonth(),
    1
  ).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });

  const [callData, setCallData] = useState([]);
  const [count, setCount] = useState(0);
  const [error, setError] = useState(null);
  const [startDate, setStartDate] = useState(
    new Date(firstDayOfMonth).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date(today).toISOString().split('T')[0]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const fetchCallData = async () => {
    try {
      // Convert dates to Asia/Kolkata and then to UTC timestamps
      const startKolkata = startDate
        ? new Date(`${startDate}T00:00:00+05:30`) // Asia/Kolkata is UTC+05:30
        : new Date(firstDayOfMonth);
      const endKolkata = endDate
        ? new Date(`${endDate}T23:59:59+05:30`)
        : new Date(today);

      const start = startKolkata.getTime();
      const end = endKolkata.getTime();

      const response = await axios.post('https://rest.telecmi.com/v2/out_answered', {
        appid: Number(appId),
        secret,
        start_date: start,
        end_date: end,
        page,
        limit,
      });

      if (response.data.code === 200) {
        setCallData(response.data.cdr || []);
        setCount(response.data.count || 0);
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
  }, [page, limit]); // Only trigger on page or limit change, not dates

  const handleSearch = () => {
    setPage(1); // Reset to first page on new search
    fetchCallData();
  };

  const handlePrevious = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNext = () => {
    if (page * limit < count) setPage(page + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex space-x-4 items-end">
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
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm flex items-center"
        >
          <Search className="w-4 h-4 mr-2" />
          Search
        </button>
      </div>
      {error && <div className="text-red-600 text-sm">{error}</div>}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Time</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">From</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">To</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Agent</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Duration (s)</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Billed (s)</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Notes</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Rate</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Recording</th>
            </tr>
          </thead>
          <tbody>
            {callData.map((call) => (
              <tr key={call.cmiuid} className="border-t">
                <td className="px-4 py-2 text-sm text-gray-900">
                  {new Date(call.time).toLocaleString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.from}</td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.to}</td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.agent}</td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.duration}</td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.billedsec}</td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {call.notes?.length > 0 ? call.notes.map((note) => note.msg).join(', ') : '-'}
                </td>
                <td className="px-4 py-2 text-sm text-gray-900">{call.rate}</td>
                <td className="px-4 py-2 text-sm text-gray-900">
                  {call.record === 'true' ? (
                    <a
                      href={`https://rest.telecmi.com/v2/play?appid=${appId}&secret=${secret}&file=${encodeURIComponent(call.filename)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Play
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">
          Showing {(page - 1) * limit + 1} to {Math.min(page * limit, count)} of {count} records
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handlePrevious}
            disabled={page === 1}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={handleNext}
            disabled={page * limit >= count}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutgoingAnswered;