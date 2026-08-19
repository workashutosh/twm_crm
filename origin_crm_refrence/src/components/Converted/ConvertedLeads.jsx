import React, { useEffect, useState, useMemo, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX, PackageX, CircleX, UserPen, Combine, X } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import AssignedContacts from "@components/AssignLeads/AssignedContacts.jsx";
import { AppContext } from "@context/AppContext";
import { useSearchParams } from 'react-router-dom';
import UpdateConvertedModal from "@components/Converted/UpdateConvertedModal.jsx";

//main component for contact leads

const ConvertedLeads = () => {         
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
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [UpdateModalOpen, setUpdateModalOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [clientValidationMap, setClientValidationMap] = useState({});
  
  // Dropdown state
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  
  // Modal states
  const [isKycModalOpen, setIsKycModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  
  // Selected user for modals
  const [selectedUserForModals, setSelectedUserForModals] = useState(null);
  
  // KYC Data
  const [kycData, setKycData] = useState(null);
  const [kycLoading, setKycLoading] = useState(false);
  
  // Profile Data
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  
  // Portfolio Data
  const [portfolioData, setPortfolioData] = useState(null);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioStatus, setPortfolioStatus] = useState('active');
  
  // Transaction Data
  const [transactionData, setTransactionData] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionError, setTransactionError] = useState(null);
  const [transactionPagination, setTransactionPagination] = useState({
    current_page: 1,
    limit: 10,
    total_records: 0,
    total_pages: 1,
  });
  const defaultFilterValues = {
    language: [],
    state: [],
    option_type: [],
    amount_range: [],
    utc: [],
    import_names: [],
    start_date: null,
    end_date: null,
    lead_id: null,
    phone: null
  };

  const [filterSelectedValues, setSelectedValues] = useState(defaultFilterValues);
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

  // Helper to normalize dates to YYYY-MM-DD (matches PartialLeads behavior)
  const formatDateToYYYYMMDD = (dateValue) => {
    if (!dateValue) return null;
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleChange = (selectedOption, field) => {
    setSelectedValues({
      ...filterSelectedValues,
      [field]: selectedOption,
    });
  };

  const buildRenderedFilter = (values, range) => {
    const newRenderedFilter = {};
    const mergedValues = {
      ...values,
      start_date: range.startDate,
      end_date: range.endDate
    };

    Object.keys(mergedValues).forEach(key => {
      const val = mergedValues[key];

      if (Array.isArray(val) && val.length > 0) {
        const formattedValues = val.map(item => item.value || item).join("','");
        newRenderedFilter[key] = `('${formattedValues}')`;
      }
      else if ((key === 'start_date' || key === 'end_date') && val) {
        const formattedDate = formatDateToYYYYMMDD(val);
        if (formattedDate) {
          newRenderedFilter[key] = formattedDate;
        }
      } 
      else if ((key === 'phone' || key === 'lead_id') && val) {
        newRenderedFilter[key] = `${val}`;
      }
    });

    return newRenderedFilter;
  };

  const applyFilters = (values, range) => {
    const computedFilter = buildRenderedFilter(values, range);
    setSelectedValues(values);
    setDaterange(range);
    setActiveFilter(computedFilter);
    fetchData(computedFilter);
  };

  const handleChipRemove = (key, value) => {
    if (key === 'start_date' || key === 'end_date') {
      const clearedValues = {
        ...filterSelectedValues,
        start_date: null,
        end_date: null
      };
      applyFilters(clearedValues, { startDate: null, endDate: null });
      return;
    }

    const clearedValues = {
      ...filterSelectedValues,
      [key]: Array.isArray(value) ? [] : null
    };

    applyFilters(clearedValues, daterange);
  };

  const fetchData = async (filterToApply = null) => {
    setLoaderActive(true);
    try {
      const requestData = {
        ...filterToApply,
        page: pagination?.current_page,  
        per_page: pagination?.per_page   
      };
  
      const response = await apiInstance('/converted_clients.php', 'POST', requestData);
      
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

  const validateClient = async ({ phone }) => {
    try {
      const response = await apiInstance('/validateClient.php', 'POST', { number: phone });
      const found = response?.data?.found === true;
      if (found) {
        const id = response?.data?.data?.Id ?? response?.data?.Id ?? null;
        return id || false;
      }
      return false;
    } catch (error) {
      console.error('Error fetching data:', error);
      return false;
    }
  };
  
  // Fetch KYC data
  const fetchKycData = async (clientId) => {
    setKycLoading(true);
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/get_kyc.php?user_id=${clientId}`,
        {
          headers: {
            // Add auth if needed
          },
        }
      );
      const result = await response.json();
      if (result.status === 'success') {
        setKycData(result.data.length > 0 ? result.data[0] : null);
      } else {
        console.error(result.message || 'Failed to fetch KYC data');
        setKycData(null);
      }
    } catch (err) {
      console.error('Error fetching KYC data: ' + err.message);
      setKycData(null);
    } finally {
      setKycLoading(false);
    }
  };

  // Fetch user profile
  const fetchProfileData = async (clientId) => {
    setProfileLoading(true);
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/activeclients.php?user_id=${clientId}`,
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
        console.error(result.message || 'User not found');
      }
    } catch (err) {
      console.error('Error loading profile: ' + err.message);
      setProfileData(null);
    } finally {
      setProfileLoading(false);
    }
  };

  // Fetch portfolio data
  const fetchPortfolioData = async (clientId, status = 'active') => {
    setPortfolioLoading(true);
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/getactivetradelist.php?user_id=${clientId}&status=${status}`,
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
        console.error(result.message || `Failed to load ${status} trades`);
      }
    } catch (err) {
      console.error('Error loading portfolio: ' + err.message);
      setPortfolioData(null);
    } finally {
      setPortfolioLoading(false);
    }
  };

  // Fetch Transaction Data
  const fetchTransactionData = async (clientId, page = 1, limit = 10) => {
    setTransactionLoading(true);
    setTransactionError(null);
    try {
      const response = await fetch(
        `https://tnsadmin.twmresearchalert.com/api/getTransaction.php?user_id=${clientId}&page=${page}&limit=${limit}`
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
    }
  };

  // Modal handlers
  const handleOpenKycModal = async (user, clientId) => {
    setSelectedUserForModals(user);
    setIsKycModalOpen(true);
    await fetchKycData(clientId);
  };

  const handleOpenProfileModal = async (user, clientId) => {
    setSelectedUserForModals(user);
    setIsProfileModalOpen(true);
    await fetchProfileData(clientId);
  };

  const handleOpenPortfolioModal = async (user, clientId) => {
    setSelectedUserForModals(user);
    setIsPortfolioModalOpen(true);
    setPortfolioStatus('active');
    await fetchPortfolioData(clientId, 'active');
  };

  const handleOpenTransactionModal = async (user, clientId) => {
    setSelectedUserForModals(user);
    setIsTransactionModalOpen(true);
    await fetchTransactionData(clientId);
  };

  // Close Modals
  const handleCloseKycModal = () => {
    setIsKycModalOpen(false);
    setSelectedUserForModals(null);
    setKycData(null);
  };

  const handleCloseProfileModal = () => {
    setIsProfileModalOpen(false);
    setSelectedUserForModals(null);
    setProfileData(null);
  };

  const handleClosePortfolioModal = () => {
    setIsPortfolioModalOpen(false);
    setSelectedUserForModals(null);
    setPortfolioData(null);
  };

  const handleCloseTransactionModal = () => {
    setIsTransactionModalOpen(false);
    setTransactionData([]);
    setTransactionError(null);
    setTransactionLoading(false);
    setSelectedUserForModals(null);
  };

  const handleTransactionPageChange = (newPage) => {
    if (
      newPage >= 1 &&
      newPage <= transactionPagination.total_pages &&
      selectedUserForModals
    ) {
      const clientId = clientValidationMap[selectedUserForModals.phone];
      if (clientId) {
        fetchTransactionData(clientId, newPage, transactionPagination.limit);
      }
    }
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

  const toggleDropdown = (id, event) => {
    if (openDropdownId === id) {
      setOpenDropdownId(null);
    } else {
      const rect = event.currentTarget.getBoundingClientRect();
      const dropdownWidth = 192; // w-48 = 12rem = 192px
      const dropdownHeight = 160; // approximate height for 4 items
      
      let top = rect.bottom + window.scrollY + 5;
      let left = rect.right + window.scrollX - dropdownWidth;
      
      // Adjust if dropdown would go off-screen to the left
      if (left < 10) {
        left = rect.left + window.scrollX;
      }
      
      // Adjust if dropdown would go off-screen to the right
      if (left + dropdownWidth > window.innerWidth - 10) {
        left = window.innerWidth - dropdownWidth - 10;
      }
      
      // Adjust if dropdown would go off-screen at the bottom
      if (top + dropdownHeight > window.innerHeight + window.scrollY - 10) {
        top = rect.top + window.scrollY - dropdownHeight - 5;
      }
      
      setDropdownPosition({ top, left });
      setOpenDropdownId(id);
    }
  };
  

  // Close dropdown on outside click and handle window events
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.dropdown-container') && !e.target.closest('[style*="zIndex: 9999"]')) {
        setOpenDropdownId(null);
      }
    };
    
    const handleScroll = () => {
      if (openDropdownId) {
        setOpenDropdownId(null);
      }
    };
    
    const handleResize = () => {
      if (openDropdownId) {
        setOpenDropdownId(null);
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [openDropdownId]);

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

  // Sync date range selections into filterSelectedValues in YYYY-MM-DD format
  useEffect(() => {
    if (daterange?.startDate && daterange?.endDate) {
      const formattedStart = formatDateToYYYYMMDD(daterange.startDate);
      const formattedEnd = formatDateToYYYYMMDD(daterange.endDate);
      if (
        formattedStart &&
        formattedEnd &&
        (filterSelectedValues.start_date !== formattedStart || filterSelectedValues.end_date !== formattedEnd)
      ) {
        setSelectedValues(prev => ({
          ...prev,
          start_date: formattedStart,
          end_date: formattedEnd,
        }));
      }
    } else if (
      !daterange?.startDate &&
      !daterange?.endDate &&
      (filterSelectedValues.start_date || filterSelectedValues.end_date)
    ) {
      setSelectedValues(prev => ({
        ...prev,
        start_date: null,
        end_date: null,
      }));
    }
  }, [daterange, filterSelectedValues.start_date, filterSelectedValues.end_date]);

  useEffect(() => {
    setRenderedFilter(buildRenderedFilter(filterSelectedValues, {
      startDate: daterange.startDate,
      endDate: daterange.endDate
    }));
  }, [filterSelectedValues, daterange]);

  const handleResetFilters = () => {
    applyFilters(defaultFilterValues, { startDate: null, endDate: null });
  };

  const handleSearchClick = () => {
    setActiveFilter(renderedFilter);
    fetchData(renderedFilter);
    setFilterVisible(false);
  };
  
  // validateClient is invoked per-row for current page via the effect above
  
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
      
      { Header: "ID", accessor: "ID" },
      { Header: "Prev-ID", accessor: "prev_id" },
      { Header: "Form ID", accessor: "form_id",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "Name",
        accessor: "name",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "Phone",
        accessor: (row) => {
          const phone = row.phone;
          if (!phone) return '-';
          if (phone && phone.length >= 3) {
            return `${phone.slice(0, -3)}XXX`;
          }
          return phone; 
        },
      },
      {
        Header: "Client ID",
        id: "client_id_status",
        Cell: ({ row }) => {
          const phone = row?.original?.phone;
          if (!phone) return <div className="">Unregistered</div>;
          const lookup = clientValidationMap[phone];
          if (lookup === undefined) return <div className="text-gray-500">Checking...</div>;
          if (lookup === false) return <div className="">Unregistered</div>;
          return <div className="">{lookup}</div>;
        }
      },
      {
        Header: "Email",
        accessor: "email",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "State",
        accessor: "state",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "Language",
        accessor: "language_chosen",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "UTM",
        accessor: "utc",
        Cell: ({ value }) => value ? <div className="">{value}</div> : '-'
      },
      {
        Header: "Submission Date",
        accessor: "Submission_Date",
        Cell: ({ value }) => {
          if (!value) return '-';
          
          const date = new Date(value);
          const day = date.getDate();
          const month = date.toLocaleString('default', { month: 'short' });
          const year = date.getFullYear();
          const hours = date.getHours();
          const minutes = date.getMinutes().toString().padStart(2, '0');
          const ampm = hours >= 12 ? 'PM' : 'AM';
          const formattedHours = hours % 12 || 12;
          
          return (
            <div className="">
              {`${day} ${month} ${year} ${formattedHours}:${minutes} ${ampm}`}
            </div>
          );
        }
      },
      {
        Header: 'Convertion Agent',
        accessor: 'tagged_by',
        Cell: ({ value }) => value ? <div className="bg-green-300 p-1 ">{value}</div> : '-'
      },
      {
        Header: 'Retention Agent',
        accessor: 'retention_agent',
        Cell: ({ value }) => value ? <div className="bg-green-300 p-1 ">{value}</div> : '-'
      },
      {
        Header: 'Conversion Date',
        accessor: 'pc_date',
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
        Header: 'Actions',
        id: 'actions',
        width: 80,
        minWidth: 80,
        maxWidth: 80,
        Cell: ({ row }) => {
          const phone = row?.original?.phone; 
          if (!phone) return <div className="text-gray-400">-</div>;
          
          const clientId = clientValidationMap[phone];
          if (clientId === undefined) return <div className="text-gray-500">Loading...</div>;
          if (clientId === false) return <div className="text-gray-400">-</div>;
          
          return (
            <div className="dropdown-container" style={{ position: 'static' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDropdown(row.original.ID, e);
                }}
                className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-full focus:outline-none"
              >
                <span className="text-lg">⋯</span>
              </button>
            </div>
          );
        }
      },
    ];
  
    // Always include Actions column, even in "fewer columns" view
    if (showAllColumns) {
      return allColumns;
    } else {
      // Get first 15 columns (excluding Actions) + Actions column
      const baseColumns = allColumns.slice(0, 15);
      const actionsColumn = allColumns[allColumns.length - 1]; // Actions is the last column
      return [...baseColumns, actionsColumn];
    }
  }, [checkedLeads, showAllColumns, filteredData, clientValidationMap, openDropdownId, dropdownPosition]);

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
 
  // Validate client for the currently visible page rows
  useEffect(() => {
    const phonesOnPage = Array.from(new Set((page || []).map(r => r.original?.phone).filter(Boolean)));
    const phonesToFetch = phonesOnPage.filter(ph => clientValidationMap[ph] === undefined);
    if (phonesToFetch.length === 0) return;

    phonesToFetch.forEach(async (ph) => {
      const id = await validateClient({ phone: ph });
      setClientValidationMap(prev => {
        if (prev[ph] !== undefined) return prev; 
        return { ...prev, [ph]: id || false };
      });
    });
  }, [page]);
 
  const handleAssignLeads = async () => {
    if (checkedLeads.length > 0 && assignTo) {
      const requestBody = {
        leads: checkedLeads.map(lead => lead.ID).join(','),
        assign_to: assignTo,  
        assigned_by: activeUserData?.user_id?.replace('LNUSR', ''),
        remark: remark
      };

      const response = await apiInstance('/converted_clients.php', 'PATCH', requestBody);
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (userId) {
          const response = await apiInstance(`/getConvertedData.php?id=${userId}`, 'GET');
         // console.log(response)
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
        <div className="p-2 pb-2 rounded-md flex justify-between">
          
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Breadcrumbs */}
            {Object.entries(filterSelectedValues).map(([key, value]) => {
              if (!value || (Array.isArray(value) && value.length === 0)) return null;
              
              let displayValue = '';
              let displayLabel = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
              
              if (Array.isArray(value)) {
                displayValue = value.map(item => item.label || item.value || item).join(', ');
              } else if (key === 'start_date' || key === 'end_date') {
                if (key === 'start_date' && filterSelectedValues.end_date) {
                  displayValue = `${value} to ${filterSelectedValues.end_date}`;
                  displayLabel = 'Date Range';
                } else if (key === 'end_date' && !filterSelectedValues.start_date) {
                  displayValue = value;
                  displayLabel = 'End Date';
                } else if (key === 'start_date' && !filterSelectedValues.end_date) {
                  displayValue = value;
                  displayLabel = 'Start Date';
                } else {
                  return null; 
                }
              } else {
                displayValue = value;
              }
              
              if (!displayValue) return null;
              
              return (
                <div
                  key={key}
                  className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium hover:bg-blue-200 transition-colors"
                >
                  <span className="font-semibold">{displayLabel}:</span>
                  <span className="max-w-[200px] truncate">{displayValue}</span>
                  <button
                    onClick={() => handleChipRemove(key, value)}
                    className="ml-1 text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
            
            {/* Clear All Filters Button */}
            {Object.values(filterSelectedValues).some(value => 
              value && (Array.isArray(value) ? value.length > 0 : true)
            ) && (
              <button
                onClick={handleResetFilters}
                className="flex items-center gap-1 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs font-medium hover:bg-gray-200 transition-colors"
              >
                <FilterX size={12} />
                Clear All
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
        

            {checkedLeads && checkedLeads?.length > 0 && (
              <button
                className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
                onClick={() => setIsModalOpen(true)} 
              >
                 Reaasign retention
                <Combine size={18} />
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
          <div className={`fixed top-0 right-0 h-full w-[600px] bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${filterVisible && switchState === "all" ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex justify-between items-center p-3 border-b">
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
    {['language', 'state',  'import_names', 'utc', 'sales_users' , 'retention_user'].map((field) => (     
    <div key={field} className="mb-1">      
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {field.replace('_', ' ').charAt(0).toUpperCase() + field.replace('_', ' ').slice(1)}
      </label>
      <Select
        options={
          dropdownData && dropdownData[field]?.length > 0
            ? [...new Set(dropdownData[field].map(item => JSON.stringify(item)))].map(item => JSON.parse(item)).map((item) => {
                if (field === 'sales_users' || field === 'retention_user') {
                  return {
                    label: item.name,
                    value: item.id,
                  };
                }
                return {
                  label: item,
                  value: item,
                };
              })
            : []
        }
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
            <div className="border bg-white shadow-sm rounded-md mt-1 overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 144px)' }}>
              <div className="overflow-y-auto overflow-x-auto flex-1">
                <table {...getTableProps()} className="bg-white select-none w-full text-center">
                  <thead className="sticky top-0 z-10">
                    {headerGroups.map((headerGroup) => (
                      <tr {...headerGroup.getHeaderGroupProps()}>
                        {headerGroup.headers.map((column) => {
                          const isActionsColumn = column.id === 'actions';
                          return (
                            <th
                              {...column.getHeaderProps(column.getSortByToggleProps())}
                              className="py-3 px-2 border-b-2 border divide-x-2 text-center border-gray-200 bg-gray-100 text-sm font-semibold text-gray-600"
                              style={isActionsColumn ? { width: '80px', minWidth: '80px', maxWidth: '80px' } : {}}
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
                          );
                        })}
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
                            window.open(`/convertedLeads?ID=${row.original.ID}`, '_blank');
                          }}
                        >
                          {row.cells.map((cell) => {
                            const isActionsColumn = cell.column.id === 'actions';
                            return (
                              <td
                                {...cell.getCellProps()}
                                className="p-2 cursor-pointer px-2 border divide-x-2 text-black border-gray-200 text-sm"
                                style={isActionsColumn ? { width: '80px', minWidth: '80px', maxWidth: '80px' } : {}}
                              >
                                {cell.render('Cell')}
                              </td>
                            );
                          })}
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

          {/* Dropdown Menu - Positioned outside table to prevent clipping */}
          {openDropdownId && (
            <div
              className="fixed bg-white border border-gray-300 rounded shadow-lg w-48 py-1 text-sm text-gray-700"
              style={{
                zIndex: 9999,
                top: `${dropdownPosition.top}px`,
                left: `${dropdownPosition.left}px`
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <ul>
                <li>
                  <button
                    onClick={() => {
                      const user = filteredData.find(item => item.ID === openDropdownId);
                      const clientId = clientValidationMap[user?.phone];
                      if (user && clientId) {
                        handleOpenProfileModal(user, clientId);
                        setOpenDropdownId(null);
                      }
                    }}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                  >
                    View Profile
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      const user = filteredData.find(item => item.ID === openDropdownId);
                      const clientId = clientValidationMap[user?.phone];
                      if (user && clientId) {
                        handleOpenPortfolioModal(user, clientId);
                        setOpenDropdownId(null);
                      }
                    }}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                  >
                    Portfolio
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      const user = filteredData.find(item => item.ID === openDropdownId);
                      const clientId = clientValidationMap[user?.phone];
                      if (user && clientId) {
                        handleOpenTransactionModal(user, clientId);
                        setOpenDropdownId(null);
                      }
                    }}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                  >
                    View Transactions
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      const user = filteredData.find(item => item.ID === openDropdownId);
                      const clientId = clientValidationMap[user?.phone];
                      if (user && clientId) {
                        handleOpenKycModal(user, clientId);
                        setOpenDropdownId(null);
                      }
                    }}
                    className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                  >
                    KYC Information
                  </button>
                </li>
              </ul>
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
            <UpdateConvertedModal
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
                Assign Retention
              </button>
            </div>
          </div>
        </div>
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
                    const clientId = clientValidationMap[selectedUserForModals?.phone];
                    if (clientId) {
                      await fetchPortfolioData(clientId, tab);
                    }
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
                      <p className="text-2xl font-bold text-blue-900">{portfolioData.summary?.total_trades || 0}</p>
                    </div>
                    <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                      <p className="font-medium text-green-800">Profitable</p>
                      <p className="text-2xl font-bold text-green-900">{portfolioData.summary?.profitable_trades || 0}</p>
                    </div>
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="font-medium text-red-800">Loss Trades</p>
                      <p className="text-2xl font-bold text-red-900">{portfolioData.summary?.loss_trades || 0}</p>
                    </div>
                    {portfolioStatus === 'active' && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="font-medium text-gray-800">Margin Used</p>
                        <p className="text-xl font-bold text-gray-900">
                          ₹{Number(portfolioData.summary?.total_margin_used || 0).toLocaleString()}
                        </p>
                      </div>
                    )}
                    {portfolioStatus === 'closed' && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="font-medium text-gray-800">Total P&L</p>
                        <p className="text-xl font-bold text-gray-900">
                          ₹{Number(portfolioData.summary?.total_pl || 0).toLocaleString()}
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
                      {portfolioData.data && portfolioData.data.length > 0 ? (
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
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.BuyRate || 0).toLocaleString()}</td>
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.Cmp || 0).toLocaleString()}</td>
                                <td
                                  className={`py-2 px-2 border-b border-r font-semibold ${
                                    trade.is_profitable ? 'text-green-600' : 'text-red-600'
                                  }`}
                                >
                                  {trade.profit_loss_percentage}%
                                </td>
                                <td className="py-2 px-2 border-b border-r">₹{Number(trade.Brokerage || 0).toLocaleString()}</td>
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
                {portfolioData.request_info && (
                  <div className="text-xs text-gray-500 mt-2">
                    User ID: {portfolioData.request_info?.user_id} |{' '}
                    {portfolioData.request_info?.timestamp && new Date(portfolioData.request_info.timestamp).toLocaleString()} |{' '}
                    Status: <strong>{portfolioData.request_info?.status}</strong>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center text-gray-600 py-6">No data available.</div>
            )}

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

    </>
  );
};

export default ConvertedLeads;    