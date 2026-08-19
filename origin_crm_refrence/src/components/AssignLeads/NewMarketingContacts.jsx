import React, { useEffect, useState, useMemo, useContext, useRef } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy, useBlockLayout, useSticky } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Filter, FilterX, Search, SearchX, PackageX, CircleX, UserPen, UploadCloud, ChevronLeft, ChevronRight } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import Assignlead from "@components/AssignLeads/Assignlead.jsx";
import { AppContext } from "@context/AppContext";
import * as XLSX from 'xlsx';
import UpdateModal from './UpdateModal';
import { useSearchParams } from 'react-router-dom';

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
  const [checkedLeads, setCheckedLeads] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [usersData, setUsersData] = useState({ sales_users: [], retention_users: [] });
  const [selectedUserType, setSelectedUserType] = useState("sales"); 
  const [remark, setRemark] = useState(null);
  const [assignTo, setAssignTo] = useState(null);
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
    name: null,
    phone: null,
    email: null,
    lead_id: null,
    assign_start_date: null,
    assign_end_date: null
  });
  const [leadStatus, setLeadStatus] = useState(null); // New state for Fresh/Disposed tabs
  const animatedComponents = makeAnimated();
  const [pagination, setPagination] = useState({
    total_entries: 0,
    total_pages: 0,
    current_page: 1,
    per_page: 10
  });

  const tableContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const userId = searchParams.get('ID');

  const customStyles = {
    multiValue: (provided) => ({
      ...provided,
      backgroundColor: '#0052CC',
      fontSize: '12px',
      whiteSpace: 'nowrap',
      display: 'flex',
      alignItems: 'center',
    }),
    multiValueLabel: (provided) => ({
      ...provided,
      color: 'white',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      fontSize: '12px',
    }),
    multiValueRemove: (provided) => ({
      ...provided,
      cursor: 'pointer',
    }),
    control: (provided) => ({
      ...provided,
      display: 'flex',
      flexWrap: 'nowrap',
      minHeight: '38px',
      height: '38px',
      width: '100%',
    }),
    valueContainer: (provided) => ({
      ...provided,
      display: 'flex',
      flexWrap: 'nowrap',
      overflowX: 'auto',
      minHeight: '38px',
      height: '38px',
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
    if (field === 'lead_status') {
      setLeadStatus(selectedOption);
    } else {
      setSelectedValues({
        ...filterSelectedValues,
        [field]: selectedOption,
      });
    }
  };

  const fetchData = async (filterToApply = null) => {
    setLoaderActive(true);
    try {
      const requestData = {
        ...filterToApply,
        page: pagination?.current_page,
        per_page: pagination?.per_page
      };

      const response = await apiInstance('/marketingLeads.php', 'POST', requestData);

      if (response?.data?.data && response?.data?.pagination) {
        setTotalData(response.data.data);
        setFilteredData(response.data.data);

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
      } else if (key === 'start_date' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'end_date' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'assign_start_date' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'assign_end_date' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'name' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'phone' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'email' && values) {
        newRenderedFilter[key] = `${values}`;
      } else if (key === 'lead_id' && values) {
        newRenderedFilter[key] = `${values}`;
      }
    });

    // Add fresh or disposed to renderedFilter based on leadStatus
    if (leadStatus === 'fresh') {
      newRenderedFilter.fresh = true;
    } else if (leadStatus === 'disposed') {
      newRenderedFilter.disposed = true;
    }

    setRenderedFilter(newRenderedFilter);
  }, [filterSelectedValues, daterange, leadStatus]);

  const handleResetFilters = () => {
    setSelectedValues({
      language: [],
      state: [],
      option_type: [],
      amount_range: [],
      utc: [],
      start_date: null,
      end_date: null,

      assign_start_date: null,
      assign_end_date: null,
      users: null,
    });
    setDaterange({
      startDate: null,
      endDate: null
    });
    setLeadStatus(null); // Reset lead status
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
              lead.ID === row.ID && lead.form_id === row.form_id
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
                        p.ID === lead.ID && p.form_id === lead.form_id
                      )
                    );
                    return [...prev, ...newLeads];
                  });
                } else {
                  setCheckedLeads(prev =>
                    prev.filter(lead =>
                      !leadsOnPage.some(l =>
                        l.ID === lead.ID && l.form_id === lead.form_id
                      )
                    )
                  );
                }
              }}
            />
          );
        },
        id: "selection",
        width: 50,
        Cell: ({ row }) => (
          <div className="text-center">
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
          </div>
        ),
      },
      {
        Header: "OV",
        accessor: "i_v",
        width: 60,
        Cell: ({ value }) => (
          <div className="text-center">
            {value === "1" ?
              <p className="text-green-500">✓</p> :
              <p className="text-black">✗</p>}
          </div>
        )
      },
      {
        Header: "ID",
        accessor: "ID",
        width: 80,
        Cell: ({ value }) => (
          <div className="text-center">
            {value || '-'}
          </div>
        )
      },
      {
        Header: "Status",
        accessor: "lead_type",
        width: 100,
        Cell: ({ value }) => (
          <div className="text-center">
            {value === "1" || value === "disposed" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-700">Disposed</span> :
              value === "assigned_fresh" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-200 text-blue-700">Assigned Fresh</span> :
              value === "super_fresh_not_assigned" ?
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-200 text-green-700">Fresh</span> :
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-200 text-gray-700">Unknown</span>}
          </div>
        )
      },
      {
        Header: "Name",
        accessor: "name",
        width: 150,
        Cell: ({ value }) => (
          <div className="whitespace-normal text-left">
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
        width: 120,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Email",
        accessor: "email",
        width: 180,
        Cell: ({ value }) => <div className="text-left break-words whitespace-normal">{value || '-'}</div>
      },
      {
        Header: "State",
        accessor: "state",
        width: 100,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "IP",
        accessor: "ip",
        width: 120,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Language",
        accessor: "language_chosen",
        width: 120,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Option Type",
        accessor: "option_Type",
        width: 130,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Campaign",
        accessor: "utc",
        width: 130,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Amount Range",
        accessor: "amount_Range",
        width: 130,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: "Submission Date",
        accessor: "Submission_Date",
        width: 150,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: 'Team',
        accessor: 'team',
        width: 130,
        Cell: ({ value }) => <div className="text-left">{value || '-'}</div>
      },
      {
        Header: 'Assigned To',
        accessor: 'assigned_to_name',
        width: 130,
        Cell: ({ value }) => (
          <div className="text-left">
            {value ? <span className="bg-green-300 p-1 rounded-sm">{value}</span> : 'Not Assigned'}
          </div>
        )
      },
      {
        Header: 'Assigned at',
        accessor: 'assigned_at',
        width: 150,
        Cell: ({ value }) => (
          <div className="text-left">
            {value ? <span className="bg-green-300 p-1 rounded-sm">{value}</span> : 'Not Assigned'}
          </div>
        )
      },
      {
        Header: 'Assigned By',
        accessor: 'assigned_by_name',
        width: 130,
        Cell: ({ value }) => (
          <div className="text-left">
            {value ? <span className="bg-green-300 p-1 rounded-sm">{value}</span> : 'None'}
          </div>
        )
      },
      {
        Header: 'Disposition',
        accessor: 'latest_followup_status',
        width: 130,
        Cell: ({ value }) => (
          <div className="text-left">
            {value ? <span className="bg-green-300 p-1 rounded-sm">{value}</span> : 'None'}
          </div>
        )
      },
      {
        Header: 'Disposition Date',
        accessor: 'latest_followup_date',
        width: 150,
        Cell: ({ value }) => (
          <div className="text-left">
            {value ? <span className="bg-green-300 p-1 rounded-sm">{value}</span> : 'None'}
          </div>
        )
      },
    ];

    return allColumns;
  }, [checkedLeads, filteredData]);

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
  };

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
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
  };

  const sendJsonData = async (jsonData) => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/import_csv.php', 'POST', jsonData);
      if (response?.status === 200) {
        alert('Data Processed and inserted successfully');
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

  // Handle scroll button states
  const updateScrollButtons = () => {
    if (tableContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = tableContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  useEffect(() => {
    const container = tableContainerRef.current;
    if (container) {
      container.addEventListener('scroll', updateScrollButtons);
      updateScrollButtons(); // Initial check
      return () => container.removeEventListener('scroll', updateScrollButtons);
    }
  }, [filteredData]);

  const scrollTable = (direction) => {
    if (tableContainerRef.current) {
      const scrollAmount = 300;
      const currentScroll = tableContainerRef.current.scrollLeft;
      tableContainerRef.current.scrollTo({
        left: direction === 'left' ? currentScroll - scrollAmount : currentScroll + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <>
      {loaderActive && <LoaderComponent />}

      <section className="flex-1 p-4 overflow-hidden">
        <div className="p-2 rounded-md flex flex-wrap gap-2 items-center bg-white shadow-sm">
          {/* Switch Tabs */}
          <div className="flex text-xs gap-2 bg-gray-200 p-1 rounded">
            <span
              className={`${switchState === "all" ? "bg-[#0052CC] text-white" : "text-gray-700"} p-1 text-sm rounded-md cursor-pointer hover:bg-gray-300 transition-colors`}
              onClick={() => setSwitchState("all")}
            >
              All Contacts
            </span>
            <span
              className={`${switchState === "assign" ? "bg-[#0052CC] text-white" : "text-gray-700"} p-1 text-sm rounded-md cursor-pointer hover:bg-gray-300 transition-colors`}
              onClick={() => setSwitchState("assign")}
            >
              Assigned Leads
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {checkedLeads?.length > 0 && (
              <button
                className="bg-[#0052CC] text-white px-3 py-1 rounded-md flex items-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6] transition-colors"
                onClick={() => setIsModalOpen(true)}
              >
                Assign Leads
                <UserPen size={18} />
              </button>
            )}
            {checkedLeads?.length > 0 && activeUserData?.user_position == "1" && (
              <button
                className="bg-[#0052CC] text-white px-3 py-1 rounded-md flex items-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6] transition-colors"
                onClick={handleDeleteLeads}
              >
                Delete
                <PackageX size={18} />
              </button>
            )}
            <button
              className="bg-[#0052CC] text-white px-3 py-1 rounded-md flex items-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6] transition-colors"
              onClick={() => setFilterVisible(!filterVisible)}
            >
              Filter
              {filterVisible ? <FilterX size={16} /> : <Filter size={16} />}
            </button>
            {activeUserData?.user_position === "1" && (
              <button
                className="bg-[#0052CC] text-white px-3 py-1 rounded-md flex items-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6] transition-colors"
                onClick={() => setImportVisible(true)}
              >
                Import
                <UploadCloud size={16} />
              </button>
            )}
            <button
              className="bg-[#0052CC] text-white px-3 py-1 rounded-md flex items-center gap-2 cursor-pointer text-sm hover:bg-[#0043a6] transition-colors"
              onClick={handleReload}
            >
              Reload
              <RefreshCcw size={16} />
            </button>
          </div>
        </div>

        <div className="mt-2">
          {switchState === "all" && (
            <div className="border p-2 shadow-sm rounded-md bg-white">
              <div className="flex justify-between items-center mb-2">
                <button
                  onClick={() => scrollTable('left')}
                  disabled={!canScrollLeft}
                  className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => scrollTable('right')}
                  disabled={!canScrollRight}
                  className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div
                ref={tableContainerRef}
                className="overflow-x-hidden max-w-[1650px]"
                style={{ maxHeight: 'calc(100vh - 200px)', scrollBehavior: 'smooth' }}
              >
                <table {...getTableProps()} className="w-full text-sm text-gray-700">
                  <thead className="sticky top-0 bg-gray-100 z-10">
                    {headerGroups.map((headerGroup) => (
                      <tr {...headerGroup.getHeaderGroupProps()}>
                        {headerGroup.headers.map((column) => (
                          <th
                            {...column.getHeaderProps(column.getSortByToggleProps())}
                            className={`py-3 px-4 border-b border-gray-200 text-left font-semibold text-gray-600 ${['selection', 'i_v', 'ID'].includes(column.id) ? 'sticky bg-gray-100' : ''}`}
                            style={{
                              minWidth: column.width,
                              width: column.width,
                              maxWidth: column.width,
                              left: column.id === 'selection' ? 0 :
                                    column.id === 'i_v' ? 50 :
                                    column.id === 'ID' ? 110 : undefined,
                              zIndex: ['selection', 'i_v', 'ID'].includes(column.id) ? 20 : 10,
                            }}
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
                          className="hover:bg-gray-50 transition-colors"
                          onDoubleClick={() => {
                            window.open(`/marketingContacts?ID=${row.original.ID}`, '_blank');
                          }}
                        >
                          {row.cells.map((cell) => (
                            <td
                              {...cell.getCellProps()}
                              className={`py-2 px-4 border-b border-gray-200 ${['selection', 'i_v', 'ID'].includes(cell.column.id) ? 'sticky bg-white' : ''}`}
                              style={{
                                minWidth: cell.column.width,
                                width: cell.column.width,
                                maxWidth: cell.column.width,
                                left: cell.column.id === 'selection' ? 0 :
                                      cell.column.id === 'i_v' ? 50 :
                                      cell.column.id === 'ID' ? 110 : undefined,
                                zIndex: ['selection', 'i_v', 'ID'].includes(cell.column.id) ? 5 : 0,
                              }}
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

              <div className="flex items-center justify-between p-4 border-t border-gray-200">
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
                <div>
                  <select
                    value={pagination?.per_page}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                    className="block w-24 px-3 py-1 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    {[10, 20, 30, 40, 50, 100].map((pageSize) => (
                      <option key={pageSize} value={pageSize}>
                        Show {pageSize}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {switchState === "assign" && (
            <Assignlead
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

        {/* Filter Sidebar */}
        {filterVisible && switchState === "all" && (
          <div className="fixed right-0 top-0 h-screen w-80 bg-white shadow-lg z-50 overflow-y-auto border-l border-gray-200">
            <div className="flex flex-col h-full">
              <div className="bg-[#0052CC] p-4 flex justify-between items-center">
                <h3 className="font-semibold text-white text-lg">Filters</h3>
                <CircleX
                  size={20}
                  onClick={() => setFilterVisible(false)}
                  className="cursor-pointer text-white hover:text-gray-200 transition-colors"
                />
              </div>

              <div className="flex flex-col p-4 gap-4 overflow-y-auto flex-grow">
                {/* Lead Status Tabs */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Lead Status</label>
                  <div className="flex text-xs gap-2 bg-gray-200 p-1 rounded">
                    <span
                      className={`${
                        leadStatus === "fresh" ? "bg-[#0052CC] text-white" : "text-gray-700"
                      } p-1 text-sm rounded-md cursor-pointer hover:bg-gray-300 transition-colors`}
                      onClick={() => handleChange(leadStatus === "fresh" ? null : "fresh", "lead_status")}
                    >
                      Fresh
                    </span>
                    <span
                      className={`${
                        leadStatus === "disposed" ? "bg-[#0052CC] text-white" : "text-gray-700"
                      } p-1 text-sm rounded-md cursor-pointer hover:bg-gray-300 transition-colors`}
                      onClick={() => handleChange(leadStatus === "disposed" ? null : "disposed", "lead_status")}
                    >
                      Disposed
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Lead ID</label>
                  <input
                    type="text"
                    placeholder="Enter lead ID"
                    className="border rounded-md px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#0052CC]"
                    value={filterSelectedValues.lead_id || ''}
                    onChange={(e) => handleChange(e.target.value, 'lead_id')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Name</label>
                  <input
                    type="text"
                    placeholder="Enter name"
                    className="border rounded-md px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#0052CC]"
                    value={filterSelectedValues.name || ''}
                    onChange={(e) => handleChange(e.target.value, 'name')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Submission Date</label>
                  <DateRangePicker value={daterange} setValue={setDaterange} placeholder="Submission date" />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Assigning Date</label>
                  <DateRangePicker
                    value={{ startDate: filterSelectedValues?.assign_start_date, endDate: filterSelectedValues?.assign_end_date }}
                    setValue={(newDateRange) => {
                      setSelectedValues(prevValues => ({
                        ...prevValues,
                        assign_start_date: newDateRange.startDate,
                        assign_end_date: newDateRange.endDate
                      }));
                    }}
                    placeholder="Assigning Date"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Phone</label>
                  <input
                    type="text"
                    placeholder="Enter phone number"
                    className="border rounded-md px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#0052CC]"
                    value={filterSelectedValues.phone || ''}
                    onChange={(e) => handleChange(e.target.value, 'phone')}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">Email</label>
                  <input
                    type="email"
                    placeholder="Enter email address"
                    className="border rounded-md px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#0052CC]"
                    value={filterSelectedValues.email || ''}
                    onChange={(e) => handleChange(e.target.value, 'email')}
                  />
                </div>

                {['language', 'state', 'option_type', 'amount_range', 'users', 'utc', 'status_type'].map((field) => (
                  <div key={field} className="space-y-1">
                    <label className="text-xs font-medium text-gray-600">
                      {field.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </label>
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
                      components={{ Option }}
                      styles={customStyles}
                      value={filterSelectedValues[field]}
                      onChange={(selectedOption) => handleChange(selectedOption, field)}
                      placeholder={
                        field === 'status_type' ? 'Select Disposition' :
                        field === 'users' ? 'Select Assigned To' :
                        `Select ${field.replace('_', ' ')}`
                      }
                      className="text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex gap-3">
                  <button
                    className="bg-[#0052CC] text-white py-2 px-4 rounded-md flex-1 flex items-center justify-center gap-2 text-sm font-medium hover:bg-[#0043a6] transition-colors"
                    onClick={handleSearchClick}
                  >
                    <Search size={16} />
                    Apply Filters
                  </button>
                  <button
                    className="border border-gray-300 bg-white text-gray-700 py-2 px-4 rounded-md flex-1 flex items-center justify-center gap-2 text-sm font-medium hover:bg-gray-50 transition-colors"
                    onClick={handleResetFilters}
                  >
                    <SearchX size={16} />
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Assign Lead Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-md shadow-lg w-[600px]">
            <div className="flex justify-between items-center p-3 border-b">
              <h2 className="font-medium text-gray-800">Assign Leads</h2>
              <CircleX 
                size={18} 
                onClick={() => setIsModalOpen(false)} 
                className="cursor-pointer text-gray-500 hover:text-gray-700" 
              />
            </div>

            <div className="p-3 space-y-3">
              {/* Selected Leads */}
              <div className="border border-gray-200 rounded-md">
                <p className="px-3 py-2 text-sm font-medium border-b bg-gray-50">Selected Leads</p>
                <div className="p-2 flex flex-wrap gap-1.5">
                  {checkedLeads.slice(0, 7).map((lead, index) => (
                    <span 
                      key={index} 
                      className="bg-gray-100 px-2 py-1 rounded text-sm text-gray-700"
                    >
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

              {/* Assign To */}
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

              {/* Remark */}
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

      {/* Import Leads Modal */}
      {importVisible && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-4 rounded-md shadow-md w-full max-w-md">
            <div className="flex justify-between items-center border-b pb-2">
              <p className="font-semibold text-white bg-[#0052CC] px-3 py-1 text-sm rounded">Import Leads</p>
              <CircleX
                size={24}
                onClick={() => setImportVisible(false)}
                className="cursor-pointer text-gray-600 hover:text-gray-800"
              />
            </div>

            <div className="mt-4">
              <div className="border-2 border-dashed border-gray-300 p-4 text-center">
                <p className="text-gray-600">Drag and drop a CSV file here, or</p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="mt-2 text-sm"
                />
              </div>
              <div className="flex justify-center mt-4">
                <button
                  onClick={ProcessAndInsertCSV}
                  className="bg-[#0052CC] text-white px-4 py-2 rounded-md text-sm hover:bg-[#0043a6] transition-colors"
                >
                  Process
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MarketingContacts;