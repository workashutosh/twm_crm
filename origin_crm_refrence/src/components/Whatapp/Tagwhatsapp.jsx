import React, { useState, useEffect, useMemo , useContext } from 'react';
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import Header from "@components/common/Header";
import Sidebar from "@components/common/Sidebar";
import { RefreshCcw , UserPen , CircleX , Tag , MessagesSquare , User  } from "lucide-react";
import { AppContext } from "@context/AppContext";



const Tagwhatsapp = () => {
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
  const [taggingDivID , setTaggingDivID] = useState(null);
  const [updateStatusType , setupdateStatusType] = useState(null);
  const [updateNextFollowupDate , setUpdateNextFollowupDate] = useState(null);
  const [followupRemark , setFollowupRemark] = useState(null);

  function extractNumber(name) {
    return name.replace(/[^\d]/g, ''); 
  }
  
  const fetchData = async ({ activeUserData }) => {
    const assigned_to = extractNumber(activeUserData?.user_id);
    setLoaderActive(true);
    try {
      // Append assigned_to as a query parameter
      const response = await apiInstance(`/wpapi.php?assigned_to=${assigned_to}`, 'GET');
      setTotalAssignData(response?.data?.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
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
        Header: 'Tag',
        accessor: 'tag',
        Cell: ({ row }) => (
          <Tag size={20} style={{ cursor: 'pointer', color: '#007bff' }} 
          onClick={() => setTaggingDivID(row.original)}
          />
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
    [selectedMessages] 
  );

  const filteredData = useMemo(() => {
    if (!searchInput) return data;
    return data.filter(
      (row) =>
        row.name.toLowerCase().includes(searchInput.toLowerCase()) ||
        row.number.includes(searchInput)
    );
  }, [searchInput, data]);

  const tableInstance = useTable(
    {
      columns,
      data: filteredData,
      initialState: { pageIndex: 0 },
    },
    useSortBy,
    usePagination
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,
    state,
    setPageSize,
  } = tableInstance;

  const { pageIndex, pageSize } = state;

  useEffect(() => {
    fetchData({activeUserData});
    fetchDropdownData();
  }, [activeUserData]);

  const updateUserRemark = async ({contact_id, followup_date, added_by, option_selected, followupRemark}) => {
    const remarkArray = [
      `contact_id: ${contact_id}`,
      `followup_date: ${followup_date}`,
      `added_by: ${added_by}`,
      `option_selected: ${option_selected}`,
      `followupRemark: ${followupRemark}`
    ];
    setLoaderActive(true);
    try {
      const response = await apiInstance('/followupRemark.php', 'POST' , remarkArray);
      console.log(response);
      setupdateStatusType(null);
      setUpdateNextFollowupDate(null);
      setFollowupRemark(null);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoaderActive(false);
    }
  }


  return (
    <>
      <Header />
      {loaderActive && <LoaderComponent />}
      <main className="flex ">
        <Sidebar
          isSidebarVisible={isSidebarVisible}
          setIsSidebarVisible={setIsSidebarVisible}
        />
        <section className="flex-1 w-[80%] my-4 mx-4">
          {/* {Total Div } */}
          {taggingDivID == null &&
          (
            <>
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
                {page.map((row) => {
                  prepareRow(row);
                  return (
                    <tr
                      {...row.getRowProps()}
                     // onClick={() => setSelectedMessages(row.original.messages)}
                      className="border border-gray-300 hover:bg-gray-50 cursor-pointer"
                    >
                      {row.cells.map((cell) => (
                        <td {...cell.getCellProps()} className="px-4 py-2 border-r border">
                          {cell.render('Cell')}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="flex items-center justify-between p-4 bg-white border-t">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => gotoPage(0)}
            disabled={!canPreviousPage}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'<<'}
          </button>
          <button
            onClick={() => previousPage()}
            disabled={!canPreviousPage}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'<'}
          </button>
          <button
            onClick={() => nextPage()}
            disabled={!canNextPage}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'>'}
          </button>
          <button
            onClick={() => gotoPage(pageCount - 1)}
            disabled={!canNextPage}
            className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            {'>>'}
          </button>
          <span className="text-sm text-gray-700">
            Page <span className="font-medium">{pageIndex + 1}</span> of{' '}
            <span className="font-medium">{pageOptions.length}</span>
          </span>
        </div>
        <select
          value={pageSize}
          onChange={e => setPageSize(Number(e.target.value))}
          className="block w-24 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          {[10, 20, 30, 40, 50].map(pageSize => (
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


          </div>
          </>
          )
        }

          {/* {Tagging Div } */}
          {taggingDivID !== null &&
          (
            <>
                <div className="bg-white p-4 rounded-lg shadow">

                  {/* Header row  */}
                  <div className='w-full flex pb-2 border-b-2 justify-between '>
                      <div className=''><p>Tagging For {taggingDivID?.name}</p></div>
                      <div className=' cursor-pointer'
                      onClick={() => setTaggingDivID(null)}
                      ><CircleX /></div>
                  </div>

                  {/* Body Div  */}
                  <div className='mt-2 flex justify-between gap-2 p-4 '>
                    {/* Profile section  */}
                        <div className=' border-r w-full'>
                              <div className='flex justify-center item-center pt-3'>
                                <User size={72} />
                                <div className=' mt-2'> 
                                  <p>Name : {taggingDivID?.name}</p>
                                  <p>Number: {taggingDivID?.number}</p>
                                </div>
                              </div>
                        </div>
                        <div className=' flex flex-col w-full'>
                        <select
                          value={updateStatusType}
                          onChange={(e) => {
                            setupdateStatusType(e.target.value);
                          }}
                          className="text-[17px] shadow-md p-2 border-gray-300 rounded-md"
                        >
                          <option value="">Select Status</option>
                          {dropdownData?.status_type.map(status => (
                            <option key={status.id} value={status.id}>{status.name}</option>
                          ))}
                        </select>
                        {(updateStatusType === 24 || updateStatusType === 16) && (
                            <>
                            <div className=' p-2 border mt-3 rounded'>
                            <label className="text-[15px] mt-2 font-semibold">Next Followup Date : </label>
                            <input
                              type="date"
                              value={updateNextFollowupDate}
                              onChange={(e) => setUpdateNextFollowupDate(e.target.value)}
                              min={new Date().toISOString().split('T')[0]}
                              className="text-[15px] border-gray-500 p-1 rounded-md"
                            />

                            </div>

                            </>
 
                        )}
                        <textarea name="" id="" className='border p-2 mt-2 rounded' placeholder='Enter remark'
                        value={followupRemark}
                        onChange={(e) => setFollowupRemark(e.target.value)}
                        ></textarea>
                        <div className='flex justify-between'>
                          <div className=''>
                                <p className='font-semibold text-xs mt-2'>Quick add : </p> 
                                <div className='flex gap-4'>
                                    <button className='border text-sm p-1 rounded bg-[#0052CC] text-white' onClick={() => setupdateStatusType(26)}>Not Intrested</button> 
                                    <button className='border text-sm p-1 rounded bg-[#0052CC] text-white' onClick={() => setupdateStatusType(3)}>No Answer</button> 
                                    <button className='border text-sm p-1 rounded bg-[#0052CC] text-white' onClick={() => setupdateStatusType(24)}>Follow up</button>
                                    <button className='border text-sm p-1 rounded bg-[#0052CC] text-white' onClick={() => setupdateStatusType(23)}>Intrested</button>
                                </div>
                          </div>
                          
                        </div>
                          <button className="bg-[#0052CC] font-semibold text-white px-2 py-1 rounded-md flex gap-1 mt-2 w-[50px] text-center cursor-pointer text-xs"
                          onClick={() => updateUserRemark({contact_id: taggingDivID?.id, followup_date: updateNextFollowupDate, added_by: extractNumber(activeUserData?.user_id), option_selected: updateStatusType, followupRemark: followupRemark})}
                          >
                            ADD
                          </button>
                        </div>
                  </div>
                  <div className='p-2'>
                    <table className="w-full">
                      <thead>
                        <tr>
                          <th className="border p-2">Remark</th>
                          <th className="border p-2">Date</th>
                        </tr>
                      </thead>
                      <tbody className=''>
                        <tr>
                          <td className="border p-2">Example remark 1</td>
                          <td className="border p-2">2022-01-01</td>
                        </tr>
                        <tr>
                          <td className="border p-2">Example remark 2</td>
                          <td className="border p-2">2022-02-01</td>
                        </tr>
                        <tr>
                          <td className="border p-2">Example remark 3</td>
                          <td className="border p-2">2022-03-01</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
            </>
          )
          }

        </section>
      </main>
    </>
  );
};

export default Tagwhatsapp;
