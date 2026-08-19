import React, { useState, useEffect, useCallback, useContext } from 'react';
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import { useTable, usePagination, useSortBy } from 'react-table';
import apiInstance from "@api/apiInstance";
import { CircleX, Search, SearchX, Columns3, UserPen, Undo2, ChevronLeft, ChevronRight, Download } from "lucide-react";
import Select, { components } from 'react-select';
import makeAnimated from 'react-select/animated';
import DateRangePicker from "@common/DateRangePicker";
import { AppContext } from "@context/AppContext";
import Charts from '@components/common/Chart';

const AllTransactions = () => {
    const [loaderActive, setLoaderActive] = useState(false);
    const [daterange, setDaterange] = useState({
        startDate: null,
        endDate: null,
    });
    const { activeUserData } = useContext(AppContext);
    const [switchState, setSwitchState] = useState("assign");
    const [usersData, setUsersData] = useState(null);
    const [activeFilter, setActiveFilter] = useState(null);
    const [filterVisible, setFilterVisible] = useState(false);
    const [renderedFilter, setRenderedFilter] = useState(null);
    const [dropdownData, setDropdownData] = useState(null);
    const [tableData, setTableData] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(5);
    const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
    const [checkedLeads, setCheckedLeads] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [remark, setRemark] = useState(null);
    const [selectedRow, setSelectedRow] = useState(null);
    const [assignTo, setAssignTo] = useState(null);
    const [UpdateModalOpen, setUpdateModalOpen] = useState(false);
    const [filterSelectedValues, setSelectedValues] = useState({
        start_date: null,
        end_date: null,
        users: []
    });
    const [lineGraphData, setLineGraphData] = useState(null);
    const [pieChartData, setChartData] = useState(null);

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

    const columns = React.useMemo(
        () => [
            {
                Header: 'Name',
                accessor: 'name',
                show: columnVisibility.name
            },
            {
                Header: 'Amount',
                accessor: 'amount',
                show: columnVisibility.amount
            },
            {
                Header: 'Transaction ID',
                accessor: 'transaction_id',
                Cell: ({ value }) => <span className="text-green-500 p-1 text-xs w-[100px] border rounded border-green-400 bg-green-100">{value}</span>,
                show: columnVisibility.transaction_id
            },
            {
                Header: 'Transaction Date',
                accessor: 'transaction_date',
                Cell: ({ value }) => <span className="text-green-500 p-1 text-xs border rounded border-green-400 bg-green-100">{value}</span>,
                show: columnVisibility.transaction_date
            },
            {
                Header: 'Added By',
                accessor: 'added_by',
                Cell: ({ value }) => <span className="text-green-500 p-1 text-xs border rounded border-green-400 bg-green-100">{value}</span>,
                show: columnVisibility.added_by
            },
        ].filter(column => column.show),
        [columnVisibility, checkedLeads, tableData]
    );

    const toggleColumnVisibility = (columnName) => {
        setColumnVisibility(prev => ({
            ...prev,
            [columnName]: !prev[columnName]
        }));
    };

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
            const response = await apiInstance('/allTransactions.php', 'POST', {
                ...renderedFilter,
                page,
                per_page: pageSize
            });
            setTableData(response.data?.data || []);
            setTotalRecords(response.data?.pagination?.total_records || 0);
            setTotalPages(response.data?.pagination?.total_pages || 0);
            setLineGraphData(response.data?.line_graph_data || []);
            setChartData(response.data?.pie_chart_data || []);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoaderActive(false);
        }
    }, [renderedFilter]);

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

    const handleExport = () => {
        console.log('Exporting data...');
    };

    return (
        <div className="w-full bg-gray-100 p-4">
            {loaderActive && <LoaderComponent />}
            
            <div className="bg-white border border-gray-200 rounded">
                {/* Header */}
                <div className="border-b border-gray-200 p-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-base font-medium text-gray-800">Transactions Report</h2>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)}
                                className="px-3 py-1 text-xs bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
                            >
                                <Columns3 size={14} />
                                Columns
                            </button>
                            {isColumnDropdownOpen && (
                                <div className="absolute right-20 mt-8 w-56 bg-white border border-gray-200 rounded shadow-lg">
                                    {Object.keys(columnVisibility).map((columnName) => (
                                        <div 
                                            key={columnName}
                                            className="flex items-center px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer"
                                            onClick={() => toggleColumnVisibility(columnName)}
                                        >
                                            <input 
                                                type="checkbox" 
                                                checked={columnVisibility[columnName]}
                                                onChange={() => toggleColumnVisibility(columnName)}
                                                className="mr-2"
                                            />
                                            {columnName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </div>
                                    ))}
                                </div>
                            )}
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
                {switchState === "assign" && (
                    <div className="p-3 bg-gray-50 border-b border-gray-200">
                        <div className="flex flex-wrap gap-2 text-xs">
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
                )}

                {/* Charts */}
                {pieChartData && lineGraphData && (
                    <div className="p-4 border-b border-gray-200">
                        <Charts pieChartData={pieChartData} lineGraphData={lineGraphData} />
                    </div>
                )}

                {/* Data Grid */}
                <div className="overflow-x-auto">
                    <table {...getTableProps()} className="w-full text-xs">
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
                                        className="border-b border-gray-100 hover:bg-gray-50"
                                        onDoubleClick={() => {
                                            setSelectedRow(row.original);
                                            setSwitchState('update');
                                            setUpdateModalOpen(true);
                                        }}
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
                        {checkedLeads?.length > 0 && (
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

            {/* Assign Lead Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
                    <div className="bg-white p-4 rounded border border-gray-200 w-[900px]">
                        <div className="flex justify-end">
                            <CircleX 
                                size={23} 
                                onClick={() => setIsModalOpen(false)} 
                                className="cursor-pointer text-gray-600 hover:text-gray-800" 
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4 p-2">
                            <div className="border border-gray-200 p-2 rounded">
                                <p className="text-sm font-medium text-gray-700 text-center">Selected Leads</p>
                                <hr className="my-2" />
                                <div className="flex flex-wrap gap-2 justify-center">
                                    {checkedLeads.map((lead, index) => (
                                        <span key={index} className="bg-gray-50 rounded p-1 text-xs text-gray-600 border border-gray-200 max-w-[150px] truncate">
                                            ID: {lead.ID}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div className="border border-gray-200 p-2 rounded">
                                <p className="text-sm font-medium text-gray-700 text-center">Assign To</p>
                                <hr className="my-2" />
                                <select
                                    className="w-full p-2 border border-gray-300 rounded text-xs"
                                    onChange={(e) => setAssignTo(e.target.value)}
                                >
                                    <option value="">Select User</option>
                                    {usersData?.map((user) => (
                                        <option key={user.id} value={user.id}>
                                            {user.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="border border-gray-200 p-2 rounded mt-2">
                            <p className="text-sm font-medium text-gray-700 text-center">
                                Add Remark <span className="text-gray-500">(optional)</span>
                            </p>
                            <hr className="my-2" />
                            <textarea 
                                className="w-full p-2 border border-gray-300 rounded text-xs" 
                                onChange={(e) => setRemark(e.target.value)}
                            />
                        </div>
                        <div className="flex justify-center mt-4">
                            <button 
                                className="px-4 py-2 bg-gray-800 text-white rounded text-xs"
                                onClick={handleAssignLeads}
                            >
                                Assign Leads
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AllTransactions;