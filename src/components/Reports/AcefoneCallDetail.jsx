import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import apiInstance from '../../api/apiInstance';
import * as XLSX from 'xlsx';

const formatDateTime = (date) => {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

const CallReportComponent = () => {
  // Set default fromDate to today at 9:00 AM
  const getTodayAtNineAM = () => {
    const now = new Date();
    const nineAM = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0);
    return nineAM;
  };
  const [fromDate, setFromDate] = useState(getTodayAtNineAM());
  const [toDate, setToDate] = useState(new Date());
  const [agentSummary, setAgentSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    if (!fromDate || !toDate) {
      alert('Please select both from and to dates.');
      return;
    }
    setLoading(true);
    try {
      const fromDateStr = formatDateTime(fromDate);
      const toDateStr = formatDateTime(toDate);
      const response = await apiInstance(`/AcefoneAgentreport.php?from_date=${encodeURIComponent(fromDateStr)}&to_date=${encodeURIComponent(toDateStr)}`, 'GET');
      const data = response.data;
      if (data.agent_summary) {
        setAgentSummary(data.agent_summary);
      } else {
        setAgentSummary({});
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setAgentSummary({});
    }
    setLoading(false);
  };

  const handleExportExcel = () => {
    if (!agentSummary || Object.keys(agentSummary).length === 0) return;
    const rows = Object.entries(agentSummary).map(([agent, stats]) => ({
      Agent: agent,
      'Total Calls': stats.total_calls,
      'Available Duration': stats.available_duration,
      'In-Call Duration': stats.in_call_duration,
      'Average Call Duration': stats.average_call_duration,
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Call Report');
    XLSX.writeFile(workbook, 'Acefone_Call_Report.xlsx');
  };

  return (
    <div className="min-h-screen w-full bg-white flex flex-col">
      <div className="flex flex-col md:flex-row items-center justify-between border-b border-gray-200 px-8 py-2 shadow-sm">
        <h1 className="text-lg font-semibold text-gray-900 tracking-tight mb-2 md:mb-0">Call Records Report</h1>
        <div className="flex flex-col md:flex-row gap-2 items-center w-full md:w-auto">
          <div>
            <label htmlFor="from_date" className="block text-xs font-medium text-gray-700 mb-1">
              From Date
            </label>
            <DatePicker
              id="from_date"
              selected={fromDate}
              onChange={setFromDate}
              showTimeSelect
              timeFormat="HH:mm"
              timeIntervals={5}
              dateFormat="yyyy-MM-dd HH:mm:ss"
              className="w-48 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-gray-700 focus:border-gray-700 text-md"
              placeholderText="Select date and time"
              maxDate={toDate}
            />
          </div>
          <div>
            <label htmlFor="to_date" className="block text-xs font-medium text-gray-700 mb-1">
              To Date
            </label>
            <DatePicker
              id="to_date"
              selected={toDate}
              onChange={setToDate}
              showTimeSelect
              timeFormat="HH:mm"
              timeIntervals={5}
              dateFormat="yyyy-MM-dd HH:mm:ss"
              className="w-48 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-gray-700 focus:border-gray-700 text-md"
              placeholderText="Select date and time"
              minDate={fromDate}
            />
          </div>
          <div className="flex flex-row gap-2 mt-2 md:mt-6">
            <button
              onClick={fetchReport}
              className="h-9 px-5 bg-gray-800 text-white font-medium rounded-md shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-700 text-sm transition"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Generate Report'}
            </button>
            <button
              onClick={handleExportExcel}
              className="h-9 px-5 bg-gray-800 text-white font-medium rounded-md shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-700 text-sm transition"
              disabled={!agentSummary || Object.keys(agentSummary).length === 0}
            >
              Export to Excel
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-start px-3 py-3">
        {loading && <div className="text-center text-gray-600 text-base font-medium">Loading...</div>}
        {agentSummary && Object.keys(agentSummary).length > 0 && (
          <div className="w-full bg-white rounded-lg shadow p-0 mt-2 overflow-x-auto border border-gray-200">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr>
                  <th className="px-6 py-3 bg-gray-900 text-white font-semibold uppercase tracking-wider border-b">Agent</th>
                  <th className="px-6 py-3 bg-gray-900 text-white font-semibold uppercase tracking-wider border-b">Total Calls</th>
                  <th className="px-6 py-3 bg-gray-900 text-white font-semibold uppercase tracking-wider border-b">Available Duration</th>
                  <th className="px-6 py-3 bg-gray-900 text-white font-semibold uppercase tracking-wider border-b">In-Call Duration</th>
                  <th className="px-6 py-3 bg-gray-900 text-white font-semibold uppercase tracking-wider border-b">Average Call Duration</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(agentSummary).map(([agent, stats]) => (
                  <tr key={agent} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium text-gray-900">{agent}</td>
                    <td className="px-6 py-3">{stats.total_calls}</td>
                    <td className="px-6 py-3">{stats.available_duration}</td>
                    <td className="px-6 py-3">{stats.in_call_duration}</td>
                    <td className="px-6 py-3">{stats.average_call_duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {agentSummary && Object.keys(agentSummary).length === 0 && !loading && (
          <p className="text-red-600 text-center text-base font-semibold mt-8">No data available.</p>
        )}
      </div>
    </div>
  );
};

export default CallReportComponent;