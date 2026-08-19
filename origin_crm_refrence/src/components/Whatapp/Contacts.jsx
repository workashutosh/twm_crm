import  { useState, useEffect, useMemo , useContext } from 'react';
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import Header from "@components/common/Header";
import Sidebar from "@components/common/Sidebar";
import {  UserPen , CircleX , Tag , MessagesSquare } from "lucide-react";
import { AppContext } from "@context/AppContext";
import { useSearchParams } from 'react-router-dom';
import { getLocalStorage } from "@utils/getLocalStorage";

const API_BASE_URL = 'https://wapi.twmresearchalert.com/backendphp/api';

const Contacts = () => {
  const [data, setTotalAssignData] = useState([]);
  const [loaderActive, setLoaderActive] = useState(false);
  const [isSidebarVisible, setIsSidebarVisible] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [selectedMessages, setSelectedMessages] = useState(null);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [assignVisible , setAssignVisible] = useState(false);
  const [dropdownData, setDropdownData] = useState(null);
  const [usersData , setUsersData] = useState(null);
  const [selectedAssignedUser  , setSelectedAssignedUser] = useState(null);
  const { activeUserData } = useContext(AppContext);
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('ID');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  

  const handleCheckboxChange = (id, isChecked) => {
    setSelectedContacts((prevSelected) => {
      if (isChecked) {
        return [...prevSelected, id];
      } else {
        // Remove the ID from the list if unchecked
        return prevSelected.filter((contactId) => contactId !== id);
      }
    });
  };

  const handleSelectChange = (event) => {
    setSelectedAssignedUser(event.target.value);
  };
  
  const fetchData = async (page = currentPage, pageSize = perPage) => {
    setLoaderActive(true);
    try {
      // Get auth token from localStorage
      const localStorageData = getLocalStorage();
      const authToken = localStorageData?.access_token;
      
      const response = await fetch(
        `${API_BASE_URL}/getContacts.php?page=${page}&per_page=${pageSize}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authToken || '',
          },
          credentials: 'include',
        }
      );
      
      const result = await response.json();
      
      if (result.ok && result.contacts) {
        // Map API response to component expected format
        const mappedContacts = result.contacts.map(contact => ({
          id: contact.id,
          name: contact.name,
          number: contact.phone_number || contact.number,
          assigned_to_name: contact.agent_name || contact.assigned_to_name || 'Unassigned',
          messages: contact.messages || null,
          tag: contact.tag || null,
        }));
        
        setTotalAssignData(mappedContacts);
        
        // Update pagination info
        if (result.pagination) {
          setTotalPages(result.pagination.pages || 1);
          setTotalRecords(result.pagination.total || 0);
          // Don't update currentPage here as it's already set by the caller
        }
      } else {
        console.error('Error in API response:', result);
        setTotalAssignData([]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setTotalAssignData([]);
    } finally {
      setLoaderActive(false);
    }
  };

  const fetchDropdownData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
      setUsersData(response.data.users)
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        Header: 'Assign', 
        id: 'selection',
        Cell: ({ row }) => (
          <input
            type="checkbox"
            checked={selectedContacts.includes(row.original.id)}
            onChange={(e) => handleCheckboxChange(row.original.id, e.target.checked)}
          />
        ),
        disableSortBy: true,
      },
      {
        Header: 'ID',
        accessor: 'id',
      },
      {
        Header: 'Name',
        accessor: 'name',
      },
      {
        Header: 'Number',
        accessor: 'number',
      },
      {
        Header: 'Assigned To',
        accessor: 'assigned_to_name',
      },
      {
        Header: 'Tag',
        accessor: 'tag',
        Cell: ({ row }) => (
          <Tag size={20} style={{ cursor: 'pointer', color: '#007bff' }} />
        ),
      },
      {
        Header: 'Message',
        accessor: 'Message',
        Cell: ({ row }) => (
          <MessagesSquare
            size={20}
            style={{ cursor: 'pointer', color: '#007bff' }}
            onClick={() => setSelectedMessages(row.original.messages)} 
          />
        ),
      },
    ],
    [selectedContacts]
  );

  // Client-side filtering for search (only filters current page data)
  const filteredData = useMemo(() => {
    if (!searchInput) return data;
    return data.filter(
      (row) =>
        row.name?.toLowerCase().includes(searchInput.toLowerCase()) ||
        row.number?.includes(searchInput)
    );
  }, [searchInput, data]);

  const tableInstance = useTable(
    {
      columns,
      data: filteredData,
      manualPagination: true, // Enable server-side pagination
    },
    useSortBy
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = tableInstance;

  // Fetch data when page or perPage changes
  useEffect(() => {
    fetchData(currentPage, perPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, perPage]);

  // Initial data fetch
  useEffect(() => {
    fetchDropdownData();
  }, []);

  // Handler for page changes
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Handler for per page changes
  const handlePerPageChange = (newPerPage) => {
    setPerPage(newPerPage);
    setCurrentPage(1); // Reset to first page when changing page size
  };


  const assignContacts = async ({ selectedContacts, selectedAssignedUser }) => {
            // Check if selectedContacts and selectedAssignedUser are valid
            if (!selectedContacts || selectedContacts.length === 0) {
              alert("No contacts selected. Please select contacts to assign.");
              return;  
            }
          
            if (!selectedAssignedUser) {
              alert("No assigned user selected. Please select an assigned user.");
              return;  
            }
          
            // Convert the array to a comma-separated string
            const selectedContactsString = selectedContacts.join(',');
          
            // Extract the assigned_by from activeUserData
            const assigned_by = activeUserData?.user_id.split('')[5];
          
            // Create an object to send in the request
            const dataToSend = {
              assigned_by: assigned_by,
              contacts: selectedContactsString,
              assign_to : selectedAssignedUser
            };
          
            // Send the data to the API using the POST method
            const response = await apiInstance('/assignWpContacts.php', 'POST', dataToSend);
          
            // Handle the response (you can add error handling and response processing here)
            alert("Assigned succesfully");
            setAssignVisible(false);
            setSelectedContacts([]);
            // Refresh the contacts list after assignment
            fetchData(currentPage, perPage);
  };


  return (
    <>
      <Header />
      {loaderActive && <LoaderComponent />}
      <main className="flex">
        <Sidebar
          isSidebarVisible={isSidebarVisible}
          setIsSidebarVisible={setIsSidebarVisible}
        />
        <section className="flex-1 w-[80%] my-4 mx-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-center mb-4">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by Name or Number"
                className="border rounded px-4 py-2 w-1/2"
              />
              {selectedContacts && selectedContacts.length > 0 && (
                <button
                  className="bg-[#0052CC] text-white px-2 py-1 font-semibold rounded-md flex gap-2 cursor-pointer text-sm"
                  onClick={() => setAssignVisible(true)} 
                >
                  Assign
                  <UserPen size={18} />
                </button>
              )}

              
            </div>
            <div className="overflow-x-auto contacts-table-scrollbar">
            <table {...getTableProps()} className="table-auto w-full border-collapse border border-gray-300">
              <thead>
                {headerGroups.map((headerGroup) => (
                  <tr {...headerGroup.getHeaderGroupProps()} className="bg-gray-100">
                    {headerGroup.headers.map((column) => (
                      <th
                        {...column.getHeaderProps(column.getSortByToggleProps())}
                        className="border border-gray-300 px-4 py-2 text-left"
                      >
                        {column.render('Header')}
                        {column.isSorted
                          ? column.isSortedDesc
                            ? ' 🔽'
                            : ' 🔼'
                          : ''}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody {...getTableBodyProps()}>
                {rows.map((row) => {
                  prepareRow(row);
                  return (
                    <tr
                      {...row.getRowProps()}
                     // onClick={() => setSelectedMessages(row.original.messages)}
                      className="border border-gray-300 hover:bg-gray-50 cursor-pointer"
                    >
                      {row.cells.map((cell) => (
                        <td {...cell.getCellProps()} className="px-4 py-2">
                          {cell.render('Cell')}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            <div className="flex items-center justify-between p-4 bg-white border-t">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => handlePageChange(1)}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'<<'}
          </button>
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'<'}
          </button>
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'>'}
          </button>
          <button
            onClick={() => handlePageChange(totalPages)}
            disabled={currentPage >= totalPages}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'>>'}
          </button>
          <span className="text-sm text-gray-700">
            Page <span className="font-medium">{currentPage}</span> of{' '}
            <span className="font-medium">{totalPages}</span>
            {totalRecords > 0 && (
              <span className="ml-2 text-gray-500">
                ({totalRecords} total records)
              </span>
            )}
          </span>
        </div>
        <select
          value={perPage}
          onChange={e => handlePerPageChange(Number(e.target.value))}
          className="block w-24 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          {[10, 20, 30, 40, 50, 100].map(pageSize => (
            <option key={pageSize} value={pageSize}>
              Show {pageSize}
            </option>
          ))}
        </select>
            </div>

            {selectedMessages && (
              <div className="mt-6 p-4 border rounded bg-gray-100 relative">
                <button 
                  onClick={() => setSelectedMessages(null)}
                  className="absolute top-0 right-0 m-4 text-gray-600 hover:text-gray-800"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <h3 className="font-semibold mb-2">Messages:</h3>
                <div className="flex flex-col">
                  {Array.isArray(selectedMessages) 
                    ? selectedMessages.map((msg, index) => (
                        <div key={index} className="mb-2">
                          <div className="bg-gray-200 p-2 rounded-md">
                            <p className="text-sm text-gray-700"><strong>{msg.message}:</strong></p>
                            <p className="text-xs text-gray-500">{msg.time_stamp}</p>
                          </div>
                        </div>
                      ))
                    : Object.entries(selectedMessages).map(([key, value]) => (
                        <div key={key} className="mb-2">
                          <div className="bg-gray-200 p-2 rounded-md">
                            {typeof value === 'object' ? (
                              <>
                                <p className="text-sm text-gray-700"><strong>{value.message}:</strong></p>
                                <p className="text-xs text-gray-500">{value.time_stamp}</p>
                              </>
                            ) : (
                              <p className="text-sm text-gray-700"><strong>{value}</strong></p>
                            )}
                          </div>
                        </div>
                      ))
                  }
                </div>
              </div>
            )}

                     {/* Assign Contacts */}
                    {assignVisible && (
                      <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-50">
                        <div className="bg-white p-4 rounded-md shadow-md w-[500px]">
                          {/* Header */}
                          <div className="bg-white flex justify-between pb-1 border-b">
                            <p className="font-semibold text-white bg-[#0052CC] p-1 text-xs rounded">
                              Assign Contacts
                            </p>
                            <CircleX
                              size={23}
                              onClick={() => setAssignVisible(false)}
                              className="cursor-pointer"
                            />
                          </div>
                    
                          {/* Content */}
                          <div className="flex gap-4 mt-4">
                            {/* Left Side: Selected Contacts */}
                            <div className="flex-1 border-r pr-2 max-h-[700px] overflow-y-auto contacts-table-scrollbar">
                              <p className="font-semibold text-sm mb-2">Selected Contacts</p>
                              <ul className="space-y-2">
                                {data
                                  .filter((contact) => selectedContacts.includes(contact.id))
                                  .map((contact) => (
                                    <li
                                      key={contact.id}
                                      className="flex justify-between items-center bg-gray-100 p-2 rounded"
                                    >
                                      <div>
                                        <p className="text-sm font-medium">{contact.name}</p>
                                        <p className="text-xs text-gray-600">ID: {contact.id}</p>
                                      </div>
                                    </li>
                                  ))}
                              </ul>
                            </div>
                                
                            {/* Right Side: Select Options */}
                            <div className="flex-1">
                              <p className="font-semibold text-sm mb-2">Assign To</p>
                              <select
                          className="ml-2 border border-gray-300 rounded px-2 py-1 text-sm"
                          value={selectedAssignedUser}
                          onChange={handleSelectChange}
                        >
                          <option value="">Select User</option>
                          {usersData.map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name}
                            </option>
                          ))}
                        </select>
                            </div>

                          </div>
                          <div className=' mt-4 justify-center flex '>
                          <button
                                className="bg-[#0052CC] text-white px-2 py-1 font-semibold rounded-md flex gap-2 cursor-pointer text-sm"
                                onClick={() => assignContacts({ selectedContacts, selectedAssignedUser , activeUserData })}
                              >
                                Assign
                          </button>
                          </div>
                        </div>
                        
                      </div>
                    )}
                    
          </div>
        </section>
      </main>
    </>
  );
};

export default Contacts;
