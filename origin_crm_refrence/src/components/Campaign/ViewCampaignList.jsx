import { useSearchParams } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import apiInstance from '@api/apiInstance';
import { useNavigate } from 'react-router-dom';

const statusColors = [
  '#1976d2', '#388e3c', '#fbc02d', '#d32f2f', '#7b1fa2', '#0288d1', '#c2185b', '#ffa000', '#388e3c', '#455a64', '#f57c00', '#0288d1', '#c2185b', '#7b1fa2', '#1976d2', '#d32f2f'
];

const ViewCampaignList = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const list = searchParams.get('list');
  const [statusCounts, setStatusCounts] = useState({});
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, entries_per_page: 5, total_entries: 0, total_pages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchReport = async (page = 1, entries = 5) => {
    if (!list) return;
    setLoading(true);
    setError(null);
    try {
      const payload = { page, entries, utc: list };
      const response = await apiInstance('/utcCampaign.php', 'POST', payload);
      if (response.status === 200) {
        setStatusCounts(response.data.status_counts || {});
        setRecords(response.data.form_submissions_data.records || []);
        setPagination(response.data.form_submissions_data.pagination || { current_page: 1, entries_per_page: 5, total_entries: 0, total_pages: 1 });
      } else {
        setError('Failed to fetch report');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(pagination.current_page, pagination.entries_per_page);
    // eslint-disable-next-line
  }, [list]);

  const handlePageChange = (page) => {
    fetchReport(page, pagination.entries_per_page);
  };

  const handleEntriesChange = (e) => {
    const entries = parseInt(e.target.value);
    fetchReport(1, entries);
  };

  return (
    <div className="p-6 bg-[#f8f9fa] border border-gray-200 shadow-sm">
      <button
        className="mb-4 px-3 py-1 border border-gray-300 bg-white text-gray-700 rounded hover:bg-gray-100"
        onClick={() => navigate('/campaignList')}
      >
        &larr; Back
      </button>
      <h2 className="text-2xl font-semibold text-gray-700 mb-4">All Leads for {list ? list : 'N/A'}</h2>
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading...</div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">{error}</div>
      ) : (
        <>
          {/* Status Counts */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {Object.entries(statusCounts).map(([status, count], idx) => (
              <div key={status} className="flex flex-col items-center justify-center bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                <div className="w-16 h-16 flex items-center justify-center rounded-full border-4" style={{ borderColor: statusColors[idx % statusColors.length] }}>
                  <span className="text-2xl font-bold text-gray-700">{count}</span>
                </div>
                <div className="mt-2 text-gray-700 font-medium text-center">{status}</div>
              </div>
            ))}
          </div>

          {/* Table Controls */}
          <div className="flex items-center mb-4 gap-4">
            <div className="flex items-center gap-2">
              <span className="text-gray-700">Show</span>
              <select
                className="border border-gray-300 px-3 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
                value={pagination.entries_per_page}
                onChange={handleEntriesChange}
                style={{ minWidth: 60 }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span className="text-gray-700">entries</span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-[#f3f3f3] text-gray-700 border-b p-2 text-lg border-separate border-gray-200">
                  <th className="px-4 py-2 text-left font-semibold">S.No.</th>
                  <th className="px-4 py-2 text-left font-semibold">ID</th>
                  <th className="px-4 py-2 text-left font-semibold">Name</th>
                  <th className="px-4 py-2 text-left font-semibold">Phone</th>
                  <th className="px-4 py-2 text-left font-semibold">Email</th>
                  <th className="px-4 py-2 text-left font-semibold">Submission Date</th>
                  <th className="px-4 py-2 text-left font-semibold">Disposition</th>
                </tr>
              </thead>
              <tbody>
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-gray-500">No data available in table</td>
                  </tr>
                ) : (
                  records.map((rec, idx) => (
                    <tr
                      key={rec.ID}
                      className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                      onDoubleClick={() => window.open(`/marketingContacts?ID=${rec.ID}`, '_blank')}
                    >
                      <td className="px-4 py-2 align-middle">{(pagination.current_page - 1) * pagination.entries_per_page + idx + 1}</td>
                      <td className="px-4 py-2 align-middle">{rec.ID}</td>
                      <td className="px-4 py-2 align-middle">{rec.name}</td>
                      <td className="px-4 py-2 align-middle">{rec.phone ? rec.phone.slice(0, -3) + 'XXX' : '-'}</td>
                      <td className="px-4 py-2 align-middle">{rec.email || '-'}</td>
                      <td className="px-4 py-2 align-middle">{rec.Submission_Date}</td>
                      <td className="px-4 py-2 align-middle">{rec.disposition}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4 text-gray-600 text-sm">
            <span>
              Showing {records.length === 0 ? 0 : ((pagination.current_page - 1) * pagination.entries_per_page + 1)} to {((pagination.current_page - 1) * pagination.entries_per_page) + records.length} of {pagination.total_entries} entries
            </span>
            <div className="flex items-center gap-1">
              <button
                className={`px-3 py-1 border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === 1 ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === 1}
                onClick={() => handlePageChange(1)}
              >
                First
              </button>
              <button
                className={`px-3 py-1 border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === 1 ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === 1}
                onClick={() => handlePageChange(pagination.current_page - 1)}
              >
                Previous
              </button>
              <button className="px-3 py-1 border border-blue-600 bg-blue-600 text-white font-semibold">
                {pagination.current_page}
              </button>
              <button
                className={`px-3 py-1 border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === pagination.total_pages ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === pagination.total_pages}
                onClick={() => handlePageChange(pagination.current_page + 1)}
              >
                Next
              </button>
              <button
                className={`px-3 py-1 border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === pagination.total_pages ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === pagination.total_pages}
                onClick={() => handlePageChange(pagination.total_pages)}
              >
                Last
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ViewCampaignList;