import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Search, Download, Filter, ChevronLeft, ChevronRight, SwitchCamera } from 'lucide-react';
import Select from 'react-select';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import DateRangePicker from '@common/DateRangePicker';
import { AppContext } from '@context/AppContext';
import LoaderComponent from '@components/common/LoaderComponent.jsx';
import apiInstance from '@api/apiInstance';
import BreakReportSection from './BreakReport'; // Make sure path is correct

const formatTime = (seconds) => {
  if (seconds < 60) {
    return `${seconds} second${seconds !== 1 ? 's' : ''}`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (remainingSeconds === 0) {
    return `${minutes} min${minutes !== 1 ? 's' : ''}`;
  }
  return `${minutes} min ${remainingSeconds} second${remainingSeconds !== 1 ? 's' : ''}`;
};

const CompactPieChart = ({ data }) => {
  const COLORS = ['#1C4E80', '#0A2472', '#001C55', '#00072D', '#092047'];
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border rounded shadow text-xs">
          <p className="font-medium">{payload[0].payload.name}</p>
          <p className="text-gray-600">{formatTime(payload[0].payload.total_time)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64 bg-gray-50 p-2 border border-gray-200">
      <h3 className="text-sm font-medium text-gray-700 mb-2">Break Type Distribution</h3>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="total_time"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={40}
            outerRadius={80}
            fill="#8884d8"
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
                stroke="#fff"
                strokeWidth={1}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            formatter={(value) => <span className="text-xs">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

const BreakReport = () => {
  const [loaderActive, setLoaderActive] = useState(false);
  const { activeUserData } = useContext(AppContext);
  const [dropdownData, setDropdownData] = useState(null);
  const [detailedData, setDetailedData] = useState([]);
  const [collectiveData, setCollectiveData] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [pieChartData, setChartData] = useState(null);
  const [renderedFilter, setRenderedFilter] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [filterSelectedValues, setSelectedValues] = useState({
    start_date: null,
    end_date: null,
    users: [],
    break_type: [],
  });
  const [showCollectiveView, setShowCollectiveView] = useState(false);
  const [showBreakReportSection, setShowBreakReportSection] = useState(false); // New state

  const detailedColumns = React.useMemo(
    () => [
      {
        Header: 'Employee',
        accessor: 'user_full_name',
      },
      {
        Header: 'Break Type',
        accessor: 'type',
      },
      {
        Header: 'Date',
        accessor: 'start_date',
      },
      {
        Header: 'Start Time',
        accessor: 'start_time',
      },
      {
        Header: 'End Time',
        accessor: 'end_time',
      },
      {
        Header: 'Duration',
        accessor: 'duration',
        Cell: ({ value }) => <span className="text-gray-700">{formatTime(value)}</span>,
      },
    ],
    []
  );

  const collectiveColumns = React.useMemo(
    () => [
      {
        Header: 'Employee',
        accessor: 'user_full_name',
      },
      {
        Header: 'Total Breaks',
        accessor: 'break_count',
      },
      {
        Header: 'Total Duration',
        accessor: 'total_duration',
        Cell: ({ value }) => <span className="text-gray-700">{formatTime(value)}</span>,
      },
    ],
    []
  );

  const handleChange = (selectedOption, field) => {
    setSelectedValues({
      ...filterSelectedValues,
      [field]: selectedOption,
    });
  };

  const handleSearchClick = () => {
    setCurrentPage(1);
    fetchData(1, rowsPerPage);
    setShowBreakReportSection(false); // Reset when generating new report
  };

  const handleResetFilters = () => {
    setSelectedValues({
      start_date: null,
      end_date: null,
      users: [],
      break_type: [],
    });
    setCurrentPage(1);
    fetchData(1, rowsPerPage);
    setShowBreakReportSection(false);
  };

  const fetchData = useCallback(
    async (page, pageSize) => {
      setLoaderActive(true);
      try {
        const response = await apiInstance('/break.php', 'POST', {
          ...renderedFilter,
          page,
          per_page: pageSize,
        });
        setDetailedData(response.data?.data || []);
        const collective = Object.values(
          response.data?.data.reduce((acc, curr) => {
            if (!acc[curr.user_full_name]) {
              acc[curr.user_full_name] = {
                user_full_name: curr.user_full_name,
                break_count: 0,
                total_duration: 0,
              };
            }
            acc[curr.user_full_name].break_count += 1;
            acc[curr.user_full_name].total_duration += parseInt(curr.duration);
            return acc;
          }, {})
        );
        setCollectiveData(collective);

        const breakTypes = Object.values(
          response.data?.data.reduce((acc, curr) => {
            if (!acc[curr.type]) {
              acc[curr.type] = {
                name: curr.type,
                total_time: 0,
              };
            }
            acc[curr.type].total_time += parseInt(curr.duration);
            return acc;
          }, {})
        );
        setChartData(breakTypes);

        setTotalRecords(response.data?.pagination?.total_records || 0);
        setTotalPages(response.data?.pagination?.total_pages || 0);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoaderActive(false);
      }
    },
    [renderedFilter]
  );

  const fetchReportData = async () => {
    setLoaderActive(true);
    try {
      const payload = {};
      if (filterSelectedValues.start_date) payload.start_date = filterSelectedValues.start_date;
      if (filterSelectedValues.end_date) payload.end_date = filterSelectedValues.end_date;

      const response = await apiInstance('/breakReport.php', 'POST', payload);
      setReportData(response.data);
    } catch (error) {
      console.error('Error fetching break report data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchDropdownData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
  }, []);

  useEffect(() => {
    fetchData(currentPage, rowsPerPage);
  }, [fetchData, currentPage, rowsPerPage]);

  useEffect(() => {
    const newRenderedFilter = {};
    Object.entries(filterSelectedValues).forEach(([key, values]) => {
      if (key === 'start_date' || key === 'end_date') {
        if (values) {
          newRenderedFilter[key] = values;
        }
      } else if (Array.isArray(values) && values.length > 0) {
        const formattedValues = values.map((item) => item.value || item).join("','");
        newRenderedFilter[key] = `('${formattedValues}')`;
      }
    });
    setRenderedFilter(newRenderedFilter);
  }, [filterSelectedValues]);

  const handleExport = () => {
    console.log('Exporting data...');
  };

  const getMostCommonBreakType = () => {
    if (!pieChartData || pieChartData.length === 0) return '-';
    return pieChartData.reduce((prev, current) =>
      prev.total_time > current.total_time ? prev : current
    ).name;
  };

  return (
    <div className="w-full bg-gray-100 p-4">
      {loaderActive && <LoaderComponent />}
      <div className="bg-white border border-gray-200 rounded">
        {/* Header */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-medium text-gray-800">Break Time Analysis Report</h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowCollectiveView(!showCollectiveView);
                  setShowBreakReportSection(false);
                }}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <SwitchCamera size={14} />
                {showCollectiveView ? 'Detailed View' : 'Collective View'}
              </button>
              <button
                onClick={handleExport}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <Download size={14} />
                Export
              </button>
              {/* New Button: Show Break Report Section */}
              <button
                onClick={() => {
                  setShowBreakReportSection(true);
                  setShowCollectiveView(false);
                }}
                className={`px-3 py-1 text-xs border rounded flex items-center gap-1 ${
                  showBreakReportSection
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 border-gray-300'
                }`}
              >
                <Filter size={14} />
                Break Report
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <div className="flex flex-wrap gap-2 text-xs">
            <DateRangePicker
              value={{
                startDate: filterSelectedValues.start_date,
                endDate: filterSelectedValues.end_date,
              }}
              setValue={(newDateRange) => {
                setSelectedValues((prev) => ({
                  ...prev,
                  start_date: newDateRange.startDate,
                  end_date: newDateRange.endDate,
                }));
              }}
              placeholder="Select Date Range"
            />
            <Select
              options={dropdownData?.users?.map((user) => ({
                label: user.name,
                value: user.id,
              }))}
              isMulti
              className="w-48"
              placeholder="Select Users"
              value={filterSelectedValues.users}
              onChange={(selected) => handleChange(selected, 'users')}
            />
            <Select
              options={dropdownData?.break_type?.map((type) => ({
                label: type,
                value: type,
              }))}
              isMulti
              className="w-48"
              placeholder="Break Type"
              value={filterSelectedValues.break_type}
              onChange={(selected) => handleChange(selected, 'break_type')}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSearchClick}
                className="px-3 py-1 bg-gray-800 text-white rounded flex items-center gap-1"
              >
                <Search size={14} />
                Generate Report
              </button>
              <button
                onClick={handleResetFilters}
                className="px-3 py-1 border border-gray-300 rounded flex items-center gap-1"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4 p-4 border-b border-gray-200">
          <div className="bg-gray-50 p-3 rounded border border-gray-200">
            <div className="text-xs text-gray-600">Total Breaks</div>
            <div className="text-lg font-medium">{totalRecords}</div>
          </div>
          <div className="bg-gray-50 p-3 rounded border border-gray-200">
            <div className="text-xs text-gray-600">Average Duration</div>
            <div className="text-lg font-medium">
              {pieChartData
                ? formatTime(
                    pieChartData.reduce((acc, curr) => acc + parseInt(curr.total_time), 0) /
                      pieChartData.length
                  )
                : '-'}
            </div>
          </div>
          <div className="bg-gray-50 p-3 rounded border border-gray-200">
            <div className="text-xs text-gray-600">Most Common Type</div>
            <div className="text-lg font-medium">{getMostCommonBreakType()}</div>
          </div>
          <div className="bg-gray-50 p-3 rounded border border-gray-200">
            <div className="text-xs text-gray-600">Total Duration</div>
            <div className="text-lg font-medium">
              {pieChartData
                ? formatTime(
                    pieChartData.reduce((acc, curr) => acc + parseInt(curr.total_time), 0)
                  )
                : '-'}
            </div>
          </div>
        </div>

        {/* Conditional Rendering: Show BreakReportSection OR Table + Pagination */}
        {showBreakReportSection ? (
          <div className="p-4 bg-gray-50 min-h-96">
            <BreakReportSection filterSelectedValues={filterSelectedValues} />
          </div>
        ) : (
          <>
            {/* Data Grid */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    {(showCollectiveView ? collectiveColumns : detailedColumns).map((column) => (
                      <th
                        key={column.accessor}
                        className="p-2 text-left font-medium text-gray-600 border-b border-gray-200"
                      >
                        {column.Header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(showCollectiveView ? collectiveData : detailedData).map((row, i) => (
                    <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                      {(showCollectiveView ? collectiveColumns : detailedColumns).map((column) => (
                        <td key={column.accessor} className="p-2">
                          {column.Cell ? column.Cell({ value: row[column.accessor] }) : row[column.accessor]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-2 border-t border-gray-200 flex justify-between items-center text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-2 py-1 border border-gray-300 rounded flex items-center"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <span className="text-gray-600">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 border border-gray-300 rounded flex items-center"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="text-gray-600">Total Records: {totalRecords}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BreakReport;