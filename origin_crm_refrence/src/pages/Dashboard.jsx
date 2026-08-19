import React, { useEffect, useContext, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "@context/AppContext";
import apiInstance from "@api/apiInstance";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, useSortBy } from "react-table";
import { toast } from "react-toastify";
import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiArrowUp,
  FiArrowDown,
  FiGrid,
  FiBarChart2
} from 'react-icons/fi';

const API_BASE = "/tradenstockoDashboard.php";
const REPORT_API = "/dashboardReport.php";

// Utility formatters
const fmtNum = (v) => v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("en-IN") : "-");

// Updated InfoCard to match your sketch exactly
const InfoCard = ({ title, overall, today, weekly, monthly }) => (
  <div className="bg-white p-3 rounded shadow-sm border border-gray-200 flex flex-col h-full">
    {/* Top: Overall */}
    <div className="flex-1 flex items-center justify-center mb-2 border-b border-black">
      <div className="text-center text-sm font-medium text-gray-700 uppercase ">
        {title}
      </div>
    </div>

    <div className="border-b border-black px-3 text-center py-3 mb-2">
          {overall ?? 0}
    </div>

    {/* Bottom: Today | Monthly | Weekly */}
    <div className="grid grid-cols-3 gap-1  text-center">
      <div>
        <div className="text-xs text-black border-r border-black uppercase tracking-wide">Today</div>
        <div className="text-sm font-medium border-r border-black text-black">{fmtNum(today) ?? 0}</div>
      </div>
      <div>
        <div className="text-xs text-black uppercase border-r border-black tracking-wide">Weekly</div>
        <div className="text-sm font-medium border-r border-black text-black">{fmtNum(weekly) ?? 0}</div>
      </div>
      <div>
        <div className="text-xs text-black  uppercase tracking-wide">Monthly</div>
        <div className="text-sm font-medium  text-black ">{fmtNum(monthly) ?? 0}</div>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { activeUserData } = useContext(AppContext);
  const navigate = useNavigate();

  const [loaderActive, setLoaderActive] = useState(true);

  // Retention data
  const [totalRedeposit, setTotalRedeposit] = useState({ total_count: 0, total_amount: 0 });
  const [totalFirstDeposit, setTotalFirstDeposit] = useState({ total_count: 0, total_amount: 0 });
  const [totalNetDeposit, setTotalNetDeposit] = useState({ TotalNetDeposit: 0 });
  const [totalWithdrawal, setTotalWithdrawal] = useState({ total_count: 0, total_amount: 0 });
  const [totalPartial  , setTotalPartial] = useState({});
  const [reportData, setReportData] = useState({
    total_partial: 0,
    today_partial: 0,
    total_converted: 0,
    total_converted_registered: 0,
    monthly_converted_registered: 0
  });

  // Sales data
  const [salesData, setSalesData] = useState({
    overall_ftd_count: 0,
    overall_ftd_amount: 0,
    today_ftd_count: 0,
    today_ftd_amount: 0,
    weekly_ftd_count: 0,
    weekly_ftd_amount: 0,
    monthly_ftd_count: 0,
    monthly_ftd_amount: 0,
    retention_today_redeposit_count: 0,
    retention_today_redeposit_amount: 0,
    retention_weekly_redeposit_count: 0,
    retention_weekly_redeposit_amount: 0,
    retention_monthly_redeposit_count: 0,
    retention_monthly_redeposit_amount: 0,
    retention_overall_redeposit_count: 0,
    retention_overall_redeposit_amount: 0,
    // FTD withdrawal fields
    overall_ftd_withdrawal_count: 0,
    overall_ftd_withdrawal_amount: 0,
    today_ftd_withdrawal_count: 0,
    today_ftd_withdrawal_amount: 0,
    weekly_ftd_withdrawal_count: 0,
    weekly_ftd_withdrawal_amount: 0,
    monthly_ftd_withdrawal_count: 0,
    monthly_ftd_withdrawal_amount: 0,
    // New retention fields
    retention_transaction_count_today: 0,
    transaction_amount_today: 0,
    retention_transaction_count_weekly: 0,
    retention_transaction_amount_weekly: 0,
    retention_transaction_count_month: 0,
    retention_transaction_amount_month: 0,
    retention_transaction_count_total: 0,
    retention_transaction_amount_total: 0,
    retention_withdrawal_count_today: 0,
    retention_withdrawal_amount_today: 0,
    retention_withdrawal_count_weekly: 0,
    retention_withdrawal_amount_weekly: 0,
    retention_withdrawal_count_month: 0,
    retention_withdrawal_amount_month: 0,
    retention_withdrawal_count_total: 0,
    retention_withdrawal_amount_total: 0,
    // New retention net amount fields
    retention_net_amount_today: 0,
    retention_net_amount_weekly: 0,
    retention_net_amount_monthly: 0,
    retention_net_amount_all: 0,
    // Total accounts field
    total_accounts: 0
  });

  const [viewMode, setViewMode] = useState("Sales");
  const [activeTab, setActiveTab] = useState("redeposit");
  const [tableData, setTableData] = useState([]);

  // Agent Stats state
  const [agentStatsView, setAgentStatsView] = useState(true);
  const [agentStatsData, setAgentStatsData] = useState([]);
  const [agentStatsActiveTab, setAgentStatsActiveTab] = useState("retention_net_deposit");

  // Sales Table state
  const [salesTableData, setSalesTableData] = useState([]);
  const [salesTablePagination, setSalesTablePagination] = useState({
    current_page: 1,
    per_page: 10,
    total_records: 0,
    total_pages: 0
  });

  // Retention Table state
  const [retentionTablePagination, setRetentionTablePagination] = useState({
    current_page: 1,
    per_page: 10,
    total_records: 0,
    total_pages: 0
  });

  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total_records: 0,
    total_pages: 0
  });

  // Redirect non-admin users (user_position "1"=admin, "2"=manager)
  useEffect(() => {
    const pos = activeUserData?.user_position;
    if (activeUserData && !["1", "2"].includes(String(pos))) {
      navigate("/salesDashhboard");
    }
  }, [activeUserData, navigate]);

  // Fetch totals for Retention view
  const fetchTotals = async () => {
    try {
      const [redepositRes, firstDepRes, netDepRes, withdrawalRes, reportRes] = await Promise.all([
        apiInstance(`${API_BASE}?action=total_redeposit`, "GET"),
        apiInstance(`${API_BASE}?action=total_first_deposit`, "GET"),
        apiInstance(`${API_BASE}?action=total_net_deposit`, "GET"),
        apiInstance(`${API_BASE}?action=total_withdrawal`, "GET"),
        apiInstance(REPORT_API, "GET")
      ]);

      const r = redepositRes?.data || {};
      const f = firstDepRes?.data || {};
      const n = netDepRes?.data || {};
      const w = withdrawalRes?.data || {};
      const report = reportRes?.data?.counts || {};

      setTotalRedeposit({
        total_count: Number(r.total_count || 0),
        total_amount: Number(r.total_amount || 0)
      });
      setTotalFirstDeposit({
        total_count: Number(f.total_count || 0),
        total_amount: Number(f.total_amount || 0)
      });
      setTotalNetDeposit({
        TotalNetDeposit: Number(n.TotalNetDeposit || 0)
      });
      setTotalWithdrawal({
        total_count: Number(w.total_count || 0),
        total_amount: Number(w.total_amount || 0)
      });
      setReportData({
        total_partial: Number(report.total_partial || 0),
        today_partial: Number(report.today_partial || 0),
        total_converted: Number(report.total_converted || 0),
        total_converted_registered: Number(report.total_converted_registered || 0),
        monthly_converted_registered: Number(report.monthly_converted_registered || 0)
      });
    } catch (e) {
      console.error("Error fetching retention data:", e);
    }
  };

  const fetchPartialStatus = async () => {
    try {
      const response = await apiInstance('/partialLeadReport.php', 'GET');
      //console.log(response?.data?.data)
      setTotalPartial(response?.data?.data || []);
    } catch (error) {
      console.error('Error fetching users data:', error);
      toast.error('Failed to fetch users data');
    }
  };

  // Fetch agent stats data
  const fetchAgentStats = async (action) => {
    try {
      const res = await apiInstance(`/agentStats.php?action=${action}`, "GET");
      const data = res?.data?.data || [];
      setAgentStatsData(data);
    } catch (e) {
      console.error("Error fetching agent stats:", e);
      setAgentStatsData([]);
    }
  };

  // Fetch sales table data
  const fetchSalesTableData = async () => {
    try {
      const res = await apiInstance("/admin_report.php", "GET");
      const data = res?.data?.data || [];
      setSalesTableData(data);
      
      // Calculate pagination manually since API doesn't provide it
      const total = data.length;
      setSalesTablePagination(prev => ({
        ...prev,
        total_records: total,
        total_pages: Math.max(1, Math.ceil(total / prev.per_page))
      }));
    } catch (e) {
      console.error("Error fetching sales table data:", e);
      setSalesTableData([]);
      setSalesTablePagination(prev => ({ ...prev, total_records: 0, total_pages: 1 }));
    }
  };

  // Fetch sales data when in Sales mode
  useEffect(() => {
    if (viewMode === "Sales") {
      fetchSalesTableData(); // Fetch sales table data
      const fetchSalesData = async () => {
        try {
          const res = await apiInstance("/salesFTD.php?action=sales", "GET");
          const data = res?.data || {};
          setSalesData({
            overall_ftd_count: Number(data.overall_ftd_count || 0),
            overall_ftd_amount: Number(data.overall_ftd_amount || 0),
            today_ftd_count: Number(data.today_ftd_count || 0),
            today_ftd_amount: Number(data.today_ftd_amount || 0),
            weekly_ftd_count: Number(data.weekly_ftd_count || 0),
            weekly_ftd_amount: Number(data.weekly_ftd_amount || 0),
            monthly_ftd_count: Number(data.monthly_ftd_count || 0),
            monthly_ftd_amount: Number(data.monthly_ftd_amount || 0),
            retention_today_redeposit_count: Number(data.retention_today_redeposit_count || 0),
            retention_today_redeposit_amount: Number(data.retention_today_redeposit_amount || 0),
            retention_weekly_redeposit_count: Number(data.retention_weekly_redeposit_count || 0),
            retention_weekly_redeposit_amount: Number(data.retention_weekly_redeposit_amount || 0),
            retention_monthly_redeposit_count: Number(data.retention_monthly_redeposit_count || 0),
            retention_monthly_redeposit_amount: Number(data.retention_monthly_redeposit_amount || 0),
            retention_overall_redeposit_count: Number(data.retention_overall_redeposit_count || 0),
            retention_overall_redeposit_amount: Number(data.retention_overall_redeposit_amount || 0),
            // FTD withdrawal fields
            overall_ftd_withdrawal_count: Number(data.overall_ftd_withdrawal_count || 0),
            overall_ftd_withdrawal_amount: Number(data.overall_ftd_withdrawal_amount || 0),
            today_ftd_withdrawal_count: Number(data.today_ftd_withdrawal_count || 0),
            today_ftd_withdrawal_amount: Number(data.today_ftd_withdrawal_amount || 0),
            weekly_ftd_withdrawal_count: Number(data.weekly_ftd_withdrawal_count || 0),
            weekly_ftd_withdrawal_amount: Number(data.weekly_ftd_withdrawal_amount || 0),
            monthly_ftd_withdrawal_count: Number(data.monthly_ftd_withdrawal_count || 0),
            monthly_ftd_withdrawal_amount: Number(data.monthly_ftd_withdrawal_amount || 0),
            // New retention fields
            retention_transaction_count_today: Number(data.retention_transaction_count_today || 0),
            transaction_amount_today: Number(data.transaction_amount_today || 0),
            retention_transaction_count_weekly: Number(data.retention_transaction_count_weekly || 0),
            retention_transaction_amount_weekly: Number(data.retention_transaction_amount_weekly || 0),
            retention_transaction_count_month: Number(data.retention_transaction_count_month || 0),
            retention_transaction_amount_month: Number(data.retention_transaction_amount_month || 0),
            retention_transaction_count_total: Number(data.retention_transaction_count_total || 0),
            retention_transaction_amount_total: Number(data.retention_transaction_amount_total || 0),
            retention_withdrawal_count_today: Number(data.retention_withdrawal_count_today || 0),
            retention_withdrawal_amount_today: Number(data.retention_withdrawal_amount_today || 0),
            retention_withdrawal_count_weekly: Number(data.retention_withdrawal_count_weekly || 0),
            retention_withdrawal_amount_weekly: Number(data.retention_withdrawal_amount_weekly || 0),
            retention_withdrawal_count_month: Number(data.retention_withdrawal_count_month || 0),
            retention_withdrawal_amount_month: Number(data.retention_withdrawal_amount_month || 0),
            retention_withdrawal_count_total: Number(data.retention_withdrawal_count_total || 0),
            retention_withdrawal_amount_total: Number(data.retention_withdrawal_amount_total || 0),
            // New retention net amount fields
            retention_net_amount_today: Number(data.retention_net_amount_today || 0),
            retention_net_amount_weekly: Number(data.retention_net_amount_weekly || 0),
            retention_net_amount_monthly: Number(data.retention_net_amount_monthly || 0),
            retention_net_amount_all: Number(data.retention_net_amount_all || 0),
            // Total accounts field
            total_accounts: Number(data.total_accounts || 0)
          });
        } catch (e) {
          console.error("Error fetching sales FTD data:", e);
          setSalesData({
            overall_ftd_count: 0,
            overall_ftd_amount: 0,
            today_ftd_count: 0,
            today_ftd_amount: 0,
            weekly_ftd_count: 0,
            weekly_ftd_amount: 0,
            monthly_ftd_count: 0,
            monthly_ftd_amount: 0,
            retention_today_redeposit_count: 0,
            retention_today_redeposit_amount: 0,
            retention_weekly_redeposit_count: 0,
            retention_weekly_redeposit_amount: 0,
            retention_monthly_redeposit_count: 0,
            retention_monthly_redeposit_amount: 0,
            retention_overall_redeposit_count: 0,
            retention_overall_redeposit_amount: 0,
            // FTD withdrawal fields
            overall_ftd_withdrawal_count: 0,
            overall_ftd_withdrawal_amount: 0,
            today_ftd_withdrawal_count: 0,
            today_ftd_withdrawal_amount: 0,
            weekly_ftd_withdrawal_count: 0,
            weekly_ftd_withdrawal_amount: 0,
            monthly_ftd_withdrawal_count: 0,
            monthly_ftd_withdrawal_amount: 0,
            // New retention fields
            retention_transaction_count_today: 0,
            transaction_amount_today: 0,
            retention_transaction_count_weekly: 0,
            retention_transaction_amount_weekly: 0,
            retention_transaction_count_month: 0,
            retention_transaction_amount_month: 0,
            retention_transaction_count_total: 0,
            retention_transaction_amount_total: 0,
            retention_withdrawal_count_today: 0,
            retention_withdrawal_amount_today: 0,
            retention_withdrawal_count_weekly: 0,
            retention_withdrawal_amount_weekly: 0,
            retention_withdrawal_count_month: 0,
            retention_withdrawal_amount_month: 0,
            retention_withdrawal_count_total: 0,
            retention_withdrawal_amount_total: 0,
            // New retention net amount fields
            retention_net_amount_today: 0,
            retention_net_amount_weekly: 0,
            retention_net_amount_monthly: 0,
            retention_net_amount_all: 0,
            // Total accounts field
            total_accounts: 0
          });
        }
      };
      fetchSalesData();
    }
  }, [viewMode]);

  // Fetch table data
  const fetchTable = async (tab, page, limit) => {
    try {
      const res = await apiInstance(`${API_BASE}?action=${tab}&page=${page}&limit=${limit}`, "GET");
      const body = res?.data || {};
      const data = Array.isArray(body.data) ? body.data : [];

      setTableData(data);

      const total = Number(body.total || 0);
      const current = Number(body.page || page);
      const per = Number(body.limit || limit);
      setPagination({
        current_page: current,
        per_page: per,
        total_records: total,
        total_pages: Math.max(1, Math.ceil(total / per))
      });
    } catch (e) {
      console.error("Error fetching table:", e);
      setTableData([]);
      setPagination(prev => ({ ...prev, total_records: 0, total_pages: 1 }));
    }
  };

  // Initial load
  useEffect(() => {
    setLoaderActive(true);
    fetchPartialStatus();
    if (viewMode === "Retention") {
      fetchTotals();
      fetchAgentStats(agentStatsActiveTab);
      fetchSalesTableData(); // Fetch sales table data for retention team report
    }
    fetchTable(activeTab, pagination.current_page, pagination.per_page)
      .finally(() => setLoaderActive(false));
  }, [viewMode, activeTab, pagination.current_page, pagination.per_page, agentStatsActiveTab]);

  // Table columns
  const columns = useMemo(() => {
    if (["redeposit", "first_deposit", "total_withdrawal"].includes(activeTab)) {
      return [
        { Header: "ID", accessor: "Id", width: 80, Cell: ({ value }) => value ?? "-" },
        { Header: "User ID", accessor: "UserID", Cell: ({ value }) => value ?? "-" },
        { Header: "User Name", accessor: "UserName", Cell: ({ value }) => value ?? "-" },
        { Header: "Amount", accessor: "Amount", Cell: ({ value }) => fmtNum(value) },
        { Header: "Created", accessor: "CreatedDate", Cell: ({ value }) => fmtDateTime(value) },
        { Header: "ASC ID", accessor: "asc_id", Cell: ({ value }) => value ?? "-" },
        { Header: "ASC Name", accessor: "asc_name", Cell: ({ value }) => value ?? "-" }
      ];
    }
    return [
      { Header: "User ID", accessor: "UserID", Cell: ({ value }) => value ?? "-" },
      { Header: "User Name", accessor: "UserName", Cell: ({ value }) => value ?? "-" },
      { Header: "Total Deposit", accessor: "TotalDeposit", Cell: ({ value }) => fmtNum(value) },
      { Header: "Total Withdrawal", accessor: "TotalWithdrawal", Cell: ({ value }) => fmtNum(value) },
      { Header: "Net Deposit", accessor: "NetDeposit", Cell: ({ value }) => fmtNum(value) },
      { Header: "ASC ID", accessor: "asc_id", Cell: ({ value }) => value ?? "-" },
      { Header: "ASC Name", accessor: "asc_name", Cell: ({ value }) => value ?? "-" }
    ];
  }, [activeTab]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow
  } = useTable(
    {
      columns,
      data: tableData,
      manualPagination: true,
      autoResetPage: false,
      getRowId: (row, index) => row.Id ?? row.UserID ?? String(index)
    },
    useSortBy
  );

  // Pagination handlers
  const goToFirstPage = () => setPagination(p => ({ ...p, current_page: 1 }));
  const goToPreviousPage = () =>
    setPagination(p => ({ ...p, current_page: Math.max(1, p.current_page - 1) }));
  const goToNextPage = () =>
    setPagination(p => ({ ...p, current_page: Math.min(p.total_pages, p.current_page + 1) }));
  const goToLastPage = () =>
    setPagination(p => ({ ...p, current_page: p.total_pages }));

  const handlePageSizeChange = (e) => {
    const newSize = Number(e.target.value);
    setPagination({
      current_page: 1,
      per_page: newSize,
      total_records: pagination.total_records,
      total_pages: Math.max(1, Math.ceil(pagination.total_records / newSize))
    });
  };

  // Sales table pagination handlers
  const goToFirstPageSales = () => setSalesTablePagination(p => ({ ...p, current_page: 1 }));
  const goToPreviousPageSales = () =>
    setSalesTablePagination(p => ({ ...p, current_page: Math.max(1, p.current_page - 1) }));
  const goToNextPageSales = () =>
    setSalesTablePagination(p => ({ ...p, current_page: Math.min(p.total_pages, p.current_page + 1) }));
  const goToLastPageSales = () =>
    setSalesTablePagination(p => ({ ...p, current_page: p.total_pages }));

  const handlePageSizeChangeSales = (e) => {
    const newSize = Number(e.target.value);
    setSalesTablePagination({
      current_page: 1,
      per_page: newSize,
      total_records: salesTablePagination.total_records,
      total_pages: Math.max(1, Math.ceil(salesTablePagination.total_records / newSize))
    });
  };

  // Retention table pagination handlers
  const goToFirstPageRetention = () => setRetentionTablePagination(p => ({ ...p, current_page: 1 }));
  const goToPreviousPageRetention = () =>
    setRetentionTablePagination(p => ({ ...p, current_page: Math.max(1, p.current_page - 1) }));
  const goToNextPageRetention = () =>
    setRetentionTablePagination(p => ({ ...p, current_page: Math.min(p.total_pages, p.current_page + 1) }));
  const goToLastPageRetention = () =>
    setRetentionTablePagination(p => ({ ...p, current_page: p.total_pages }));

  const handlePageSizeChangeRetention = (e) => {
    const newSize = Number(e.target.value);
    setRetentionTablePagination({
      current_page: 1,
      per_page: newSize,
      total_records: retentionTablePagination.total_records,
      total_pages: Math.max(1, Math.ceil(retentionTablePagination.total_records / newSize))
    });
  };

  // Get filtered and paginated sales data
  const getFilteredSalesData = () => {
    return salesTableData.filter(row => row.team_type === 'Sales');
  };

  const getFilteredRetentionData = () => {
    return salesTableData.filter(row => row.team_type === 'Retention');
  };

  const getPaginatedSalesData = () => {
    const filteredData = getFilteredSalesData();
    const startIndex = (salesTablePagination.current_page - 1) * salesTablePagination.per_page;
    const endIndex = startIndex + salesTablePagination.per_page;
    return filteredData.slice(startIndex, endIndex);
  };

  const getPaginatedRetentionData = () => {
    const filteredData = getFilteredRetentionData();
    const startIndex = (retentionTablePagination.current_page - 1) * retentionTablePagination.per_page;
    const endIndex = startIndex + retentionTablePagination.per_page;
    return filteredData.slice(startIndex, endIndex);
  };

  // Reset pagination when data changes
  useEffect(() => {
    if (salesTableData.length > 0) {
      // Sales table pagination
      const salesTotal = getFilteredSalesData().length;
      setSalesTablePagination(prev => ({
        ...prev,
        total_records: salesTotal,
        total_pages: Math.max(1, Math.ceil(salesTotal / prev.per_page))
      }));

      // Retention table pagination
      const retentionTotal = getFilteredRetentionData().length;
      setRetentionTablePagination(prev => ({
        ...prev,
        total_records: retentionTotal,
        total_pages: Math.max(1, Math.ceil(retentionTotal / prev.per_page))
      }));
    }
  }, [salesTableData, salesTablePagination.per_page, retentionTablePagination.per_page]);


  return (
    <>
      {loaderActive && <LoaderComponent />}

      <section className="flex-1 p-4 min-h-screen">
        <div className="mx-auto">

          {/* Header */}
          <div className="mb-4 flex justify-between items-center">
            <div className="flex items-center space-x-1 bg-gray-200 p-1 rounded-md">
              <button
                onClick={() => setViewMode("Sales")}
                className={`px-2 py-1 rounded-md text-sm font-medium flex items-center ${viewMode === "Sales" ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
              >
                <FiGrid size={14} className="mr-1" /> Sales
              </button>
              <button
                onClick={() => setViewMode("Retention")}
                className={`px-2 py-1 rounded-md text-sm font-medium flex items-center ${viewMode === "Retention" ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
              >
                <FiBarChart2 size={14} className="mr-1" /> Retention
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-semibold text-gray-800">Funds Dashboard</h1>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-2 mb-4">
            {viewMode === "Sales" ? (
              <>
                {/* FTD Count Card */}
                <InfoCard
                  title="FTDS COUNT"
                  overall={salesData.overall_ftd_count}
                  today={salesData.today_ftd_count}
                  monthly={salesData.monthly_ftd_count}
                  weekly={salesData.weekly_ftd_count}
                />

                {/* FTD Amount Card */}
                <InfoCard
                  title="FTDS AMOUNT"
                  overall={salesData.overall_ftd_amount}
                  today={salesData.today_ftd_amount}
                  monthly={salesData.monthly_ftd_amount}
                  weekly={salesData.weekly_ftd_amount}
                />

                {/* FTD withdrawal count  */}
                <InfoCard
                  title="FTDS WITHDRAWAL COUNT"
                  overall={salesData.overall_ftd_withdrawal_count}
                  today={salesData.today_ftd_withdrawal_count}
                  monthly={salesData.weekly_ftd_withdrawal_count}
                  weekly={salesData.monthly_ftd_withdrawal_count}
                />

                {/* FTD withdrawal Amount */}
                <InfoCard
                  title="FTDS WITHDRAWAL AMOUNT"
                  overall={salesData.overall_ftd_withdrawal_amount}
                  today={salesData.today_ftd_withdrawal_amount}
                  monthly={salesData.monthly_ftd_withdrawal_amount}
                  weekly={salesData.monthly_ftd_withdrawal_amount}
                />

                {/* Net deposit count  */}
                <InfoCard
                  title="NET SALES DEPOSIT COUNT" 
                  overall={Math.max((salesData.overall_ftd_count || 0) - (salesData.overall_ftd_withdrawal_count || 0), 0)}
                  today={Math.max((salesData.today_ftd_count || 0) - (salesData.today_ftd_withdrawal_count || 0), 0)}
                  monthly={Math.max((salesData.monthly_ftd_count || 0) - (salesData.monthly_ftd_withdrawal_count || 0), 0)}
                  weekly={Math.max((salesData.weekly_ftd_count || 0) - (salesData.monthly_ftd_withdrawal_count || 0), 0)}
                />

                {/* Net deposit Amount  */}
                <InfoCard
                  title="NET SALES DEPOSIT AMOUNT"
                  overall={Math.max((salesData.overall_ftd_amount || 0) - (salesData.overall_ftd_withdrawal_amount || 0), 0)}
                  today={Math.max((salesData.today_ftd_amount || 0) - (salesData.today_ftd_withdrawal_amount || 0), 0)}
                  monthly={Math.max((salesData.monthly_ftd_amount || 0) - (salesData.monthly_ftd_withdrawal_amount || 0), 0)}
                  weekly={Math.max((salesData.weekly_ftd_amount || 0) - (salesData.monthly_ftd_withdrawal_amount || 0), 0)}
                />

                {/* Partial Lead  */}
                <InfoCard
                  title="PARTIAL LEAD"
                  overall={totalPartial?.total_partial_overall}
                  today={totalPartial?.total_partial_today}
                  monthly={totalPartial?.total_partial_monthly}
                  weekly={totalPartial?.total_partial_weekly}
                />

                 {/* Converted And Non registered  */}
                 <InfoCard
                  title="CONVERTED - (NON REGISTERED)"
                  overall={totalPartial?.total_converted_overall_no_reg}
                  today={totalPartial?.total_converted_today_no_reg}
                  monthly={totalPartial?.total_converted_monthly_no_reg}
                  weekly={totalPartial?.total_converted_weekly_no_reg}
                />

                {/* Converted And  registered  */}
                <InfoCard
                  title="CONVERTED - (REGISTERED)"
                  overall={totalPartial?.total_converted_overall_with_reg}
                  today={totalPartial?.total_converted_today_with_reg}
                  monthly={totalPartial?.total_converted_monthly_with_reg}
                  weekly={totalPartial?.total_converted_weekly_with_reg}
                />
              </>
            ) : (
              <>
                <InfoCard title="REDEPOSIT COUNT" overall={salesData.retention_overall_redeposit_count} today={salesData.retention_today_redeposit_count} monthly={salesData.retention_monthly_redeposit_count} weekly={salesData.retention_weekly_redeposit_count} />
                <InfoCard title="REDEPOSIT AMOUNT" overall={salesData.retention_overall_redeposit_amount} today={salesData.retention_today_redeposit_amount} monthly={salesData.retention_monthly_redeposit_amount} weekly={salesData.retention_weekly_redeposit_amount} />
                
                {/* New Retention Transaction Cards */}
                <InfoCard title="RETENTION TRANSACTION COUNT" overall={salesData.retention_transaction_count_total} today={salesData.retention_transaction_count_today} monthly={salesData.retention_transaction_count_month} weekly={salesData.retention_transaction_count_weekly} />
                <InfoCard title="RETENTION TRANSACTION AMOUNT" overall={salesData.retention_transaction_amount_total} today={salesData.transaction_amount_today} monthly={salesData.retention_transaction_amount_month} weekly={salesData.retention_transaction_amount_weekly} />
                
                {/* New Retention Withdrawal Cards */}
                <InfoCard title="RETENTION WITHDRAWAL COUNT" overall={salesData.retention_withdrawal_count_total} today={salesData.retention_withdrawal_count_today} monthly={salesData.retention_withdrawal_count_month} weekly={salesData.retention_withdrawal_count_weekly} />
                <InfoCard title="RETENTION WITHDRAWAL AMOUNT" overall={salesData.retention_withdrawal_amount_total} today={salesData.retention_withdrawal_amount_today} monthly={salesData.retention_withdrawal_amount_month} weekly={salesData.retention_withdrawal_amount_weekly} />
                
                {/* New Retention Net Amount Card */}
                <InfoCard title="RETENTION NET AMOUNT" overall={salesData.retention_net_amount_all} today={salesData.retention_net_amount_today} monthly={salesData.retention_net_amount_monthly} weekly={salesData.retention_net_amount_weekly} />

                {/* Total accounts */}
                <InfoCard title="ACTIVE ACCOUNTS" overall={salesData.total_accounts} today={0} monthly={0} weekly={0} />

              </>
            )}
          </div>

          {/* Sales/Retention Team Tables */}
          {agentStatsView && (
            <div className="bg-gray-200 shadow-sm mt-2 mb-4">
              {viewMode === "Sales" ? (
                /* Sales Team Table */
                <div className="bg-white px-1 py-1">
                  <div className="flex justify-between items-center mb-3 px-3 pt-3">
                    <h3 className="text-lg font-medium text-gray-800">Sales Team Report</h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Assigned</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Tagged</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Non Tagged</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Followup</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Converted Leads</th>
                          <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Reg</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {getPaginatedSalesData().length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-6 text-gray-500">
                              No sales team data found.
                            </td>
                          </tr>
                        ) : (
                          getPaginatedSalesData().map((row, index) => (
                            <tr key={row.user_id ?? `sales-${index}`}>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.user_id ?? "-"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.user_full_name ?? "-"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">
                                <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                  {row.team_type ?? "-"}
                                </span>
                              </td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_assigned ?? "0"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_tagged ?? "0"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.non_tagged ?? "0"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_followup ?? "0"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_converted_leads ?? "0"}</td>
                              <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_reg ?? "0"}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Sales Table Pagination */}
                  <div className="mt-4 flex items-center justify-between px-3 pb-3">
                    <div className="flex items-center space-x-2">
                      <button onClick={goToFirstPageSales} disabled={salesTablePagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                        <FiChevronsLeft size={18} />
                      </button>
                      <button onClick={goToPreviousPageSales} disabled={salesTablePagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                        <FiChevronLeft size={18} />
                      </button>
                      <span className="text-sm text-gray-700">
                        Page <strong>{salesTablePagination.current_page}</strong> of <strong>{salesTablePagination.total_pages || 1}</strong>
                      </span>
                      <button onClick={goToNextPageSales} disabled={salesTablePagination.current_page === salesTablePagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                        <FiChevronRight size={18} />
                      </button>
                      <button onClick={goToLastPageSales} disabled={salesTablePagination.current_page === salesTablePagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                        <FiChevronsRight size={18} />
                      </button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-700">Show</span>
                      <select value={salesTablePagination.per_page} onChange={handlePageSizeChangeSales} className="border rounded-md px-2 py-1 text-sm">
                        {[10, 20, 30, 40, 50].map(size => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                      <span className="text-sm text-gray-700">entries</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Retention View - Team Report + Stats Table */
                <div className="space-y-4 p-1">
                  
                  {/* Retention Team Table */}
                  <div className="bg-white px-1 py-1">
                    <div className="flex justify-between items-center mb-3 px-3 pt-3">
                      <h3 className="text-lg font-medium text-gray-800">Retention Team Report</h3>
                </div>

                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Assigned</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Tagged</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Non Tagged</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Followup</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Converted Leads</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Total Reg</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {getPaginatedRetentionData().length === 0 ? (
                            <tr>
                              <td colSpan={9} className="text-center py-6 text-gray-500">
                                No retention team data found.
                              </td>
                            </tr>
                          ) : (
                            getPaginatedRetentionData().map((row, index) => (
                              <tr key={row.user_id ?? `retention-${index}`}>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.user_id ?? "-"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.user_full_name ?? "-"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">
                                  <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                                    {row.team_type ?? "-"}
                                  </span>
                                </td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_assigned ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_tagged ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.non_tagged ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_followup ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_converted_leads ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.total_reg ?? "0"}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    
                    {/* Retention Table Pagination */}
                    <div className="mt-4 flex items-center justify-between px-3 pb-3">
                      <div className="flex items-center space-x-2">
                        <button onClick={goToFirstPageRetention} disabled={retentionTablePagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                          <FiChevronsLeft size={18} />
                        </button>
                        <button onClick={goToPreviousPageRetention} disabled={retentionTablePagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                          <FiChevronLeft size={18} />
                        </button>
                        <span className="text-sm text-gray-700">
                          Page <strong>{retentionTablePagination.current_page}</strong> of <strong>{retentionTablePagination.total_pages || 1}</strong>
                        </span>
                        <button onClick={goToNextPageRetention} disabled={retentionTablePagination.current_page === retentionTablePagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                          <FiChevronRight size={18} />
                        </button>
                        <button onClick={goToLastPageRetention} disabled={retentionTablePagination.current_page === retentionTablePagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                          <FiChevronsRight size={18} />
                        </button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-700">Show</span>
                        <select value={retentionTablePagination.per_page} onChange={handlePageSizeChangeRetention} className="border rounded-md px-2 py-1 text-sm">
                          {[10, 20, 30, 40, 50].map(size => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                        </select>
                        <span className="text-sm text-gray-700">entries</span>
                      </div>
                    </div>
                  </div>

                  {/* Retention Stats Section */}
                  <div className="bg-gray-200 shadow-sm">
                  <div className="flex gap-2 pt-2 px-3">
                    {[
                      { key: "retention_net_deposit", label: "Retention Net Deposit" },
                      { key: "retention_redeposit", label: "Retention Redeposit" },
                      { key: "retention_withdrawal", label: "Retention Withdrawal" },
                      { key: "retention_transaction", label: "Retention Transaction" }
                    ].map((tab) => (
                      <div
                        key={tab.key}
                        className={`text-gray-800 p-2 rounded-t-md cursor-pointer ${
                          agentStatsActiveTab === tab.key ? "bg-white font-medium" : ""
                        }`}
                        onClick={() => {
                          setAgentStatsActiveTab(tab.key);
                          fetchAgentStats(tab.key);
                        }}
                      >
                        {tab.label}
                      </div>
                    ))}
                  </div>

              {/* retention table */}
              <div className="bg-white px-1 py-1">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {agentStatsActiveTab === "retention_net_deposit" && (
                          <>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC ID</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC Name</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall</th>
                          </>
                        )}
                        {agentStatsActiveTab === "retention_redeposit" && (
                          <>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC ID</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC Name</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Amount</th>
                          </>
                        )}
                        {agentStatsActiveTab === "retention_withdrawal" && (
                          <>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC ID</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC Name</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Amount</th>
                          </>
                        )}
                        {agentStatsActiveTab === "retention_transaction" && (
                          <>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC ID</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">ASC Name</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Today Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Weekly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Monthly Amount</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Count</th>
                            <th className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider">Overall Amount</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {agentStatsData.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="text-center py-6 text-gray-500">
                            No data found.
                          </td>
                        </tr>
                      ) : (
                        agentStatsData.map((row, index) => (
                          <tr key={row.asc_id ?? row.asc_name ?? `agent-${index}`}>
                            {agentStatsActiveTab === "retention_net_deposit" && (
                              <>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_id ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_name ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_net_amount_today)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_net_amount_weekly)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_net_amount_monthly)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_net_amount_all)}</td>
                              </>
                            )}
                            {agentStatsActiveTab === "retention_redeposit" && (
                              <>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_id ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_name ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_today_redeposit_count ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_today_redeposit_amount)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_weekly_redeposit_count ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_weekly_redeposit_amount)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_monthly_redeposit_count ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_monthly_redeposit_amount)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_overall_redeposit_count ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_overall_redeposit_amount)}</td>
                              </>
                            )}
                            {agentStatsActiveTab === "retention_withdrawal" && (
                              <>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_id ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_name ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_withdrawal_count_today ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_withdrawal_amount_today)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_withdrawal_count_weekly ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_withdrawal_amount_weekly)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_month ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_transaction_amount_month)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_total ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_transaction_amount_total)}</td>
                              </>
                            )}
                            {agentStatsActiveTab === "retention_transaction" && (
                              <>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_id ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.asc_name ?? "Unassigned"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_today ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.transaction_amount_today)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_weekly ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_transaction_amount_weekly)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_month ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_transaction_amount_month)}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{row.retention_transaction_count_total ?? "0"}</td>
                                <td className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900">{fmtNum(row.retention_transaction_amount_total)}</td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
                  </div>
        )}
            </div>
          )}

          {/* Tabs & Table */}
          <div className="bg-gray-200 shadow-sm mt-2">
            <div className="flex gap-2 pt-2 px-3">
              {[
                { key: "first_deposit", label: "First Deposit (FTDs)" },
                { key: "redeposit", label: "Redeposit" },
                { key: "net_deposit", label: "Net Deposit" },
                { key: "total_withdrawal", label: "Withdrawals" }
              ].map((tab) => (
                <div
                  key={tab.key}
                  className={`text-gray-800 p-2 rounded-t-md cursor-pointer ${
                    activeTab === tab.key ? "bg-white font-medium" : ""
                  }`}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setPagination(p => ({ ...p, current_page: 1 }));
                  }}
                >
                  {tab.label}
                </div>
              ))}
            </div>

            <div className="bg-white px-1 py-1">
              <div className="overflow-x-auto">
                <table {...getTableProps()} className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    {headerGroups.map((headerGroup) => (
                      <tr {...headerGroup.getHeaderGroupProps()} key={headerGroup.id}>
                        {headerGroup.headers.map((column) => (
                          <th
                            key={column.id}
                            {...column.getHeaderProps(column.getSortByToggleProps())}
                            className="px-4 py-3 text-left border text-xs font-medium text-gray-500 uppercase tracking-wider"
                            style={{ width: column.width }}
                          >
                            <div className="flex items-center">
                              {column.render("Header")}
                              <span className="ml-1">
                                {column.isSorted ? (column.isSortedDesc ? <FiArrowDown size={14} /> : <FiArrowUp size={14} />) : ""}
                              </span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody {...getTableBodyProps()} className="bg-white divide-y divide-gray-200">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={columns.length} className="text-center py-6 text-gray-500">
                          No data found.
                        </td>
                      </tr>
                    ) : (
                      rows.map((row) => {
                        prepareRow(row);
                        return (
                          <tr {...row.getRowProps()} key={row.id}>
                            {row.cells.map((cell) => (
                              <td
                                key={cell.column.id}
                                {...cell.getCellProps()}
                                className="px-4 py-2 whitespace-nowrap text-sm border text-gray-900"
                              >
                                {cell.render("Cell")}
                              </td>
                            ))}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <button onClick={goToFirstPage} disabled={pagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                    <FiChevronsLeft size={18} />
                  </button>
                  <button onClick={goToPreviousPage} disabled={pagination.current_page === 1} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                    <FiChevronLeft size={18} />
                  </button>
                  <span className="text-sm text-gray-700">
                    Page <strong>{pagination.current_page}</strong> of <strong>{pagination.total_pages || 1}</strong>
                  </span>
                  <button onClick={goToNextPage} disabled={pagination.current_page === pagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                    <FiChevronRight size={18} />
                  </button>
                  <button onClick={goToLastPage} disabled={pagination.current_page === pagination.total_pages} className="px-2 py-1 text-gray-600 disabled:text-gray-300">
                    <FiChevronsRight size={18} />
                  </button>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">Show</span>
                  <select value={pagination.per_page} onChange={handlePageSizeChange} className="border rounded-md px-2 py-1 text-sm">
                    {[10, 20, 30, 40, 50].map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <span className="text-sm text-gray-700">entries</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Dashboard;