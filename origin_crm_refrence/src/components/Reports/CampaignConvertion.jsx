import { useState, useEffect } from 'react';
import { Download, RefreshCw, Filter, Calendar, DollarSign, Users, CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';

const TransactionConversionReport = () => {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [selectedSource, setSelectedSource] = useState('all');
  const [sources, setSources] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'transaction_date', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(25);
  
  // Fetch data from the endpoint
  useEffect(() => {
    fetchTransactionData();
  }, []);
  
  const fetchTransactionData = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://crm.twmresearchalert.com/gateway/convertionPaymentReport.php');
      const data = await response.json();
      
      if (data.status === 'error') {
        throw new Error(data.message);
      }
      
      setReportData(data);
      
      // Extract unique UTC sources for the filter
      const uniqueSources = new Set(['all']);
      
      if (data.data.matches) {
        data.data.matches.forEach(match => {
          uniqueSources.add(match.source_utc);
        });
      }
      
      uniqueSources.add('excel_leads'); // Always add excel_leads option
      setSources(Array.from(uniqueSources));
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIcon = (columnName) => {
    if (sortConfig.key !== columnName) return null;
    
    return sortConfig.direction === 'asc' ? 
      <ChevronUp className="inline-block w-4 h-4 ml-1" /> : 
      <ChevronDown className="inline-block w-4 h-4 ml-1" />;
  };
  
  // Calculate UTC category totals
  const calculateUtcTotals = () => {
    if (!reportData || !reportData.data) return [];
    
    const utcTotals = {};
    let overallTotal = 0;
    
    // Process matched transactions
    if (reportData.data.matches) {
      reportData.data.matches.forEach(match => {
        const utc = match.source_utc;
        const amount = parseFloat(match.transaction.amount);
        
        if (!utcTotals[utc]) {
          utcTotals[utc] = {
            name: utc,
            count: 0,
            amount: 0
          };
        }
        
        utcTotals[utc].count++;
        utcTotals[utc].amount += amount;
        overallTotal += amount;
      });
    }
    
    // Process unmatched transactions (excel_leads)
    if (reportData.data.unmatched_transactions) {
      if (!utcTotals['excel_leads']) {
        utcTotals['excel_leads'] = {
          name: 'excel_leads',
          count: 0,
          amount: 0
        };
      }
      
      reportData.data.unmatched_transactions.forEach(unmatched => {
        const amount = parseFloat(unmatched.transaction.amount);
        utcTotals['excel_leads'].count++;
        utcTotals['excel_leads'].amount += amount;
        overallTotal += amount;
      });
    }
    
    // Calculate percentages
    const result = Object.values(utcTotals).map(utc => ({
      ...utc,
      percentage: overallTotal > 0 ? (utc.amount / overallTotal) * 100 : 0
    }));
    
    return { categories: result, overallTotal };
  };
  
  // Filter transactions based on date range and source
  const getFilteredTransactions = () => {
    if (!reportData || !reportData.data) return [];
    
    let allTransactions = [];
    
    // Add matched transactions
    if (reportData.data.matches) {
      allTransactions = [...allTransactions, ...reportData.data.matches.map(match => ({
        ...match,
        isMatched: true
      }))];
    }
    
    // Add unmatched transactions
    if (reportData.data.unmatched_transactions) {
      allTransactions = [...allTransactions, ...reportData.data.unmatched_transactions.map(unmatched => ({
        transaction: unmatched.transaction,
        source_utc: 'excel_leads',
        last_five_digits: unmatched.last_five_digits,
        isMatched: false
      }))];
    }
    
    // Apply date filter
    if (dateRange.startDate || dateRange.endDate) {
      allTransactions = allTransactions.filter(item => {
        const transactionDate = new Date(item.transaction.transaction_date);
        
        if (dateRange.startDate && new Date(dateRange.startDate) > transactionDate) {
          return false;
        }
        
        if (dateRange.endDate && new Date(dateRange.endDate) < transactionDate) {
          return false;
        }
        
        return true;
      });
    }
    
    // Apply source filter
    if (selectedSource !== 'all') {
      allTransactions = allTransactions.filter(item => 
        item.source_utc === selectedSource
      );
    }
    
    // Apply sorting
    allTransactions.sort((a, b) => {
      let valueA, valueB;
      
      // Handle different data structures
      if (sortConfig.key.includes('.')) {
        const [parentKey, childKey] = sortConfig.key.split('.');
        valueA = a[parentKey][childKey];
        valueB = b[parentKey][childKey];
      } else {
        valueA = a[sortConfig.key];
        valueB = b[sortConfig.key];
      }
      
      // Handle date sorting
      if (sortConfig.key === 'transaction.transaction_date') {
        valueA = new Date(valueA);
        valueB = new Date(valueB);
      }
      
      // Handle numeric sorting
      if (sortConfig.key === 'transaction.amount') {
        valueA = parseFloat(valueA);
        valueB = parseFloat(valueB);
      }
      
      if (valueA < valueB) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
    
    return allTransactions;
  };
  
  const filteredTransactions = reportData ? getFilteredTransactions() : [];
  const { categories: utcCategories, overallTotal } = reportData ? calculateUtcTotals() : { categories: [], overallTotal: 0 };
  
  // Format amount in rupees
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  };
  
  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Handle date filter change
  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange(prev => ({ ...prev, [name]: value }));
  };
  
  // Clear filters
  const clearFilters = () => {
    setDateRange({ startDate: '', endDate: '' });
    setSelectedSource('all');
  };
  
  // Calculate filtered data summary
  const calculateFilteredSummary = () => {
    let matchedCount = 0;
    let unmatchedCount = 0;
    let totalAmount = 0;
    
    filteredTransactions.forEach(transaction => {
      if (transaction.isMatched) {
        matchedCount++;
      } else {
        unmatchedCount++;
      }
      totalAmount += parseFloat(transaction.transaction.amount);
    });
    
    return {
      totalCount: matchedCount + unmatchedCount,
      matchedCount,
      unmatchedCount,
      totalAmount
    };
  };
  
  const filteredSummary = calculateFilteredSummary();
  
  // Add pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTransactions = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);
  
  // Add CSV export functionality
  const exportToCSV = () => {
    if (!filteredTransactions.length) return;

    // Define CSV headers
    const headers = [
      'Transaction ID',
      'Amount',
      'Transaction Date',
      'Phone Number',
      'Source',
      'Matched Pattern',
      'Status'
    ];

    // Format transaction data for CSV
    const csvData = filteredTransactions.map(transaction => [
      transaction.transaction.transaction_id,
      transaction.transaction.amount,
      formatDate(transaction.transaction.transaction_date),
      transaction.isMatched ? transaction.form_submission.phone : 'Not Found',
      transaction.source_utc === 'excel_leads' ? 'Excel Leads' : transaction.source_utc,
      transaction.isMatched ? transaction.matched_pattern : transaction.last_five_digits,
      transaction.isMatched ? 'Matched' : 'Unmatched'
    ]);

    // Combine headers and data
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `transaction_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center">
          <RefreshCw className="w-12 h-12 animate-spin text-blue-600" />
          <p className="mt-4 text-lg font-medium text-gray-700">Loading report data...</p>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <XCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">
              Error: {error}
            </p>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="w-full bg-gray-50 min-h-screen">
      <div className="w-full py-3 px-4">
        <div className="px-4 py-3 sm:px-6">
          <h1 className="text-2xl font-bold text-gray-900">Transaction Conversion Report</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Comprehensive analysis of transaction data and source attribution
          </p>
        </div>
        
        {/* Filter Section */}
        <div className="bg-white shadow sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <Filter className="w-5 h-5 mr-2" /> Filter Transactions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">Start Date</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    name="startDate"
                    id="startDate"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    value={dateRange.startDate}
                    onChange={handleDateChange}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">End Date</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    name="endDate"
                    id="endDate"
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md"
                    value={dateRange.endDate}
                    onChange={handleDateChange}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="source" className="block text-sm font-medium text-gray-700">Source</label>
                <select
                  id="source"
                  name="source"
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                >
                  {sources.map(source => (
                    <option key={source} value={source}>{source === 'all' ? 'All Sources' : source === 'excel_leads' ? 'Excel Leads' : source}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="mr-3 bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={fetchTransactionData}
                className="bg-blue-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 flex items-center"
              >
                <RefreshCw className="w-4 h-4 mr-2" /> Refresh Data
              </button>
            </div>
          </div>
        </div>
        
        {/* Overall Summary */}
        <div className="bg-white overflow-hidden shadow sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Overall Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-200">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
                      <DollarSign className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Total Amount</dt>
                        <dd className="text-lg font-semibold text-gray-900">{formatAmount(overallTotal)}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-200">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
                      <Users className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Total Transactions</dt>
                        <dd className="text-lg font-semibold text-gray-900">
                          {reportData.data.match_count + (reportData.data.unmatched_count || 0)}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-200">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-indigo-500 rounded-md p-3">
                      <CheckCircle className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Matched Transactions</dt>
                        <dd className="text-lg font-semibold text-gray-900">{reportData.data.match_count}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-white overflow-hidden shadow rounded-lg border border-gray-200">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-yellow-500 rounded-md p-3">
                      <XCircle className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Unmatched Transactions</dt>
                        <dd className="text-lg font-semibold text-gray-900">{reportData.data.unmatched_count || 0}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Filter Results Summary */}
        {(dateRange.startDate || dateRange.endDate || selectedSource !== 'all') && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">Filter Results</h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    Found {filteredSummary.totalCount} transactions ({filteredSummary.matchedCount} matched, {filteredSummary.unmatchedCount} unmatched)
                    with a total amount of {formatAmount(filteredSummary.totalAmount)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* UTC Category Totals */}
        <div className="bg-white shadow sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Totals by Source Category</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Source
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Transaction Count
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Amount
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Percentage of Total
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {utcCategories.map((category, index) => (
                    <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {category.name === 'excel_leads' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Excel Leads
                          </span>
                        ) : category.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {category.count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatAmount(category.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center">
                          <span className="mr-2">{category.percentage.toFixed(2)}%</span>
                          <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div 
                              className="bg-blue-600 h-2.5 rounded-full" 
                              style={{ width: `${category.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr>
                    <th scope="row" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                      {utcCategories.reduce((sum, cat) => sum + cat.count, 0)}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatAmount(overallTotal)}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                      100%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
        
        {/* Transaction Details section with pagination */}
        <div className="bg-white shadow sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Transaction Details</h2>
              <button
                type="button"
                onClick={exportToCSV}
                disabled={!filteredTransactions.length}
                className={`flex items-center px-4 py-2 border text-sm font-medium rounded-md shadow-sm ${
                  filteredTransactions.length
                    ? 'bg-green-600 text-white hover:bg-green-700 border-transparent'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
                }`}
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th 
                      scope="col" 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('transaction.transaction_id')}
                    >
                      <div className="flex items-center">
                        Transaction ID {getSortIcon('transaction.transaction_id')}
                      </div>
                    </th>
                    <th 
                      scope="col" 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('transaction.amount')}
                    >
                      <div className="flex items-center">
                        Amount {getSortIcon('transaction.amount')}
                      </div>
                    </th>
                    <th 
                      scope="col" 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('transaction.transaction_date')}
                    >
                      <div className="flex items-center">
                        Transaction Date {getSortIcon('transaction.transaction_date')}
                      </div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Phone Number
                    </th>
                    <th 
                      scope="col" 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer"
                      onClick={() => handleSort('source_utc')}
                    >
                      <div className="flex items-center">
                        Source {getSortIcon('source_utc')}
                      </div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Matched Pattern
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {currentTransactions.map((transaction, index) => (
                    <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {transaction.transaction.transaction_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                        {formatAmount(transaction.transaction.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(transaction.transaction.transaction_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {transaction.isMatched ? (
                          transaction.form_submission.phone
                        ) : (
                          <span className="text-red-500">Not Found</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {transaction.source_utc === 'excel_leads' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Excel Leads
                          </span>
                        ) : (
                          transaction.source_utc
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {transaction.isMatched ? 
                          transaction.matched_pattern : 
                          transaction.last_five_digits
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredTransactions.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-gray-500">No transactions match your filter criteria.</p>
                </div>
              )}

              {/* Add pagination controls */}
              {filteredTransactions.length > 0 && (
                <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => paginate(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => paginate(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
                        <span className="font-medium">
                          {Math.min(indexOfLastItem, filteredTransactions.length)}
                        </span>{' '}
                        of <span className="font-medium">{filteredTransactions.length}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => paginate(currentPage - 1)}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                        >
                          <span className="sr-only">Previous</span>
                          <ChevronDown className="h-5 w-5 rotate-90" />
                        </button>
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNumber;
                          if (totalPages <= 5) {
                            pageNumber = i + 1;
                          } else if (currentPage <= 3) {
                            pageNumber = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNumber = totalPages - 4 + i;
                          } else {
                            pageNumber = currentPage - 2 + i;
                          }
                          
                          return (
                            <button
                              key={pageNumber}
                              onClick={() => paginate(pageNumber)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === pageNumber
                                  ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {pageNumber}
                            </button>
                          );
                        })}
                        <button
                          onClick={() => paginate(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50"
                        >
                          <span className="sr-only">Next</span>
                          <ChevronDown className="h-5 w-5 -rotate-90" />
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="text-center text-gray-500 text-sm py-4">
          Generated on {new Date().toLocaleDateString('en-IN', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </div>
      </div>
    </div>
  );
}

export default TransactionConversionReport;