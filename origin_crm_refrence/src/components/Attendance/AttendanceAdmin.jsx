import React, { useEffect, useState, useMemo } from 'react';
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { ChevronLeft, ChevronRight, Download, Search, SearchX } from 'lucide-react';
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";

const AdminAttendanceTable = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageCount, setPageCount] = useState(0);
  const [lateStats, setLateStats] = useState([]);
  const animatedComponents = makeAnimated();
  const [daterange, setDaterange] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [filterSelectedValues, setSelectedValues] = useState({
    user: [],
    start_date: null,
    end_date: null
  });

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

  const fetchDropdownData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    }
  };

  const handleChange = (selectedOption, field) => {
    setSelectedValues({
      ...filterSelectedValues,
      [field]: selectedOption,
    });
  };

  const fetchData = async ({ pageIndex, pageSize, filters = {} }) => {
    try {
      setLoading(true);
      const payload = {
        type: 'admin',
        page: pageIndex + 1,
        per_page: pageSize,
        ...filters
      };

      const response = await apiInstance('/attendance.php', 'POST', payload);

      if (response?.status === 200) {
        const responseData = response.data?.data;
        setData(responseData?.records || []);
        setPageCount(responseData?.pagination?.total_pages || 0);
        setLateStats(responseData?.late_marks || []);
      } else {
        console.error('Error response:', response);
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchClick = () => {
    const filters = {
      user_ids: filterSelectedValues.user.map(user => user.value),
      start_date: daterange[0] ? daterange[0].toISOString().split('T')[0] : null,
      end_date: daterange[1] ? daterange[1].toISOString().split('T')[0] : null,
    };
    fetchData({ pageIndex: 0, pageSize, filters });
  };

  const handleResetFilters = () => {
    setSelectedValues({ user: [], start_date: null, end_date: null });
    setDaterange([]);
    fetchData({ pageIndex: 0, pageSize });
  };

  const handleExport = () => {
    console.log('Exporting data...');
  };

  const columns = useMemo(
    () => [
      { Header: 'Employee', accessor: 'name' },
      { Header: 'Date', accessor: 'at_date' },
      {
        Header: 'Start Time',
        accessor: 'start_time',
        Cell: ({ value }) => {
          const isLate = (time) => {
            const [hours, minutes] = time.split(':');
            return hours > 9 || (hours === '09' && minutes > '00');
          };
          return (
            <span className={`font-mono ${isLate(value) ? 'text-red-500 font-semibold' : ''}`}>
              {value}
            </span>
          );
        },
      },
      {
        Header: 'End Time',
        accessor: 'end_time',
        Cell: ({ value }) => <span className="font-mono">{value || '-'}</span>,
      },
    ],
    []
  );

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    prepareRow,
    page,
    canPreviousPage,
    canNextPage,
    pageOptions,
    gotoPage,
    nextPage,
    previousPage,
    setPageSize,
    state: { pageIndex, pageSize }
  } = useTable(
    {
      columns,
      data,
      initialState: { pageIndex: 0, pageSize: 10 },
      manualPagination: true,
      pageCount,
      autoResetPage: false,
    },
    useSortBy,
    usePagination
  );

  useEffect(() => {
    fetchDropdownData();
  }, []);

  useEffect(() => {
    fetchData({ pageIndex, pageSize });
  }, [pageIndex, pageSize]);

  return (
    <div className="w-full bg-gray-100 p-2">
      <div className="bg-white border border-gray-200 rounded">
        {/* Header */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-medium text-gray-800">Attendance Report</h2>
            <div className="flex gap-2">
              <button 
                onClick={handleExport}
                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <Download size={14} />
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-4 text-xs">
            {['user'].map((field) => (<Select key={field} options={dropdownData && dropdownData['users']?.map((item) => ({label: item.name, value: item.id,}))} isMulti closeMenuOnSelect={false} components={{ ...animatedComponents, Option }} styles={customStyles} value={filterSelectedValues[field]} onChange={(selectedOption) => handleChange(selectedOption, field)} placeholder="Select Users" className="w-48" />))}  
            <DateRangePicker value={daterange} setValue={setDaterange} placeholder="Select Date Range" />  
            <button onClick={handleSearchClick} className="px-3 py-1 bg-gray-800 text-white rounded flex items-center gap-1"><Search size={14} />Search</button>  
            <button onClick={handleResetFilters} className="px-3 py-1 border border-gray-300 rounded flex items-center gap-1">Reset</button>
          </div>
        </div>

        {/* Late Arrivals */}
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-sm font-medium text-gray-700 mb-2">Top Late Arrivals</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  {lateStats.map((stat) => (
                    <th 
                      key={stat.name} 
                      className="p-2 text-left font-medium text-gray-600 border-b border-gray-200"
                    >
                      {stat.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {lateStats.map((stat) => (
                    <td 
                      key={stat.name} 
                      className="p-2 text-gray-700 bg-red-50 border-b border-gray-100"
                    >
                      {stat.late_count} times
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Main Table */}
        <div className="overflow-x-auto">
          <table {...getTableProps()} className="w-full text-xs">
            <thead className="bg-gray-50">
              {headerGroups.map(headerGroup => (
                <tr {...headerGroup.getHeaderGroupProps()}>
                  {headerGroup.headers.map(column => (
                    <th
                      {...column.getHeaderProps(column.getSortByToggleProps())}
                      className="p-2 text-left font-medium text-gray-600 border-b border-gray-200"
                    >
                      <div className="flex items-center gap-1">
                        {column.render('Header')}
                        {column.isSorted && (
                          <span className="text-gray-400">
                            {column.isSortedDesc ? "↓" : "↑"}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody {...getTableBodyProps()}>
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-2 text-center text-gray-600">
                    Loading...
                  </td>
                </tr>
              ) : page.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-2 text-center text-gray-600">
                    No records found
                  </td>
                </tr>
              ) : (
                page.map(row => {
                  prepareRow(row);
                  return (
                    <tr {...row.getRowProps()} className="border-b border-gray-100 hover:bg-gray-50">
                      {row.cells.map(cell => (
                        <td {...cell.getCellProps()} className="p-2 text-gray-700">
                          {cell.render('Cell')}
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
        <div className="p-2 border-t border-gray-200 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => previousPage()}
              disabled={!canPreviousPage || loading}
              className="px-2 py-1 border border-gray-300 rounded flex items-center"
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <span className="text-gray-600">
              Page {pageIndex + 1} of {Math.max(1, pageCount)}
            </span>
            <button
              onClick={() => nextPage()}
              disabled={!canNextPage || loading}
              className="px-2 py-1 border border-gray-300 rounded flex items-center"
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={e => setPageSize(Number(e.target.value))}
              className="px-2 py-1 border border-gray-300 rounded"
              disabled={loading}
            >
              {[10, 20, 30, 40, 50].map(size => (
                <option key={size} value={size}>
                  Show {size}
                </option>
              ))}
            </select>
            <span className="text-gray-600">
              Total Records: {data.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAttendanceTable;