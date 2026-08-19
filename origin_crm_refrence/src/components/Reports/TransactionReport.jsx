import React, { useState, useEffect, useMemo } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import apiInstance from "@api/apiInstance";

const TransactionReport = ({ graphData }) => {
  const [reportData, setReportData] = useState([]);
  const [loaderActive, setLoaderActive] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // New state for month/day toggle
  const [reportType, setReportType] = useState('month'); // 'month' or 'day'
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const fetchReportData = async () => {
    setLoaderActive(true);
    setError(null);
    try {
      let endpoint = '';
      const params = new URLSearchParams();
      
      if (reportType === 'month') {
        endpoint = '/agentTransactionReport.php';
        if (startDate) params.append('startDate', startDate);
        if (endDate) params.append('endDate', endDate);
      } else {
        endpoint = '/agentTransactionReportMonth.php';
        params.append('month', selectedMonth);
        params.append('year', selectedYear);
      }

      const response = await apiInstance(`${endpoint}?${params.toString()}`, 'POST');
      if (response) {
        setReportData(response?.data?.data);
      } else {
        setError(response.error || 'Failed to fetch data');
      }
    } catch (error) {
      console.error('Error fetching transaction report:', error);
      setError('Network error occurred while fetching data');
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    // If graphData is provided from Dashboard, use it
    if (graphData && graphData.length > 0 && reportType === 'month') {
      setReportData(graphData);
      setLoaderActive(false);
    } else {
      fetchReportData();
    }
  }, [startDate, endDate, graphData, reportType, selectedMonth, selectedYear]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let filteredData = reportData;
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filteredData = reportData.filter(row => {
        if (statusFilter === 'active') {
          return row.user_active === 'Y';
        } else if (statusFilter === 'inactive') {
          return row.user_active !== 'Y';
        }
        return true;
      });
    }

    if (!sortConfig.key) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }

      const aStr = String(aValue).toLowerCase();
      const bStr = String(bValue).toLowerCase();
      
      if (sortConfig.direction === 'asc') {
        return aStr.localeCompare(bStr);
      } else {
        return bStr.localeCompare(aStr);
      }
    });
  }, [reportData, sortConfig, statusFilter]);

  const formatNumber = (amount) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return <ChevronUp className="w-4 h-4 text-gray-400" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ChevronUp className="w-4 h-4 text-blue-600" />
      : <ChevronDown className="w-4 h-4 text-blue-600" />;
  };

  const exportToCSV = () => {
    if (!reportData.length) return;

    let headers = ['Agent Name', 'Status'];
    let csvContent = '';

    if (reportType === 'month') {
      headers = [...headers, 'January', 'February', 'March', 'April', 'May', 'June', 
                  'July', 'August', 'September', 'October', 'November', 'December', 'Total'];
      
      csvContent = [
        headers.join(','),
        ...reportData.map(row => [
          `"${row.Name}"`,
          row.user_active ? 'Active' : 'Inactive',
          row.January, row.February, row.March, row.April, row.May, row.June,
          row.July, row.August, row.September, row.October, row.November, row.December,
          row.Total
        ].join(','))
      ].join('\n');
    } else {
      // For daily report, dynamically add day columns
      const dayColumns = Object.keys(reportData[0] || {}).filter(key => key.startsWith('Day_'));
      headers = [...headers, ...dayColumns, 'Monthly_Total'];
      
      csvContent = [
        headers.join(','),
        ...reportData.map(row => [
          `"${row.Name}"`,
          row.user_active ? 'Active' : 'Inactive',
          ...dayColumns.map(day => row[day]),
          row.Monthly_Total
        ].join(','))
      ].join('\n');
    }

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transaction-report-${reportType}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const totalsByMonth = useMemo(() => {
    if (!reportData.length) return {};
    
    return reportData.reduce((acc, row) => {
      if (reportType === 'month') {
        acc.January = (acc.January || 0) + row.January;
        acc.February = (acc.February || 0) + row.February;
        acc.March = (acc.March || 0) + row.March;
        acc.April = (acc.April || 0) + row.April;
        acc.May = (acc.May || 0) + row.May;
        acc.June = (acc.June || 0) + row.June;
        acc.July = (acc.July || 0) + row.July;
        acc.August = (acc.August || 0) + row.August;
        acc.September = (acc.September || 0) + row.September;
        acc.October = (acc.October || 0) + row.October;
        acc.November = (acc.November || 0) + row.November;
        acc.December = (acc.December || 0) + row.December;
        acc.Total = (acc.Total || 0) + row.Total;
      } else {
        // For daily report
        Object.keys(row).forEach(key => {
          if (key.startsWith('Day_') || key === 'Monthly_Total') {
            acc[key] = (acc[key] || 0) + row[key];
          }
        });
      }
      return acc;
    }, {});
  }, [reportData, reportType]);

  const getMonthName = (monthNum) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthNum - 1];
  };

  const getTableHeaders = () => {
    if (reportType === 'month') {
      return ['January', 'February', 'March', 'April', 'May', 'June', 
              'July', 'August', 'September', 'October', 'November', 'December'];
    } else {
      // For daily report, get day columns dynamically
      if (reportData.length > 0) {
        return Object.keys(reportData[0]).filter(key => key.startsWith('Day_')).sort();
      }
      return [];
    }
  };

  const getTotalColumn = () => {
    return reportType === 'month' ? 'Total' : 'Monthly_Total';
  };

  return (
    <div className="p-4 bg-white">
      <div className="w-full">
        {/* Header */}
        <div className="mb-4 border-b pb-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-black">Transaction Report</h1>
              <p className="text-sm text-gray-600">
                {reportType === 'month' ? 'Monthly' : 'Daily'} transaction summary by agent
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={fetchReportData}
                disabled={loaderActive}
                className="px-4 py-2 bg-blue-600 text-white border border-blue-600 hover:bg-blue-700 disabled:opacity-50"
              >
                {loaderActive ? 'Loading...' : 'Refresh'}
              </button>
              <button
                onClick={exportToCSV}
                disabled={!reportData.length}
                className="px-4 py-2 bg-green-600 text-white border border-green-600 hover:bg-green-700 disabled:opacity-50"
              >
                Export CSV
              </button>
              <button
                onClick={() => setViewMode(viewMode === 'table' ? 'graph' : 'table')}
                disabled={!reportData.length}
                className="px-4 py-2 bg-purple-600 text-white border border-purple-600 hover:bg-purple-700 disabled:opacity-50"
              >
                {viewMode === 'table' ? 'Graph View' : 'Table View'}
              </button>
            </div>
          </div>

          {/* Report Type Toggle */}
          <div className="mt-4 flex items-center space-x-6">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Report Type:</label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="reportType"
                  value="month"
                  checked={reportType === 'month'}
                  onChange={(e) => setReportType(e.target.value)}
                  className="form-radio text-blue-600"
                />
                <span className="text-sm text-gray-700">Month Wise</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  name="reportType"
                  value="day"
                  checked={reportType === 'day'}
                  onChange={(e) => setReportType(e.target.value)}
                  className="form-radio text-blue-600"
                />
                <span className="text-sm text-gray-700">Day Wise</span>
              </label>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Filter Controls */}
        {!loaderActive && (
          <div className="mb-4 flex items-center space-x-4">
            {reportType === 'month' ? (
              <div className="flex items-center space-x-4">
                <label htmlFor="startDate" className="text-sm font-medium text-gray-700">
                  Start Date:
                </label>
                <input
                  type="date"
                  id="startDate"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <label htmlFor="endDate" className="text-sm font-medium text-gray-700">
                  End Date:
                </label>
                <input
                  type="date"
                  id="endDate"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <label htmlFor="monthSelect" className="text-sm font-medium text-gray-700">
                  Month:
                </label>
                <select
                  id="monthSelect"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {getMonthName(i + 1)}
                    </option>
                  ))}
                </select>
                <label htmlFor="yearSelect" className="text-sm font-medium text-gray-700">
                  Year:
                </label>
                <select
                  id="yearSelect"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {Array.from({ length: 10 }, (_, i) => {
                    const year = new Date().getFullYear() - 5 + i;
                    return (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
            <label htmlFor="statusFilter" className="text-sm font-medium text-gray-700">
              Filter by Status:
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Users</option>
              <option value="active">Active Users</option>
              <option value="inactive">Inactive Users</option>
            </select>
          </div>
        )}

        {/* Loading State */}
        {loaderActive && (
          <div className="p-8 text-center">
            <span className="text-lg text-gray-600">Loading transaction data...</span>
          </div>
        )}

        {/* Report Table */}
        {!loaderActive && reportData.length > 0 && viewMode === 'table' && (
          <div className="border border-gray-300">
            {reportType === 'day' ? (
              // Day-wise view with horizontal scroll
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-max">
                  <thead>
                    <tr className="bg-gray-100">
                      <th 
                        className="border border-gray-300 px-4 py-3 text-left text-sm font-bold text-black cursor-pointer hover:bg-gray-200 sticky left-0 bg-gray-100 z-20 w-[192px]"
                        onClick={() => handleSort('Name')}
                      >
                        Agent Name {getSortIcon('Name')}
                      </th>
                      <th 
                        className="border border-gray-300 px-4 py-3 text-left text-sm font-bold text-black cursor-pointer hover:bg-gray-200 w-[128px]"
                        onClick={() => handleSort('user_active')}
                      >
                        Status {getSortIcon('user_active')}
                      </th>
                      {getTableHeaders().map(header => (
                        <th 
                          key={header}
                          className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black cursor-pointer hover:bg-gray-200 min-w-[80px]"
                          onClick={() => handleSort(header)}
                        >
                          {header.replace('Day_', '')} {getSortIcon(header)}
                        </th>
                      ))}
                      <th 
                        className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black cursor-pointer hover:bg-gray-200 bg-gray-200 sticky right-0 z-20 w-[120px]"
                        onClick={() => handleSort(getTotalColumn())}
                      >
                        Total {getSortIcon(getTotalColumn())}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedData.map((row, index) => (
                      <tr key={row.added_by} className={index % 2 === 0 ? 'bg-white' : 'bg-white'}>
                        <td className={`border border-gray-300 px-4 py-3 text-sm text-black sticky left-0 z-10 w-[192px] ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                          {row.Name}
                        </td>
                        <td className={`border border-gray-300 px-4 py-3 text-sm text-black w-[128px] ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                          {row.user_active === 'Y' ? 'Active' : 'Inactive'}
                        </td>
                        {getTableHeaders().map(header => (
                          <td key={header} className="border border-gray-300 px-4 py-3 text-right text-sm text-black min-w-[80px]">
                            {formatNumber(row[header])}
                          </td>
                        ))}
                        <td className={`border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black sticky right-0 z-10 w-[120px] ${index % 2 === 0 ? 'bg-gray-100' : 'bg-gray-200'}`}>
                          {formatNumber(row[getTotalColumn()])}
                        </td>
                      </tr>
                    ))}
                    
                    {/* Totals Row */}
                    <tr className="bg-gray-200 font-bold">
                      <td className="border border-gray-300 px-4 py-3 text-sm font-bold text-black sticky left-0 bg-gray-200 z-10 w-[192px]">
                        GRAND TOTAL
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-sm font-bold text-black w-[128px]">
                        {/* Empty cell for Status column in total row */}
                      </td>
                      {getTableHeaders().map(header => (
                        <td key={header} className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black min-w-[80px]">
                          {formatNumber(totalsByMonth[header] || 0)}
                        </td>
                      ))}
                      <td className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black bg-gray-300 sticky right-0 z-10 w-[120px]">
                        {formatNumber(totalsByMonth[getTotalColumn()] || 0)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              // Month-wise view (original layout)
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th 
                      className="border border-gray-300 px-4 py-3 text-left text-sm font-bold text-black cursor-pointer hover:bg-gray-200"
                      onClick={() => handleSort('Name')}
                    >
                      Agent Name {getSortIcon('Name')}
                    </th>
                    <th 
                      className="border border-gray-300 px-4 py-3 text-left text-sm font-bold text-black cursor-pointer hover:bg-gray-200"
                      onClick={() => handleSort('user_active')}
                    >
                      Status {getSortIcon('user_active')}
                    </th>
                    {getTableHeaders().map(header => (
                      <th 
                        key={header}
                        className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black cursor-pointer hover:bg-gray-200"
                        onClick={() => handleSort(header)}
                      >
                        {header.substr(0, 3)} {getSortIcon(header)}
                      </th>
                    ))}
                    <th 
                      className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black cursor-pointer hover:bg-gray-200 bg-gray-200"
                      onClick={() => handleSort(getTotalColumn())}
                    >
                      Total {getSortIcon(getTotalColumn())}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedData.map((row, index) => (
                    <tr key={row.added_by} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="border border-gray-300 px-4 py-3 text-sm text-black">
                        {row.Name}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-sm text-black">
                        {row.user_active === 'Y' ? 'Active' : 'Inactive'}
                      </td>
                      {getTableHeaders().map(header => (
                        <td key={header} className="border border-gray-300 px-4 py-3 text-right text-sm text-black">
                          {formatNumber(row[header])}
                        </td>
                      ))}
                      <td className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black bg-gray-100">
                        {formatNumber(row[getTotalColumn()])}
                      </td>
                    </tr>
                  ))}
                  
                  {/* Totals Row */}
                  <tr className="bg-gray-200 font-bold">
                    <td className="border border-gray-300 px-4 py-3 text-sm font-bold text-black sticky left-0 bg-gray-200 z-10 w-[192px]">
                      GRAND TOTAL
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-sm font-bold text-black w-[128px]">
                      {/* Empty cell for Status column in total row */}
                    </td>
                    {getTableHeaders().map(header => (
                      <td key={header} className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black">
                        {formatNumber(totalsByMonth[header] || 0)}
                      </td>
                    ))}
                    <td className="border border-gray-300 px-4 py-3 text-right text-sm font-bold text-black bg-gray-300">
                      {formatNumber(totalsByMonth[getTotalColumn()] || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Graph View */}
        {!loaderActive && reportData.length > 0 && viewMode === 'graph' && (
          <div className="border border-gray-300 p-6 bg-white">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-black mb-4">Performance Statistics</h2>
              
              {/* Top Performers */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                  <h3 className="text-sm font-semibold text-blue-800 mb-2">Top Performer</h3>
                  <div className="text-2xl font-bold text-blue-900">
                    {sortedData.length > 0 ? sortedData[0].Name : 'N/A'}
                  </div>
                  <div className="text-sm text-blue-700">
                    ₹{formatNumber(sortedData.length > 0 ? sortedData[0][getTotalColumn()] : 0)}
                  </div>
                </div>
                
                <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                  <h3 className="text-sm font-semibold text-green-800 mb-2">Active Agents</h3>
                  <div className="text-2xl font-bold text-green-900">
                    {sortedData.filter(row => row.user_active === 'Y').length}
                  </div>
                  <div className="text-sm text-green-700">
                    of {sortedData.length} total
                  </div>
                </div>
                
                <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg">
                  <h3 className="text-sm font-semibold text-purple-800 mb-2">Average Performance</h3>
                  <div className="text-2xl font-bold text-purple-900">
                    ₹{formatNumber(sortedData.length > 0 ? totalsByMonth[getTotalColumn()] / sortedData.length : 0)}
                  </div>
                  <div className="text-sm text-purple-700">
                    per agent
                  </div>
                </div>
              </div>

              {/* Performance Chart */}
              <div className="mb-8">
                <h3 className="text-md font-semibold text-black mb-4">
                  {reportType === 'month' ? 'Monthly' : `Daily (${getMonthName(selectedMonth)} ${selectedYear})`} Performance Overview
                </h3>
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                  <div className={`grid gap-2 ${reportType === 'month' ? 'grid-cols-12' : 'grid-cols-31'}`}>
                    {getTableHeaders().map(header => {
                      const total = totalsByMonth[header] || 0;
                      const maxTotal = Math.max(...Object.values(totalsByMonth).filter(val => typeof val === 'number'));
                      const height = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
                      
                      return (
                        <div key={header} className="text-center">
                          <div className="text-xs text-gray-600 mb-1">
                            {reportType === 'month' ? header.substr(0, 3) : header.replace('Day_', '')}
                          </div>
                          <div className="relative bg-gray-200 rounded-t-sm" style={{ height: '120px' }}>
                            <div 
                              className="absolute bottom-0 w-full bg-blue-600 rounded-t-sm transition-all duration-300"
                              style={{ height: `${height}%` }}
                            ></div>
                          </div>
                          <div className="text-xs font-medium text-black mt-1">
                            ₹{formatNumber(total)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Performance Rankings */}
              <div>
                <h3 className="text-md font-semibold text-black mb-4">Agent Performance Rankings</h3>
                <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                  {sortedData.slice(0, 10).map((row, index) => (
                    <div key={row.added_by} className={`flex items-center justify-between p-3 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          index === 0 ? 'bg-yellow-100 text-yellow-800' :
                          index === 1 ? 'bg-gray-100 text-gray-800' :
                          index === 2 ? 'bg-orange-100 text-orange-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {index + 1}
                        </div>
                        <div>
                          <div className="font-medium text-black">{row.Name}</div>
                          <div className="text-sm text-gray-600">
                            {row.user_active === 'Y' ? 'Active' : 'Inactive'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-black">₹{formatNumber(row[getTotalColumn()])}</div>
                        <div className="text-sm text-gray-600">
                          {((row[getTotalColumn()] / totalsByMonth[getTotalColumn()]) * 100).toFixed(1)}% of total
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* No Data State */}
        {!loaderActive && !error && reportData.length === 0 && (
          <div className="p-12 text-center border border-gray-300">
            <h3 className="text-lg font-bold text-black mb-2">No Transaction Data</h3>
            <p className="text-gray-600">There are no transactions to display for the selected period.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionReport;