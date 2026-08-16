import React, { useEffect, useState, useContext } from "react";
import apiInstance from "@api/apiInstance";
import { 
  RefreshCcw, Copy, CopyCheck,
  BookCheck, PhoneCall, X,
  ChevronLeft, ChevronRight
} from "lucide-react";
import { AppContext } from "@context/AppContext";
import { useAmount } from "@context/AmountContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";


const Modal = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg w-full max-w-2xl mx-4 relative">
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-500 hover:text-gray-700"
        >
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  );
};

const TagLead = () => {
  // State Management
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    per_page: 10
  });

  // Update States
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null); 
  const [updateRemark, setUpdateRemark] = useState(null);

  // Context
  const { activeUserData } = useContext(AppContext);
  const { setFreshCount } = useAmount();


  // Fetch Leads
  const fetchLeads = async (page = 1) => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    try {
      const response = await apiInstance('/freshLeads.php', 'POST', {
        user_id,
        fresh_leads: true,
        page,
        per_page: 10
      });
      if (response.data.status === 'success') {
        setData(response.data.data);
        setPagination({
          current_page: response.data.pagination.current_page,
          total_pages: response.data.pagination.total_pages,
          total_records: response.data.pagination.total_records,
          per_page: response.data.pagination.per_page
        });
        setFreshCount(response.data.pagination.total_records);
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Fetch Dropdown Data
  const fetchDropdownData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    }
  };

  useEffect(() => {
    if (activeUserData) {
      fetchLeads(1);
      fetchDropdownData();
    }
  }, [activeUserData]);

  // Handle Lead Selection
  const handleLeadClick = (lead) => {
    setSelectedLead(lead);
    setIsUpdateModalOpen(true);
    setUpdateStatusType(null);
    setUpdateNextFollowupDate(null);
    setUpdateRemark(null);
  };

  // Handle Copy
  const handleCopy = (text, id) => {
    const sanitizedText = text.replace(/\s+/g, '');
    navigator.clipboard.writeText(sanitizedText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Handle Update
  const handleUpdate = async () => {
    if (!updateStatusType) {
      alert('Please select a Disposition status');
      return;
    }
    const originalDate = new Date(updateNextFollowupDate);
    // Format the date and time in 24-hour format, no timezone conversion
    const year = originalDate.getFullYear();
    const month = String(originalDate.getMonth() + 1).padStart(2, '0'); 
    const day = String(originalDate.getDate()).padStart(2, '0');
    const hours = String(originalDate.getHours()).padStart(2, '0'); 
    const minutes = String(originalDate.getMinutes()).padStart(2, '0');
    const seconds = String(originalDate.getSeconds()).padStart(2, '0');
    const formattedDateString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const statusId = Number(updateStatusType);
    const currentLeadId = selectedLead?.lead_id || selectedLead?.ID;
    if (!currentLeadId) {
      alert('Lead ID is missing. Please reload and try again.');
      return;
    }
    if ((statusId === 16 || statusId === 24) && !updateNextFollowupDate) {
      alert('Please select a next follow-up date');
      return;
    }
    const nextFollowupDateToSend = (statusId === 16 || statusId === 24) 
        ? formattedDateString 
        : null;
        
    const requestBody = {
      status: statusId,
      next_followup_date: nextFollowupDateToSend ? nextFollowupDateToSend : null, 
      remark: updateRemark,
      user_id,
      lead_id: currentLeadId
    };
  
    try {
      const response = await apiInstance('/followupRemark.php', 'POST', requestBody);
      if (response.status === 200) {
        setIsUpdateModalOpen(false);
        fetchLeads(pagination.current_page);
        alert('Lead Updated Successfully');
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  // Pagination Controls
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchLeads(newPage);
    }
  };

  //mark paid function 
  const markPaid = async ({selectedLead}) => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const requestBody = {
      user_id,
      lead_id: selectedLead?.lead_id || selectedLead?.ID,
    };
    try {
      const response = await apiInstance('/followupRemark.php', 'PATCH', requestBody);
      if (response.status === 200) {
        alert('Congratulations! You have converted a client.');
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  // Add the formatDateTime utility function
  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return '';
    
    const date = new Date(dateTimeStr);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    const formattedHours = hours % 12 || 12;

    return `${day} ${month} ${formattedHours}:${minutes} ${ampm}`;
  };

  return (
    <>
      <section className="flex-1 p-3">

        <div className="flex justify-between items-center mb-2">
          <h1 className="text-2xl font-bold">Fresh Leads</h1>

          <button
            onClick={() => fetchLeads(1)}
            className="flex items-center gap-2 px-2 text-sm py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            <RefreshCcw size={13} />
            Refresh
          </button>

        </div>

        {/* Leads Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">lead ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">utc</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Option Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Language</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned At</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.map((lead) => (
                  <tr 
                    key={lead.lead_id}
                    className="hover:bg-gray-50 cursor-pointer"
                    onClick={() => handleLeadClick(lead)}
                  >
                    <td className="px-6 py-4">{lead.lead_id}</td>
                    <td className="px-6 py-4 flex items-center gap-2">
                      {lead.phone}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(lead.phone, lead.lead_id);
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        {copiedId === lead.lead_id ? <CopyCheck size={14} /> : <Copy size={14} />}
                      </button>
                    </td>
                    <td className="px-6 py-4">{lead.utc ?? 'custom'}</td>
                    <td className="px-6 py-4">{lead.option_type ?? 'custom'}</td>
                    <td className="px-6 py-4">{lead.language_chosen ?? 'none'}</td>
                    <td className="px-6 py-4">
                      {formatDateTime(lead.assigned_at)}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://wa.me/91${lead.phone.replace(/\s+/g, '')}`, '_blank');
                        }}
                        className="text-green-600 hover:text-green-800 mr-3"
                      >
                        <PhoneCall size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination Controls */}
          <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total_records)} of {pagination.total_records} entries
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
                className="p-2 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="px-4 py-2 bg-white rounded border">
                Page {pagination.current_page} of {pagination.total_pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.total_pages}
                className="p-2 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>

          <>
            {/* Update Modal */}
            <Modal 
              isOpen={isUpdateModalOpen} 
              onClose={() => setIsUpdateModalOpen(false)}
            >
              <div className="p-6">
                <h2 className="text-lg font-semibold mb-4">Update Lead: {selectedLead?.phone}</h2>
                {/* Quick Status Buttons */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {[
                    { id: 26, label: 'Not Interested' },
                    { id: 3, label: 'No Answer' },
                    { id: 42, label: 'Ringing' },
                    { id: 24, label: 'Follow Up' },
                    { id: 16, label: 'Call Back' },
                    { id: 23, label: 'Interested' },
                    { id: 14, label: 'Not Connected' },
                  ].map((button) => (
                    <button
                      key={button.id}
                      onClick={() => setUpdateStatusType(button.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded ${
                        updateStatusType === button.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {button.label}
                    </button>
                  ))}
                  <button className="px-3 py-1.5 text-sm font-medium rounded bg-green-500 text-white hover:bg-gray-200"
                  onClick={() => markPaid({selectedLead})}
                  >Mark as paid client</button>
                </div>
                {/* Status Dropdown */}
                <select
                  value={updateStatusType || ''}
                  onChange={(e) => setUpdateStatusType(e.target.value ? Number(e.target.value) : null)}
                  className="w-full p-2 border rounded mb-4"
                >
                  <option value="">Select Status</option>
                  {dropdownData?.status_type.map((status) => (
                    <option key={status.id} value={status.id}>{status.name}</option>
                  ))}
                </select>
                {/* Follow-up Date and Time */}
                {(Number(updateStatusType) === 24 || Number(updateStatusType) === 16) && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Next Follow-up Date and Time
                    </label>
                    <DatePicker
                      selected={updateNextFollowupDate}
                      onChange={(date) => setUpdateNextFollowupDate(date)}
                      showTimeSelect
                      timeIntervals={15}
                      minDate={new Date()}
                      dateFormat="MMMM d, yyyy h:mm aa"
                      timeCaption="Time"
                      className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholderText="Select date and time"
                      isClearable
                    />
                  </div>
                )}
                {/* Remarks */}
                <div className="mb-4">
                  <textarea
                    value={updateRemark || ''}
                    onChange={(e) => setUpdateRemark(e.target.value)}
                    placeholder="Add a remark..."
                    rows={4}
                    className="w-full p-2 border rounded resize-none"
                  />
                </div>
                <button
                  onClick={handleUpdate}
                  className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  Update Lead
                  <BookCheck size={16} />
                </button>
              </div>
            </Modal>
          </>
      </section>
    </>
  );
};

export default TagLead;