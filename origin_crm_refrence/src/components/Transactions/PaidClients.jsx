import React, { useState, useEffect, useCallback, useContext } from 'react';
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { CircleX, Search, SearchX, Columns3, UserPen, Undo2, ChevronLeft, ChevronRight, Download, Edit, Eye, X } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import { AppContext } from "@context/AppContext";

const PaidClients = () => {
    const [loaderActive, setLoaderActive] = useState(false);
    const [daterange, setDaterange] = useState({
        startDate: null,
        endDate: null,
    });
    const { activeUserData } = useContext(AppContext);
    const [activeTab, setActiveTab] = useState("paidClients"); 
    const [usersData, setUsersData] = useState(null);
    const [activeFilter, setActiveFilter] = useState(null);
    const [renderedFilter, setRenderedFilter] = useState(null);
    const [dropdownData, setDropdownData] = useState(null);
    const [tableData, setTableData] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(20);
    const [checkedLeads, setCheckedLeads] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [remark, setRemark] = useState(null);
    const [selectedRow, setSelectedRow] = useState(null);
    const [assignTo, setAssignTo] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarMode, setSidebarMode] = useState("view"); 
    const [transactionHistory, setTransactionHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [filterSelectedValues, setSelectedValues] = useState({
        start_date: null,
        end_date: null,
        users: []
    });
    const [columnVisibility, setColumnVisibility] = useState({
        name: true,
        amount: true,
        transaction_id: true,
        transaction_date: true,
        added_by: true
    });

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
                alert('Leads Reassigned Successfully!');
            }
        }
    };

    function formatIndianCurrency(number) {
        // Convert the number to a string
        let numStr = number.toString();
        
        // Split into integer and decimal parts (if any)
        let [integerPart, decimalPart] = numStr.split('.');
        
        // Add commas to the integer part according to Indian numbering system
        let lastThree = integerPart.slice(-3); // Last 3 digits
        let otherDigits = integerPart.slice(0, -3); // Remaining digits
        
        if (otherDigits !== '') {
            // Add commas every 2 digits from the right for the remaining part
            otherDigits = otherDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
            integerPart = otherDigits + ',' + lastThree;
        } else {
            integerPart = lastThree;
        }
        
        // Combine integer and decimal parts (if decimal exists)
        let formattedNumber = decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
        
        // Add the Rupee symbol
        return `₹ ${formattedNumber}`;
    }

    const fetchTransactionHistory = async (name, transactionId) => {
        setLoadingHistory(true);
        try {
            const response = await apiInstance(`/pc.php?name=${encodeURIComponent(name)}&number=${encodeURIComponent(transactionId)}`, 'GET');
            if (response.data?.status === 'success') {
                setTransactionHistory(response.data.data || []);
            } else {
                setTransactionHistory([]);
            }
        } catch (error) {
            console.error('Error fetching transaction history:', error);
            setTransactionHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    };

    const openSidebar = (row, mode) => {
        setSelectedRow(row);
        setSidebarMode(mode);
        setSidebarOpen(true);
        
        // Fetch transaction history when opening the sidebar in view mode
        if (mode === "view" && activeTab === "paidClients" && row.name && row.transaction_id) {
            fetchTransactionHistory(row.name, row.transaction_id);
        }
    };

    const closeSidebar = () => {
        setSidebarOpen(false);
        setSelectedRow(null);
        setTransactionHistory([]);
    };

    const paidClientsColumns = React.useMemo(
        () => [
            {
                Header: 'Name',
                accessor: 'name',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.name
            },
            {
                Header: 'Transaction ID',
                accessor: 'transaction_id',
                Cell: ({ value }) => {
                    if (!value) return 'None';
                    const phoneStr = String(value);
                    if (phoneStr.length > 3) {
                        const visiblePart = phoneStr.slice(0, -3);
                        return visiblePart + 'XXX';
                    }
                    return value;
                },
                show: columnVisibility.transaction_id
            },
            {
                Header: 'Total Amount',
                accessor: 'total_amount',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.amount
            },
            {
                Header: 'Added By',
                accessor: 'agent_name',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.added_by
            },
            {
                Header: 'Actions',
                id: 'actions',
                Cell: ({ row }) => (
                    <div className="flex space-x-2">
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                openSidebar(row.original, "view");
                            }}
                            className="p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                        >
                            <Eye size={16} />
                        </button>
                    </div>
                )
            }
        ],
        [checkedLeads, tableData]
    );

    const transactionsColumns = React.useMemo(
        () => [
            {
                Header: 'ID',
                accessor: 'id',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.id
            },
            {
                Header: 'Phone',
                accessor: 'phone',
                Cell: ({ value }) => {
                    if (!value) return 'None';
                    const phoneStr = String(value);
                    if (phoneStr.length > 3) {
                        const visiblePart = phoneStr.slice(0, -3);
                        return visiblePart + 'XXX';
                    }
                    return value;
                },
                show: columnVisibility.phone
            },
            {
                Header: 'Created At',
                accessor: 'created_at',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.created_at
            },
            {
                Header: 'Status',
                accessor: 'status',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.status
            },
            {
                Header: 'Added By',
                accessor: 'agent_name',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.agent_name
            },
            {
                Header: 'Package Amount',
                accessor: 'package_amount',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.package_amount
            },
            {
                Header: 'Investment Amount',
                accessor: 'investment_amount',
                Cell: ({ value }) => value || 'None',
                show: columnVisibility.investment_amount
            },
            {
                Header: 'Actions',
                id: 'actions',
                Cell: ({ row }) => (
                    <div className="flex space-x-2">
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                openSidebar(row.original, "view");
                            }}
                            className="p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                        >
                            <Eye size={16} />
                        </button>
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                openSidebar(row.original, "edit");
                            }}
                            className="p-1 bg-green-50 text-green-600 rounded hover:bg-green-100"
                        >
                            <Edit size={16} />
                        </button>
                    </div>
                )
            }
        ],
        [checkedLeads, tableData]
    );

    const columns = activeTab === "paidClients" ? paidClientsColumns : transactionsColumns;

    const handleChange = (selectedOption, field) => {
        setSelectedValues({
            ...filterSelectedValues,
            [field]: selectedOption,
        });
    };

    const {
        getTableProps,
        getTableBodyProps,
        headerGroups,
        page,
        prepareRow,
    } = useTable(
        {
            columns,
            data: tableData,
            manualPagination: true,
            pageCount: totalPages,
            initialState: { pageIndex: 0, pageSize: rowsPerPage },
        },
        useSortBy,
        usePagination
    );

    const handlePageChange = (newPage) => {
        setCurrentPage(newPage);
    };

    const handleRowsPerPageChange = (newSize) => {
        setRowsPerPage(newSize);
        setCurrentPage(1);
    };

    const handleResetFilters = () => {
        setSelectedValues({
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
    };

    const animatedComponents = makeAnimated();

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

    const fetchData = useCallback(async (page, pageSize) => {
        setLoaderActive(true);
        try {
            const response = await apiInstance('/pc.php', 'POST', {
                ...renderedFilter,
                page,
                per_page: pageSize,
                query_type: activeTab === "paidClients" ? "transactions" : "leads",
            });
            setTableData(response.data?.data || []);
            setTotalRecords(response.data?.pagination?.total_records || 0);
            setTotalPages(response.data?.pagination?.total_pages || 0);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoaderActive(false);
        }
    }, [renderedFilter, activeTab]);

    const fetchDropdownData = async () => {
        setLoaderActive(true);
        try {
            const response = await apiInstance('/dropdowndata.php', 'POST');
            setDropdownData(response.data);
            setUsersData(response.data.users);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoaderActive(false);
        }
    };

    useEffect(() => {
        fetchData(currentPage, rowsPerPage);
    }, [fetchData, currentPage, rowsPerPage]);

    useEffect(() => {
        fetchDropdownData();
    }, []);

    useEffect(() => {
        const newRenderedFilter = {};
        Object.keys(filterSelectedValues).forEach(key => {
            const values = filterSelectedValues[key];
            if (key === 'start_date' || key === 'end_date') {
                if (values) {
                    newRenderedFilter[key] = `${values}`;
                }
            } else {
                if (Array.isArray(values) && values.length > 0) {
                    const formattedValues = values.map(item => item.value || item).join("','");
                    newRenderedFilter[key] = `('${formattedValues}')`;
                }
            }
        });
        setRenderedFilter(newRenderedFilter);
    }, [filterSelectedValues]);

    const handleRevertBack = async ({ checkedLeads }) => {
        if (checkedLeads.length > 0) {
            const confirmRevert = window.confirm(
                "Are you sure you want to revert back the selected leads?"
            );
            if (confirmRevert) {
                const requestBody = {
                    leads: checkedLeads.join(','),
                };
                const response = await apiInstance('/revertLeads.php', 'PATCH', requestBody);
                if (response.status === 200) {
                    setCheckedLeads([]);
                    fetchData();
                }
            }
        } else {
            alert("No leads selected to revert back!");
        }
    };

    const handleSaveEdit = async (formData) => {
        setLoaderActive(true);
        try {
            const response = await apiInstance('/update_client.php', 'PATCH', formData);
            if (response.status === 200) {
                alert('Client updated successfully!');
                closeSidebar();
                fetchData(currentPage, rowsPerPage);
            }
        } catch (error) {
            console.error('Error updating data:', error);
            alert('Failed to update client details');
        } finally {
            setLoaderActive(false);
        }
    };

    return (
        <div className="w-full bg-gray-100 p-2 relative">
            {loaderActive && <LoaderComponent />}
            
            <div className="bg-white border border-gray-200 rounded">
                {/* Tabs */}
                <div className="border-b border-gray-200">
                    <nav className="flex">
                        <button
                            className={`px-4 py-2 font-medium text-sm ${activeTab === "paidClients" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-600"}`}
                            onClick={() => {
                                setActiveTab("paidClients");
                                setCurrentPage(1);
                            }}
                        >
                            Paid Clients
                        </button>
                        <button
                            className={`px-4 py-2 font-medium text-sm ${activeTab === "transactions" ? "border-b-2 border-blue-600 text-blue-600" : "text-gray-600"}`}
                            onClick={() => {
                                setActiveTab("transactions");
                                setCurrentPage(1);
                            }}
                        >
                            Transactions
                        </button>
                    </nav>
                </div>

                {/* Header */}
                <div className="border-b border-gray-200 p-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-medium text-gray-800">
                            {activeTab === "paidClients" ? "Paid Clients" : "Transactions"}
                        </h2>
                    </div>
                </div>

                {/* Filters */}
                <div className="p-3 border-b border-gray-200">
                    <div className="flex justify-end gap-4 text-xs">
                        <div className='max-w-2xl'>
                            <DateRangePicker 
                                value={{startDate: filterSelectedValues?.start_date, endDate: filterSelectedValues?.end_date}} 
                                setValue={(newDateRange) => {
                                    setSelectedValues(prevValues => ({
                                        ...prevValues,
                                        start_date: newDateRange.startDate,
                                        end_date: newDateRange.endDate
                                    }));
                                }} 
                                placeholder={"Transaction Date"} 
                            />
                        </div>
                        {['users'].map((field) => (
                            <Select
                                key={field}
                                options={dropdownData && dropdownData[field]?.map((user) => ({
                                    label: user.name,
                                    value: user.id,
                                }))}
                                isMulti
                                closeMenuOnSelect={false}
                                components={{ AnimatedMulti: animatedComponents, Option }}
                                styles={customStyles}
                                value={filterSelectedValues[field]}
                                onChange={(selectedOption) => handleChange(selectedOption, field)}
                                placeholder={'Select Assigned To'}
                                className="w-48"
                            />
                        ))}
                        <div className="flex gap-2">
                            <button 
                                onClick={handleSearchClick}
                                className="px-3 py-1 bg-gray-800 text-white rounded flex items-center gap-1"
                            >
                                <Search size={14} />
                                Search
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

                {/* Data Grid */}
                <div className="overflow-x-auto">
                    <table {...getTableProps()} className="w-full text-md">
                        <thead className="bg-gray-50">
                            {headerGroups.map((headerGroup) => (
                                <tr {...headerGroup.getHeaderGroupProps()}>
                                    {headerGroup.headers.map((column) => (
                                        <th
                                            {...column.getHeaderProps(column.getSortByToggleProps())}
                                            className="p-2 text-left font-medium text-gray-600 border-b border-gray-200"
                                        >
                                            <div className="flex items-center gap-1">
                                                {column.render("Header")}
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
                            {page.map((row) => {
                                prepareRow(row);
                                return (
                                    <tr
                                        {...row.getRowProps()}
                                        className="border-b cursor-pointer border-gray-100 hover:bg-gray-50"
                                        onClick={() => openSidebar(row.original, "view")}
                                    >
                                        {row.cells.map((cell) => (
                                            <td {...cell.getCellProps()} className="p-2">
                                                {cell.render("Cell")}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="p-2 border-t border-gray-200 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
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
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="px-2 py-1 border border-gray-300 rounded flex items-center"
                        >
                            Next
                            <ChevronRight size={14} />
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        {activeTab === "transactions" && checkedLeads?.length > 0 && (
                            <>
                                <button
                                    className="px-3 py-1 border border-gray-300 rounded flex items-center gap-1"
                                    onClick={() => setIsModalOpen(true)}
                                >
                                    <UserPen size={14} />
                                    Assign
                                </button>
                                <button
                                    className="px-3 py-1 border border-gray-300 rounded flex items-center gap-1"
                                    onClick={() => handleRevertBack({ checkedLeads })}
                                >
                                    <Undo2 size={14} />
                                    Revert
                                </button>
                            </>
                        )}
                        <select
                            value={rowsPerPage}
                            onChange={(e) => handleRowsPerPageChange(Number(e.target.value))}
                            className="px-2 py-1 border border-gray-300 rounded"
                        >
                            {[5, 10, 20, 30, 40, 50].map(size => (
                                <option key={size} value={size}>
                                    Show {size}
                                </option>
                            ))}
                        </select>
                        <span className="text-gray-600">
                            Total Records: {totalRecords}
                        </span>
                    </div>
                </div>
            </div>
            
            {/* Right Sidebar */}
            {sidebarOpen && selectedRow && (
                <div className="fixed top-0 right-0 h-full w-[600px] bg-white shadow-lg z-50 transform transition-transform ease-in-out duration-300">
                    <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="font-medium text-gray-800">
                            {sidebarMode === "view" 
                                ? `View ${activeTab === "paidClients" ? "Client" : "Transaction"} Details` 
                                : `Edit ${activeTab === "paidClients" ? "Client" : "Transaction"} Details`}
                        </h3>
                        <button 
                            onClick={closeSidebar}
                            className="p-1 hover:bg-gray-100 rounded"
                        >
                            <X size={18} />
                        </button>
                    </div>
                    
                    <div className="p-4 overflow-y-auto h-[calc(100%-64px)]">
                        {sidebarMode === "view" ? (
                            <div className="space-y-4">
                                {Object.entries(selectedRow).map(([key, value]) => {
                                    if (['agent_name', 'id', 'lead_id', 'user_id'].includes(key)) return null;
                                    return (
                                        <div key={key} className="border-b border-gray-100 pb-2">
                                            <p className="text-xs text-gray-500 capitalize">{key.replace(/_/g, ' ')}</p>
                                            <p className="text-sm">{value || 'None'}</p>
                                        </div>
                                    );
                                })}
                                
                                {/* Transaction History Section */}
                                {activeTab === "paidClients" && (
                                    <div className="mt-6">
                                        <h4 className="font-medium text-gray-800 mb-3">Transaction History</h4>
                                        {loadingHistory ? (
                                            <div className="flex justify-center py-4">
                                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                                            </div>
                                        ) : transactionHistory.length > 0 ? (
                                            <div className="border rounded-md overflow-hidden">
                                                <table className="min-w-full divide-y divide-gray-200">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Added By</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                        {transactionHistory.map((item, index) => (
                                                            <tr key={index} className="hover:bg-gray-50">
                                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900">
                                                                    {item.transaction_date || 'N/A'}
                                                                </td>
                                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900">
                                                                    {formatIndianCurrency(item.amount) || 'N/A'}
                                                                </td>
                                                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900">
                                                                    {item.agent_name || 'N/A'}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 text-gray-500">
                                                No transaction history found
                                            </div>
                                        )}
                                    </div>
                                )}
                                
                                {activeTab === "transactions" && (
                                    <div className="pt-4">
                                        <button 
                                            onClick={() => setSidebarMode("edit")}
                                            className="w-full py-2 bg-blue-600 text-white rounded flex items-center justify-center gap-2"
                                        >
                                            <Edit size={16} />
                                            Edit Details
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            activeTab === "transactions" && (
                                <form onSubmit={(e) => {
                                    e.preventDefault();
                                    const formData = new FormData(e.target);
                                    const formDataObj = Object.fromEntries(formData);
                                    handleSaveEdit({...formDataObj, id: selectedRow.id});
                                }} className="space-y-4">
                                    {Object.entries(selectedRow).map(([key, value]) => {
                                        if (['agent_name', 'id', 'lead_id', 'user_id'].includes(key)) return null;
                                        return (
                                            <div key={key} className="pb-2">
                                                <label className="block text-xs text-gray-500 capitalize mb-1">{key.replace(/_/g, ' ')}</label>
                                                {key === 'id' ? (
                                                    <p className="text-sm font-medium">{value}</p>
                                                ) : (
                                                    <input 
                                                        type="text" 
                                                        name={key}
                                                        defaultValue={value || ''}
                                                        className="w-full p-2 border border-gray-300 rounded text-sm"
                                                    />
                                                )}
                                            </div>
                                        );
                                    })}
                                    <div className="flex gap-2 pt-4">
                                        <button 
                                            type="button"
                                            onClick={() => setSidebarMode("view")}
                                            className="w-1/2 py-2 border border-gray-300 rounded"
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            type="submit"
                                            className="w-1/2 py-2 bg-green-600 text-white rounded"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            )
                        )}
                    </div>
                </div>
            )}
            
            {/* Overlay when sidebar is open */}
            {sidebarOpen && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-30 z-40"
                    onClick={closeSidebar}
                ></div>
            )}
        </div>
    );
};

export default PaidClients;