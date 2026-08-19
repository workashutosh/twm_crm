import React, { useState, useEffect } from 'react';
import apiInstance from '@api/apiInstance';
import { toast } from 'react-toastify';
import { useContext } from 'react';
import { AppContext } from '@context/AppContext';

const AcefoneCreds = () => {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    token: '',
    user_id: ''
  });
  const [editData, setEditData] = useState({
    id: null,
    token: '',
    user_id: ''
  });
  const [usersData, setUsersData] = useState([]);
  const { activeUserData } = useContext(AppContext);

  // Fetch tokens and users data on component mount
  useEffect(() => {
    fetchTokens();
    fetchUsersData();
  }, []);

  const fetchUsersData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setUsersData(response.data.active_users || []);
    } catch (error) {
      console.error('Error fetching users data:', error);
      toast.error('Failed to fetch users data');
    }
  };

  const fetchTokens = async () => {
    try {
      setLoading(true);
      const response = await apiInstance('/acefone.php', 'GET');
      if (response.data.success) {
        setTokens(response.data.data);
      } else {
        toast.error(response.data.message || 'Failed to fetch tokens');
      }
    } catch (error) {
      toast.error('Error fetching tokens');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.token || !formData.user_id) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      const response = await apiInstance('/acefone.php', 'PUT', formData);
      
      if (response.data.success) {
        toast.success('Token added successfully');
        setShowAddModal(false);
        setFormData({ token: '', user_id: '' });
        fetchTokens(); // Refresh the list
      } else {
        toast.error(response.data.message || 'Failed to add token');
      }
    } catch (error) {
      toast.error('Error adding token');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (token) => {
    setEditData({
      id: token.id,
      token: token.token,
      user_id: token.user_id
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editData.token) {
      toast.error('Please enter a token');
      return;
    }

    try {
      setLoading(true);
      const response = await apiInstance(`/acefone.php/${editData.id}`, 'POST', {
        token: editData.token
      });
      
      if (response.data.success) {
        toast.success('Token updated successfully');
        setShowEditModal(false);
        setEditData({ id: null, token: '', user_id: '' });
        fetchTokens(); // Refresh the list
      } else {
        toast.error(response.data.message || 'Failed to update token');
      }
    } catch (error) {
      toast.error('Error updating token');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Acefone Token Management</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Add New Token
        </button>
      </div>

      {/* Token List */}
      {loading ? (
        <div className="text-center">Loading...</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border border-gray-200">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-6 py-3 border-b text-left">ID</th>
                <th className="px-6 py-3 border-b text-left">Token</th>
                <th className="px-6 py-3 border-b text-left">User ID</th>
                <th className="px-6 py-3 border-b text-left">Name</th>
                <th className="px-6 py-3 border-b text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((token) => (
                <tr key={token.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 border-b">{token.id}</td>
                  <td className="px-6 py-4 border-b">{token.token}</td>
                  <td className="px-6 py-4 border-b">{token.user_id}</td>
                  <td className="px-6 py-4 border-b">{token.name}</td>
                  <td className="px-6 py-4 border-b">
                    <button
                      onClick={() => handleEdit(token)}
                      className="text-blue-500 hover:text-blue-700"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Token Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-96">
            <h3 className="text-lg font-semibold mb-4">Add New Token</h3>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Token</label>
                <input
                  type="text"
                  name="token"
                  value={formData.token}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border rounded"
                  placeholder="Enter token"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Select User</label>
                <select
                  name="user_id"
                  value={formData.user_id}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select User</option>
                  {usersData?.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  {loading ? 'Adding...' : 'Add Token'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Token Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-96">
            <h3 className="text-lg font-semibold mb-4">Edit Token</h3>
            <form onSubmit={handleUpdate}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Token</label>
                <input
                  type="text"
                  value={editData.token}
                  onChange={(e) => setEditData(prev => ({ ...prev, token: e.target.value }))}
                  className="w-full px-3 py-2 border rounded"
                  placeholder="Enter token"
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">User</label>
                <select
                  value={editData.user_id}
                  disabled
                  className="w-full px-3 py-2 border rounded bg-gray-100 cursor-not-allowed"
                >
                  <option value={editData.user_id}>
                    {usersData.find(user => user.id === editData.user_id)?.name || 'Loading...'}
                  </option>
                </select>
                <p className="text-sm text-gray-500 mt-1">User cannot be changed after creation</p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border rounded hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Token'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcefoneCreds;