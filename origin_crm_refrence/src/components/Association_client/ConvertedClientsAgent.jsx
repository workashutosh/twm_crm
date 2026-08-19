import React, { useState, useEffect, useContext, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AppContext } from "../../context/AppContext";
import ClientUpdateModal from './ClientUpdateModal';
import apiInstance from "@api/apiInstance";
import LoadingBar from 'react-top-loading-bar';

// NOTE:
// This component is for sales agents to view their converted clients.
// It passes ascId (agent's user ID) to filter clients assigned to them.

const ConvertedClientsAgent = () => {
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    records_per_page: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchParams, setSearchParams] = useState({
    username: '',
    mobile: '',
  });
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [selectedClient, setSelectedClient] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dropdownData, setDropdownData] = useState(null);
  const [checkedClients, setCheckedClients] = useState([]);
  const [isRetentionModalOpen, setIsRetentionModalOpen] = useState(false);
  const [selectedRetentionAgent, setSelectedRetentionAgent] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, positionAbove: false });
  const buttonRefs = useRef({});
  const loadingBarRef = useRef(null);
  const { activeUserData } = useContext(AppContext);

  const fetchData = async (page = 1, limit = 10, username = '', mobile = '') => {
    setLoading(true);
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }

    try {
      const ascId = activeUserData?.user_id?.replace('LNUSR', '') || '';
      const queryParams = new URLSearchParams({ page, limit, asc_id: ascId });
      if (username) queryParams.append('username', username);
      if (mobile) queryParams.append('mobile', mobile);

      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/converted_trading_client.php?${queryParams.toString()}`,
        {
          headers: {
            // Add authorization header if required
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

  useEffect(() => {
    fetchData(pagination.current_page, pagination.records_per_page, searchParams.username, searchParams.mobile);
    fetchDropdownData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDropdownData = async () => {
    if (loadingBarRef.current) {
      loadingBarRef.current.continuousStart();
    }
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    } finally {
      if (loadingBarRef.current) {
        loadingBarRef.current.complete();
      }
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchData(newPage, pagination.records_per_page, searchParams.username, searchParams.mobile);
    }
  };

  const handleSearchChange = (e) => {
    const { name, value } = e.target;
    setSearchParams((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData(1, pagination.records_per_page, searchParams.username, searchParams.mobile);
  };

  const handleClearSearch = () => {
    setSearchParams({ username: '', mobile: '' });
    fetchData(1, pagination.records_per_page, '', '');
  };

  const handleLimitChange = (e) => {
    const newLimit = parseInt(e.target.value, 10);
    setPagination((prev) => ({ ...prev, records_per_page: newLimit, current_page: 1 }));
    fetchData(1, newLimit, searchParams.username, searchParams.mobile);
  };

  // Auto-hide success/error messages after 5 seconds or on close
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

  const handleBulkRetentionAssignment = async () => {
    if (!selectedRetentionAgent || checkedClients.length === 0) {
      alert('Please select an agent');
      return;
    }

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

  const handleRowClick = (item) => {
    setSelectedClient(item);
    setIsModalOpen(true);
  };

  const handleRowDoubleClick = (itemId) => {
    const url = `https://www.testsite.tradenstocko.com/Home/Autosqarapartialview?userid=${itemId}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedClient(null);
  };

  const toggleDropdown = (id, event) => {
    if (openDropdownId === id) {
      setOpenDropdownId(null);
    } else {
      const button = buttonRefs.current[id];
      if (button) {
        const rect = button.getBoundingClientRect();
        const dropdownHeight = 220;
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const positionAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;
        const upwardOffset = dropdownHeight * 0.1;

        setDropdownPosition({
          top: positionAbove
            ? rect.top + window.scrollY - dropdownHeight - 4 - upwardOffset
            : rect.bottom + window.scrollY + 4 - upwardOffset,
          left: rect.right + window.scrollX - 192,
          positionAbove,
        });
      }
      setOpenDropdownId(id);
    }
  };

  const handleOpenProfileModal = (user) => {
    console.log('View Profile:', user.Id);
    setOpenDropdownId(null);
  };

  const handleOpenAccountDetails = (user) => {
    console.log('Account Details:', user.Id);
    setOpenDropdownId(null);
  };

  const handleOpenPortfolioModal = (user) => {
    console.log('Portfolio:', user.Id);
    setOpenDropdownId(null);
  };

  const handleOpenTransactionModal = (user) => {
    console.log('View Transactions:', user.Id);
    setOpenDropdownId(null);
  };

  const handleOpenKycModal = (user) => {
    console.log('KYC Information:', user.Id);
    setOpenDropdownId(null);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdownId && !event.target.closest('.dropdown-container')) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdownId]);

  return (
    <div className="mx-auto p-2 bg-gray-50 min-h-screen">
      <div className="fixed top-14 lg:top-16 left-0 right-0 z-50">
        <LoadingBar
          ref={loadingBarRef}
          color="#4f46e5"
          height={3}
        />
      </div>

      {/* Header & Search */}
      <div className="mb-2 flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold text-gray-800 mb-1">Converted Clients</h1>
          {checkedClients.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-blue-800">
                {checkedClients.length} client(s) selected
              </span>
              <div className="flex flex-wrap gap-1">
                {checkedClients.slice(0, 3).map((client) => (
                  <span
                    key={client.Id}
                    className="bg-blue-100 px-2 py-1 rounded text-xs text-blue-700"
                  >
                    {client.UserName}
                  </span>
                ))}
                {checkedClients.length > 3 && (
                  <span className="bg-blue-100 px-2 py-1 rounded text-xs text-blue-700">
                    +{checkedClients.length - 3} more
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsRetentionModalOpen(true)}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded"
              >
                Assign Retention
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-white p-1 shadow-sm border border-gray-200 rounded-md">
          <div>
            <label htmlFor="username" className="text-xs font-medium text-gray-700 mr-1">
              Username
            </label>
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
            <label htmlFor="mobile" className="text-xs font-medium text-gray-700 mr-1">
              Mobile
            </label>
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

      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      {updateSuccess && (
        <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-md flex justify-between items-center">
          {updateSuccess}
          <button
            onClick={handleCloseAlert}
            className="text-green-700 hover:text-green-900 text-sm font-medium ml-4"
          >
            Close
          </button>
        </div>
      )}
      {updateError && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-md flex justify-between items-center">
          {updateError}
          <button
            onClick={handleCloseAlert}
            className="text-red-700 hover:text-red-900 text-sm font-medium ml-4"
          >
            Close
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center text-gray-600">Loading...</div>
      ) : (
        <>
          <div className="bg-white shadow-sm rounded-md mt-1 border border-gray-200 flex flex-col" style={{ maxHeight: 'calc(100vh - 200px)' }}>
            {/* Table Container with Independent Scrolling */}
            <div className="overflow-auto flex-1 tableContainer" style={{ minHeight: '510px', overflowX: 'auto', overflowY: 'auto', position: 'relative' }}>
              <div className="relative" style={{ overflow: 'visible' }}>
                <table className="bg-white select-none w-full border-collapse">
                  <thead className="sticky top-0 z-10 bg-gray-50" style={{ zIndex: 15 }}>
                    <tr>
                      <th className="py-3 px-2 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-center whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={
                            data.length > 0 &&
                            data.every(item =>
                              checkedClients.some(client => client.Id === item.Id)
                            )
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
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
                              setCheckedClients(prev =>
                                prev.filter(client =>
                                  !data.some(item => item.Id === client.Id)
                                )
                              );
                            }
                          }}
                        />
                      </th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">ID</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Username</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Mobile No</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">First Name</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Last Name</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Reference Username</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Ledger Balance</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Credit Limit</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">Reference ID</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-left whitespace-nowrap">ASC Agent</th>
                      <th className="py-3 px-4 border-b-2 border-r border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 text-center sticky right-0 whitespace-nowrap" style={{ minWidth: '80px', width: '80px', zIndex: 15 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.length > 0 ? (
                      data.map((item) => (
                        <tr
                          key={item.Id}
                          className="hover:bg-gray-50 border-b cursor-pointer"
                          onClick={() => handleRowClick(item)}
                          onDoubleClick={() => handleRowDoubleClick(item.Id)}
                        >
                          <td className="py-3 px-2 border-r border-gray-200 text-sm text-gray-900 text-center whitespace-nowrap">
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
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.Id}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.UserName}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.MobileNo}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.FirstName}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.LastName}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.refrenceusername || 'N/A'}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.LedgerBalance}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.CreditLimit}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.RefId || 'N/A'}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-left whitespace-nowrap">{item.asc_name || 'N-ASC'}</td>
                          <td className="py-3 px-4 border-r border-gray-200 text-sm text-gray-900 text-center sticky right-0 z-10 bg-white group-hover:bg-gray-50 shadow-[-2px_0_4px_rgba(0,0,0,0.1)] whitespace-nowrap" style={{ minWidth: '80px', width: '80px', zIndex: openDropdownId === item.Id ? 9998 : 10, overflow: 'visible' }}>
                            <div className="relative dropdown-container flex items-center justify-center" style={{ zIndex: openDropdownId === item.Id ? 9999 : 'auto', position: 'relative' }}>
                              <button
                                ref={(el) => (buttonRefs.current[item.Id] = el)}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleDropdown(item.Id, e);
                                }}
                                className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-full focus:outline-none relative"
                                style={{ zIndex: openDropdownId === item.Id ? 1 : 'auto' }}
                              >
                                <span className="text-lg">⋯</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="12" className="py-3 px-4 text-center text-sm text-gray-600">
                          No records found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls and Rows Per Page Dropdown */}
            <div className="flex items-center justify-between p-4 bg-white border-t border-gray-200 sticky bottom-0 z-5">
              <div className="text-sm text-gray-600">
                Showing {data.length} of {pagination.total_records} records
              </div>
              <div className="flex items-center space-x-2">
                <div className="flex items-center">
                  <label htmlFor="rowsPerPage" className="text-sm text-gray-600 mr-2">
                    Rows per page:
                  </label>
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
                  className={`px-2 py-2 border rounded-md text-sm font-medium ${pagination.current_page === 1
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
                  className={`px-2 py-2 border rounded-md text-sm font-medium ${pagination.current_page === pagination.total_pages
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Client Update Modal */}
      {isModalOpen && selectedClient && (
        <ClientUpdateModal
          onClose={handleCloseModal}
          selectedClient={selectedClient}
          dropdownData={dropdownData}
        />
      )}

      {/* Dropdown Menu Portal */}
      {openDropdownId && (() => {
        const item = data.find(i => i.Id === openDropdownId);
        if (!item) return null;
        return createPortal(
          <div
            className="fixed w-48 bg-white border border-gray-300 rounded shadow-lg z-[10000]"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <ul className="py-1 text-sm text-gray-700">
              <li>
                <button
                  onClick={() => handleOpenProfileModal(item)}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                >
                  View Profile
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleOpenAccountDetails(item)}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                >
                  Account Details
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleOpenPortfolioModal(item)}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                >
                  Portfolio
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleOpenTransactionModal(item)}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                >
                  View Transactions
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleOpenKycModal(item)}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                >
                  KYC Information
                </button>
              </li>
            </ul>
          </div>,
          document.body
        );
      })()}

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
                {checkedClients.map((client) => (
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
                  const agents = dropdownData?.active_users || [];
                  const agent = agents.find(a => a.id === e.target.value);
                  setSelectedRetentionAgent(agent || null);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select Agent</option>
                {(dropdownData?.active_users || []).map(agent => (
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

export default ConvertedClientsAgent;
