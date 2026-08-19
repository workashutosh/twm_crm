import React, { useState, useEffect, useRef } from 'react';
import apiInstance from '@api/apiInstance';
import LoadingBar from 'react-top-loading-bar';

const AssociateClientAgent = () => {
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    records_per_page: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeAgents, setUsersData] = useState([]);
  const [searchParams, setSearchParams] = useState({
    username: '',
    mobile: '',
  });
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(null);

  // Modals
  const [isKycModalOpen, setIsKycModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);

  // Selected user for modals
  const [selectedUser, setSelectedUser] = useState(null);

  // KYC Data
  const [kycData, setKycData] = useState(null);
  const [kycLoading, setKycLoading] = useState(false);

  // Profile Data
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Portfolio Data
  const [portfolioData, setPortfolioData] = useState(null);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioStatus, setPortfolioStatus] = useState('active'); // 'active', 'pending', 'closed'

  // Followup Data
  const [followupData, setFollowupData] = useState([]);
  const [followupLoading, setFollowupLoading] = useState(false);

  // Dropdown state
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Checkbox selection state
  const [checkedClients, setCheckedClients] = useState([]);

  // LoadingBar ref
  const loadingBarRef = useRef(null);

  // Fetch dropdown data (active agents)
  const fetchUsersData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setUsersData(response.data.active_users || []);
    } catch (error) {
      console.error('Error fetching users data:', error);
      setError('Failed to fetch users data');
    }
  };

  // Fetch KYC data
  const fetchKycData = async (userId) => {
    setKycLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/get_kyc.php?user_id=${userId}`,
        {
          headers: {
            // Add auth if needed
            // 'Authorization': 'Bearer ' + localStorage.getItem('token')
          },
        }
      );
      const result = await response.json();
      if (result.status === 'success') {
        setKycData(result.data.length > 0 ? result.data[0] : null);
      } else {
        setError(result.message || 'Failed to fetch KYC data');
        setKycData(null);
      }
    } catch (err) {
      setError('Error fetching KYC data: ' + err.message);
      setKycData(null);
    } finally {
      setKycLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Fetch user profile
  const fetchProfileData = async (userId) => {
    setProfileLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/activeclients.php?user_id=${userId}`,
        {
          headers: {
            // Add auth if needed
          },
        }
      );
      const result = await response.json();
      if (result.status === 'success' && result.data?.length > 0) {
        setProfileData(result.data[0]);
      } else {
        setProfileData(null);
        setError(result.message || 'User not found');
      }
    } catch (err) {
      setError('Error loading profile: ' + err.message);
      setProfileData(null);
    } finally {
      setProfileLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Fetch portfolio data (active, pending, closed)
  const fetchPortfolioData = async (userId, status = 'active') => {
    setPortfolioLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/getactivetradelist.php?user_id=${userId}&status=${status}`,
        {
          headers: {
            // Add auth if needed
          },
        }
      );
      const result = await response.json();
      if (result.status === 'success') {
        setPortfolioData(result);
      } else {
        setPortfolioData(null);
        setError(result.message || `Failed to load ${status} trades`);
      }
    } catch (err) {
      setError('Error loading portfolio: ' + err.message);
      setPortfolioData(null);
    } finally {
      setPortfolioLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Fetch followup data
  const fetchFollowupData = async (leadId) => {
    if (!leadId) return;
    
    setFollowupLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      // Call mtm_followup.php with GET method using lead_id as previous_id
      const response = await apiInstance(`/mtm_followup.php?previous_id=${leadId}`, 'GET');
      
      if (response?.data?.status === 'success' && response?.data?.followups) {
        const followups = Array.isArray(response.data.followups) 
          ? response.data.followups 
          : [];
        setFollowupData(followups);
      } else {
        setFollowupData([]);
      }
    } catch (error) {
      console.error('Error fetching followup data:', error);
      setFollowupData([]);
      setError('Error loading followup data: ' + (error?.message || 'Unknown error'));
    } finally {
      setFollowupLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Fetch client list
  const fetchData = async (page = 1, limit = 10, username = '', mobile = '') => {
    //setLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const queryParams = new URLSearchParams({ page, limit });
      if (username) queryParams.append('username', username);
      if (mobile) queryParams.append('mobile', mobile);

      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/activeclients.php?${queryParams.toString()}`,
        {
          headers: {
            // Add auth if needed
          },
        }
      );
      const result = await response.json();
      if (result.status === 'success') {
        setData(result.data);
        setPagination(result.pagination);
      } else {
        setError(result.message || 'Failed to fetch data');
      }
    } catch (err) {
      setError('Error fetching data: ' + err.message);
    } finally {
      setLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Bulk assign retention agent to selected clients
  const handleBulkRetentionAssignment = async () => {
    if (!selectedRetentionAgent || checkedClients.length === 0) {
      alert('Please select an agent');
      return;
    }

    setUpdateError(null);
    setUpdateSuccess(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }

    try {
      const requestData = {
        agent_id: selectedRetentionAgent.id,
        agent_name: selectedRetentionAgent.name,
        user_ids: checkedClients.map(client => client.Id).join(',')
      };

      const response = await fetch('https://tnsadmin.twmresearchalert.com/api/activeclients.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();
      if (result.status === 'success') {
        setUpdateSuccess(`Successfully assigned ${selectedRetentionAgent.name} to ${checkedClients.length} client(s)`);
        setCheckedClients([]);
        setIsRetentionModalOpen(false);
        setSelectedRetentionAgent(null);
        fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
      } else {
        setUpdateError(result.message || 'Failed to assign retention agent');
      }
    } catch (err) {
      setUpdateError('Error assigning retention agent: ' + err.message);
    } finally {
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Bulk assign agent to selected clients
  const handleBulkAssignAgent = async (agentId) => {
    if (checkedClients.length === 0) {
      alert('No clients selected');
      return;
    }

    const selectedAgent = activeAgents.find(agent => agent.id === agentId);
    if (!selectedAgent) {
      alert('Invalid agent selected');
      return;
    }

    setUpdateError(null);
    setUpdateSuccess(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }

    try {
      let successCount = 0;
      let errorCount = 0;

      // Process each selected client
      for (const client of checkedClients) {
        try {
          const response = await fetch('https://tnsadmin.twmresearchalert.com/api/activeclients.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              agent_id: agentId,
              agent_name: selectedAgent.name,
              user_id: client.Id,
            }),
          });

          const result = await response.json();
          if (result.status === 'success') {
            successCount++;
          } else {
            errorCount++;
          }
        } catch (err) {
          errorCount++;
        }
      }
      
      if (successCount > 0) {
        setUpdateSuccess(`Successfully assigned ${selectedAgent.name} to ${successCount} client(s)${errorCount > 0 ? ` (${errorCount} failed)` : ''}`);
        setCheckedClients([]); // Clear selection after bulk operation
        fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
      } else {
        setUpdateError(`Failed to assign agent to all ${errorCount} selected client(s)`);
      }
      
    } catch (err) {
      setUpdateError('Error in bulk assignment: ' + err.message);
    } finally {
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Update agent assignment
  const handleUpdateAgent = async (userId, agentId, agentName) => {
    setUpdateError(null);
    setUpdateSuccess(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await fetch('https://tnsadmin.twmresearchalert.com/api/activeclients.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agent_id: agentId,
          agent_name: agentName,
          user_id: userId,
        }),
      });

      const result = await response.json();
      if (result.status === 'success') {
        setUpdateSuccess(result.message || 'Agent updated successfully');
        fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
      } else {
        setUpdateError(result.message || 'Failed to update agent');
      }
    } catch (err) {
      setUpdateError('Error updating agent: ' + err.message);
    } finally {
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Open Modals
  const handleOpenKycModal = async (user) => {
    setSelectedUser(user);
    setIsKycModalOpen(true);
    await fetchKycData(user.Id);
  };

  const handleOpenProfileModal = async (user) => {
    setSelectedUser(user);
    setIsProfileModalOpen(true);
    await fetchProfileData(user.Id);
  };

  const handleOpenPortfolioModal = async (user) => {
    setSelectedUser(user);
    setIsPortfolioModalOpen(true);
    setPortfolioStatus('active');
    await fetchPortfolioData(user.Id, 'active');
  };

  const handleOpenFollowupModal = async (user) => {
    setSelectedUser(user);
    setOpenDropdownId(null); // Close dropdown
    setIsFollowupModalOpen(true);
    await fetchFollowupData(user.Id);
  };

  // Close Modals
  const handleCloseKycModal = () => {
    setIsKycModalOpen(false);
    setSelectedUser(null);
    setKycData(null);
    setError(null);
  };

  const handleCloseProfileModal = () => {
    setIsProfileModalOpen(false);
    setSelectedUser(null);
    setProfileData(null);
    setError(null);
  };

  const handleClosePortfolioModal = () => {
    setIsPortfolioModalOpen(false);
    setSelectedUser(null);
    setPortfolioData(null);
    setError(null);
  };

  const handleCloseFollowupModal = () => {
    setIsFollowupModalOpen(false);
    setSelectedUser(null);
    setFollowupData([]);
    setError(null);
  };

  // Image preview
  const openImageInNewTab = (base64, type = 'png') => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(
        `<img src="data:image/${type};base64,${base64}" style="max-width:100vw;max-height:100vh;display:block;margin:auto;" />`
      );
      newWindow.document.title = 'Image Preview';
    }
  };

  // Lifecycle: Load initial data
  useEffect(() => {
    fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
    fetchUsersData();
  }, []);

  // Handle pagination
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchData(newPage, pagination.records_per_page, searchParams.username, searchParams.mobile);
    }
  };

  // Search handlers
  const handleSearchChange = (e) => {
    const { name, value } = e.target;
    setSearchParams((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCheckedClients([]); // Clear selection when searching
    fetchData(1, pagination.records_per_page, searchParams.username, searchParams.mobile);
  };

  const handleClearSearch = () => {
    setSearchParams({ username: '', mobile: '' });
    setCheckedClients([]); // Clear selection when clearing search
    fetchData(1, pagination.records_per_page, '', '');
  };

  const handleLimitChange = (e) => {
    const newLimit = parseInt(e.target.value);
    setPagination((prev) => ({ ...prev, records_per_page: newLimit, current_page: 1 }));
    setCheckedClients([]); // Clear selection when changing page limit
    fetchData(1, newLimit, searchParams.username, searchParams.mobile);
  };

  const handleRowDoubleClick = (itemId) => {
    const url = `https://www.testsite.tradenstocko.com/Home/Autosqarapartialview?userid=${itemId}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const toggleDropdown = (id) => {
    setOpenDropdownId(openDropdownId === id ? null : id);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.dropdown-container')) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Auto-close alerts
  useEffect(() => {
    if (updateSuccess || updateError) {
      const timer = setTimeout(() => {
        setUpdateSuccess(null);
        setUpdateError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [updateSuccess, updateError]);

  const handleCloseAlert = () => {
    setUpdateSuccess(null);
    setUpdateError(null);
  };

  // Block Client handler
  const handleBlockClient = async (user) => {
    setUpdateError(null);
    setUpdateSuccess(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    
    try {
      const response = await apiInstance(`/deactivateClient.php?id=${user.Id}`, 'POST');
      
      if (response.data.success === true) {
        setUpdateSuccess(response.data.message || `Client ${user.UserName} has been blocked successfully`);
        // Remove the client from selection if it was selected
        setCheckedClients(prev => prev.filter(client => client.Id !== user.Id));
        // Refresh the table data
        fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
      } else {
        setUpdateError(response.data.message || 'Failed to block client');
      }
    } catch (err) {
      setUpdateError('Error blocking client: ' + err.message);
    } finally {
      // Close dropdown after action
      setOpenDropdownId(null);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Activate Client handler
  const handleActivateClient = async (user) => {
    setUpdateError(null);
    setUpdateSuccess(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    
    try {
      const response = await apiInstance(`/deactivateClient.php?id=${user.Id}&status=active`, 'POST');
      
      if (response.data.success === true) {
        setUpdateSuccess(response.data.message || `Client ${user.UserName} has been activated successfully`);
        // Remove the client from selection if it was selected
        setCheckedClients(prev => prev.filter(client => client.Id !== user.Id));
        // Refresh the table data
        fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
      } else {
        setUpdateError(response.data.message || 'Failed to activate client');
      }
    } catch (err) {
      setUpdateError('Error activating client: ' + err.message);
    } finally {
      // Close dropdown after action
      setOpenDropdownId(null);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  // Transaction Data
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);

  // Retention Assignment Modal
  const [isRetentionModalOpen, setIsRetentionModalOpen] = useState(false);
  const [selectedRetentionAgent, setSelectedRetentionAgent] = useState(null);
  const [transactionData, setTransactionData] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionError, setTransactionError] = useState(null);
  const [transactionPagination, setTransactionPagination] = useState({
    current_page: 1,
    limit: 10,
    total_records: 0,
    total_pages: 1,
  });

  // Fetch Transaction Data
  const fetchTransactionData = async (userId, page = 1, limit = 10) => {
    setTransactionLoading(true);
    setTransactionError(null);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/getTransaction.php?user_id=${userId}&page=${page}&limit=${limit}`
      );
      const result = await response.json();
      if (result.status === 'success') {
        setTransactionData(result.data);
        setTransactionPagination(result.pagination || { current_page: 1, limit: 10, total_records: 0, total_pages: 1 });
      } else {
        setTransactionError(result.message || 'Failed to fetch transactions');
        setTransactionData([]);
      }
    } catch (err) {
      setTransactionError('Error fetching transactions: ' + err.message);
      setTransactionData([]);
    } finally {
      setTransactionLoading(false);
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  const handleOpenTransactionModal = async (user) => {
    setSelectedUser(user);
    setIsTransactionModalOpen(true);
    await fetchTransactionData(user.Id);
  };

  const handleCloseTransactionModal = () => {
    setIsTransactionModalOpen(false);
    setTransactionData([]);
    setTransactionError(null);
    setTransactionLoading(false);
    setSelectedUser(null);
  };

  const handleTransactionPageChange = (newPage) => {
    if (
      newPage >= 1 &&
      newPage <= transactionPagination.total_pages &&
      selectedUser
    ) {
      fetchTransactionData(selectedUser.Id, newPage, transactionPagination.limit);
    }
  };

  return (
    <div className="mx-auto p-2 bg-gray-50 min-h-screen">
      <div className="fixed top-14 lg:top-16 left-0 right-0 z-50">
        <LoadingBar
          ref={loadingBarRef}
          color="#4f46e5"
          height={3}
        />
      </div>
      {/* Search Form */}
      <div className="mb-4 flex justify-between">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Funded Associated Clients</h1>

        {/* Search Form */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-white p-1 shadow-sm border border-gray-200 rounded-md">
          <div>
            <label htmlFor="username" className="text-xs font-medium text-gray-700 mr-1">Username</label>
            <input
              type="text"
              name="username"
              id="username"
              value={searchParams.username}
              onChange={handleSearchChange}
              placeholder="Username"
              className="w-72 px-1 py-1 text-sm border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="mobile" className="text-xs font-medium text-gray-700 mr-1">Mobile</label>
            <input
              type="text"
              name="mobile"
              id="mobile"
              value={searchParams.mobile}
              onChange={handleSearchChange}
              placeholder="Mobile"
              className="w-72 px-1 py-1 text-sm border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="submit"
              className="px-2 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleClearSearch}
              className="px-2 py-1 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500"
            >
              Clear
            </button>
          </div>
        </form>
      </div>

      {/* Selected Clients Display */}
      {checkedClients.length > 0 && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-blue-800">
                {checkedClients.length} client(s) selected
              </span>
              <div className="flex gap-1">
                {checkedClients.slice(0, 3).map((client, index) => (
                  <span key={client.Id} className="bg-blue-100 px-2 py-1 rounded text-xs text-blue-700">
                    {client.UserName}
                  </span>
                ))}
                {checkedClients.length > 3 && (
                  <span className="bg-blue-100 px-2 py-1 rounded text-xs text-blue-700">
                    +{checkedClients.length - 3} more
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {checkedClients.length > 0 && (
                <button
                  onClick={() => setIsRetentionModalOpen(true)}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded"
                >
                  Assign Retention
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
          <button onClick={() => setError(null)} className="float-right text-red-900 font-medium ml-4">✕</button>
        </div>
      )}
      {/* Update Success */}
      {updateSuccess && (
        <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-md flex justify-between items-center">
          {updateSuccess}
          <button onClick={handleCloseAlert} className="text-green-700 hover:text-green-900 font-medium ml-4">Close</button>
        </div>
      )}

      {updateError && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md flex justify-between items-center">
          {updateError}
          <button onClick={handleCloseAlert} className="text-red-700 hover:text-red-900 font-medium ml-4">Close</button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="text-center text-gray-600">Loading...</div>
      ) : (
        <>
          <div className="overflow-x-auto shadow-md">
            <table className="w-full bg-white border border-gray-200">
              <thead className="bg-gray-100">
                    <tr>
                  <th className="py-1 px-1 text-center text-sm border font-semibold text-gray-700">
                        <input
                          type="checkbox"
                          checked={data.length > 0 && data.every(item => 
                            checkedClients.some(client => client.Id === item.Id)
                          )}
                          onChange={(e) => {
                            if (e.target.checked) {
                              // Select all items on current page
                              const clientsOnPage = data.map(item => ({
                                Id: item.Id,
                                UserName: item.UserName,
                              }));
                              
                              setCheckedClients(prev => {
                                const newClients = clientsOnPage.filter(client => 
                                  !prev.some(p => p.Id === client.Id)
                                );
                                return [...prev, ...newClients];
                              });
                            } else {
                              // Deselect all items on current page
                              setCheckedClients(prev => 
                                prev.filter(client => 
                                  !data.some(item => item.Id === client.Id)
                                )
                              );
                            }
                          }}
                        />
                      </th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">ID</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Username</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Mobile No</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">First Name</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Last Name</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Ref Username</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Ledger Balance</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Credit Limit</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Ref ID</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">ASC Agent</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Account Status</th>
                  <th className="py-1 px-1 text-left text-sm border font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
              <tbody>
                    {data.length > 0 ? (
                      data.map((item) => (
                        <tr
                          key={item.Id}
                      className="hover:bg-gray-50 border-b"
                          onDoubleClick={() => handleRowDoubleClick(item.Id)}
                        >
                      <td className="py-2 px-2 text-center text-sm border text-gray-600">
                            <input
                              type="checkbox"
                              checked={checkedClients.some(client => client.Id === item.Id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setCheckedClients(prev => [
                                    ...prev,
                                    { Id: item.Id, UserName: item.UserName },
                                  ]);
                                } else {
                                  setCheckedClients(prev =>
                                    prev.filter(client => client.Id !== item.Id)
                                  );
                                }
                              }}
                            />
                          </td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.Id}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.UserName}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.MobileNo}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.FirstName}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.LastName}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.refrenceusername || 'N/A'}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.LedgerBalance}</td>
                      <td className="py-2 px-2 border text-sm text-gray-600">{item.CreditLimit}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.RefId || 'N/A'}</td>
                      <td className="py-2 px-2 text-sm border text-gray-600">{item.asc_name || 'N-ASC'}</td>
                      <td className="py-2 px-2 text-sm border">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                item.Account_status === 'true'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {item.Account_status === 'true' ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                      <td className="py-2 px-2 text-sm border text-gray-600 flex gap-2 items-center">
                            {/* Three-dot Menu */}
                        <div className="relative dropdown-container">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                              toggleDropdown(item.Id);
                                }}
                            className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-full focus:outline-none"
                              >
                                <span className="text-lg">⋯</span>
                              </button>

                              {/* Dropdown Menu */}
                              {openDropdownId === item.Id && (
                                <div
                              className="absolute right-0 mt-1 w-48 bg-white border border-gray-300 rounded shadow-lg z-50"
                                  onClick={(e) => e.stopPropagation()}
                                >
                              <ul className="py-1 text-sm text-gray-700">
                                    <li>
                                      <button
                                        onClick={() => {
                                          console.log('Edit Profile:', item.Id);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        Edit Profile
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          handleOpenProfileModal(item);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        View Profile
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          console.log('Account Details:', item.Id);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        Account Details
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          handleOpenPortfolioModal(item);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        Portfolio
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          handleOpenTransactionModal(item);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        View Transactions
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          handleOpenKycModal(item);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        KYC Information
                                      </button>
                                    </li>
                                    <li>
                                      <button
                                        onClick={() => {
                                          handleOpenFollowupModal(item);
                                          setOpenDropdownId(null);
                                        }}
                                        className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                                      >
                                        Followup
                                      </button>
                                    </li>
                                    <li>
                                      {item.Account_status === 'true' ? (
                                        <button
                                          onClick={() => {
                                            handleBlockClient(item);
                                            setOpenDropdownId(null);
                                          }}
                                          className="block w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 hover:text-red-700 font-medium"
                                        >
                                          Block Client
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => {
                                            handleActivateClient(item);
                                            setOpenDropdownId(null);
                                          }}
                                          className="block w-full text-left px-4 py-2 text-green-600 hover:bg-green-50 hover:text-green-700 font-medium"
                                        >
                                          Activate Client
                                        </button>
                                      )}
                                    </li>
                                  </ul>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                    <td colSpan="13" className="py-3 px-4 text-center text-sm text-gray-600">
                          No records found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
            </div>

          {/* Pagination */}
          <div className="mt-3 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {data.length} of {pagination.total_records} records
              </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center">
                <label htmlFor="rowsPerPage" className="text-sm text-gray-600 mr-2">Rows per page:</label>
                <select
                  id="rowsPerPage"
                  value={pagination.records_per_page}
                  onChange={handleLimitChange}
                  className="px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
              <button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
                className={`px-2 py-2 border rounded-md text-sm font-medium ${
                  pagination.current_page === 1
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                Previous
              </button>
              <span className="px-2 py-2 text-sm text-gray-600">
                Page {pagination.current_page} of {pagination.total_pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.total_pages}
                className={`px-2 py-2 border rounded-md text-sm font-medium ${
                  pagination.current_page === pagination.total_pages
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* KYC Modal */}
      {isKycModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white max-w-6xl shadow-lg p-3 w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-md font-semibold text-gray-800 mb-4">KYC Details</h2>
            {kycLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
                <span className="ml-3 text-gray-600">Loading KYC data...</span>
              </div>
            ) : kycData ? (
              <table className="min-w-full text-sm text-left text-gray-700 border border-gray-200">
                <tbody>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r w-1/3">ID</th>
                    <th className="py-2 px-2 font-medium border-b border-r">Username</th>
                    <th className="py-2 px-2 font-medium border-b border-r">First Name</th>
                    <th className="py-2 px-2 font-medium border-b border-r">Last Name</th>
                    <th className="py-2 px-2 font-medium border-b border-r">Mobile No</th>
                  </tr>
                  <tr>
                    <td className="py-2 px-2 border">{kycData.id}</td>
                    <td className="py-2 px-2 border">{kycData.UserName}</td>
                    <td className="py-2 px-2 border">{kycData.FirstName}</td>
                    <td className="py-2 px-2 border">{kycData.LastName}</td>
                    <td className="py-2 px-2 border">{kycData.MobileNo}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r">AADHAR</th>
                    <th className="py-2 px-2 font-medium border-b border-r">PAN</th>
                  </tr>
                  <tr>
                    <td className="py-1 px-2 border">
                      {kycData.aadhaar_image ? (
                        <button
                          type="button"
                          onClick={() => openImageInNewTab(kycData.aadhaar_image, 'png')}
                          className="text-blue-500 hover:underline text-left"
                        >
                          View Aadhaar Image
                        </button>
                      ) : (
                        <span className="text-gray-400">No image</span>
                      )}
                    </td>
                    <td className="py-1 px-2 border">
                      {kycData.pan_image ? (
                        <button
                          type="button"
                          onClick={() => openImageInNewTab(kycData.pan_image, 'png')}
                          className="text-blue-500 hover:underline text-left"
                        >
                          View PAN Image
                        </button>
                      ) : (
                        <span className="text-gray-400">No image</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="text-center text-gray-600">No KYC submitted</div>
            )}
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleCloseKycModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white max-w-4xl shadow-lg p-6 w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">User Profile</h2>
            {profileLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
                <span className="ml-3 text-gray-600">Loading profile...</span>
              </div>
            ) : profileData ? (
              <table className="min-w-full text-sm text-left text-gray-700 border border-gray-200">
                <tbody>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">ID</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.Id}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Username</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.UserName}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Full Name</th>
                    <td className="py-2 px-2 border-b border-l">
                      {profileData.FirstName} {profileData.LastName}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Mobile</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.MobileNo}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Email</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.Email || 'N/A'}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Credit Limit</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.CreditLimit}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Ledger Balance</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.LedgerBalance}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">Reference ID</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.RefId || 'N/A'}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">ASC ID</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.asc_id || 'N/A'}</td>
                  </tr>
                  <tr>
                    <th className="py-2 px-2 font-medium border-b border-r bg-gray-50">ASC Name</th>
                    <td className="py-2 px-2 border-b border-l">{profileData.asc_name || 'N/A'}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="text-center text-gray-600">User not found or no data available.</div>
            )}
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleCloseProfileModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Modal */}
      {isPortfolioModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white max-w-6xl shadow-lg p-4 w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Portfolio</h2>

            {/* Tabs */}
            <div className="flex border-b mb-4">
              {['active', 'pending', 'closed'].map((tab) => (
                <button
                  key={tab}
                  onClick={async () => {
                    setPortfolioStatus(tab);
                    await fetchPortfolioData(selectedUser.Id, tab);
                  }}
                  className={`px-4 py-2 text-sm font-medium capitalize transition ${
                    portfolioStatus === tab
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab} Trades
                </button>
              ))}
            </div>

            {/* Loading */}
            {portfolioLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
                <span className="ml-3 text-gray-600">Loading {portfolioStatus} trades...</span>
              </div>
            ) : portfolioData ? (
              <>
                {/* Summary Cards (only for active & closed) */}
                {(portfolioStatus === 'active' || portfolioStatus === 'closed') && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <p className="font-medium text-blue-800">Total Trades</p>
                      <p className="text-2xl font-bold text-blue-900">{portfolioData.summary.total_trades}</p>
                    </div>
                    <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                      <p className="font-medium text-green-800">Profitable</p>
                      <p className="text-2xl font-bold text-green-900">{portfolioData.summary.profitable_trades}</p>
                    </div>
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="font-medium text-red-800">Loss Trades</p>
                      <p className="text-2xl font-bold text-red-900">{portfolioData.summary.loss_trades}</p>
                    </div>
                    {portfolioStatus === 'active' && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="font-medium text-gray-800">Margin Used</p>
                        <p className="text-xl font-bold text-gray-900">
                          ₹{Number(portfolioData.summary.total_margin_used).toLocaleString()}
                        </p>
                      </div>
                    )}
                    {portfolioStatus === 'closed' && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="font-medium text-gray-800">Total P&L</p>
                        <p className="text-xl font-bold text-gray-900">
                          ₹{Number(portfolioData.summary.total_pl).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Trades Table */}
                <div className="overflow-x-auto border rounded-md mb-4">
                  <table className="min-w-full text-sm text-left text-gray-700">
                    <thead className="bg-gray-100">
                      <tr>
                        {portfolioStatus === 'pending' ? (
                          <>
                            <th className="py-2 px-2 border-b border-r">Script</th>
                            <th className="py-2 px-2 border-b border-r">Order Type</th>
                            <th className="py-2 px-2 border-b border-r">Lot</th>
                            <th className="py-2 px-2 border-b border-r">Order Price</th>
                            <th className="py-2 px-2 border-b border-r">Date</th>
                          </>
                        ) : (
                          <>
                            <th className="py-2 px-2 border-b border-r">Script</th>
                            <th className="py-2 px-2 border-b border-r">Direction</th>
                            <th className="py-2 px-2 border-b border-r">Lot Size</th>
                            <th className="py-2 px-2 border-b border-r">Buy Rate</th>
                            <th className="py-2 px-2 border-b border-r">CMP</th>
                            <th className="py-2 px-2 border-b border-r">P&L %</th>
                            <th className="py-2 px-2 border-b border-r">Brokerage</th>
                            <th className="py-2 px-2 border-b border-r">Open Date</th>
                            {portfolioStatus === 'closed' && (
                              <th className="py-2 px-2 border-b border-r">Closed Date</th>
                            )}
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {portfolioData.data.length > 0 ? (
                        portfolioData.data.map((trade, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            {portfolioStatus === 'pending' ? (
                              <>
                                <td className="py-2 px-2 border-b border-r font-medium">{trade.ScriptName}</td>
                                <td className="py-2 px-2 border-b border-r">{trade.OrderType}</td>
                                <td className="py-2 px-2 border-b border-r">{trade.Lot}</td>
                                <td className="py-2 px-2 border-b border-r">₹{trade.OrderPrice}</td>
                                <td className="py-2 px-2 border-b border-r">{trade.OrderDated}</td>
                              </>
                            ) : (
                              <>
                                <td className="py-2 px-2 border-b border-r font-medium">{trade.scriptname}</td>
                                <td className="py-2 px-2 border-b border-r">
                                  <span
                                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                      trade.trade_direction === 'BUY'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-red-100 text-red-800'
                                    }`}
                                  >
                                    {trade.trade_direction}
                                  </span>
                                </td>
                                <td className="py-2 px-2 border-b border-r">{trade.LotSize}</td>
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.BuyRate).toLocaleString()}</td>
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.Cmp).toLocaleString()}</td>
                                <td
                                  className={`py-2 px-2 border-b border-r font-semibold ${
                                    trade.is_profitable ? 'text-green-600' : 'text-red-600'
                                  }`}
                                >
                                  {trade.profit_loss_percentage}%
                                </td>
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.Brokerage).toLocaleString()}</td>
                                <td className="py-2 px-2 border-b border-r">{trade.OpenDate}</td>
                                {portfolioStatus === 'closed' && (
                                  <td className="py-2 px-2 border-b border-r">{trade.ClosedDate}</td>
                                )}
                              </>
                            )}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="9" className="py-4 text-center text-gray-500">
                            No {portfolioStatus} trades found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Request Info */}
                <div className="text-xs text-gray-500 mt-2">
                  User ID: {portfolioData.request_info?.user_id} |{' '}
                  {new Date(portfolioData.request_info?.timestamp).toLocaleString()} |{' '}
                  Status: <strong>{portfolioData.request_info?.status}</strong>
                </div>
              </>
            ) : (
              <div className="text-center text-gray-600 py-6">No data available.</div>
            )}

            {/* Close Button */}
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleClosePortfolioModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      
      {/* Transaction Modal */}
      {isTransactionModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white max-w-4xl shadow-lg p-6 w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Transactions</h2>
            {transactionLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
                <span className="ml-3 text-gray-600">Loading transactions...</span>
              </div>
            ) : transactionError ? (
              <div className="text-center text-red-600 py-6">{transactionError}</div>
            ) : transactionData.length > 0 ? (
              <>
                <div className="overflow-x-auto border rounded-md mb-4">
                  <table className="min-w-full text-sm text-left text-gray-700">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="py-2 px-2 border-b border-r">ID</th>
                        <th className="py-2 px-2 border-b border-r">Amount</th>
                        <th className="py-2 px-2 border-b border-r">Type</th>
                        <th className="py-2 px-2 border-b border-r">Created Date</th>
                        <th className="py-2 px-2 border-b border-r">Updated Date</th>
                        <th className="py-2 px-2 border-b border-r">User Name</th>
                        <th className="py-2 px-2 border-b border-r">Updated By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactionData.map((txn) => (
                        <tr key={txn.Id} className="hover:bg-gray-50">
                          <td className="py-2 px-2 border-b border-r">{txn.Id}</td>
                          <td className="py-2 px-2 border-b border-r">₹{Number(txn.Amount).toLocaleString()}</td>
                          <td className="py-2 px-2 border-b border-r">{txn.TransactionType === '1' ? 'Credit' : 'Debit'}</td>
                          <td className="py-2 px-2 border-b border-r">{txn.CreatedDate}</td>
                          <td className="py-2 px-2 border-b border-r">{txn.UpdatedDate}</td>
                          <td className="py-2 px-2 border-b border-r">{txn.user_name}</td>
                          <td className="py-2 px-2 border-b border-r">{txn.updated_by_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Pagination for transactions */}
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Showing {transactionData.length} of {transactionPagination.total_records} records
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleTransactionPageChange(transactionPagination.current_page - 1)}
                      disabled={transactionPagination.current_page === 1}
                      className={`px-2 py-2 border rounded-md text-sm font-medium ${
                        transactionPagination.current_page === 1
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      Previous
                    </button>
                    <span className="px-2 py-2 text-sm text-gray-600">
                      Page {transactionPagination.current_page} of {transactionPagination.total_pages}
                    </span>
                    <button
                      onClick={() => handleTransactionPageChange(transactionPagination.current_page + 1)}
                      disabled={transactionPagination.current_page === transactionPagination.total_pages}
                      className={`px-2 py-2 border rounded-md text-sm font-medium ${
                        transactionPagination.current_page === transactionPagination.total_pages
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center text-gray-600 py-6">No transactions found.</div>
            )}
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleCloseTransactionModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Followup Modal */}
      {isFollowupModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-[100]">
          <div className="bg-white max-w-6xl shadow-lg p-6 w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Followup History - {selectedUser ? `${selectedUser.FirstName || ''} ${selectedUser.LastName || ''}`.trim() || selectedUser.UserName : ''}
              </h2>
              <button
                onClick={handleCloseFollowupModal}
                className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
              >
                ×
              </button>
            </div>

            {followupLoading ? (
              <div className="flex justify-center items-center py-8">
                <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
                <span className="ml-3 text-gray-600">Loading followup history...</span>
              </div>
            ) : followupData.length > 0 ? (
              <div className="overflow-x-auto border rounded-md">
                <table className="min-w-full text-sm text-left text-gray-700">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="py-2 px-4 border-b border-r font-medium">Date</th>
                      <th className="py-2 px-4 border-b border-r font-medium">Remark</th>
                      <th className="py-2 px-4 border-b border-r font-medium">Status</th>
                      <th className="py-2 px-4 border-b border-r font-medium">Agent Name</th>
                      <th className="py-2 px-4 border-b border-r font-medium">Next Followup</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followupData.map((entry, index) => (
                      <tr key={entry.id || index} className="hover:bg-gray-50">
                        <td className="py-2 px-4 border-b border-r">{entry.date || 'N/A'}</td>
                        <td className="py-2 px-4 border-b border-r">{entry.remark || '-'}</td>
                        <td className="py-2 px-4 border-b border-r">{entry.status_name || entry.status || 'N/A'}</td>
                        <td className="py-2 px-4 border-b border-r">{entry.agent_name || entry.added_by || 'N/A'}</td>
                        <td className="py-2 px-4 border-b border-r">{entry.next_followup_date || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center text-gray-600 py-6">No followup records found.</div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                onClick={handleCloseFollowupModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm hover:bg-gray-300 focus:outline-none"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Retention Assignment Modal */}
      {isRetentionModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white shadow-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800">Assign Retention Agent</h2>
              <button
                onClick={() => {
                  setIsRetentionModalOpen(false);
                  setSelectedRetentionAgent(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">
                Selected Clients: <span className="font-medium">{checkedClients.length}</span>
              </p>
              <div className="max-h-20 overflow-y-auto bg-gray-50 p-2 rounded text-sm">
                {checkedClients.map((client, index) => (
                  <span key={client.Id} className="inline-block bg-blue-100 px-2 py-1 rounded mr-1 mb-1">
                    {client.UserName}
                  </span>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Retention Agent
              </label>
              <select
                value={selectedRetentionAgent?.id || ''}
                onChange={(e) => {
                  const agent = activeAgents.find(a => a.id === e.target.value);
                  setSelectedRetentionAgent(agent || null);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select Agent</option>
                {activeAgents.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setIsRetentionModalOpen(false);
                  setSelectedRetentionAgent(null);
                }}
                className="px-4 py-2 text-sm text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkRetentionAssignment}
                disabled={!selectedRetentionAgent}
                className="px-4 py-2 text-sm text-white bg-blue-600 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Assign Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssociateClientAgent;