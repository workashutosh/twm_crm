import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { RefreshCw } from 'lucide-react';
import apiInstance from "@api/apiInstance";
import CallAnalysis from './AnalysisComponent';

const UserTable = ({ users, onEdit, onDelete, onStatusUpdate }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full bg-white border border-gray-200">
      <thead className="bg-gray-100">
        <tr>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Extension</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Phone</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">SMS Alert</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Start Time</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">End Time</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Status</th>
          <th className="px-4 py-2 text-left text-sm font-medium text-gray-700">Actions</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.agent_id} className="border-t">
            <td className="px-4 py-2 text-sm text-gray-900">{user.name}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.extension}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.phone}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.sms_alert ? 'Yes' : 'No'}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.start_time}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.end_time}</td>
            <td className="px-4 py-2 text-sm text-gray-900">{user.status || 'N/A'}</td>
            <td className="px-4 py-2 text-sm">
              <button
                onClick={() => onEdit(user)}
                className="text-blue-600 hover:text-blue-800 mr-2"
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(user.agent_id)}
                className="text-red-600 hover:text-red-800 mr-2"
              >
                Delete
              </button>
              <select
                onChange={(e) => onStatusUpdate(user.agent_id, e.target.value)}
                className="border border-gray-300 rounded-md p-1 text-sm"
                defaultValue=""
              >
                <option value="" disabled>
                  Change Status
                </option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="break">Break</option>
                <option value="dialer">Dialer</option>
              </select>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const UserForm = ({ user, crmUsers, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    crmUserId: '',
    name: user?.name || '',
    extension: user?.extension || '',
    password: user?.password || '',
    phone_number: user?.phone || '',
    sms_alert: user?.sms_alert || false,
    start_time: user?.start_time || 1,
    end_time: user?.end_time || 24,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {user ? 'Edit Dialer User' : 'Add Dialer User'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!user && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Select CRM User</label>
              <select
                name="crmUserId"
                value={formData.crmUserId}
                onChange={handleChange}
                className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
                required
              >
                <option value="" disabled>
                  Select a user
                </option>
                {crmUsers.map((crmUser) => (
                  <option key={crmUser.user_id} value={crmUser.user_id}>
                    {crmUser.user_full_name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Extension</label>
            <input
              type="number"
              name="extension"
              value={formData.extension}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              disabled={!!user}
              max="999"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="text"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone Number</label>
            <input
              type="text"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">SMS Alert</label>
            <input
              type="checkbox"
              name="sms_alert"
              checked={formData.sms_alert}
              onChange={handleChange}
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Time</label>
            <input
              type="number"
              name="start_time"
              value={formData.start_time}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              min="1"
              max="24"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Time</label>
            <input
              type="number"
              name="end_time"
              value={formData.end_time}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-sm"
              min="1"
              max="24"
              required
            />
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AdminDailerHome = () => {
  const [users, setUsers] = useState([]);
  const [crmUsers, setCrmUsers] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('analysis');

  const appId = '33335390';
  const secret = '0a7335d2-8a6e-44e1-95c9-5d72a11ac884';

  const fetchUsers = async () => {
    try {
      const response = await axios.post('https://rest.telecmi.com/v2/user/list', {
        appid: Number(appId),
        secret,
        page: 1,
        limit: 10,
      });
      if (response.data.code === 200) {
        setUsers(response.data.agents);
        setError(null);
      } else {
        setError('Failed to fetch users');
      }
    } catch (err) {
      setError('Error fetching users: ' + (err.response?.data?.msg || err.message));
    }
  };

  const fetchCrmUsers = async () => {
    try {
      const response = await apiInstance(`/dailerUserApi.php`, 'GET');
      if (response.data.status === 'success') {
        const filteredUsers = response.data.data.filter(
          (user) => user.user_position === '3' && !user.dailer_id && !user.dailer_password
        );
        setCrmUsers(filteredUsers);
        setError(null);
      } else {
        setError('Failed to fetch CRM users');
      }
    } catch (err) {
      setError('Error fetching CRM users: ' + (err.message || 'Unknown error'));
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
      fetchCrmUsers();
    }
  }, [activeTab]);

  const generateUniqueExtension = () => {
    const usedExtensions = users.map((user) => user.extension);
    let extension;
    do {
      extension = Math.floor(Math.random() * (888 - 100 + 1)) + 100;
    } while (usedExtensions.includes(extension));
    return extension;
  };

  const handleAddUser = () => {
    setSelectedUser(null);
    setIsFormOpen(true);
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setIsFormOpen(true);
  };

  const handleDeleteUser = async (agentId) => {
    try {
      const response = await axios.post('https://rest.telecmi.com/v2/user/remove', {
        appid: Number(appId),
        secret,
        id: agentId,
      });
      if (response.data.code === 200) {
        setUsers(users.filter((user) => user.agent_id !== agentId));
        setError(null);
      } else {
        setError('Failed to delete user: ' + response.data.msg);
      }
    } catch (err) {
      setError('Error deleting user: ' + (err.response?.data?.msg || err.message));
    }
  };

  const handleStatusUpdate = async (agentId, status) => {
    try {
      const response = await axios.post('https://rest.telecmi.com/v2/user/status', {
        appid: Number(appId),
        secret,
        id: agentId,
        status,
      });
      if (response.data.code === 200) {
        setUsers(
          users.map((user) =>
            user.agent_id === agentId ? { ...user, status: response.data.status } : user
          )
        );
        setError(null);
      } else {
        setError('Failed to update status: ' + response.data.th);
      }
    } catch (err) {
      setError('Error updating status: ' + (err.response?.data?.msg || err.message));
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      let agentId;
      let password = formData.password;

      if (selectedUser) {
        // Update user
        const response = await axios.post('https://rest.telecmi.com/v2/user/update', {
          appid: Number(appId),
          secret,
          id: selectedUser.agent_id,
          name: formData.name,
          phone_number: formData.phone_number,
          password: formData.password,
          start_time: Number(formData.start_time),
          end_time: Number(formData.end_time),
          sms_alert: formData.sms_alert,
        });
        if (response.data.code === 200) {
          setUsers(
            users.map((user) =>
              user.agent_id === selectedUser.agent_id
                ? {
                    ...user,
                    name: response.data.agent.name,
                    phone: response.data.agent.phone,
                    password: response.data.agent.password,
                    sms_alert: response.data.agent.notify,
                    start_time: response.data.agent.start_time,
                    end_time: response.data.agent.end_time,
                  }
                : user
            )
          );
          // Update CRM user password if changed
          if (selectedUser.password !== formData.password) {
            const patchResponse = await apiInstance(`/dailerUserApi.php`, 'PATCH', {
              user_id: formData.crmUserId || selectedUser.crmUserId, // Assuming crmUserId is stored or passed
              dailer_password: formData.password,
            });
            if (patchResponse.data.status !== 'success') {
              setError('Failed to update CRM user password');
              return;
            }
          }
        } else {
          setError('Failed to update user: ' + response.data.msg);
          return;
        }
      } else {
        // Create user
        const extension = generateUniqueExtension();
        const response = await axios.post('https://rest.telecmi.com/v2/user/add', {
          appid: Number(appId),
          secret,
          extension,
          name: formData.name,
          phone_number: formData.phone_number,
          password: formData.password,
          start_time: Number(formData.start_time),
          end_time: Number(formData.end_time),
          sms_alert: formData.sms_alert,
        });
        if (response.data.code === 200) {
          agentId = response.data.agent.agent_id;
          setUsers([
            ...users,
            {
              ...response.data.agent,
              phone: formData.phone_number,
              password: formData.password,
              sms_alert: formData.sms_alert,
              start_time: formData.start_time,
              end_time: formData.end_time,
            },
          ]);
          // Update CRM user with dailer_id and dailer_password
          const patchResponse = await apiInstance(`/dailerUserApi.php`, 'PATCH', {
            user_id: formData.crmUserId,
            dailer_id: agentId,
            dailer_password: formData.password,
          });
          if (patchResponse.data.status !== 'success') {
            setError('Failed to update CRM user');
            return;
          }
          await fetchUsers(); // Refresh the users list
          await fetchCrmUsers(); // Refresh CRM users to reflect updated user
        } else {
          setError('Failed to add user: ' + response.data.msg);
          return;
        }
      }
      setIsFormOpen(false);
      setSelectedUser(null);
      setError(null);
    } catch (err) {
      setError('Error saving user: ' + (err.response?.data?.msg || err.message));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-2">
      <div className="mx-auto pt-1">
        <div className="mb-2">
          <div className="flex border-b border-[#0052CC]">
            <button
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'analysis'
                  ? 'border-b-2 border-blue-600 text-[#0052CC]'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
              onClick={() => setActiveTab('analysis')}
            >
              Analysis
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'users'
                  ? 'border-b-2 border-blue-600 text-[#0052CC]'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
              onClick={() => setActiveTab('users')}
            >
              Users
            </button>
          </div>
        </div>
        {activeTab === 'users' ? (
          <>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg pl-2 font-semibold text-gray-800">Dialer User Management</h3>
              <div className="flex space-x-2">
                <button
                  onClick={fetchUsers}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-sm flex items-center"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh
                </button>
                <button
                  onClick={handleAddUser}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                >
                  Add Dialer User
                </button>
              </div>
            </div>
            {error && <div className="mb-4 text-red-600">{error}</div>}
            <UserTable
              users={users}
              onEdit={handleEditUser}
              onDelete={handleDeleteUser}
              onStatusUpdate={handleStatusUpdate}
            />
            {isFormOpen && (
              <UserForm
                user={selectedUser}
                crmUsers={crmUsers}
                onSubmit={handleFormSubmit}
                onCancel={() => setIsFormOpen(false)}
              />
            )}
          </>
        ) : (
          <div>
            <CallAnalysis appId={appId} secret={secret} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDailerHome;