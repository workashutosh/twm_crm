import React, { useState, useEffect, useContext } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import apiInstance from '@api/apiInstance';
import { AppContext } from "@context/AppContext";
import { PulseLoader } from 'react-spinners';
import { Phone, BookCheck } from 'lucide-react';
import { useDialer } from '@context/DialerContext';
import axios from 'axios';

// Utility function to get the current time in Kolkata timezone
const getCurrentTimeInKolkata = () => {
  const kolkataTime = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  return new Date(kolkataTime);
};

const AgentFollowups = () => {
  const [activeTab, setActiveTab] = useState('Today');
  const { activeUserData } = useContext(AppContext);
  const [selectedDate, setSelectedDate] = useState(null);
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [queriedDate, setQueriedDate] = useState(null);
  const [tabCounts, setTabCounts] = useState({
    'Today': 0,
    'Upcoming': 0,
    'All': 0
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [leadHistory, setLeadHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [dropdownData, setDropdownData] = useState(null);
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState(null);
  const itemsPerPage = 15;
  const { setShowDialer, setNumberToCall, makeCall: dialerMakeCall } = useDialer();

  const fetchData = async (type = 'today') => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    setIsLoading(true);
    try {
      const response = await apiInstance(`/agentFollowups.php?user_id=${user_id}&type=${type}`, 'GET');
      const newData = response?.data?.data || [];
      setData(newData);

      // Update tab counts
      if (type === 'today') {
        setTabCounts(prev => ({ ...prev, 'Today': newData.length }));
      } else if (type === 'upcoming') {
        setTabCounts(prev => ({ ...prev, 'Upcoming': newData.length }));
      } else if (type === 'all') {
        setTabCounts(prev => ({ ...prev, 'All': newData.length }));
      }

      setQueriedDate(null);
    } catch (error) {
      console.error('Error fetching data for type:', type, error);
      setData([]);
      setQueriedDate(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSelectedDate(null);

    // Map tab names to API types
    const typeMap = {
      'Today': 'today',
      'Upcoming': 'upcoming',
      'All': 'all'
    };

    fetchData(typeMap[tab]);
  };

  useEffect(() => {
    if (activeUserData?.user_id) {
      fetchData('today');
    }
  }, [activeUserData]);

  async function initiateClickToCall(customerNumber) {
    console.log(customerNumber);

    if (!/^\d+$/.test(customerNumber)) {
      throw new Error('Phone number must contain only digits (no +, -, or special characters).');
    }
    const username = 'cba946-aad579-301579-5510b0-1d9857';
    const password = '8be9a6-81b2dc-fc2698-73f47b-e310cb';   
    const user_id = activeUserData?.user_id?.replace("LNUSR", "");

    try {
      const user_number_response = await apiInstance(`/dailerCred.php?user_id=${user_id}`, 'GET');
      
      if (!user_number_response?.data?.data?.dailer_id) {
        throw new Error('Failed to get dialer credentials');
      }

      const agentNumber = user_number_response.data.data.dailer_id;
      console.log('Agent number retrieved:', agentNumber);
  
      const auth = btoa(`${username}:${password}`);
  
      const params = {
        calling_party_a: agentNumber,           // usually the agent / executive
        calling_party_b: customerNumber,        // the destination / customer number
        deskphone:     '00917316920836',
        waittime:      '30',
        CallLimit:     '6516839',
        uid:           '3641'
      };
  
      console.log('Initiating rpdigital API call with params:', params);
      const response = await axios.get(
        'https://indiavoice.rpdigitalphone.com/api_v3/click_to_call_v2',
        {
          params,
          headers: {
            Authorization: `Basic ${auth}`
          },
          timeout: 12000
        }
      );
  
      console.log('rpdigital API response:', response.data);
      return {
        success: true,
        data: response.data,
        status: response.status
      };
    } catch (error) {
      console.error('Error in initiateClickToCall:', error);
      return {
        success: false,
        error: error.response?.data || error.message,
        status: error.response?.status || null
      };
    }
  }

  // Filter data based on active tab
  const filteredData = React.useMemo(() => {
    return data;
  }, [data, activeTab]);

  // Update pagination to use filtered data
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxPagesToShow = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = startPage + maxPagesToShow - 1;

    if (endPage > totalPages) {
      endPage = totalPages;
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return pageNumbers;
  };

  const paginate = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const fetchLeadHistory = async (lead_id, agent_id) => {
    setIsHistoryLoading(true);
    try {
      const response = await apiInstance(`/followupRemark.php?lead_id=${lead_id}&agent_id=${agent_id}`, 'GET');
      setLeadHistory(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching lead history:', error);
      setLeadHistory([]);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const handleRowClick = (followup) => {
    // Normalize data shape when coming from "All" tab (tagged leads style response)
    const isAllTab = activeTab === 'All';
    const normalizedFollowup = isAllTab
      ? {
          ...followup,
          // Map API fields to ones used elsewhere in this component
          lead_id: followup.ID,
          remark: followup.latest_followup_remark,
          followup_type: followup.latest_followup_status,
          tag_date: followup.latest_followup_date,
          next_followup_date: null,
        }
      : followup;

    setSelectedLead(normalizedFollowup);
    setIsSidebarOpen(true);
    const agent_id = activeUserData?.user_id?.replace('LNUSR', '');
    fetchLeadHistory(normalizedFollowup.lead_id, agent_id);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
    setSelectedLead(null);
    setLeadHistory([]);
  };

  const handleCallClick = (e, phoneNumber) => {
    e.stopPropagation(); // Prevent row click event
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    const formattedNumber = cleanNumber.startsWith('91') ? cleanNumber : `91${cleanNumber}`;
    setNumberToCall(formattedNumber);
    setShowDialer(true);
    dialerMakeCall(formattedNumber);
  };

  // Add fetchDropdownData function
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
      fetchDropdownData();
    }
  }, [activeUserData]);

  // Add handleUpdate function
  const handleUpdate = async () => {
    if (!updateStatusType) {
      alert('Please select a Disposition status');
      return;
    }

    const originalDate = updateNextFollowupDate ? new Date(updateNextFollowupDate) : null;
    let formattedDateString = null;

    if (originalDate) {
      const year = originalDate.getFullYear();
      const month = String(originalDate.getMonth() + 1).padStart(2, '0');
      const day = String(originalDate.getDate()).padStart(2, '0');
      const hours = String(originalDate.getHours()).padStart(2, '0');
      const minutes = String(originalDate.getMinutes()).padStart(2, '0');
      const seconds = String(originalDate.getSeconds()).padStart(2, '0');
      formattedDateString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }

    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const nextFollowupDateToSend = (updateStatusType === 16 || updateStatusType === 24)
      ? formattedDateString
      : null;

    const requestBody = {
      status: updateStatusType,
      next_followup_date: nextFollowupDateToSend,
      remark: updateRemark,
      user_id,
      lead_id: selectedLead?.lead_id,
    };

    try {
      const response = await apiInstance('/followupRemark.php', 'POST', requestBody);
      if (response.status === 200) {
        // Remove the updated lead from the data array
        const updatedData = data.filter(lead => lead.lead_id !== selectedLead.lead_id);
        setData(updatedData);

        // Reset form fields
        setUpdateNextFollowupDate(null);
        setUpdateRemark(null);
        setUpdateStatusType(null);

        // Close sidebar
        setIsSidebarOpen(false);
        setSelectedLead(null);
        setLeadHistory([]);

        // Refresh data if needed
        if (updatedData.length === 0) {
          fetchData(activeTab.toLowerCase());
        }

        // Check the response data to see if conversion was successful or skipped
        if (updateStatusType === 46) {
          if (response.data?.status === 'warning') {
            // Lead was already converted by another agent
            alert(response.data?.message || 'This lead has already been converted by another agent.');
          } else if (response.data?.status === 'success') {
            // Conversion was successful
            alert(response.data?.message || 'Congratulations! You have converted a lead.');
          } else {
            // Fallback message
            alert('Congratulations! You have converted a lead.');
          }
        } else {
          alert('Lead Updated Successfully');
        }
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  if (!activeUserData) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-blue-500">User ID is required</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex mb-5 items-center p-4 bg-white border-b">
        <div className="flex items-center mr-4">
          <div className="w-10 h-10 flex items-center justify-center bg-blue-100 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#0052CC]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold ml-5">My Contacts</h1>
        </div>
      </div>

      <div className="border-b">
        <div className="flex items-center">
          {['Today', 'Upcoming', 'All'].map((tab) => (
            <button
              key={tab}
              className={`py-2 px-4 font-medium flex items-center gap-2 ${activeTab === tab ? 'border-b-2 border-[#0052CC] text-[#0052CC]' : 'text-gray-600'}`}
              onClick={() => handleTabClick(tab)}
            >
              {tab}
              <span className={`inline-flex items-center justify-center min-w-[24px] h-5 px-1 text-xs font-medium rounded-full ${activeTab === tab ? 'bg-[#0052CC] text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                {tabCounts[tab]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto relative">
        <div className="">
          {activeTab === 'Today' && (
            <div className="p-4 bg-blue-50 border-b">
              <p className="text-sm text-blue-600">
                Showing today's Followup ({filteredData.length} entries)
              </p>
            </div>
          )}
          {activeTab === 'Upcoming' && (
            <div className="p-4 bg-blue-50 border-b">
              <p className="text-sm text-blue-600">
                Showing upcoming followup ({data.length} entries)
              </p>
            </div>
          )}
          {activeTab === 'All' && (
            <div className="p-4 bg-blue-50 border-b">
              <p className="text-sm text-blue-600">
                Showing all followup ({data.length} entries)
              </p>
            </div>
          )}
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[100px]">Lead ID</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r max-w-[200px] w-[200px]">Name</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Phone</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Remark</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[100px]">Type</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Tag Date</th>
              {activeTab !== 'All' && (
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">
                  Next Followup
                </th>
              )}
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-500 border-b w-[80px]">View</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={8} className="text-center py-8">
                  <div className="flex justify-center items-center">
                    <PulseLoader color="#0052CC" size={10} margin={4} />
                  </div>
                </td>
              </tr>
            ) : currentItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-4 text-gray-500">
                  No data available to display
                </td>
              </tr>
            ) : (
              currentItems.map((followup, index) => {
                const isAllTab = activeTab === 'All';

                // Map fields depending on tab
                const leadId = isAllTab ? followup.ID : followup.lead_id;
                const name = followup.name;
                const phone = followup.phone;
                const remark = isAllTab ? followup.latest_followup_remark : followup.remark;
                const typeValue = isAllTab ? followup.latest_followup_status : followup.followup_type;
                const tagDateValue = isAllTab ? followup.latest_followup_date : followup.tag_date;
                const nextFollowupDate = isAllTab ? null : followup.next_followup_date;

                return (
                  <tr
                    key={leadId}
                    onClick={() => handleRowClick(followup)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[100px] truncate">
                      {leadId}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r max-w-[200px] w-[200px] truncate">
                      {name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">
                      {phone}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] whitespace-normal break-words min-h-[48px]">
                      {remark || (isAllTab ? '-' : '')}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[100px] truncate">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          !isAllTab && typeValue === 'callback'
                            ? 'bg-purple-100 text-purple-800'
                            : !isAllTab && typeValue === 'followup'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {typeValue || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">
                      {tagDateValue
                        ? new Date(tagDateValue).toLocaleDateString('en-US', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })
                        : '-'}
                    </td>
                    {activeTab !== 'All' && (
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">
                        {nextFollowupDate ? (
                          new Date(nextFollowupDate).toLocaleDateString('en-US', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })
                        ) : (
                          <span className="text-gray-400">Not set</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-center border-b w-[80px]">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(followup);
                        }}
                        className="p-1.5 text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors duration-200"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {data.length > itemsPerPage && (
          <div className="flex justify-between items-center py-4 px-4">
            <div className="text-sm text-gray-700">
              Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, data.length)} of {data.length} entries
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {currentPage > 3 && (
                <>
                  <button
                    onClick={() => paginate(1)}
                    className="px-3 py-1 border rounded bg-white hover:bg-gray-100"
                  >
                    1
                  </button>
                  {currentPage > 4 && <span className="px-3 py-1">...</span>}
                </>
              )}

              {getPageNumbers().map((page) => (
                <button
                  key={page}
                  onClick={() => paginate(page)}
                  className={`px-3 py-1 border rounded ${currentPage === page ? 'bg-blue-500 text-white' : 'bg-white hover:bg-gray-100'
                    }`}
                >
                  {page}
                </button>
              ))}

              {currentPage < totalPages - 2 && (
                <>
                  {currentPage < totalPages - 3 && <span className="px-3 py-1">...</span>}
                  <button
                    onClick={() => paginate(totalPages)}
                    className="px-3 py-1 border rounded bg-white hover:bg-gray-100"
                  >
                    {totalPages}
                  </button>
                </>
              )}

              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Sidebar */}
        {isSidebarOpen && (
          <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-lg border-l transform transition-transform duration-300 ease-in-out">
            <div className="h-full flex flex-col">
              {/* Sidebar Header */}
              <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900">Lead History</h2>
                <button
                  onClick={closeSidebar}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Lead Info */}
              {selectedLead && (
                <div className="p-4 border-b bg-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">{selectedLead.name}</h3>
                      <p className="text-sm text-gray-600">Lead ID: {selectedLead.lead_id}</p>
                      <p className="text-sm text-gray-600">Phone: {selectedLead.phone}</p>
                    </div>
                    <button
                      onClick={(e) => handleCallClick(e, selectedLead.phone)}
                      className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors duration-200"
                      title="Call Lead"
                    >
                      <Phone size={20} />
                    </button>
                  </div>
                </div>
              )}

              {/* Disposition Section */}
              <div className="p-4 border-b">
                <h3 className="text-lg font-semibold text-blue-700 mb-4">Add Disposition</h3>
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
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
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                      >
                        {button.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={updateStatusType || ''}
                    onChange={(e) => setUpdateStatusType(e.target.value)}
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Select Status</option>
                    {dropdownData?.status_type?.filter((status) =>
                      status.name !== "Free Trail" && status.name !== "paid client"
                    )
                      .map((status) => (
                        <option key={status.id} value={status.id}>{status.name}</option>
                      ))}
                  </select>

                  {(updateStatusType === 24 || updateStatusType === 16) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Next Follow-up Date and Time
                      </label>
                      <DatePicker
                        selected={updateNextFollowupDate}
                        onChange={(date) => setUpdateNextFollowupDate(date)}
                        showTimeSelect
                        minDate={getCurrentTimeInKolkata()}
                        dateFormat="yyyy-MM-dd h:mm aa"
                        timeFormat="h:mm aa"
                        className="w-full p-2 border rounded"
                      />
                    </div>
                  )}

                  <div>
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
                    Update
                    <BookCheck size={16} />
                  </button>
                </div>
              </div>

              {/* History Timeline */}
              <div className="flex-1 overflow-y-auto p-4">
                {isHistoryLoading ? (
                  <div className="flex justify-center items-center h-full">
                    <PulseLoader color="#0052CC" size={10} margin={4} />
                  </div>
                ) : leadHistory.length === 0 ? (
                  <p className="text-center text-gray-500">No history available</p>
                ) : (
                  <div className="relative">
                    {/* Timeline line */}
                    <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>

                    {/* Timeline items */}
                    <div className="space-y-8">
                      {leadHistory.map((history, index) => (
                        <div key={index} className="relative pl-12">
                          {/* Timeline dot */}
                          <div className="absolute left-4 top-1.5 w-4 h-4 rounded-full bg-white border-2 border-blue-500 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          </div>

                          {/* Content */}
                          <div className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                            <div className="p-4">
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-gray-900">
                                    {new Date(history.date).toLocaleDateString('en-US', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric'
                                    })}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {new Date(history.date).toLocaleTimeString('en-US', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true
                                    })}
                                  </span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${history.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                    history.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                                      'bg-gray-100 text-gray-800'
                                  }`}>
                                  {history.status}
                                </span>
                              </div>
                              <div className="bg-gray-50 rounded-md p-3">
                                <p className="text-sm text-gray-600 leading-relaxed">{history.status_name}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div className="p-4 border-t bg-gray-50">
                <button
                  onClick={closeSidebar}
                  className="w-full py-2 px-4 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentFollowups;