import React, { useEffect, useState, useMemo, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX, PackageX, CircleX, UserPen, UploadCloud, X } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import { AppContext } from "@context/AppContext";
import * as XLSX from 'xlsx';
import UpdateModal from './UpdateModal';
import { useSearchParams } from 'react-router-dom';

const MarketingContacts = () => {
  const { activeUserData } = useContext(AppContext);
  const [switchState, setSwitchState] = useState("all"); // "all", "assigned", "not_assigned", "assign", "update"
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
    import_names: [],
    start_date: null,
    end_date: null,
    lead_id: null,
    phone: null,
    name: null,
    email: null,
    users: []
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

  // Helper function to format date to YYYY-MM-DD string
  const formatDateToYYYYMMDD = (dateValue) => {
    if (!dateValue) return null;
    
    // If it's already a string in YYYY-MM-DD format, return as is
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }
    
    // If it's a Date object or ISO string, convert to YYYY-MM-DD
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

  const fetchData = async (filterToApply = null) => {
    setLoaderActive(true);
    try {
      const requestData = {
        ...filterToApply,
        page: pagination?.current_page,
        per_page: pagination?.per_page
      };

      // Add assigned_status filter based on switchState
      if (switchState === "assigned") {
        requestData.assigned_status = "assigned";
      } else if (switchState === "not_assigned") {
        requestData.assigned_status = "not_assigned";
      }
      // For "all" state, don't add assigned_status filter

      const response = await apiInstance('/marketingContacts.php', 'POST', requestData);

      const entries = response?.data?.entries || response?.data?.data || [];
      if (response?.data?.pagination) {
        setTotalData(entries);
        setFilteredData(entries);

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
      const data = response.data || {};
      setDropdownData({
        ...data,
        users: data.users || data.active_users || [
          ...(data.sales_users || []),
          ...(data.retention_user || []),
          ...(data.sales_and_retention_users || []),
        ],
      });
      setUsersData({
        sales_users: data.sales_users || [],
        retention_users: data.retention_user || [],
        sales_and_retention_users: data.sales_and_retention_users || []
      });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
    // Initial data fetch
    fetchData();
  }, []);

  // Fetch data when switchState or pagination changes
  useEffect(() => {
    // Reset to page 1 when switching between tabs
    if (switchState === "all" || switchState === "assigned" || switchState === "not_assigned") {
      setPagination(prev => ({
        ...prev,
        current_page: 1
      }));
    }
  }, [switchState]);

  // Separate effect to fetch data when pagination or switchState changes
  useEffect(() => {
    if (switchState === "all" || switchState === "assigned" || switchState === "not_assigned") {
      fetchData(activeFilter);
    }
  }, [pagination.current_page, pagination.per_page, switchState, activeFilter]);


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
      // Format dates to YYYY-MM-DD before storing
      const formattedStartDate = formatDateToYYYYMMDD(daterange.startDate);
      const formattedEndDate = formatDateToYYYYMMDD(daterange.endDate);
      
      if (formattedStartDate && formattedEndDate) {
        // Only update if the dates are different from what's already stored
        if (filterSelectedValues.start_date !== formattedStartDate || filterSelectedValues.end_date !== formattedEndDate) {
          setSelectedValues(prev => ({
            ...prev,
            start_date: formattedStartDate,
            end_date: formattedEndDate,
          }));
        }
      }
    } else if (!daterange.startDate && !daterange.endDate && (filterSelectedValues.start_date || filterSelectedValues.end_date)) {
      // If daterange is cleared, also clear the filterSelectedValues dates
      setSelectedValues(prev => ({
        ...prev,
        start_date: null,
        end_date: null,
      }));
    }

    Object.keys(filterSelectedValues).forEach(key => {
      const values = filterSelectedValues[key];

      if (Array.isArray(values) && values.length > 0) {
        if (key === 'status_type' || key === 'users') {
          const formattedValues = values.map(item => item.value || item).join(',');
          newRenderedFilter[key] = `(${formattedValues})`;
        } else {
          const formattedValues = values.map(item => item.value || item).join("','");
          newRenderedFilter[key] = `('${formattedValues}')`;
        }
      }
      else if (key === 'start_date' && values) {
        // Ensure date is in YYYY-MM-DD format
        const formattedDate = formatDateToYYYYMMDD(values);
        if (formattedDate) {
          newRenderedFilter[key] = formattedDate;
        }
      }
      else if (key === 'end_date' && values) {
        // Ensure date is in YYYY-MM-DD format
        const formattedDate = formatDateToYYYYMMDD(values);
        if (formattedDate) {
          newRenderedFilter[key] = formattedDate;
        }
      }
      else if (key === 'phone' && values) {
        newRenderedFilter[key] = `${values}`;
      }
      else if (key === 'name' && values) {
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
      import_names: [],
      start_date: null,
      end_date: null,
      lead_id: null,
      phone: null,
      name: null,
      email: null,
      users: []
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
    setFilterVisible(false);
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
              aria-label="Select all leads on this page"
              className="cursor-pointer"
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
            aria-label={`Select lead ${row.original.ID}`}
            className="cursor-pointer"
          />
        ),
      },

      {
        Header: "ID",
        accessor: "ID"
      },
      {
        Header: "Form ID",
        accessor: "form_id",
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
        Header: "Country",
        accessor: "country",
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
        Header: 'Assigned To',
        accessor: 'assigned_to',
        Cell: ({ value }) => value ? <div className="bg-green-300 p-1 ">{value}</div> : '-'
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
      {
        Header: "Actions",
        id: "actions",
        Cell: ({ row }) => {
          return (
            <div className="flex items-center justify-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // Clean phone number: remove all non-digit characters
                  const cleanPhone = row.original.phone?.replace(/\D/g, "");
                  // Remove country code if already present, then add 91
                  const phoneNumber = cleanPhone?.startsWith("91")
                    ? cleanPhone
                    : `91${cleanPhone}`;
                  window.open(`https://wa.me/${phoneNumber}`, "_blank");
                }}
                className="p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
                title="Open WhatsApp"
                aria-label={`Open WhatsApp for lead ${row.original.ID}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
              </button>
              {/* <button
                onClick={async (e) => {
                  e.stopPropagation();
                  const leadId = row.original.ID;
                  
                  if (!leadId) {
                    alert("Lead ID not available");
                    return;
                  }
                  
                  // Extract agent_id from user_id (remove LNUSR prefix if present)
                  let agent_id = activeUserData?.user_id;
                  if (agent_id) {
                    agent_id = agent_id.replace("LNUSR", "");
                    // Convert to integer
                    agent_id = parseInt(agent_id, 10);
                  }
                  
                  if (!agent_id || isNaN(agent_id)) {
                    alert("Unable to identify user. Please refresh the page and try again.");
                    return;
                  }
                  
                  try {
                    // Get auth token from localStorage
                    const localStorageData = getLocalStorage();
                    const authToken = localStorageData?.access_token;
                    
                    if (!authToken) {
                      alert("Authentication token not found. Please log in again.");
                      return;
                    }
                    
                    // Call backend endpoint to open chat using lead_id
                    const response = await fetch("https://wapi.twmresearchalert.com/backendphp/api/openChat.php", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "Authorization": authToken
                      },
                      credentials: "include",
                      body: JSON.stringify({
                        lead_id: leadId,
                        agent_id: agent_id
                      })
                    });
                    
                    // Check if response is ok
                    if (!response.ok) {
                      const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}: ${response.statusText}` }));
                      throw new Error(errorData?.error || `HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    const data = await response.json();
                    
                    if (data?.ok && data?.id) {
                      // Open WhatsApp page with contact ID in new window
                      const whatsappUrl = `${window.location.origin}/whatsapp?contact_id=${data.id}`;
                      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                    } else {
                      console.error("Error opening chat:", data?.error);
                      alert(data?.error || "Failed to open chat");
                    }
                  } catch (error) {
                    console.error("Error opening WhatsApp chat:", error);
                    alert(error.message || "Failed to open WhatsApp chat. Please try again.");
                  }
                }}
                className="p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
                title="Open WhatsApp Chat"
                aria-label={`Open WhatsApp chat for lead ${row.original.ID}`}
              >
                <MessageCircle size={18} />
              </button> */}
            </div>
          );
        }
      },
    ];

    // Always include Actions column, even in "fewer columns" view
    if (showAllColumns) {
      return allColumns;
    } else {
      // Get first 14 columns (excluding Actions) + Actions column
      const baseColumns = allColumns.slice(0, 14);
      const actionsColumn = allColumns[allColumns.length - 1]; // Actions is the last column
      return [...baseColumns, actionsColumn];
    }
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

  // This effect is now handled above with switchState included

  const handleAssignLeads = async () => {
    if (checkedLeads.length > 0 && assignTo) {
      const requestBody = {
        leads: checkedLeads.map(lead => lead.ID).join(','),
        assign_to: assignTo,
        assigned_by: activeUserData?.user_id?.replace('LNUSR', ''),
        remark: remark
      };

      try {
        const response = await apiInstance('/assign_lead.php', 'PATCH', requestBody);
        if (response.status === 200) {
          setCheckedLeads([]);
          setRemark(null);
          setAssignTo(null);
          setIsModalOpen(false);
          fetchData(activeFilter);
          alert('Leads assigned successfully');
        } else {
          alert('Failed to assign leads. Please try again.');
        }
      } catch (error) {
        console.error('Error assigning leads:', error);
        alert(error?.response?.data?.messages?.[0] || 'Failed to assign leads');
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
        deleted_by: activeUserData?.user_id?.replace('LNUSR', '')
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
        <div className="p-2 pb-2 rounded-md flex justify-between">
          <div className="flex text-xs gap-2 bg-gray-200 p-1 rounded pl-1">
            <span
              className={`${switchState === "all" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
              onClick={() => setSwitchState("all")}
            >
              All Contacts
            </span>
            <span
              className={`${switchState === "assigned" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
              onClick={() => setSwitchState("assigned")}
            >
              Assigned Leads
            </span>
            <span
              className={`${switchState === "not_assigned" ? "bg-[#0052CC] text-white" : ""} p-1 text-sm rounded-md cursor-pointer`}
              onClick={() => setSwitchState("not_assigned")}
            >
              Not Assigned Leads
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Breadcrumbs */}
            {Object.entries(filterSelectedValues).map(([key, value]) => {
              if (!value || (Array.isArray(value) && value.length === 0)) return null;

              let displayValue = '';
              let displayLabel = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

              if (Array.isArray(value)) {
                // Special handling for users field to show user names
                if (key === 'users') {
                  displayValue = value.map(item => item.label || item.name || item.value || item).join(', ');
                } else {
                  displayValue = value.map(item => item.label || item.value || item).join(', ');
                }
              } else if (key === 'start_date' || key === 'end_date') {
                // Only show date chip if the value actually exists
                if (!value) return null;
                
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
                  return null; // Skip if it's end_date and start_date is also set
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
                    onClick={() => {
                      if (key === 'start_date' || key === 'end_date') {
                        // Clear both date fields immediately
                        const clearedValues = {
                          ...filterSelectedValues,
                          start_date: null,
                          end_date: null
                        };
                        setSelectedValues(clearedValues);
                        setDaterange({
                          startDate: null,
                          endDate: null
                        });
                        // Update activeFilter to remove date filters and refetch
                        const updatedFilter = { ...activeFilter };
                        delete updatedFilter.start_date;
                        delete updatedFilter.end_date;
                        const newFilter = Object.keys(updatedFilter).length > 0 ? updatedFilter : null;
                        setActiveFilter(newFilter);
                        fetchData(newFilter);
                      } else {
                        // Clear specific field immediately
                        const clearedValues = {
                          ...filterSelectedValues,
                          [key]: Array.isArray(value) ? [] : null
                        };
                        setSelectedValues(clearedValues);
                        // Update activeFilter to remove this filter and refetch
                        const updatedFilter = { ...activeFilter };
                        delete updatedFilter[key];
                        const newFilter = Object.keys(updatedFilter).length > 0 ? updatedFilter : null;
                        setActiveFilter(newFilter);
                        fetchData(newFilter);
                      }
                    }}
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

        {filterVisible && (switchState === "all" || switchState === "assigned" || switchState === "not_assigned") && (
          <div className={`fixed top-0 right-0 h-full w-[600px] bg-white shadow-lg transform transition-transform duration-300 ease-in-out z-50 ${filterVisible && (switchState === "all" || switchState === "assigned" || switchState === "not_assigned") ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex justify-between items-center p-3 border-b">
              <h2 className="text-lg font-medium text-gray-800">Filter Marketing Contacts</h2>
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
                    placeholder="Name"
                    className="border rounded p-2 text-sm w-full"
                    value={filterSelectedValues.name || ''}
                    onChange={(e) => handleChange(e.target.value, 'name')}
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    className="border rounded p-2 text-sm w-full"
                    value={filterSelectedValues.phone || ''}
                    onChange={(e) => handleChange(e.target.value, 'phone')}
                  />
                  <input
                    type="text"
                    placeholder="Email"
                    className="border rounded p-2 text-sm w-full"
                    value={filterSelectedValues.email || ''}
                    onChange={(e) => handleChange(e.target.value, 'email')}
                  />
                </div>

                <div className="space-y-3">
                  {['language', 'state', 'option_type', 'import_names', 'amount_range', 'utc', 'status_type', 'users'].map((field) => (
                    <div key={field} className="mb-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {field.replace('_', ' ').charAt(0).toUpperCase() + field.replace('_', ' ').slice(1)}
                      </label>
                      <Select
                        options={
                          dropdownData && dropdownData[field]?.length > 0
                            ? [...new Set(dropdownData[field].map(item => JSON.stringify(item)))].map(item => JSON.parse(item)).map((item) => {
                              if (field === 'status_type' || field === 'users') {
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

        {filterVisible && (switchState === "all" || switchState === "assigned" || switchState === "not_assigned") && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setFilterVisible(false)}
          />
        )}

        <div>
          {(switchState === "all" || switchState === "assigned" || switchState === "not_assigned") && (
            <div className="border bg-white shadow-sm rounded-md mt-1 overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 144px)' }}>
              <div className="overflow-y-auto overflow-x-auto flex-1">
                <table {...getTableProps()} className="bg-white select-none w-full text-center">
                  <thead className="sticky top-0 z-10">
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
                            window.open(`/marketingContacts?ID=${row.original.ID}`, '_blank');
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
                    <button
                      className={`px-3 py-1 text-sm font-medium rounded ${selectedUserType === "sales_and_retention" ? "bg-[#0052CC] text-white" : "bg-gray-200 text-gray-700"}`}
                      onClick={() => setSelectedUserType("sales_and_retention")}
                    >
                      Sales & Retention
                    </button>
                  </div>
                  <Select
                    className="basic-single"
                    classNamePrefix="select"
                    isClearable={true}
                    isSearchable={true}
                    name="assignTo"
                    options={usersData[
                      selectedUserType === "sales"
                        ? "sales_users"
                        : selectedUserType === "retention"
                          ? "retention_users"
                          : "sales_and_retention_users"
                    ].map(user => ({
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

export default MarketingContacts;    