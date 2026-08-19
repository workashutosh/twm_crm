import React, { useState , useEffect , useCallback } from 'react'
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import {  CircleX , Search, SearchX , Columns3 , UserPen , Undo2 } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import { useSearchParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';

// sub component for lead assignment

const Assignlead = ({ switchState , activeUserData , filterVisible , setSwitchState , setSelectedRow , setUpdateModalOpen }) => {

    const [loaderActive, setLoaderActive] = useState(false);
    const [daterange, setDaterange] = useState({
        startDate: null,
        endDate: null,
    });
    const [usersData, setUsersData] = useState({ sales_users: [], retention_users: [] });
    const [selectedUserType, setSelectedUserType] = useState("sales"); // New state for user type
    const [activeFilter, setActiveFilter] = useState(null); 
    const [renderedFilter, setRenderedFilter] = useState(null);
    const [dropdownData, setDropdownData] = useState(null);
    const [tableData, setTableData] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
    const [checkedLeads , setCheckedLeads] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [remark , setRemark] = useState(null);
    const [assignTo , setAssignTo] = useState(null);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [filterSelectedValues, setSelectedValues] = useState({
      language: [],
      state: [],
      option_type: [],
      amount_range: [],
      utc: [],
      start_date: null,
      end_date: null,
      users: []
    });

    const [columnVisibility, setColumnVisibility] = useState({
      name: true,
      phone: true,
      assigned_at: true,
      assigned_by_name: true,
      assigned_to_name: true,
      utc: true,
      state: true,
      language_chosen: true,
      option_Type: true,
      amount_Range: true,
      status: true,
      latest_followup_date: true,
      latest_followup_status: true
    });


    const handleAssignLeads = async () => {
              if(checkedLeads.length > 0 && assignTo ) {
                const requestBody = {
                  leads: checkedLeads.map(lead => lead.ID).join(','),
                  assign_to: assignTo,  
                  assigned_by: activeUserData?.user_id?.replace('LNUSR', ''),
                  remark: remark
                };
        
                const response = await apiInstance('/assign_lead.php', 'PATCH', requestBody);
                if(response.status === 200) {
                  setCheckedLeads([]);
                  setRemark(null);
                  setAssignTo(null);
                  setIsModalOpen(false);
                  fetchData();
                  alert('Leads Reassigned Succesfully !')
                }
              }   
    }

      const columns = React.useMemo(
        () => [
          {
            Header: () => {
              const isAllSelected = tableData.length > 0 && tableData.every(row => 
                checkedLeads.some(lead => 
                  lead.ID === row.ID && 
                  lead.form_id === row.form_id
                )
              );
              
              return (
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={(e) => {
                    // Use tableData instead of tableData to be consistent
                    const leadsOnPage = tableData.map(row => ({
                      ID: row.ID,
                      form_id: row.form_id,
                    }));
                    
                    if (e.target.checked) {
                      setCheckedLeads(prev => {
                        const newLeads = leadsOnPage.filter(lead => 
                          !prev.some(p => 
                            p.ID === lead.ID && 
                            p.form_id === lead.form_id
                          )
                        );
                        return [...prev, ...newLeads];
                      });
                    } else {
                      setCheckedLeads(prev => 
                        prev.filter(lead => 
                          !leadsOnPage.some(l => 
                            l.ID === lead.ID && 
                            l.form_id === lead.form_id
                          )
                        )
                      );
                    }
                  }}
                />
              );
            },
            id: "selection",
            Cell: ({ row }) => (
              <input
                type="checkbox"
                checked={checkedLeads.some(
                  lead =>
                    lead.ID === row.original.ID && 
                    lead.form_id === row.original.form_id
                )}
                onChange={(e) => {
                  if (e.target.checked) {
                    setCheckedLeads(prev => [
                      ...prev,
                      { ID: row.original.ID, form_id: row.original.form_id },
                    ]);
                  } else {
                    setCheckedLeads(prev =>
                      prev.filter(
                        lead =>
                          !(
                            lead.ID === row.original.ID &&
                            lead.form_id === row.original.form_id
                          )
                      )
                    );
                  }
                }}
              />
            ),
            show: true 
          },
          {
            Header: 'Name',
            accessor: 'name',
            show: columnVisibility.name
          },
          {
            Header: 'Phone',
            accessor: (row) => {
              const phone = row.phone;
              if (phone && phone.length >= 3) {
                return `${phone.slice(0, -3)}XXX`;
              }
              return phone; 
            },
            show: columnVisibility.phone
          },
          {
            Header: 'Assigned At',
            accessor: 'assigned_at',
            Cell: ({ value }) => <span className="text-green-500 p-1 text-xs w-[100px] border rounded border-green-400 bg-green-100">{value}</span>,
            show: columnVisibility.assigned_at
          },
          {
            Header: 'Assigned By',
            accessor: 'assigned_by_name',
            Cell: ({ value }) => <span className="text-green-500 p-1 text-xs border rounded border-green-400 bg-green-100">{value}</span>,
            show: columnVisibility.assigned_by_name
          },
          {
            Header: 'Assigned To',
            accessor: 'assigned_to_name',
            Cell: ({ value }) => <span className="text-green-500 p-1 text-xs border rounded border-green-400 bg-green-100">{value}</span>,
            show: columnVisibility.assigned_to_name
          },
          {
            Header: 'Campaign',
            accessor: 'utc',
            Cell: ({ value }) => <span className="">{value}</span>,
            show: columnVisibility.utc
          },
          {
            Header: 'State',
            accessor: 'state',
            show: columnVisibility.state
          },
          {
            Header: 'Language',
            accessor: 'language_chosen',
            show: columnVisibility.language_chosen
          },
          {
            Header: 'Option Type',
            accessor: 'option_Type',
            show: columnVisibility.option_Type
          },
          {
            Header: 'Amount Range',
            accessor: 'amount_Range',
            show: columnVisibility.amount_Range
          },
          {
            Header: 'Team',
            accessor: 'team',
            show: columnVisibility.team
          },
          {
            Header: 'Followup Date',
            accessor: 'latest_followup_date',
            Cell: ({ value }) => value || ' - ',
            show: columnVisibility.latest_followup_date
          },
          {
            Header: 'Status',
            accessor: 'latest_followup_status',
            Cell: ({ value }) => value || ' - ',
            show: columnVisibility.latest_followup_status
          },
        ].filter(column => column.show),
        [columnVisibility, checkedLeads, tableData]
      )

      const toggleColumnVisibility = (columnName) => {
        setColumnVisibility(prev => ({
            ...prev,
            [columnName]: !prev[columnName]
        }));
      };

      const handleChange = (selectedOption, field) => {
        setSelectedValues({
          ...filterSelectedValues,
          [field]: selectedOption,
        });
      };

      const userId = searchParams.get('ID');

      const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        page,
        prepareRow,
        state: { pageIndex },
      } = useTable(
        {
          columns,
          data: tableData,
          manualPagination: true,
          pageCount: totalPages,
          initialState: { pageIndex: 0, pageSize: rowsPerPage },
        },
        useSortBy,
        usePagination
      );
    
      const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
      };
    
      const handleRowsPerPageChange = (newSize) => {
        setRowsPerPage(newSize);
        setCurrentPage(1);
      };
    
      const handleResetFilters = () => {
        setSelectedValues({
          language: [],
          state: [],
          option_type: [],
          amount_range: [],
          utc: [],
          start_date: null,
          end_date: null,
          users: [],
          status_type: [],
          name : null,
          phone : null,
          email: null,
          lead_id : null
        });
        setDaterange({
          startDate : null,
          endDate : null
        });
        setActiveFilter(null);
        fetchData(null); 
      };

      // New function to handle search button click
      const handleSearchClick = () => {
        setActiveFilter(renderedFilter);
        fetchData(renderedFilter);
      };

      const animatedComponents = makeAnimated();

      const customStyles = {
        multiValue: (provided) => ({
          ...provided,
          backgroundColor: '#0052CC',
          fontSize: '10px',
          whiteSpace: 'nowrap',
          display: 'flex',
          alignItems: 'center',
        }),
        multiValueLabel: (provided) => ({
          ...provided,
          color: 'white',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          fontSize: '10px',
        }),
        multiValueRemove: (provided) => ({
          ...provided,
          cursor: 'pointer',
        }),
        control: (provided) => ({
          ...provided,
          display: 'flex',
          flexWrap: 'nowrap',
          minHeight: '33px',
          height: '33px',
          width: '200px',
        }),
        valueContainer: (provided) => ({
          ...provided,
          display: 'flex',
          flexWrap: 'nowrap',
          overflowX: 'auto',
          minHeight: '35px',
          height: '35px',
        }),
      };
    
      const Option = ({ children, ...props }) => {
        return (
          <components.Option {...props}>
            <input
              type="checkbox"
              checked={props.isSelected}
              onChange={() => null}
            />{" "}
            {children}
          </components.Option>
        );
      };

      const fetchData = useCallback(async (page, pageSize) => {
        setLoaderActive(true);
        try {
          const response = await apiInstance('/allAssigned.php', 'POST', {
            ...renderedFilter,
            page,
            per_page: pageSize
          });
          
          setTableData(response.data?.data || []);
          setTotalRecords(response.data?.pagination?.total_records || 0);
          setTotalPages(response.data?.pagination?.total_pages || 0);
          
        } catch (error) {
          console.error('Error fetching data:', error);
        } finally {
          setLoaderActive(false);
        }
      }, [renderedFilter, setLoaderActive]);

      const fetchDropdownData = async () => {
        setLoaderActive(true);
        try {
          const response = await apiInstance('/dropdowndata.php', 'POST');
          setDropdownData(response.data);
          setUsersData({
            sales_users: response.data.sales_users || [],
            retention_users: response.data.retention_user || []
          });
        } catch (error) {
          console.error('Error fetching data:', error);
        } finally {
          setLoaderActive(false);
        }
      };

      useEffect(() => {
        fetchData(currentPage, rowsPerPage);
      }, [fetchData, currentPage, rowsPerPage]);

      // Initial fetch without filters
      useEffect(() => {
        fetchDropdownData();
      }, []);

      // Update renderedFilter when filterSelectedValues or daterange changes
      useEffect(() => {
        const newRenderedFilter = {};
      
        Object.keys(filterSelectedValues).forEach(key => {
          const values = filterSelectedValues[key];
        
          if (key === 'start_date' || key === 'end_date') {
            if (values) {
              newRenderedFilter[key] = `${values}`;
            }
          } else  {
            if (Array.isArray(values) && values.length > 0) {
              const formattedValues = values.map(item => item.value || item).join("','");
              newRenderedFilter[key] = `('${formattedValues}')`;
            }
          }
          if (key === 'name' && values) {
            newRenderedFilter[key] = `${values}`;
          }
          if (key === 'phone' && values) {
            newRenderedFilter[key] = `${values}`;
          }
          if (key === 'email' && values) {
            newRenderedFilter[key] = `${values}`;
          }
          if (key === 'lead_id' && values) {
            newRenderedFilter[key] = `${values}`;
          }
        });
      
        setRenderedFilter(newRenderedFilter);
      }, [filterSelectedValues]);

      //Revrt back leads
       const handleRevertBack = async ({ checkedLeads }) => {
              if (checkedLeads.length > 0) {
                  const confirmRevert = window.confirm(
                      "Are you sure you want to revert back the selected leads?"
                  );
          
                  if (confirmRevert) {
                      const requestBody = {
                          leads: checkedLeads.join(','),
                      };
          
                      const response = await apiInstance('/revertLeads.php', 'PATCH', requestBody);
                      if (response.status === 200) {
                          setCheckedLeads([]);
                          fetchData();
                      }
                  }
              } else {
                  alert("No leads selected to revert back!");
              }
       };

       useEffect(() => {
           const fetchData = async () => {
             try {
               if (userId) {
                 const response = await apiInstance(`/getData.php?id=${userId}`, 'GET');
                 if (response && response?.data) {
                     setSelectedRow(response?.data);
                     setSwitchState('update');
                 }
               }
             } catch (error) {
               console.error("Error fetching data:", error);
             }
           };
         
           fetchData();
           
         }, [userId]);


  return (
      <div className="w-full p-1  rounded-md mt-1  select-none">
      {loaderActive && <LoaderComponent />}
      
      {/* filter  */}
      {switchState === "assign" && filterVisible && (
        <div className="w-full justify-between flex gap-2 rounded-md p-2 mt-1 mb-2 bg-white shadow-md">
                <div className="flex gap-2 flex-wrap">
                  <div className="flex gap-2 mb-2 w-full">
                    <input
                      type="text" 
                      placeholder="Lead ID"
                      className="border rounded-md px-2 py-1 text-sm"
                      value={filterSelectedValues.lead_id || ''}
                      onChange={(e) => handleChange(e.target.value, 'lead_id')}
                    />
                    <input
                      type="text"
                      placeholder="Name"
                      className="border rounded-md px-2 py-1 text-sm"
                      value={filterSelectedValues.name || ''}
                      onChange={(e) => handleChange(e.target.value, 'name')}
                    />
                    
                  
                  
                  <DateRangePicker 
                      value={{startDate: filterSelectedValues?.start_date, endDate: filterSelectedValues?.end_date}} 
                      setValue={(newDateRange) => {
                        setSelectedValues(prevValues => ({
                          ...prevValues,
                          start_date: newDateRange.startDate,
                          end_date: newDateRange.endDate
                        }));
                      }} 
                      placeholder={"Assigned At"} 
                    />  
                    <input
                      type="text" 
                      placeholder="Phone"
                      className="border rounded-md px-2 py-1 text-sm"
                      value={filterSelectedValues.phone || ''}
                      onChange={(e) => handleChange(e.target.value, 'phone')}
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      className="border rounded-md px-2 py-1 text-sm"
                      value={filterSelectedValues.email || ''}
                      onChange={(e) => handleChange(e.target.value, 'email')}
                    />
                    </div>
                
                  {['language', 'state', 'option_type', 'amount_range', 'utc', 'users' , 'status_type'].map((field) => (
                    <div key={field} className="mb-1">
                      <Select
                        options={
                          field === 'users' || field === 'status_type'
                            ? (dropdownData && dropdownData[field]?.map((user) => ({
                                label: user.name,
                                value: user.id,
                              })))
                            : (dropdownData && dropdownData[field]?.map((item) => ({
                                label: item,
                                value: item,
                              })))
                        }
                        isMulti
                        closeMenuOnSelect={false}
                        components={{ AnimatedMulti: animatedComponents, Option }}
                        styles={customStyles}
                        value={filterSelectedValues[field]}
                        onChange={(selectedOption) => handleChange(selectedOption, field)}
                        placeholder={field === 'status_type' 
                          ? 'Select Disposition' 
                          : field === 'users' 
                          ? 'Select Assigned To' 
                          : `Select ${field.replace('_', ' ')}`}
                        className="text-xs"
                      />
                    </div>
                  ))}

                <div className="flex gap-1 h-[25px] mt-1">
                  <button 
                    className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-xs"
                    onClick={handleSearchClick}  
                  >
                    <Search size={16} />
                    Search
                  </button>
                  <button 
                    className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-xs"
                    onClick={handleResetFilters}
                  >
                    <SearchX size={16} />
                    Reset
                  </button>
                </div>

                </div>
                

        </div>
      )}

      <div>
        
      <div className="w-full overflow-x-auto shadow-md sm:rounded-lg">
        
      <table {...getTableProps()} className="min-w-full bg-white border border-gray-100">
        <thead>
          {headerGroups.map((headerGroup) => (
            <tr {...headerGroup.getHeaderGroupProps()}>
              {headerGroup.headers.map((column) => (
                <th
                  {...column.getHeaderProps(column.getSortByToggleProps())}
                  className="px-1 border-spacing-1 py-2 bg-gray-50 text-left text-sm font-semibold text-gray-600 border-b tracking-wider"
                >
                  <div className="flex items-center gap-2">
                    {column.render("Header")}
                    {column.isSorted && (
                      <span className="text-gray-400">
                        {column.isSortedDesc ? "↓" : "↑"}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody {...getTableBodyProps()}>
          {page.map((row) => {
            prepareRow(row);
            // Find the status cell value for this row
            const status = row.original.latest_followup_status;
            const isConverted = status && status.toLowerCase() === 'converted';
            return (
              <tr
                {...row.getRowProps()}
                className={`border-b border-gray-50 transition-colors hover:bg-gray-50 cursor-pointer${isConverted ? ' bg-green-100' : ''}`}
                onDoubleClick={() => {
                  window.open(`/assignLeads?ID=${row.original.ID}`, '_blank');
                }}
              >
                {row.cells.map((cell) => (
                  <td
                    {...cell.getCellProps()}
                    className="px-2 py-2 text-sm text-gray-600"
                  >
                    {cell.render("Cell")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="flex items-center justify-between p-2 bg-white border-t">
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
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                      >
                                        {'>'}
                                      </button>
                                      <button
                                        onClick={() => handlePageChange(totalPages)}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                                      >
                                        {'>>'}
                                      </button>
                                      <span className="text-sm text-gray-700">
                                        Page <span className="font-medium">{currentPage}</span> of{' '}
                                        <span className="font-medium">{totalPages}</span>
                                      </span>
                                      <span className="text-sm text-gray-700 ml-4">
                                        Total Records: <span className="font-medium">{totalRecords}</span>
                                      </span>
                                    </div>
                                          
                                    <div className="flex items-center space-x-2">
                                      {/* Column Selector Dropdown */}
                                      <div className="flex items-center space-x-2">
                                          {/* Column Selector Dropdown */}
                                          <div className="relative inline-block text-left">
                                            <div>
                                              <button 
                                                type="button"
                                                onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)}
                                                className="inline-flex justify-center w-full px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                              >
                                                <Columns3 size={16} className="mr-2" />
                                                Columns
                                              </button>
                                            </div>

                                            {isColumnDropdownOpen && (
                                              <div className="absolute right-0 bottom-full mb-2 w-56 origin-bottom-right bg-white divide-y divide-gray-100 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                                                <div className="py-1">
                                                  {Object.keys(columnVisibility).map((columnName) => (
                                                    <div 
                                                      key={columnName}
                                                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 cursor-pointer"
                                                      onClick={() => toggleColumnVisibility(columnName)}
                                                    >
                                                      <input 
                                                        type="checkbox" 
                                                        checked={columnVisibility[columnName]}
                                                        onChange={() => toggleColumnVisibility(columnName)}
                                                        className="mr-2 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                                      />
                                                      {columnName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                            
                                          </div>
                                          {checkedLeads &&  checkedLeads?.length > 0 && (
                                                                                          <>
                                                                                          <button
                                                                                          className="inline-flex justify-center gap-2 w-full px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                                                                          onClick={() => setIsModalOpen(true)} 
                                                                                           >
                                                                                           Assign 
                                                                                            <UserPen size={18} />
                                                                                         </button>
                                                                                          </>
                                          )}
                                           {checkedLeads &&  checkedLeads?.length > 0 && (
                                              <>
                                              <button
                                              className="inline-flex justify-center gap-2 w-full px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                              onClick={() => handleRevertBack({checkedLeads})} 
                                               >
                                               Revert 
                                                <Undo2 size={18} />
                                             </button>
                                              </>
                                            )}
                                          </div>
                                      
                                      {/* Rows per page selector */}
                                      <select
                                        value={rowsPerPage}
                                        onChange={(e) => handleRowsPerPageChange(Number(e.target.value))}
                                        className="block w-32 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                      >
                                        {[10, 20, 30, 40, 50].map(size => (
                                          <option key={size} value={size}>
                                            Show {size}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
      </div>
      
      </div>

      </div>

      
       {/* Assign Lead modal  */}
       {isModalOpen && (
                      <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-50">
                        <div className="bg-white p-2 rounded-md shadow-md w-[900px]">
                          <div className="bg-white flex justify-end">
                            <CircleX size={23} onClick={() => setIsModalOpen(false)} className="cursor-pointer" />
                          </div>

                          {/* Assign div  */}
                          <div className="w-full flex gap-2 p-2 select-none">

                            {/* Selected Leads div  */}
                            <div className="border border-gray-300 w-full rounded-md p-1">
                              <p className="text-center font-semibold">Selected Leads</p>
                              <hr />
                              <div className="flex flex-wrap gap-2 justify-center">
                                {checkedLeads.map((lead, index) => (
                                  <span key={index} className="bg-gray-200 rounded-md p-1 text-sm overflow-hidden whitespace-nowrap text-ellipsis max-w-[150px]">
                                    ID: {lead.ID}
                                  </span>
                                ))}
                              </div>
                            </div>
                              
                            {/* Assign to div  */}
                            <div className="border border-gray-300 w-full rounded-md p-1">
                              <p className="text-center font-semibold">Assign To</p>
                              <hr />
                              <div className="flex gap-2 mb-2">
                                <button
                                  className={`px-3 py-1 text-sm font-medium rounded ${selectedUserType === "sales" ? "bg-[#0052CC] text-white" : "bg-gray-200 text-gray-700"}`}
                                  onClick={() => setSelectedUserType("sales")}
                                >
                                  Sales
                                </button>
                                <button
                                  className={`px-3 py-1 text-sm font-medium rounded ${selectedUserType === "retention" ? "bg-[#0052CC] text-white" : "bg-gray-200 text-gray-700"}`}
                                  onClick={() => setSelectedUserType("retention")}
                                >
                                  Retention
                                </button>
                              </div>
                              <Select
                                className="basic-single"
                                classNamePrefix="select"
                                isClearable={true}
                                isSearchable={true}
                                name="assignTo"
                                options={usersData[selectedUserType === "sales" ? "sales_users" : "retention_users"].map(user => ({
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
                              
                          {/* Remark Adding Section */}
                          <div className="w-full flex gap-2 p-2 select-none">
                            <div className="border border-gray-300 w-full rounded-md p-1">
                              <p className="text-center font-semibold">Add Remark <span>(optional)</span></p>
                              <hr />
                              <textarea className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setRemark(e.target.value)}></textarea>
                            </div>
                          </div>
                              
                          <div className="flex justify-center mt-3">
                            <button className="bg-[#0052CC] text-white p-2 rounded-md flex gap-2 cursor-pointer text-xs"
                              onClick={handleAssignLeads}
                            >
                              Assign Leads
                            </button>
                          </div>
                        </div>
                      </div>
      )}
      </div>
  )
}

export default Assignlead
