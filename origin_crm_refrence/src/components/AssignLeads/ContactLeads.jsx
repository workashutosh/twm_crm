import React, { useEffect, useState, useMemo, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX, PackageX, CircleX, UserPen, UploadCloud } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import AssignedContacts from "@components/AssignLeads/AssignedContacts.jsx";
import { AppContext } from "@context/AppContext";
import * as XLSX from 'xlsx';
import UpdateModal from './UpdateModal';
import { useSearchParams } from 'react-router-dom';

//main component for contact leads

const ContactLeads = () => {         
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
  const [checkedLeads, setCheckedLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [usersData, setUsersData] = useState({ sales_users: [], retention_users: [] });
  const [selectedUserType, setSelectedUserType] = useState("sales"); // New state for user type
  const [remark, setRemark] = useState(null);
  const [assignTo, setAssignTo] = useState(null);
  const [currentPage, setCurrentPage] = useState([]);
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
    lead_id: null,
    phone: null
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
      const requestData = {
        ...filterToApply,
        page: pagination?.current_page,  
        per_page: pagination?.per_page   
      };
  
      const response = await apiInstance('/contact_data.php', 'POST', requestData);
      
      if (response?.data?.entries && response?.data?.pagination) {
        setTotalData(response.data.entries);
        setFilteredData(response.data.entries);
        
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
      else if (key === 'phone' && values) {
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
      import_name: [],
      start_date: null,
      end_date: null,
      lead_id: null,
      phone: null
    });
    setDaterange({
      startDate: null,
      endDate: null
    });
    setActiveFilter(null);
    fetchData(null);  
  };

  const handleSearchClick = () => {
    setActiveFilter(renderedFilter);
    fetchData(renderedFilter);
  };
  
  const columns = useMemo(() => {
    const allColumns = [
      {
        Header: () => {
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
        Header: "Status",
        accessor: "lead_type",
        Cell: ({ value }) => (
          <div className="text-center">
            {value === "1" || value === "disposed" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-700">Disposed</span> :
              value === "assigned_fresh" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-200 text-blue-700">Assigned Fresh</span> :
              value === "super_fresh_not_assigned" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-200 text-green-700">Fresh</span> :
              value === "reassigned" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-200 text-purple-700">Reassigned</span> :
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-700">Unknown</span>}
          </div>
        )
      },
      { Header: "ID", accessor: "ID" },
      { Header: "Form ID", accessor: "form_id",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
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
      },
      {
        Header: 'Assigned To',
        accessor: 'assigned_to',
        Cell: ({ value }) => value ? <div className="bg-green-300 p-1 ">{value}</div> : 'Not Assigned'
      },
      {
        Header: 'Assigned at',
        accessor: 'assigned_at',
        Cell: ({ value }) => {
          if (!value) return 'Not Assigned';
          
          const date = new Date(value);
          const day = date.getDate();
          const month = date.toLocaleString('default', { month: 'short' });
          const year = date.getFullYear();
          const hours = date.getHours();
          const minutes = date.getMinutes().toString().padStart(2, '0');
          const ampm = hours >= 12 ? 'PM' : 'AM';
          const formattedHours = hours % 12 || 12;
          
          return (
            <div className="bg-green-300 p-1 ">
              {`${day} ${month} ${year} ${formattedHours}:${minutes} ${ampm}`}
            </div>
          );
        }
      },
      {
        Header: 'Assigned By',
        accessor: 'assigned_by',
        Cell: ({ value }) => value ? <div className="bg-green-300 p-1 ">{value}</div> : 'None'
      },
      {
        Header: 'Disposition',
        accessor: 'status_name',
        Cell: ({ row, value }) => {
          if (row.original.lead_type === 'reassigned') {
            return 'None';
          }
          return value ? <div className="bg-green-300 p-1 ">{value}</div> : 'None';
        }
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
  
  useEffect(() => {
    fetchData(activeFilter);
  }, [pagination.current_page, pagination.per_page, activeFilter]);
 
  const handleAssignLeads = async () => {
    if (checkedLeads.length > 0 && assignTo) {
      const requestBody = {
        leads: checkedLeads.map(lead => lead.ID).join(','),
        assign_to: assignTo,  
        assigned_by: activeUserData?.user_id?.replace('LNUSR', ''),
        remark: remark
      };

      const response = await apiInstance('/assign_lead.php', 'PATCH', requestBody);
      if (response.status === 200) {
        setCheckedLeads([]);
        setRemark(null);
        setAssignTo(null);
        setIsModalOpen(false);
        fetchData();
      }
    }   
  }

  const handleDeleteLeads = async () => {
    if (checkedLeads.length > 0) {
      if (!window.confirm("Are you sure you want to delete the selected leads?")) {
        return;
      }

      const requestBody = {
        leads: checkedLeads.map(lead => lead.ID).join(','),
        deleted_by: activeUserData?.user_id.split('')[5]
      };

      try {
        const response = await apiInstance('/assign_lead.php', 'DELETE', requestBody);
        if (response.status === 200) {
          fetchData(activeFilter);
          alert('Leads Deleted Successfully');
          setCheckedLeads([]);
        }
      } catch (error) {
        console.error('Error deleting leads:', error);
      }
    }   
  }

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
  };

  const sendJsonData = async (jsonData) => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/import_csv.php', 'POST', jsonData);
      if (response?.status === 200) {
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
    const excelEpoch = new Date(1900, 0, 1);
    const jsDate = new Date(excelEpoch.getTime() + (excelDate - (excelDate > 59 ? 1 : 0)) * 24 * 60 * 60 * 1000);
    return jsDate.toISOString().split('T')[0];
  };

  const ProcessAndInsertCSV = () => {
    if (!file) {
      alert('Please select a file first');
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const binaryStr = e.target.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          cellDates: true,
          dateNF: 'yyyy-mm-dd'
        });

        const processedJsonData = jsonData.map(row => {
          const processedRow = {};
          Object.keys(row).forEach(key => {
            if (typeof row[key] === 'number' && 
                row[key] > 40000 && 
                key.toLowerCase().includes('date')) {
              processedRow[key] = convertExcelDate(row[key]);
            } else {
              processedRow[key] = row[key];
            }
          });
          return processedRow;
        });
        
        sendJsonData(processedJsonData);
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
        <div className="p-2 border-b rounded-md flex justify-between">
          <div className="flex text-xs gap-2 bg-gray-200 p-1 rounded pl-1">
            <span
              className={`${switchState === "all" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
              onClick={() => setSwitchState("all")}
            >
              All Contacts
            </span>
            <span
              className={`${switchState === "assign" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
              onClick={() => setSwitchState("assign")}
            >
              Assigned Contacts
            </span>
          </div> 

          <div className="flex items-center gap-2">
            {checkedLeads && checkedLeads?.length > 0 && (
              <button
                className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
                onClick={() => setIsModalOpen(true)} 
              >
                Assign Leads
                <UserPen size={18} />
              </button>
            )}

            {checkedLeads && activeUserData?.user_position == "1" && checkedLeads?.length > 0 && (
              <button
                className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
                onClick={handleDeleteLeads} 
              >
                Delete
                <PackageX size={18} />
              </button>
            )}

            <button 
              className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
              onClick={() => setFilterVisible(!filterVisible)}
            >
              Filter
              {filterVisible ? <FilterX size={16} /> : <Filter size={16} />}
            </button>

            {activeUserData?.user_position === "1" && (
              <button 
                className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
                onClick={() => setImportVisible(true)}
              >
                Import
                <UploadCloud size={16} /> 
              </button>
            )}

            <button
              className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
              onClick={handleReload}
            >
              Reload
              <RefreshCcw size={16} />
            </button>
          </div>
        </div>

        {filterVisible && switchState === "all" && (
          <div className={`fixed top-0 right-0 h-full w-96 bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${filterVisible && switchState === "all" ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-medium text-gray-800">Filter Contacts</h2>
              <button 
                onClick={() => setFilterVisible(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <CircleX size={20} />
              </button>
            </div>
            
            <div className="p-4 space-y-4 overflow-y-auto h-[calc(100vh-64px)]">
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    placeholder="Lead ID"
                    className="border rounded p-2 text-sm w-full"
                    value={filterSelectedValues.lead_id || ''}
                    onChange={(e) => handleChange(e.target.value, 'lead_id')}
                  />
                  <DateRangePicker value={daterange} setValue={setDaterange} />
                  <input
                    type="text" 
                    placeholder="Phone"
                    className="border rounded p-2 text-sm w-full"
                    value={filterSelectedValues.phone || ''}
                    onChange={(e) => handleChange(e.target.value, 'phone')}
                  />
                </div>

                <div className="space-y-3">
                  {['language', 'state', 'option_type', 'import_names', 'amount_range', 'utc'].map((field) => (
                    <div key={field} className="mb-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {field.replace('_', ' ').charAt(0).toUpperCase() + field.replace('_', ' ').slice(1)}
                      </label>
                      <Select
                        options={dropdownData && dropdownData[field]?.map((item) => ({
                          label: item,
                          value: item,
                        }))}
                        isMulti
                        closeMenuOnSelect={false}
                        components={{ AnimatedMulti: animatedComponents, Option }}
                        styles={{
                          ...customStyles,
                          control: (base) => ({
                            ...base,
                            width: '100%',
                            minHeight: '36px',
                          }),
                        }}
                        value={filterSelectedValues[field]}
                        onChange={(selectedOption) => handleChange(selectedOption, field)}
                        placeholder={`Select ${field.replace('_', ' ')}`}
                        className="text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <button 
                  className="flex-1 bg-[#0052CC] text-white p-2 rounded-md flex items-center justify-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6]"
                  onClick={handleSearchClick}  
                >
                  <Search size={16} />
                  Search
                </button>
                <button 
                  className="flex-1 bg-gray-500 text-white p-2 rounded-md flex items-center justify-center gap-2 cursor-pointer text-sm hover:bg-gray-600"
                  onClick={handleResetFilters}
                >
                  <SearchX size={16} />
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {filterVisible && switchState === "all" && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setFilterVisible(false)}
          />
        )}

        <div>
          {switchState === "all" && (
            <div className="border overflow-y-auto p-1 max-h-screen bg-white shadow-sm rounded-md mt-1">
              <table {...getTableProps()} className="bg-white select-none w-full p-2 text-center">
                <thead>
                  {headerGroups.map((headerGroup) => (
                    <tr {...headerGroup.getHeaderGroupProps()}>
                      {headerGroup.headers.map((column) => (
                        <th
                          {...column.getHeaderProps(column.getSortByToggleProps())}
                          className="py-3 px-2 border-b-2 border divide-x-2 text-center border-gray-200 bg-gray-100 text-sm font-semibold text-gray-600"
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
                          window.open(`/Contacts?ID=${row.original.ID}`, '_blank');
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
            <AssignedContacts 
              switchState={switchState} 
              activeUserData={activeUserData} 
              filterVisible={filterVisible} 
              setSwitchState={setSwitchState} 
              setSelectedRow={setSelectedRow} 
              setUpdateModalOpen={setUpdateModalOpen} 
            />
          )} 

          {switchState === "update" && (
            <UpdateModal
              onClose={() => { setSwitchState("all"); fetchData(); }}
              selectedRow={selectedRow}
              dropdownData={dropdownData}
            />
          )}
        </div>
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-md shadow-lg w-[600px]">
            <div className="flex justify-between items-center p-3 border-b">
              <h2 className="font-medium text-gray-800">Assign Leads</h2>
              <CircleX size={18} onClick={() => setIsModalOpen(false)} className="cursor-pointer text-gray-500 hover:text-gray-700" />
            </div>

            <div className="p-3 space-y-3">
              <div className="border border-gray-200 rounded-md">
                <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">Selected Leads</p>
                <div className="p-2 flex flex-wrap gap-1.5">
                  {checkedLeads.slice(0, 7).map((lead, index) => (
                    <span key={index} className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-700">
                      ID: {lead.ID}
                    </span>
                  ))}
                  {checkedLeads.length > 7 && (
                    <>
                      <span className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-500">...</span>
                      <span className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-700">
                        ID: {checkedLeads[checkedLeads.length - 1].ID}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="border border-gray-200 rounded-md">
                <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">Assign To</p>
                <div className="p-2">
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

              <div className="border border-gray-200 rounded-md">
                <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">
                  Add Remark <span className="text-gray-500 font-normal">(optional)</span>
                </p>
                <div className="p-2">
                  <textarea 
                    className="w-full p-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    rows="3"
                    onChange={(e) => setRemark(e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 p-3 border-t bg-gray-50">
              <button
                onClick={handleAssignLeads}
                className="px-3 py-1.5 text-sm font-medium text-white bg-[#0052CC] rounded hover:bg-[#0043a6]"
              >
                Assign Leads
              </button>
            </div>
          </div>
        </div>
      )}

      {importVisible && (
        <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-md shadow-lg w-[400px]">
            <div className="flex justify-between items-center p-3 border-b">
              <h2 className="font-medium text-gray-800">Import Leads</h2>
              <CircleX size={18} onClick={() => setImportVisible(false)} className="cursor-pointer text-gray-500 hover:text-gray-700" />
            </div>

            <div className="p-3">
              <div className="border-2 border-dashed border-gray-200 rounded-md p-4 text-center">
                <UploadCloud size={24} className="mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-600 mb-2">Drag and drop a CSV file here, or</p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="text-sm"
                />
                {file && (
                  <p className="text-sm text-gray-600 mt-2">
                    Selected: <span className="font-medium">{file.name}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 p-3 border-t bg-gray-50">
              <button
                onClick={ProcessAndInsertCSV}
                className="px-3 py-1.5 text-sm font-medium text-white bg-[#0052CC] rounded hover:bg-[#0043a6]"
              >
                Process
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ContactLeads;