import React, { useEffect, useContext, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppContext } from "@context/AppContext";
import apiInstance from "@api/apiInstance";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from "react-table";
import TransactionReport from "@components/Reports/TransactionReport";
import {
  FiGrid,
  FiBarChart2,
  FiUsers,
  FiCheckSquare,
  FiTarget,
  FiDollarSign,
  FiCalendar,
  FiClock,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiArrowUp,
  FiArrowDown
} from 'react-icons/fi';

// Refined InfoCard Component
const InfoCard = ({ title, value, icon }) => (
  <div className="bg-white p-3 rounded-md shadow-sm border border-gray-200 flex flex-col h-full">
    <div className="flex justify-between items-center mb-1">
      <div className="text-xs font-medium text-gray-600 uppercase tracking-wide">{title}</div>
      <div className="text-blue-600">{icon}</div>
    </div>
    <div className="text-lg font-semibold text-gray-900 truncate" title={value}>{value}</div>
  </div>
);

const Dashboard = () => {
  const { activeUserData } = useContext(AppContext);
  const [loaderActive, setLoaderActive] = useState(true);
  const [reportData, setReportData] = useState([]);
  const [summaryData, setSummaryData] = useState({});
  const [graphData, setGraphData] = useState([]);
  const [viewMode, setViewMode] = useState("table");
  const navigate = useNavigate();

  useEffect(() => {
    const userPosition = String(activeUserData?.user_position ?? "");
    if (
      activeUserData &&
      userPosition !== "1" &&
      userPosition !== "2"
    ) {
      navigate("/salesDashhboard");
    }
  }, [activeUserData, navigate]);

  const formatNumber = (amount) => {
    const amountNum = Number(amount);
    if (isNaN(amountNum)) return '₹0';
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amountNum);
  };

  const fetchReportData = async () => {
    setLoaderActive(true);
    try {
      const [reportRes, dashboardRes] = await Promise.all([
        apiInstance('/admin_report.php', 'POST'),
        apiInstance('/adminDashboard.php', 'GET')
      ]);

      if (dashboardRes?.data?.status && dashboardRes.data.data) {
        setGraphData(dashboardRes.data.data);
      } else {
        console.warn("Graph data might be missing or in unexpected format:", dashboardRes?.data);
        setGraphData([]);
      }

      const data = reportRes?.data?.data || [];
      setReportData(data);

      const totals = data.reduce(
        (acc, curr) => {
          acc.total_assigned_leads += parseInt(curr.total_assigned_leads, 10) || 0;
          acc.total_tagged += parseInt(curr.tagged, 10) || 0;
          acc.tagged_today += parseInt(curr.tagged_today_per_user, 10) || 0;
          acc.assigned_today += parseInt(curr.assigned_today, 10) || 0;
          acc.total_amount += parseFloat(curr.total_amount_till_now_per_user) || 0;
          acc.total_amount_collected_today += parseFloat(curr.total_amount_today_per_user) || 0;
          acc.total_leads = parseInt(data[0]?.total_leads, 10) || 0;
          acc.amount_this_month = Number(curr.amount_this_month) || 0;
          return acc;
        },
        {
          total_assigned_leads: 0,
          total_tagged: 0,
          tagged_today: 0,
          assigned_today: 0,
          total_amount: 0,
          total_amount_collected_today: 0,
          amount_this_month: 0,
          total_leads: 0
        }
      );

      setSummaryData(totals);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    const userPosition = String(activeUserData?.user_position ?? "");
    if (userPosition === "1" || userPosition === "2") {
      fetchReportData();
    }
  }, [activeUserData]);

  const columns = useMemo(() => [
    { Header: "Name", accessor: "name", width: 150 },
    { Header: "Assigned", accessor: "total_assigned_leads", Cell: ({ value }) => value || 0, width: 80 },
    { Header: "Tagged", accessor: "tagged", Cell: ({ value }) => value || 0, width: 80 },
    { Header: "Tagged Today", accessor: "tagged_today_per_user", Cell: ({ value }) => value || 0, width: 100 },
    { Header: "Untagged", accessor: "non_tagged", Cell: ({ value }) => value || 0, width: 90 },
    { Header: "Total Collection", accessor: "total_amount_till_now_per_user", Cell: ({ value }) => value ? formatNumber(value) : '₹0', width: 130 },
    { Header: "Today Collection", accessor: "total_amount_today_per_user", Cell: ({ value }) => value ? formatNumber(value) : '₹0', width: 130 },
    { Header: "Today Followups", accessor: "total_followup_today", Cell: ({ value }) => value || 0, width: 120 },
  ], []);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
    canPreviousPage,
    canNextPage,
    pageOptions,
    pageCount,
    gotoPage,
    nextPage,
    previousPage,
    setPageSize,
    state: { pageIndex, pageSize },
  } = useTable(
    {
      columns,
      data: reportData,
      initialState: { pageIndex: 0, pageSize: 10 },
    },
    useSortBy,
    usePagination
  );


  return (
    <>
      {loaderActive && <LoaderComponent />}
      <section className="flex-1 p-4  min-h-screen">
        <div className=" mx-auto">
          {/* Header */}
          <div className="mb-4 flex justify-between items-center">
            <h1 className="text-xl font-semibold text-gray-800">Dashboard Overview</h1>
            <div className="flex items-center space-x-1 bg-gray-200 p-1 rounded-md">
              <button
                onClick={() => setViewMode("table")}
                className={`px-2 py-1 rounded-md text-sm font-medium flex items-center ${viewMode === "table" ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
                aria-label="Table View"
              >
                <FiGrid className="mr-1" size={14}/> Table
              </button>
              <button
                onClick={() => setViewMode("transaction")}
                className={`px-2 py-1 rounded-md text-sm font-medium flex items-center ${viewMode === "transaction" ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}
                aria-label="Transaction View"
              >
                <FiBarChart2 className="mr-1" size={14}/> Transaction
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3 mb-4">
            <InfoCard title="Total Leads" value={summaryData.total_leads || 0} icon={<FiUsers size={18} />} />
            <InfoCard title="Assigned" value={summaryData.total_assigned_leads || 0} icon={<FiTarget size={18} />} />
            <InfoCard title="Tagged" value={summaryData.total_tagged || 0} icon={<FiCheckSquare size={18} />} />
            <InfoCard title="Total Collection" value={formatNumber(summaryData.total_amount)} icon={<FiDollarSign size={18} />} />
            <InfoCard title="This Month" value={formatNumber(summaryData.amount_this_month)} icon={<FiCalendar size={18} />} />
            <InfoCard title="Today Collection" value={formatNumber(summaryData.total_amount_collected_today)} icon={<FiClock size={18} />} />
          </div>

          {/* Content Area */}
          <div className="bg-white rounded-md shadow-sm border border-gray-200">
            {viewMode === 'table' && (
              <>
                <div className="overflow-x-auto">
                  <table {...getTableProps()} className="w-full text-sm">
                    <thead className="bg-gray-50">
                      {headerGroups.map((headerGroup) => (
                        <tr {...headerGroup.getHeaderGroupProps()}>
                          {headerGroup.headers.map((column) => (
                            <th
                              {...column.getHeaderProps(column.getSortByToggleProps())}
                              className="px-3 py-2 text-left text-xs  font-medium text-gray-600 uppercase tracking-wide"
                              style={{ width: column.width }}
                            >
                              <div className="flex items-center">
                                {column.render("Header")}
                                {column.isSorted && (
                                  <span className="ml-1 text-gray-500">
                                    {column.isSortedDesc ? <FiArrowDown size={12} /> : <FiArrowUp size={12} />}
                                  </span>
                                )}
                              </div>
                            </th>
                          ))}
                        </tr>
                      ))}
                    </thead>
                    <tbody {...getTableBodyProps()} className="divide-y divide-gray-200">
                      {page.map((row) => {
                        prepareRow(row);
                        return (
                          <tr {...row.getRowProps()} className="hover:bg-gray-50">
                            {row.cells.map((cell) => (
                              <td {...cell.getCellProps()} className="px-3 py-2 text-gray-700" style={{ maxWidth: cell.column.width }}>
                                {cell.render("Cell")}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                      {page.length === 0 && !loaderActive && (
                        <tr>
                          <td colSpan={columns.length} className="text-center py-6 text-gray-500">No data available</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pageOptions.length > 1 && (
                  <div className="px-3 py-2 border-t border-gray-200 flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center space-x-1">
                      <button onClick={() => gotoPage(0)} disabled={!canPreviousPage} className="p-1 disabled:opacity-50 hover:bg-gray-100 rounded"><FiChevronsLeft size={16} /></button>
                      <button onClick={previousPage} disabled={!canPreviousPage} className="p-1 disabled:opacity-50 hover:bg-gray-100 rounded"><FiChevronLeft size={16} /></button>
                      <span>Page {pageIndex + 1} of {pageOptions.length}</span>
                      <button onClick={nextPage} disabled={!canNextPage} className="p-1 disabled:opacity-50 hover:bg-gray-100 rounded"><FiChevronRight size={16} /></button>
                      <button onClick={() => gotoPage(pageCount - 1)} disabled={!canNextPage} className="p-1 disabled:opacity-50 hover:bg-gray-100 rounded"><FiChevronsRight size={16} /></button>
                    </div>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="border border-gray-300 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {[5, 10, 15, 20].map((size) => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            {viewMode === 'transaction' && (
              <div className="p-4">
                <TransactionReport />
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};

export default Dashboard;