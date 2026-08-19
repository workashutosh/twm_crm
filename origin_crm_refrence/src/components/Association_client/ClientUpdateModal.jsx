import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from "@context/AppContext";
import { X, Mail, Phone, Globe, Check } from 'lucide-react';
import apiInstance from "@api/apiInstance";
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const ClientUpdateModal = ({ onClose, selectedClient, dropdownData }) => {
  const { activeUserData } = useContext(AppContext);
  const [formData, setFormData] = useState({
    status: '',
    remark: '',
    next_followup_date: '',
  });
  const [loading, setLoading] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [followupHistory, setFollowupHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [nextFollowupDate, setNextFollowupDate] = useState(null);

  useEffect(() => {
    // Dummy status options for testing
    const dummyStatusOptions = [
      { label: 'New Lead', value: '1' },
      { label: 'Contacted', value: '2' },
      { label: 'Qualified', value: '3' },
      { label: 'Interested', value: '4' },
      { label: 'Follow Up', value: '5' },
      { label: 'Converted', value: '46' },
      { label: 'Not Interested', value: '6' },
      { label: 'Closed', value: '7' }
    ];
    
    // Use dropdownData if available, otherwise use dummy data
    if (dropdownData?.status_type) {
      setStatusOptions(dropdownData.status_type.map(status => ({
        label: status.name,
        value: status.id
      })));
    } else {
      setStatusOptions(dummyStatusOptions);
    }
  }, [dropdownData]);

  // Fetch followup history when modal opens
  useEffect(() => {
    if (selectedClient?.Id) {
      fetchFollowupHistory(selectedClient.Id);
    }
  }, [selectedClient]);

  // Fetch followup history using lead_id as previous_id
  const fetchFollowupHistory = async (leadId) => {
    if (!leadId) return;
    
    setHistoryLoading(true);
    try {
      // Pass lead_id as previous_id parameter
      const response = await apiInstance(`/mtm_followup.php?previous_id=${leadId}`, 'GET');
      
      if (response?.data?.status === 'success' && response?.data?.followups) {
        // Followups are returned in chronological order
        const followups = Array.isArray(response.data.followups) 
          ? response.data.followups 
          : [];
        setFollowupHistory(followups);
      } else {
        setFollowupHistory([]);
      }
    } catch (error) {
      console.error('Error fetching followup history:', error);
      setFollowupHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Commented out - API call removed for testing
  // const fetchStatusOptions = async () => {
  //   try {
  //     const response = await apiInstance('/dropdowndata.php', 'POST');
  //     if (response?.data?.status_type) {
  //       setStatusOptions(response.data.status_type.map(status => ({
  //         label: status.name,
  //         value: status.id
  //       })));
  //     }
  //   } catch (error) {
  //     console.error('Error fetching status options:', error);
  //   }
  // };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStatusChange = (e) => {
    setFormData(prev => ({
      ...prev,
      status: e.target.value
    }));
  };

  // Helper function to get status name from status ID
  const getStatusName = (statusId) => {
    if (!statusId) return 'N/A';
    const status = statusOptions.find(opt => opt.value === String(statusId) || opt.value === statusId);
    return status ? status.label : statusId;
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!formData.status) {
      alert('Please select a status');
      return;
    }

    setLoading(true);
    
    // Get user ID and convert to integer
    const user_id = activeUserData?.user_id?.replace('LNUSR', '') || '';
    if (!user_id) {
      alert('User ID not found. Please login again.');
      setLoading(false);
      return;
    }
    
    const added_by = parseInt(user_id);
    if (isNaN(added_by) || added_by <= 0) {
      alert('Invalid user ID. Please login again.');
      setLoading(false);
      return;
    }
    
    // Get the latest followup ID to use as previous_id (to chain followups)
    let previousId = null;
    if (followupHistory && followupHistory.length > 0) {
      // Get the latest followup (last in array, or highest ID)
      const latestFollowup = followupHistory.reduce((latest, current) => {
        return (current.id > latest.id) ? current : latest;
      });
      previousId = latestFollowup.id;
    }
    
    // Format the date from DatePicker to YYYY-MM-DD format (date only)
    let formattedDate = null;
    if (nextFollowupDate) {
      const year = nextFollowupDate.getFullYear();
      const month = String(nextFollowupDate.getMonth() + 1).padStart(2, '0');
      const day = String(nextFollowupDate.getDate()).padStart(2, '0');
      formattedDate = `${year}-${month}-${day}`;
    }
    
    // Prepare payload according to mtm_followup.php endpoint format
    const requestBody = {
      lead_id: parseInt(selectedClient?.Id) || 0,  // Required: Integer ID of the lead
      status: parseInt(formData.status) || 0,      // Required: Status of the followup
      added_by: added_by,                          // Required: ID of the user adding the followup
      remark: formData.remark || null,             // Optional: Remark text (nullable)
      next_followup_date: formattedDate || null,   // Optional: Next followup date (nullable)
      previous_id: previousId                      // ID of the latest followup to chain them
    };

    // Validate required fields
    if (!requestBody.lead_id || requestBody.lead_id <= 0) {
      alert('Invalid lead ID');
      setLoading(false);
      return;
    }

    if (!requestBody.status || requestBody.status <= 0) {
      alert('Please select a valid status');
      setLoading(false);
      return;
    }

    // Log payload for debugging
    console.log('=== Sending Followup Data ===');
    console.log('Endpoint: /mtm_followup.php');
    console.log('Payload:', JSON.stringify(requestBody, null, 2));
    console.log('============================');

    try {
      const response = await apiInstance('/mtm_followup.php', 'POST', requestBody);
      
      if (response?.data?.status === 'success') {
        alert('Followup inserted successfully');
        // Refresh followup history after successful insert
        if (selectedClient?.Id) {
          await fetchFollowupHistory(selectedClient.Id);
        }
        // Reset form
        setFormData({
          status: '',
          remark: '',
          next_followup_date: '',
        });
        setNextFollowupDate(null);
        setLoading(false);
        // Don't close modal, let user see the updated history
      } else {
        alert(response?.data?.message || 'Failed to insert followup');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error inserting followup:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Error inserting followup. Please try again.';
      alert(errorMessage);
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!window.confirm('Are you sure you want to mark this client as paid?')) {
      return;
    }

    setLoading(true);
    
    // DUMMY MODE - No API call, just logging
    const user_id = activeUserData?.user_id?.replace('LNUSR', '') || 'DUMMY_USER_ID';
    
    const requestBody = {
      client_id: selectedClient?.Id,
      user_id: user_id,
      action: 'mark_as_paid'
    };

    console.log('=== DUMMY MARK AS PAID - Payload that would be sent ===');
    console.log('Endpoint: (To be determined)');
    console.log('Method: POST');
    console.log('Payload:', JSON.stringify(requestBody, null, 2));
    console.log('Selected Client:', selectedClient);
    console.log('======================================================');

    // Simulate API delay
    setTimeout(() => {
      alert('DUMMY MODE: Mark as paid would be sent!\n\nCheck console for payload.');
      setLoading(false);
    }, 500);

    // COMMENTED OUT - Actual API call
    // try {
    //   // Implement mark as paid logic here
    //   // This might require a different API endpoint
    //   alert('Mark as paid functionality to be implemented');
    // } catch (error) {
    //   console.error('Error marking as paid:', error);
    //   alert('Error marking client as paid');
    // } finally {
    //   setLoading(false);
    // }
  };

  const clientName = selectedClient 
    ? `${selectedClient.FirstName || ''} ${selectedClient.LastName || ''}`.trim() || selectedClient.UserName
    : '';

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed top-0 right-0 h-full w-[500px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-bold text-gray-800">{clientName}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Email Field */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <Mail className="text-gray-500" size={20} />
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
              <input
                type="email"
                value={selectedClient?.EmailId || ''}
                readOnly
                className="w-full text-sm text-gray-700 bg-transparent border-none outline-none"
                placeholder="No email"
              />
            </div>
          </div>

          {/* Phone Field */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <Phone className="text-gray-500" size={20} />
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
              <input
                type="text"
                value={selectedClient?.MobileNo || ''}
                readOnly
                className="w-full text-sm text-gray-700 bg-transparent border-none outline-none"
                placeholder="No phone"
              />
            </div>
          </div>

          {/* Assigned At Field */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <Globe className="text-gray-500" size={20} />
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Assigned At</label>
              <div className="text-sm text-gray-700">
                {selectedClient?.assigned_at || new Date().toLocaleString() || 'N/A'}
              </div>
            </div>
          </div>

          {/* Language Field */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <Globe className="text-gray-500" size={20} />
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Language</label>
              <div className="text-sm text-gray-700">
                {selectedClient?.language || 'English'}
              </div>
            </div>
          </div>

          {/* UTC Field */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <Globe className="text-gray-500" size={20} />
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">UTC</label>
              <div className="text-sm text-gray-700">
                {selectedClient?.utc || 'UTC+5:30 (IST)'}
              </div>
            </div>
          </div>

          {/* Update Status Dropdown */}
          <div className="p-3 bg-white rounded-lg border border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">Update Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleStatusChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Status</option>
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Remark Textarea */}
          <div className="p-3 bg-white rounded-lg border border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">Remark</label>
            <textarea
              name="remark"
              value={formData.remark}
              onChange={handleChange}
              placeholder="Add note..."
              rows="4"
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Next Followup Date */}
          <div className="p-3 bg-white rounded-lg border border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">Next Followup Date</label>
            <DatePicker
              selected={nextFollowupDate}
              onChange={(date) => setNextFollowupDate(date)}
              minDate={new Date()}
              dateFormat="yyyy-MM-dd"
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholderText="Select date"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 pt-4 border-t border-gray-200 pb-20">
            <button
              onClick={handleMarkAsPaid}
              disabled={loading}
              className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Mark as Paid Client
            </button>
            
            <button
              onClick={handleUpdate}
              disabled={loading || !formData.status}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <Check size={18} />
              Update Lead
            </button>
          </div>

          {/* Followup History Section */}
          <div className='mt-4 border-t pt-4'>
            <div className='flex justify-between text-sm border-b pb-2 mb-2'>
              <p className="font-medium">Followup History for: {clientName}</p>
            </div>
            <div>
              {historyLoading ? (
                <div className="text-center text-gray-500 py-4">Loading history...</div>
              ) : (
                <div className="overflow-x-auto mt-2">
                  <table className="min-w-full table-auto border-collapse border border-gray-300">
                    <thead className="bg-gray-100 text-sm font-medium text-gray-700">
                      <tr>
                        <th className="border border-gray-300 px-4 py-2 text-left">Date</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Remark</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Status</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Added By</th>
                        <th className="border border-gray-300 px-4 py-2 text-left">Next Followup</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm text-gray-600">
                      {followupHistory.length > 0 ? (
                        followupHistory.map((entry, index) => (
                          <tr key={entry.id || index} className="hover:bg-gray-50">
                            <td className="border border-gray-300 px-4 py-2">{entry.date || 'N/A'}</td>
                            <td className="border border-gray-300 px-4 py-2">{entry.remark || '-'}</td>
                            <td className="border border-gray-300 px-4 py-2">{entry.status_name || getStatusName(entry.status) || 'N/A'}</td>
                            <td className="border border-gray-300 px-4 py-2">{entry.agent_name || entry.added_by || 'N/A'}</td>
                            <td className="border border-gray-300 px-4 py-2">{entry.next_followup_date || '-'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="5"
                            className="border border-gray-300 px-4 py-2 text-center text-gray-500"
                          >
                            No followup records found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ClientUpdateModal;

