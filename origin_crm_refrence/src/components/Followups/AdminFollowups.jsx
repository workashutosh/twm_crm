import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import apiInstance from '@api/apiInstance';
import Select from 'react-select';
import { CircleX } from 'lucide-react';

const AdminFollowups = () => {
  const [activeTab, setActiveTab] = useState('Today');
  const [selectedDate, setSelectedDate] = useState(null);
  const [data, setData] = useState([]);
  const [agentData, setAgentData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [queriedDate, setQueriedDate] = useState(null); 
  const [allFTData, setAllFTData] = useState([]);
  const [allFTPagination, setAllFTPagination] = useState({
    current_page: 1,
    per_page: 15,
    total_records: 0,
    total_pages: 0
  });
  const [allFTLoading, setAllFTLoading] = useState(false);
  const itemsPerPage = 15;
  const [checkedLeads, setCheckedLeads] = useState([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [usersData, setUsersData] = useState(null);
  const [assignTo, setAssignTo] = useState(null);
  const [remark, setRemark] = useState('');
  const [isReassigning, setIsReassigning] = useState(false);

  const fetchData = async (dateFilter) => {
    setIsLoading(true);
    try {
      let requestBody;
      
      // For Tomorrow (FT) tab, only send reassign: "true"
      if (activeTab === 'Tomorrow (FT)') {
        requestBody = { reassign: "true" };
      } else {
        requestBody = { date_filter: dateFilter };
      }

      const response = await apiInstance('/adminFollowups.php', 'POST', requestBody);
      const response2 = await apiInstance('/adminFollowups.php', 'GET');

      setData(response?.data?.data || []);
      setAgentData(response2?.data?.data || []);

      //console.log('POST response for date_filter:', dateFilter, response?.data);

      // Set the queried date for display
      if (dateFilter === 'today') {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        setQueriedDate(yesterday.toISOString().split('T')[0]);
      } else if (dateFilter === 'tomorrow') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setQueriedDate(tomorrow.toISOString().split('T')[0]);
      } else {
        setQueriedDate(dateFilter);
      }
    } catch (error) {
      console.error('Error fetching data for date_filter:', dateFilter, error);
      setData([]);
      setAgentData([]);
      setQueriedDate(null);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllFTData = async (page = 1) => {
    setAllFTLoading(true);
    try {
      const requestBody = { 
        page: page,
        limit: itemsPerPage
      };
      const response = await apiInstance('/adminFollowups.php', 'PATCH', requestBody);
      
      setAllFTData(response?.data?.data || []);
      setAllFTPagination(response?.data?.pagination || {
        current_page: 1,
        per_page: itemsPerPage,
        total_records: 0,
        total_pages: 0
      });
      
      //console.log('PATCH response for Followups:', response?.data);
    } catch (error) {
      console.error('Error fetching All FT data:', error);
      setAllFTData([]);
    } finally {
      setAllFTLoading(false);
    }
  };

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSelectedDate(null); // Clear custom date when switching tabs
    // Don't clear checkedLeads when switching tabs

    if (tab === 'Agent Stats') {
      setIsLoading(false); // Data already fetched via GET
    } else if (tab === 'Followups') {
      setAllFTLoading(true); // Set loading state immediately when switching to Followups tab
      fetchAllFTData(1); // Fetch Followups(all FTs) data with pagination
    } else if (tab === 'Reassigned') {
      fetchData('reassigned'); // Use 'reassigned' as date_filter for Reassigned tab
    } else {
      const dateFilter = tab === 'Today' ? 'today' : 'tomorrow';
      fetchData(dateFilter);
    }
  };

  const handleSearch = () => {
    if (activeTab === 'Reassigned') {
      fetchData('reassigned');
      return;
    }

    setActiveTab('Today'); // Default to Today tab for custom date
    setCurrentPage(1);
    // Don't clear checkedLeads when searching
    if (selectedDate) {
      const dateStr = selectedDate.toISOString().split('T')[0]; // Format as YYYY-MM-DD
      fetchData(dateStr);
    } else {
      fetchData('today'); // Default to today if no date selected
    }
  };

  const handleReset = () => {
    setSelectedDate(null);
    setActiveTab('Today');
    setCurrentPage(1);
    setCheckedLeads([]);
    setSelectedLeadIds([]);
    fetchData('today');
  };

  useEffect(() => {
    fetchData('today'); 
  }, []);

  const getStatusBadge = (index) => {
    const statuses = ['bg-green-500', 'bg-yellow-500', 'bg-red-500'];
    return statuses[index % 3];
  };

  // Pagination logic for Today, Tomorrow tabs
  const totalPages = Math.ceil(data.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = data.slice(indexOfFirstItem, indexOfLastItem);

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxPagesToShow = 5;
    
    // Use appropriate pagination values based on active tab
    const paginationInfo = activeTab === 'Followups' 
      ? allFTPagination 
      : { current_page: currentPage, total_pages: totalPages };
    
    let startPage = Math.max(1, paginationInfo.current_page - Math.floor(maxPagesToShow / 2));
    let endPage = startPage + maxPagesToShow - 1;

    if (endPage > paginationInfo.total_pages) {
      endPage = paginationInfo.total_pages;
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    return pageNumbers;
  };

  const handleDoubleClick = (followup) => {
    if (followup.utc === null) {
      window.open(`/Contacts?ID=${followup.lead_id}`, '_blank');
    } else {
      window.open(`/marketingContacts?ID=${followup.lead_id}`, '_blank');
    }
  };

  const paginate = (pageNumber) => {
    if (activeTab === 'Followups') {
      // For Followups(all FTs) tab, fetch new data from server
      if (pageNumber >= 1 && pageNumber <= allFTPagination.total_pages) {
        fetchAllFTData(pageNumber);
        // Don't clear checkedLeads when paginating
      }
    } else {
      // For other tabs, use client-side pagination
      if (pageNumber >= 1 && pageNumber <= totalPages) {
        setCurrentPage(pageNumber);
        // Don't clear checkedLeads when paginating
      }
    }
  };

  // Modify handleCheckboxChange to update both arrays
  const handleCheckboxChange = (lead) => {
    const leadKey = `${lead.lead_id}-${lead.tag_date}`;
    setCheckedLeads(prev => {
      const isSelected = prev.some(l => `${l.lead_id}-${l.tag_date}` === leadKey);
      if (isSelected) {
        // Remove from both arrays
        setSelectedLeadIds(prevIds => prevIds.filter(id => id !== lead.lead_id));
        return prev.filter(l => `${l.lead_id}-${l.tag_date}` !== leadKey);
      } else {
        // Add to both arrays
        setSelectedLeadIds(prevIds => {
          if (!prevIds.includes(lead.lead_id)) {
            return [...prevIds, lead.lead_id];
          }
          return prevIds;
        });
        return [...prev, lead];
      }
    });
  };

  // Modify handleSelectAll to update both arrays
  const handleSelectAll = (leads) => {
    const allSelected = leads.every(lead => 
      checkedLeads.some(l => `${l.lead_id}-${l.tag_date}` === `${lead.lead_id}-${lead.tag_date}`)
    );

    if (allSelected) {
      // Remove only the current page leads from both arrays
      const currentPageLeadKeys = leads.map(lead => `${lead.lead_id}-${lead.tag_date}`);
      const currentPageLeadIds = leads.map(lead => lead.lead_id);
      
      setCheckedLeads(prev => prev.filter(lead => 
        !currentPageLeadKeys.includes(`${lead.lead_id}-${lead.tag_date}`)
      ));
      
      setSelectedLeadIds(prevIds => prevIds.filter(id => 
        !currentPageLeadIds.includes(id)
      ));
    } else {
      // Add all leads from current page to both arrays
      const newCheckedLeads = [...checkedLeads];
      const newLeadIds = [...selectedLeadIds];
      
      leads.forEach(lead => {
        const leadKey = `${lead.lead_id}-${lead.tag_date}`;
        if (!newCheckedLeads.some(l => `${l.lead_id}-${l.tag_date}` === leadKey)) {
          newCheckedLeads.push(lead);
        }
        if (!newLeadIds.includes(lead.lead_id)) {
          newLeadIds.push(lead.lead_id);
        }
      });
      
      setCheckedLeads(newCheckedLeads);
      setSelectedLeadIds(newLeadIds);
    }
  };

  // Modify clearCheckedLeads to clear both arrays
  const clearCheckedLeads = () => {
    setCheckedLeads([]);
    setSelectedLeadIds([]);
  };

  // Add a function to get the selected lead IDs as a comma-separated string
  const getSelectedLeadIdsString = () => {
    return selectedLeadIds.join(',');
  };

  // Modify the selected leads counter to show both counts
  const renderSelectedLeadsCounter = () => {
    if (checkedLeads.length === 0) return null;
    
    return (
      <div className="fixed bottom-4 right-4 bg-[#0052CC] text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
        <span>{checkedLeads.length} leads selected ({selectedLeadIds.length} unique IDs)</span>
        <button 
          onClick={clearCheckedLeads}
          className="ml-2 text-sm bg-white text-[#0052CC] px-2 py-1 rounded hover:bg-gray-100"
        >
          Clear
        </button>
      </div>
    );
  };

  // Add this function to handle modal open/close
  const handleReassignClick = () => {
    setIsReassignModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsReassignModalOpen(false);
    setAssignTo(null);
    setRemark('');
    setIsReassigning(false);
  };

  // Add this component for the Reassign button
  const renderReassignButton = () => {
    if (selectedLeadIds.length < 1) return null;

    return (
      <div className="px-4 py-3 bg-white border-b border-gray-200">
        <button
          onClick={handleReassignClick}
          className="inline-flex items-center px-4 py-2 bg-[#0052CC] text-white text-sm font-medium rounded-md hover:bg-[#0043a6] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0052CC] transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
          Reassign Selected Leads ({selectedLeadIds.length})
        </button>
      </div>
    );
  };

  // Add this function to fetch users data
  const fetchUsersData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      if (response?.data?.users) {
        setUsersData(response.data.active_users);
      }
    } catch (error) {
      console.error('Error fetching users data:', error);
    }
  };

  useEffect(() => {
    fetchUsersData();
  }, []);

  // Add this function to handle the reassignment
  const handleReassignLeads = async () => {
    if (!assignTo) {
      alert('Please select an agent to assign the leads to');
      return;
    }

    setIsReassigning(true);
    try {
      const payload = {
        leads: selectedLeadIds.join(','),
        assign_to: assignTo,
        remark: remark || ''
      };

      const response = await apiInstance('/ftReassign.php', 'PATCH', payload);
      
      if (response?.data?.success) {
        // First close the modal and clear all states
        handleCloseModal();
        clearCheckedLeads();
        
        // Then refresh the data based on current tab
        if (activeTab === 'Followups') {
          await fetchAllFTData(allFTPagination.current_page);
        } else if (activeTab === 'Agent Stats') {
          const response2 = await apiInstance('/adminFollowups.php', 'GET');
          setAgentData(response2?.data?.data || []);
        } else {
          await fetchData(activeTab === 'Today' ? 'today' : 'tomorrow');
        }
      } else {
        alert(response?.data?.message || 'Failed to reassign leads');
      }
    } catch (error) {
      console.error('Error reassigning leads:', error);
      alert('Failed to reassign leads. Please try again.');
    } finally {
      setIsReassigning(false);
    }
  };

  // Update the modal component
  const renderReassignModal = () => {
    if (!isReassignModalOpen) return null;

    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
        <div className="bg-white rounded-md shadow-lg w-[600px]">
          <div className="flex justify-between items-center p-3 border-b">
            <h2 className="font-medium text-gray-800">Reassign Leads</h2>
            <CircleX 
              size={18} 
              onClick={handleCloseModal} 
              className="cursor-pointer text-gray-500 hover:text-gray-700" 
            />
          </div>

          <div className="p-3 space-y-3">
            {/* Selected Leads */}
            <div className="border border-gray-200 rounded-md">
              <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">Selected Leads</p>
              <div className="p-2 flex flex-wrap gap-1.5">
                {selectedLeadIds.slice(0, 7).map((leadId, index) => (
                  <span 
                    key={index} 
                    className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-700"
                  >
                    ID: {leadId}
                  </span>
                ))}
                {selectedLeadIds.length > 7 && (
                  <>
                    <span className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-500">...</span>
                    <span className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-700">
                      ID: {selectedLeadIds[selectedLeadIds.length - 1]}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Assign To */}
            <div className="border border-gray-200 rounded-md">
              <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">Assign To</p>
              <div className="p-2">
                <Select
                  className="basic-single"
                  classNamePrefix="select"
                  isClearable={true}
                  isSearchable={true}
                  name="assignTo"
                  options={usersData?.map(user => ({
                    value: user.id,
                    label: user.name
                  }))}
                  onChange={(selectedOption) => setAssignTo(selectedOption?.value || '')}
                  placeholder="Select User"
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderColor: '#e5e7eb',
                      minHeight: '36px',
                      '&:hover': {
                        borderColor: '#0052CC'
                      }
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isFocused ? '#f0f7ff' : 'white',
                      color: '#374151',
                      '&:hover': {
                        backgroundColor: '#f0f7ff'
                      }
                    })
                  }}
                />
              </div>
            </div>

            {/* Remark */}
            <div className="border border-gray-200 rounded-md">
              <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">
                Add Remark <span className="text-gray-500 font-normal">(optional)</span>
              </p>
              <div className="p-2">
                <textarea 
                  className="w-full p-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  rows="3"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Enter any additional remarks here..."
                ></textarea>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 p-3 border-t bg-gray-50">
            <button
              onClick={handleCloseModal}
              disabled={isReassigning}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleReassignLeads}
              disabled={isReassigning || !assignTo}
              className="px-3 py-1.5 text-sm font-medium text-white bg-[#0052CC] rounded hover:bg-[#0043a6] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isReassigning ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Reassigning...
                </>
              ) : (
                'Reassign Leads'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex mb-5 items-center p-4 bg-white border-b">
        <div className="flex items-center mr-4">
          <div className="w-10 h-10 flex items-center justify-center bg-blue-100 rounded-lg">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#0052CC]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold ml-5">Followups</h1>
        </div>
      </div>

      {/* Add the Reassign button */}
      {renderReassignButton()}

      <div className="border-b">
        <div className="flex items-center">
          {['Followups', 'Today', 'Tomorrow (FT)', 'Reassigned', 'Agent Stats'].map((tab) => (
            <button
              key={tab}
              className={`py-2 px-4 font-medium ${activeTab === tab ? 'border-b-2 border-[#0052CC] text-[#0052CC]' : 'text-gray-600'}`}
              onClick={() => handleTabClick(tab)}
            >
              {tab}
            </button>
          ))}
          <div className="ml-auto flex items-center mr-4">
            <div className="flex items-center mr-4">
              <div className="relative">
                <DatePicker
                  selected={selectedDate}
                  onChange={(date) => setSelectedDate(date)}
                  className="border border-gray-300 rounded px-2 py-2 w-[150px] text-sm"
                  placeholderText="Select date"
                  dateFormat="yyyy-MM-dd"
                  isClearable={true}
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            </div>
            <button onClick={handleSearch} className="flex items-center py-2 px-4 text-gray-600 hover:bg-gray-100 rounded mr-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Search
            </button>
            <button onClick={handleReset} className="flex items-center py-2 px-4 text-gray-600 hover:bg-gray-100 rounded">
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {activeTab === 'Agent Stats' ? (
          <div className="p-4">
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : agentData.length === 0 ? (
              <div className="text-center py-4 text-gray-500">No agent data present</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {agentData.map((agent) => (
                  <div
                    key={agent.agent_id}
                    className="bg-white w-full flex border rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex w-[50%] items-center justify-between">
                      <h3 className="text-md text-wrap font-semibold text-gray-800">{agent.agent_name}</h3>
                    </div>
                    <div className="w-[50%] bg-blue-800 justify-center rounded p-4 text-center text-white font-bold">
                      <p className="text-md">FT Count: {agent.lead_count}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {activeTab !== 'Followups' && (
              <div className="p-4">
                <p className="text-sm text-gray-600">
                  Showing data for: {queriedDate ? queriedDate : 'N/A'}
                </p>
              </div>
            )}
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[50px]">
                    <input
                      type="checkbox"
                      checked={
                        (activeTab === 'Followups' ? allFTData : currentItems).length > 0 &&
                        (activeTab === 'Followups' ? allFTData : currentItems).every(lead =>
                          checkedLeads.some(l => `${l.lead_id}-${l.tag_date}` === `${lead.lead_id}-${lead.tag_date}`)
                        )
                      }
                      onChange={() => handleSelectAll(activeTab === 'Followups' ? allFTData : currentItems)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[100px]">Lead ID</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r max-w-[200px] w-[200px]">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">UTM</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Remark</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b border-r w-[150px]">Tag Date</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[200px]">Agent Name</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[200px]">Updated Status</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[200px]">Updated Remark</th>
                  {activeTab === 'Followups' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[200px]">Next Day Date</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[150px]">Reassignment Status</th>
                    </>
                  )}
                  {activeTab === 'Reassigned' && (
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 border-b w-[150px]">Reassign Date</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {(activeTab === 'Followups' ? allFTLoading : isLoading) ? (
                  <tr>
                    <td colSpan={activeTab === 'Followups' ? 12 : activeTab === 'Reassigned' ? 11 : 10} className="text-center py-8">
                      <div className="flex justify-center items-center">
                        <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      </div>
                    </td>
                  </tr>
                ) : activeTab === 'Followups' ? (
                  allFTData.length === 0 ? (
                    <tr>
                      <td colSpan="12" className="text-center py-4 text-gray-500">
                        No data present
                      </td>
                    </tr>
                  ) : (
                    allFTData.map((followup, index) => (
                      <tr key={`allft-${followup.lead_id}-${index}`} onDoubleClick={() => handleDoubleClick(followup)} className="hover:bg-gray-50 cursor-pointer">
                        <td className="px-4 py-3 text-sm border-b border-r w-[50px]">
                          <input
                            type="checkbox"
                            checked={checkedLeads.some(l => `${l.lead_id}-${l.tag_date}` === `${followup.lead_id}-${followup.tag_date}`)}
                            onChange={() => handleCheckboxChange(followup)}
                            onClick={(e) => e.stopPropagation()}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[100px] truncate">{followup.lead_id}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r max-w-[200px] w-[200px] truncate">{followup.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">{followup.phone}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">
                          {followup.utc ? followup.utc : 'Excel'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] whitespace-normal break-words min-h-[48px]">{followup.remark}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">{followup.tag_date}</td>
                        <td className="px-4 py-3 text-sm border-b w-[200px]">
                          <div className="flex items-center">
                            <span className="text-gray-900 truncate">{followup.agent_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b w-[200px] truncate">{followup.next_day_status}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b w-[200px] truncate">{followup.next_day_remark}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b w-[200px] truncate">{followup.next_day_date}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 border-b w-[150px]">
                          {followup.reassign === 'Y' ? (
                            <div className="flex flex-col">
                              <span className="text-orange-600 font-medium">Reassigned</span>
                              <span className="text-gray-500 text-xs">{followup.reassign_date}</span>
                            </div>
                          ) : (
                            <span className="text-green-600">New</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan={activeTab === 'Reassigned' ? 11 : 10} className="text-center py-4 text-gray-500">
                      No data present for {queriedDate ? queriedDate : 'the selected date'}
                    </td>
                  </tr>
                ) : (
                  currentItems.map((followup, index) => (
                    <tr key={followup.lead_id} onDoubleClick={() => handleDoubleClick(followup)} className="hover:bg-gray-50 cursor-pointer">
                      <td className="px-4 py-3 text-sm border-b border-r w-[50px]">
                          <input
                            type="checkbox"
                            checked={checkedLeads.some(l => `${l.lead_id}-${l.tag_date}` === `${followup.lead_id}-${followup.tag_date}`)}
                            onChange={() => handleCheckboxChange(followup)}
                            onClick={(e) => e.stopPropagation()}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[100px] truncate">{followup.lead_id}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r max-w-[200px] w-[200px] truncate">{followup.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">{followup.phone}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">
                        {followup.utc ? followup.utc : 'Excel'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] whitespace-normal break-words min-h-[48px]">{followup.remark}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b border-r w-[150px] truncate">{followup.tag_date}</td>
                      <td className="px-4 py-3 text-sm border-b w-[200px]">
                        <div className="flex items-center">
                          <span className="text-gray-900 truncate">{followup.agent_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b w-[200px] truncate">{followup.next_day_status}</td>
                      <td className="px-4 py-3 text-sm text-gray-900 border-b w-[200px] truncate">{followup.next_day_remark}</td>
                      {activeTab === 'Reassigned' && (
                        <td className="px-4 py-3 text-sm text-gray-900 border-b w-[150px] truncate">{followup.reassign_date}</td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Pagination for Followups(all FTs) tab */}
            {activeTab === 'Followups' && allFTData.length > 0 && (
              <div className="flex justify-between items-center py-4 px-4">
                <div className="text-sm text-gray-700">
                  Showing {((allFTPagination.current_page - 1) * allFTPagination.per_page) + 1} to {Math.min(allFTPagination.current_page * allFTPagination.per_page, allFTPagination.total_records)} of {allFTPagination.total_records} entries
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => paginate(allFTPagination.current_page - 1)}
                    disabled={allFTPagination.current_page === 1}
                    className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>

                  {allFTPagination.current_page > 3 && (
                    <>
                      <button
                        onClick={() => paginate(1)}
                        className="px-3 py-1 border rounded bg-white hover:bg-gray-100"
                      >
                        1
                      </button>
                      {allFTPagination.current_page > 4 && <span className="px-3 py-1">...</span>}
                    </>
                  )}

                  {getPageNumbers().map((page) => (
                    <button
                      key={page}
                      onClick={() => paginate(page)}
                      className={`px-3 py-1 border rounded ${
                        allFTPagination.current_page === page ? 'bg-blue-500 text-white' : 'bg-white hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  {allFTPagination.current_page < allFTPagination.total_pages - 2 && (
                    <>
                      {allFTPagination.current_page < allFTPagination.total_pages - 3 && <span className="px-3 py-1">...</span>}
                      <button
                        onClick={() => paginate(allFTPagination.total_pages)}
                        className="px-3 py-1 border rounded bg-white hover:bg-gray-100"
                      >
                        {allFTPagination.total_pages}
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => paginate(allFTPagination.current_page + 1)}
                    disabled={allFTPagination.current_page === allFTPagination.total_pages}
                    className="px-3 py-1 border rounded bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {/* Pagination for Today/Tomorrow tabs */}
            {activeTab !== 'Followups' && data.length > itemsPerPage && (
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
                      className={`px-3 py-1 border rounded ${
                        currentPage === page ? 'bg-blue-500 text-white' : 'bg-white hover:bg-gray-100'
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
          </>
        )}
      </div>

      {/* Add the Reassign modal */}
      {renderReassignModal()}

      {/* Add the selected leads counter */}
      {renderSelectedLeadsCounter()}
      
      {/* For debugging - remove in production */}
      <div className="hidden">
        Selected Lead IDs: {getSelectedLeadIdsString()}
      </div>
    </div>
  );
};

export default AdminFollowups;