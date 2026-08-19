import React, { useEffect, useState, useContext, useMemo } from "react";
import { UserPlus, UserRound, ChevronLeft, ChevronRight, Download, EyeClosed, Eye, UserRoundPen, UserX, Search, UserCheck, Logs, CircleX } from "lucide-react";
import apiInstance from "@api/apiInstance";
import { useTable, useSortBy } from 'react-table';
import { AppContext } from "@context/AppContext";
import Logmanagment from "./Logmanagment";

const PasswordColumn = ({ value }) => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-700 text-xs">{isPasswordVisible ? value : '••••••••••••'}</span>
      <button onClick={togglePasswordVisibility} className="text-gray-600 hover:text-gray-800">
        {isPasswordVisible ? <Eye size={14} /> : <EyeClosed size={14} />}
      </button>
    </div>
  );
};

const ManageEmp = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [logsActive, setLogsActive] = useState(false);
  const { activeUserData } = useContext(AppContext);
  const userPosition = activeUserData?.user_position;
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Added team_type field
  const [formData, setFormData] = useState({
    employeeName: "",
    email: "",
    userName: "",
    password: "",
    userRole: "",
    language: "",
    team_type: "", // New field
  });

  const indianLanguages = [
    "Hindi",
    "Bengali",
    "Telugu",
    "Marathi",
    "Tamil",
    "Urdu",
    "Gujarati",
    "Kannada",
    "Malayalam",
    "Punjabi",
    "Odia",
    "Assamese",
    "Maithili",
    "Santali",
    "Kashmiri",
    "Nepali",
    "Sindhi",
    "Dogri",
    "Konkani",
    "Manipuri",
    "Bodo",
    "Sanskrit"
  ];

  const teamTypes = ['Sales', 'Retention', 'Admin', 'Sales & Retention']; // Must match backend enum

  const fetchData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/users.php', 'GET');
      setData(response?.data?.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  function generateUsername() {
    return Math.floor(1000000000 + Math.random() * 9000000000).toString();
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleAddEmpSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields (excluding password only if editing)
    const requiredFields = ['employeeName', 'email', 'userName', 'userRole', 'team_type'];
    const missingFields = requiredFields.filter(field => !formData[field]);

    if (missingFields.length > 0) {
      alert(`Please fill out all required fields: ${missingFields.join(', ')}`);
      return;
    }

    // Include team_type in payload
    const employeeData = { 
      ...formData,
      user_lang: formData.language,
      team_type: formData.team_type, // Explicitly include
    };

    try {
      let response;
      if (isEditing) {
        employeeData.id = currentUserId;
        response = await apiInstance(`/users.php`, 'PATCH', employeeData, '');
      } else {
        response = await apiInstance('/users.php', 'POST', employeeData);
      }

      if (response.status === 200) {
        alert(`User ${isEditing ? 'updated' : 'added'} successfully.`);
        setIsModalOpen(false);
        fetchData();
      } else {
        alert(`Failed to ${isEditing ? 'update' : 'add'} user. Please try again.`);
      }
    } catch (error) {
      console.error('API error:', error);
      alert('An error occurred. Check console for details.');
    } finally {
      // Reset form
      setFormData({
        employeeName: "",
        email: "",
        userName: generateUsername(),
        password: "",
        userRole: "",
        language: "",
        team_type: "",
      });
    }
  };

  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);
    if (isModalOpen) {
      setIsEditing(false);
      setCurrentUserId(null);
      setFormData(prev => ({
        ...prev,
        employeeName: "",
        email: "",
        userName: generateUsername(),
        password: "",
        userRole: "",
        language: "",
        team_type: "",
      }));
    }
  };

  const handleEditClick = (user) => {
    setFormData({
      employeeName: user.user_full_name,
      email: user.user_email_id,
      userName: user.user_whatsapp_number,
      password: user.password,
      userRole: user.user_position,
      language: user.user_lang || "",
      team_type: user.team_type || "", // Populate team_type
    });
    setCurrentUserId(user.user_id);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const suspendUser = async (user, action) => {
    const user_id = user?.user_id;
    setLoaderActive(true);
    try {
      const response = await apiInstance(`/users.php?user_id=${user_id}&suspend=${action}`, 'GET');
      if (response.status === 200) {
        alert('User Updated');
        fetchData();
      }
    } catch (error) {
      console.error('Error suspending user:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Updated columns to include team_type
  const columns = React.useMemo(
    () => [
      {
        Header: 'Name',
        accessor: 'user_full_name',
        Cell: ({ row }) => {
          const name = row.original.user_full_name;
          const email = row.original.user_email_id;
          return (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 flex justify-center items-center rounded-full bg-gray-800 text-white text-xs font-medium">
                {name.split(' ').map(word => word[0]).join('').toUpperCase()}
              </div>
              <div>
                <div className="text-gray-700">{name}</div>
                <div className="text-xs text-gray-500">{email}</div>
              </div>
            </div>
          );
        },
      },
      { Header: 'Username', accessor: 'user_whatsapp_number' },
      { Header: 'Password', accessor: 'password', Cell: ({ value }) => <PasswordColumn value={value} /> },
      { Header: 'Email', accessor: 'user_email_id' },
      {
        Header: 'Role',
        accessor: 'user_position',
        Cell: ({ value }) => {
          switch (value) {
            case "1": return 'Sub-admin';
            case "2": return 'Manager';
            case "3": return 'Sales Person';
            default: return 'Unknown';
          }
        },
      },
      {
        Header: 'Team Type',
        accessor: 'team_type',
        Cell: ({ value }) => (
          <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-700">
            {value || '—'}
          </span>
        ),
      },
      {
        Header: 'Active',
        accessor: 'user_active',
        Cell: ({ value }) => (
          <span className={`px-2 py-1 rounded-full text-xs ${value === "Y" ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {value === "Y" ? 'Active' : 'Not Active'}
          </span>
        ),
      },
      {
        Header: 'Suspend',
        accessor: 'suspend',
        Cell: ({ row }) => (
          <button 
            onClick={async () => await suspendUser(row.original, row.original.user_active === 'Y' ? 'true' : 'false')} 
            className="text-gray-600 hover:text-gray-800"
          >
            {row.original.user_active === 'Y' ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
        ),
      },
      {
        Header: 'Actions',
        accessor: 'actions',
        Cell: ({ row }) => (
          <div className="flex gap-2">
            <button onClick={() => handleEditClick(row.original)} className="text-gray-600 hover:text-gray-800">
              <UserRoundPen size={14} />
            </button>
            <button onClick={() => handleEditClick(row.original)} className="text-gray-600 hover:text-gray-800">
              <Eye size={14} />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const searchStr = searchTerm.toLowerCase();
      return (
        item.user_full_name?.toLowerCase().includes(searchStr) ||
        item.user_email_id?.toLowerCase().includes(searchStr) ||
        item.user_whatsapp_number?.toLowerCase().includes(searchStr) ||
        item.user_position?.toString().toLowerCase().includes(searchStr) ||
        (item.team_type && item.team_type.toLowerCase().includes(searchStr))
      );
    });
  }, [data, searchTerm]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, rowsPerPage]);

  const totalPages = useMemo(() => Math.ceil(filteredData.length / rowsPerPage), [filteredData, rowsPerPage]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    rows,
    prepareRow,
  } = useTable(
    {
      columns,
      data: paginatedData,
    },
    useSortBy
  );

  const handleExport = () => {
    console.log('Exporting data...');
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  return (
    <div className="w-full bg-gray-100 p-2">
      <div className="bg-white border border-gray-200 rounded">
        {/* Header */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-medium text-gray-800">All Employees</h2>
            <div className="flex gap-2">
              <button 
                onClick={toggleModal}
                className="px-3 py-1 text-md bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <UserPlus size={14} />
                Add Employee
              </button>
              <button 
                onClick={() => setLogsActive(true)}
                className="px-3 py-1 text-md bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <Logs size={14} />
                Check Logs
              </button>
              <button 
                onClick={handleExport}
                className="px-3 py-1 text-md bg-gray-100 text-gray-700 border border-gray-300 rounded flex items-center gap-1"
              >
                <Download size={14} />
                Export
              </button>
            </div>
          </div>
        </div>
        {/* Search */}
        <div className="p-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Search size={14} className="text-gray-600" />
            <input
              type="text"
              placeholder="Search by name, email, or team"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-48 p-1 border border-gray-300 rounded text-md focus:outline-none focus:ring-1 focus:ring-gray-800"
            />
          </div>
        </div>
        {/* Table or Logs */}
        {!logsActive ? (
          <div className="overflow-x-auto">
            <table {...getTableProps()} className="w-full text-md">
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
                {rows.map(row => {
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
                })}
              </tbody>
            </table>
            {/* Pagination */}
            <div className="p-2 border-t border-gray-200 flex justify-between items-center text-md">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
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
                  onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 border border-gray-300 rounded flex items-center"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 border border-gray-300 rounded"
                >
                  {[10, 20, 30, 40, 50].map(size => (
                    <option key={size} value={size}>
                      Show {size}
                    </option>
                  ))}
                </select>
                <span className="text-gray-600">
                  Total Records: {filteredData.length}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 border-t border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-medium text-gray-700">Logs</h3>
              <button 
                onClick={() => setLogsActive(false)}
                className="text-gray-600 hover:text-gray-800"
              >
                <CircleX size={14} />
              </button>
            </div>
            <Logmanagment />
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-4 rounded border border-gray-200 w-[600px]">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-medium text-gray-800">{isEditing ? "Edit Employee" : "Add Employee"}</h2>
              <button onClick={toggleModal} className="text-gray-600 hover:text-gray-800">
                <CircleX size={14} />
              </button>
            </div>
            <form onSubmit={handleAddEmpSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-md font-medium text-gray-700">Employee Name</label>
                  <input
                    type="text"
                    name="employeeName"
                    value={formData.employeeName}
                    onChange={handleChange}
                    required
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  />
                </div>
                <div>
                  <label className="block text-md font-medium text-gray-700">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  />
                </div>
                <div>
                  <label className="block text-md font-medium text-gray-700">Username</label>
                  <input
                    type="text"
                    name="userName"
                    value={formData.userName}
                    onChange={handleChange}
                    required
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  />
                </div>
                <div>
                  <label className="block text-md font-medium text-gray-700">Password</label>
                  <input
                    type="text"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required={!isEditing}
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  />
                </div>
                <div>
                  <label className="block text-md font-medium text-gray-700">User Role</label>
                  <select
                    name="userRole"
                    value={formData.userRole}
                    onChange={handleChange}
                    required
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  >
                    <option value="" disabled>Select role</option>
                    <option value="1">Sub-admin</option>
                    <option value="2">Manager</option>
                    <option value="3">Sales Person</option>
                  </select>
                </div>
                <div>
                  <label className="block text-md font-medium text-gray-700">Team Type</label>
                  <select
                    name="team_type"
                    value={formData.team_type}
                    onChange={handleChange}
                    required
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  >
                    <option value="" disabled>Select team</option>
                    {teamTypes.map(type => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-md font-medium text-gray-700">Preferred Language (Optional)</label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
                    className="w-full p-1 mt-1 border border-gray-300 rounded text-md"
                  >
                    <option value="">Select language</option>
                    {indianLanguages.map(lang => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={toggleModal}
                  className="px-3 py-1 text-md border border-gray-300 rounded text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-md bg-gray-800 text-white rounded"
                >
                  {isEditing ? "Update" : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageEmp;