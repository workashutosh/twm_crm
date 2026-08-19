import React, { useEffect, useState, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { RefreshCcw } from "lucide-react";
import { AppContext } from "@context/AppContext";

const UsersConvertedLeads = () => {
  const { activeUserData } = useContext(AppContext);
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({
    total_entries: 0,
    total_pages: 0,
    current_page: 1,
    per_page: 10
  });

  // Get user ID and remove "LNUSR" prefix if present
  const getUserId = () => {
    if (!activeUserData?.user_id) return null;
    const userId = activeUserData.user_id.toString();
    return userId.replace("LNUSR", "");
  };

  const fetchData = async () => {
    const userId = getUserId();
    if (!userId) {
      console.error('User ID not available');
      return;
    }

    setLoaderActive(true);
    try {
      // Format user ID as a number for the SQL IN clause
      const userIdNum = parseInt(userId, 10);
      if (isNaN(userIdNum)) {
        console.error('Invalid user ID format');
        setLoaderActive(false);
        return;
      }

      const requestData = {
        sales_users: `(${userIdNum})`, // Filter by the logged-in user's ID
        page: pagination?.current_page,
        per_page: pagination?.per_page
      };

      const response = await apiInstance('/converted_clients.php', 'POST', requestData);

      if (response?.data?.entries && response?.data?.pagination) {
        setData(response.data.entries);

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

  useEffect(() => {
    if (activeUserData?.user_id) {
      fetchData();
    }
  }, [activeUserData?.user_id, pagination.current_page, pagination.per_page]);

  const handleReload = async () => {
    setLoaderActive(true);
    try {
      await fetchData();
    } catch (error) {
      console.error('Error reloading data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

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

  const columns = React.useMemo(() => [
    { Header: "ID", accessor: "ID" },
    { Header: "Prev-ID", accessor: "prev_id" },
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
      Header: 'Conversion Agent',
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
  ], []);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
  } = useTable(
    {
      columns,
      data,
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

  return (
    <>
      {loaderActive && <LoaderComponent />}

      <div className="flex-1 w-full p-1 ">
        <div className="p-2 pb-2 rounded-md flex justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-800">Converted Leads</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="bg-[#0052CC] text-white p-1 flex gap-2 cursor-pointer text-sm"
              onClick={handleReload}
            >
              Reload
              <RefreshCcw size={16} />
            </button>
          </div>
        </div>

          <div>
            <div className="border bg-white shadow-sm rounded-md mt-1 overflow-hidden flex flex-col" style={{ maxHeight: 'calc(100vh - 144px)' }}>
             <div
               className="overflow-y-auto overflow-x-auto flex-1"
               style={{ 
                 maxHeight: '100vh', 
                 overflowY: 'scroll',
                 scrollbarColor: '#6b7280rgb(210, 211, 213)',
                 scrollbarWidth: 'thin'
               }}
             >
              <table {...getTableProps()} className="bg-white select-none w-full text-center">
                <thead className="sticky top-0 z-9">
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
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default UsersConvertedLeads;

