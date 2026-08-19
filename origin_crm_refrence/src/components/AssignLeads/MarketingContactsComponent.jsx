import React, { useEffect, useState , useMemo, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX , PackageX , CircleX , UserPen,  UploadCloud   } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import Assignlead from "@components/AssignLeads/Assignlead.jsx";
import { AppContext } from "@context/AppContext";
import * as XLSX from 'xlsx';
import UpdateModal from './UpdateModal';
import { useSearchParams } from 'react-router-dom';

//main component for Marketing Component

const MarketingContacts = () => {         
  const { activeUserData } = useContext(AppContext);
  const [switchState, setSwitchState] = useState("all");
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setTotalData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [filterVisible, setFilterVisible] = useState(false);
  const [dropdownData, setDropdownData] = useState(null);
  const [daterange, setDaterange] = useState([]);
  const [renderedFilter, setRenderedFilter] = useState(null);
  const [activeFilter, setActiveFilter] = useState(null); 
  const [checkedLeads , setCheckedLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [usersData , setUsersData] = useState(null);
  const [remark , setRemark] = useState(null);
  const [assignTo , setAssignTo] = useState(null);
  const [file, setFile] = useState(null);
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [UpdateModalOpen, setUpdateModalOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [filterSelectedValues, setSelectedValues] = useState({
    language: [],
    state: [],
    option_type: [],
    amount_range: [],
    utc: [],
    start_date: null,
    end_date: null,
    name : null,
    phone : null,
    email: null,
    lead_id : null
  });
  const animatedComponents = makeAnimated();
  const [pagination, setPagination] = useState({
    total_entries: 0,
    total_pages: 0,
    current_page: 1,
    per_page: 10
  });

  const userId = searchParams.get('ID');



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

  const handleChange = (selectedOption, field) => {
    setSelectedValues({
      ...filterSelectedValues,
      [field]: selectedOption,
    });
  };

  const fetchData = async (filterToApply = null) => {
    setLoaderActive(true);
    try {
      // Merge pagination with filter
      const requestData = {
        ...filterToApply,
        page: pagination?.current_page,  
        per_page: pagination?.per_page   
      };
  
      const response = await apiInstance('/total_data.php', 'POST', requestData);
      
      // Ensure the response has the expected structure
      if (response?.data?.entries && response?.data?.pagination) {
        setTotalData(response.data.entries);
        setFilteredData(response.data.entries);
        
        // Update pagination state with the response
        setPagination(prevPagination => ({
          ...prevPagination,
          total_entries: response.data.pagination.total_entries,
          total_pages: response.data.pagination.total_pages,
          current_page: response.data.pagination.current_page,
          per_page: response.data.pagination.per_page
        }));
      }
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

  // Initial fetch without filters
  useEffect(() => {
    fetchData();
    fetchDropdownData();
  }, []);

  const handleReload = async () => {
    setLoaderActive(true);
    try {
      await apiInstance('/cron_job.php', 'POST');
      await fetchData(activeFilter);  
    } catch (error) {
      console.error('Error reloading data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Update renderedFilter when filterSelectedValues or daterange changes
  useEffect(() => {
    const newRenderedFilter = {};

    if (daterange.startDate && daterange.endDate) {
      setSelectedValues(prev => ({
        ...prev,
        start_date: daterange.startDate,
        end_date: daterange.endDate,
      }));
    }

    Object.keys(filterSelectedValues).forEach(key => {
      const values = filterSelectedValues[key];

      if (Array.isArray(values) && values.length > 0) {
        const formattedValues = values.map(item => item.value || item).join("','");
        newRenderedFilter[key] = `('${formattedValues}')`;
      }
      else if (key === 'start_date' && values) {
        newRenderedFilter[key] = `${values}`;
      }
      else if (key === 'end_date' && values) {
        newRenderedFilter[key] = `${values}`;
      } 
      else if (key === 'name' && values) {
        newRenderedFilter[key] = `${values}`;
      }
      else if (key === 'phone' && values) {
        newRenderedFilter[key] = `${values}`;
      }
      else if (key === 'email' && values) {
        newRenderedFilter[key] = `${values}`;
      }
      else if (key === 'lead_id' && values) {
        newRenderedFilter[key] = `${values}`;
      }
    });

    setRenderedFilter(newRenderedFilter);
  }, [filterSelectedValues, daterange]);

  const handleResetFilters = () => {
    setSelectedValues({
      language: [],
      state: [],
      option_type: [],
      amount_range: [],
      utc: [],
      start_date: null,
      end_date: null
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
  
  // Table columns configuration
  const columns = useMemo(() => {
    const allColumns = [
        {
      Header: () => {
        // For server-side pagination, filteredData already contains current page data
        const isAllSelected = filteredData.length > 0 && filteredData.every(row => 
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
              // Use filteredData directly as it contains current page data
              const leadsOnPage = filteredData.map(row => ({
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
    },
    {
      Header: "OV",
      accessor: "i_v",
      Cell: ({ value }) => (
        value === "1" ? 
          <p className="text-green-500">✓</p> : 
          <p className="text-black">✗</p>
      )
    },
{ Header: "ID", accessor: "ID", Cell: ({ value }) => value || '-' },
{ 
  Header: "Form ID", 
  accessor: "form_id", 
  Width: 30,
  Cell: ({ value }) => value ? <div>{value}</div> : '-' 
},
{
  Header: "Name",
  accessor: "name",
  maxWidth: 120,
  Cell: ({ value }) => (
    <div 
      style={{ 
        maxWidth: '120px', 
        wordWrap: 'break-word',
        whiteSpace: 'normal'
      }}
    >
      {value || '-'}
    </div>
  )
},
{ 
  Header: "Phone", 
  accessor: (row) => {
    const phone = row.phone;
    if (phone && phone.length >= 3) {
      return `${phone.slice(0, -3)}XXX`;
    }
    return phone; 
  }, 
  Cell: ({ value }) => value || '-' 
},
{ Header: "Email", accessor: "email", Cell: ({ value }) => value || '-' },
{ Header: "State", accessor: "state", Cell: ({ value }) => value || '-' },
{ Header: "IP", accessor: "ip", Cell: ({ value }) => value || '-' },
{ Header: "Language", accessor: "language_chosen", Cell: ({ value }) => value || '-' },
{ Header: "Option Type", accessor: "option_Type", Cell: ({ value }) => value || '-' },
{ Header: "Campaign", accessor: "utc", Cell: ({ value }) => value || '-' },
{ Header: "Amount Range", accessor: "amount_Range", Cell: ({ value }) => value || '-' },
{ Header: "Submission Date", accessor: "Submission_Date", Cell: ({ value }) => value || '-' },
{
  Header: 'Assigned To',
  accessor: 'assigned_to',
  Cell: ({ value }) => value ? <div className="bg-green-300 p-1 rounded-sm">{value}</div> : 'Not Assigned'
},
{
  Header: 'Assigned at',
  accessor: 'assigned_at',
  Cell: ({ value }) => value ? <div className="bg-green-300 p-1 rounded-sm">{value}</div> : 'Not Assigned'
},
{
  Header: 'Assigned By',
  accessor: 'assigned_by',
  Cell: ({ value }) => value ? <div className="bg-green-300 p-1 rounded-sm">{value}</div> : 'None'
},
];

  return showAllColumns ? allColumns : allColumns.slice(0, 10);
}, [checkedLeads, showAllColumns, filteredData]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
  } = useTable(
    {
      columns,
      data: filteredData,
      manualPagination: true, 
      pageCount: pagination?.total_pages || 0,
      initialState: { 
        pageIndex: Math.max(0, pagination?.current_page - 1 || 0), 
        pageSize: pagination?.per_page || 10 
      },
    },
    useSortBy,
    usePagination
  );

  const handlePageChange = (newPage) => {
    setPagination(prev => ({
      ...prev,
      current_page: newPage
    }));
  };
  
  const handlePageSizeChange = (newPageSize) => {
    setPagination(prev => ({
      ...prev,
      per_page: newPageSize,
      current_page: 1  
    }));
  };
  
  // useEffect to handle side effects when pagination state changes
   useEffect(() => {
      fetchData(activeFilter);
    }, [pagination.current_page, pagination.per_page, activeFilter]);
 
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
        }
      }   
  }

  const handleDeleteLeads = async () => {
    if(checkedLeads.length > 0) {
      if (!window.confirm("Are you sure you want to delete the selected leads?")) {
        return;
      }

      const requestBody = {
        leads: checkedLeads.map(lead => lead.ID).join(','),
        deleted_by: activeUserData?.user_id.split('')[5]
      };

      try {
        const response = await apiInstance('/assign_lead.php', 'DELETE', requestBody);
        if(response.status === 200) {
          fetchData(activeFilter);
          alert('Leads Deleted Successfully');
          setCheckedLeads([]);
          //setRemark(null);
          //setAssignTo(null);
          //setIsModalOpen(false);
        }
      } catch (error) {
        console.error('Error deleting leads:', error);
      }
    }   
  }

  //for excel and processing
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
  };

  const sendJsonData = async (jsonData) => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/import_csv.php', 'POST', jsonData);
      if(response?.status === 200){
        alert('Data Processed and inserted succesfully');
        setFile(null);
        fetchData(activeFilter);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  const convertExcelDate = (excelDate) => {
    // Excel's date system starts from January 1, 1900
    const excelEpoch = new Date(1900, 0, 1);
    
    // Subtract 1 because Excel incorrectly considers 1900 a leap year
    const jsDate = new Date(excelEpoch.getTime() + (excelDate - (excelDate > 59 ? 1 : 0)) * 24 * 60 * 60 * 1000);
    
    // Format date to ISO string or your preferred format
    return jsDate.toISOString().split('T')[0]; // Returns YYYY-MM-DD
  };

  const ProcessAndInsertCSV = () => {
    if (!file) {
      alert('Please select a file first');
      return;
    }

    // Check file extension
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        // Parse the CSV file
        const binaryStr = e.target.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        
        // Get the first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          cellDates: true, // This helps with date conversion
          dateNF: 'yyyy-mm-dd' // Specify date format
        });

        // Post-process to convert any remaining serial dates
        const processedJsonData = jsonData.map(row => {
          const processedRow = {};
          
          // Iterate through each key in the row
          Object.keys(row).forEach(key => {
            // Check if the value looks like an Excel date serial number
            if (typeof row[key] === 'number' && 
                row[key] > 40000 && // Rough estimate for dates after year 2000
                key.toLowerCase().includes('date')) {
              // Convert to readable date
              processedRow[key] = convertExcelDate(row[key]);
            } else {
              // Keep the original value
              processedRow[key] = row[key];
            }
          });
          
          return processedRow;
        });
        
        // Log the processed JSON
        sendJsonData(processedJsonData);
        // You can add sendJsonData(processedJsonData) here if needed

      } catch (error) {
        console.error('Error processing file:', error);
        alert('Error processing the file');
      }
    };

    reader.readAsBinaryString(file);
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
    <>
      {loaderActive && <LoaderComponent />}

        <section className="flex-1 w-full p-1 ">
          <div className="  p-2   rounded-md flex justify-between">

            {/* Switch tabs  */}
            <div className="flex text-xs gap-2 bg-gray-200 p-1 rounded pl-1">
              <span
                className={`${switchState === "all" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
                onClick={() => setSwitchState("all")}
              >
                All Leads
              </span>
              <span
                className={`${switchState === "assign" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
                onClick={() => setSwitchState("assign")}
              >
                
                Assigned Leads
              </span>
            </div>

            {/* filter or assign button  */}
            <div className="flex items-center gap-2">

              {/* Checked Leads Assign Button  */}
             {checkedLeads  && checkedLeads?.length > 0 && (
                <>
                <button
                className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-sm"
                onClick={() => setIsModalOpen(true)} 
                 >
                 Assign Leads
                  <UserPen size={18} />
               </button>
                </>
              )}
              {/* Delete Button  */}
              {checkedLeads && activeUserData?.user_position == "1" && checkedLeads?.length > 0 && (
                <>
                <button
                className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-sm"
                onClick={handleDeleteLeads} 
                 >
                 Delete
                  <PackageX size={18} />
               </button>
                </>
              )}
              <button 
                className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-sm"
                onClick={() => setFilterVisible(!filterVisible)}
              >
                Filter
                {filterVisible ? <FilterX size={16} /> : <Filter size={16} />}
              </button>
              {activeUserData?.user_position === "1"  && (
              <button 
                className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-sm"
                onClick={() => setImportVisible(true)}
              >
                Import
                 <UploadCloud size={16} /> 
              </button>
              )}
              <button
                className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 cursor-pointer text-sm"
                onClick={handleReload}
              >
                Reload
                <RefreshCcw size={16} />
              </button>
            </div>

          </div>

          <div>
            {filterVisible && switchState === "all" && (
              <div className="w-full rounded-md p-1 mt-1 bg-white px-2 shadow-md">
                <div className="flex gap-2 mb-2">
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
                  <DateRangePicker value={daterange} setValue={setDaterange} />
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
                <div className="flex gap-2 mb-2">
                  {['language', 'state', 'option_type', 'amount_range', 'utc'].map((field) => (
                    <div key={field} className="mb-1">
                      <Select
                        options={dropdownData && dropdownData[field]?.map((item) => ({
                          label: item,
                          value: item,
                        }))}
                        isMulti
                        closeMenuOnSelect={false}
                        components={{ AnimatedMulti: animatedComponents, Option }}
                        styles={customStyles}
                        value={filterSelectedValues[field]}
                        onChange={(selectedOption) => handleChange(selectedOption, field)}
                        placeholder={`Select ${field.replace('_', ' ')}`}
                        className="text-xs"
                      />
                    </div>
                  ))}
                  <button 
                    className="bg-[#0052CC] text-white p-1 items-center h-7 mt-1 rounded-md flex gap-2 cursor-pointer text-xs"
                    onClick={handleSearchClick}  
                  >
                    <Search size={16} />
                    Search
                  </button>
                  <button 
                    className="bg-[#0052CC] text-white p-1 rounded-md flex gap-2 h-7 mt-1 cursor-pointer text-xs"
                    onClick={handleResetFilters}
                  >
                    <SearchX size={16} />
                    Reset
                  </button>
                </div>
              </div>
            )}

            {switchState === "all"  && (
                <div className="border  overflow-y-auto p-1 max-h-screen bg-white shadow-sm rounded-md mt-1">
                  <table {...getTableProps()} className="bg-white select-none w-full p-2">
                    <thead>
                      {headerGroups.map((headerGroup) => (
                        <tr {...headerGroup.getHeaderGroupProps()}>
                          {headerGroup.headers.map((column) => (
                            <th
                              {...column.getHeaderProps(column.getSortByToggleProps())}
                              className="py-3 px-2 border-b-2 border divide-x-2 border-gray-200 bg-gray-100 text-left text-sm font-semibold text-gray-600"
                            >
                              {column.render('Header')}
                              <span>
                                {column.isSorted
                                  ? column.isSortedDesc
                                    ? ' 🔽'
                                    : ' 🔼'
                                  : ''}
                              </span>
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
                          className="text-gray-700 hover:bg-gray-100 p-2"
                          onDoubleClick={() => {
                            window.open(`/assignLeads?ID=${row.original.ID}`, '_blank');
                          }}
                        >
                          {row.cells.map((cell) => (
                            <td
                              {...cell.getCellProps()}
                              className="p-2 cursor-pointer px-2 border divide-x-2 text-black border-gray-200 text-sm"
                            >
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
                                onClick={() => handlePageChange(1)}
                                disabled={pagination?.current_page === 1}
                                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                              >
                                {'<<'}
                              </button>
                              <button
                                onClick={() => handlePageChange(pagination?.current_page - 1)}
                                disabled={pagination?.current_page === 1}
                                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                              >
                                {'<'}
                              </button>
                              <button
                                onClick={() => handlePageChange(pagination?.current_page + 1)}
                                disabled={pagination?.current_page === pagination?.total_pages}
                                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                              >
                                {'>'}
                              </button>
                              <button
                                onClick={() => handlePageChange(pagination?.total_pages)}
                                disabled={pagination?.current_page === pagination?.total_pages}
                                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                              >
                                {'>>'}
                              </button>
                              <span className="text-sm text-gray-700">
                                Page <span className="font-medium">{pagination?.current_page}</span> of{' '}
                                <span className="font-medium">{pagination?.total_pages}</span>
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <select
                                value={pagination?.per_page}
                                onChange={e => handlePageSizeChange(Number(e.target.value))}
                                className="block w-24 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                              >
                                {[10, 20, 30, 40, 50, 100].map(pageSize => (
                                  <option key={pageSize} value={pageSize}>
                                    Show {pageSize}
                                  </option>
                                ))}
                              </select>
                              {/* Your existing column selector */}
                              <select
                                onChange={(e) => {
                                  const selectedValue = e.target.value;
                                  if (selectedValue === "all") {
                                    setShowAllColumns(true);
                                  } else if (selectedValue === "fever") {
                                    setShowAllColumns(false);
                                  }
                                }}
                                className="block w-34 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                              >
                                <option value="fever">Fever</option>
                                <option value="all">All columns</option>
                              </select>
                            </div>
                  </div>
                </div>
            )}

             {switchState === "assign" && (
                <Assignlead switchState={switchState} activeUserData={activeUserData} filterVisible={filterVisible} setSwitchState={setSwitchState} setSelectedRow={setSelectedRow} setUpdateModalOpen={setUpdateModalOpen} />
              )} 

            {switchState === "update" && (
                    <UpdateModal
                    onClose={() => {setSwitchState("all"); fetchData(); } }
                    selectedRow={selectedRow}
                    dropdownData={dropdownData}
                />
            )}
          </div>

        </section>
     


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
          <select
            className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            onChange={(e) => setAssignTo(e.target.value)}
          >
            <option value="">Select User</option>
            {usersData?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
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

      {/* import leads modal  */}
      {importVisible && (
        <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white p-2 rounded-md shadow-md w-[500px]">
              <div className="bg-white flex justify-between pb-1 border-b">
                  <p className="font-semibold text-white bg-[#0052CC] p-1 text-xs rounded">Import Leads</p>
                  <CircleX size={23} onClick={() => setImportVisible(false)} className="cursor-pointer"  />
              </div>

              {/*main div */}
              <div className="w-full flex gap-2 p-2 justify-center flex-col select-none">
              <div className="max-w-md mx-auto p-4">
                   <div className="border-2 border-dashed border-gray-300 p-4 text-center w-full">
                     <p>Drag and drop a CSV file here, or</p>
                     <input 
                       type="file" 
                       accept=".csv" 
                       onChange={handleFileChange} 
                       className="mt-2" 
                     />
                   </div>
                   <div className="justify-center flex mt-4">
                     <button 
                       onClick={ProcessAndInsertCSV}
                       className="font-semibold text-white bg-[#0052CC] p-2 text-xs rounded"
                     >
                       Process
                     </button>
                   </div>
              </div>
                

              </div>


            </div>
         
          </div>
      )}
      

    </>
  );
};

export default MarketingContacts;