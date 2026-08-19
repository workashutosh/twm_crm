import React, { useState, useEffect, useCallback } from 'react';
import apiInstance from '@api/apiInstance';

const ITEMS_PER_PAGE_OPTIONS = [10, 25, 50, 100];

const DispositionLists = () => {
  // State Management
  const [dispositions, setDispositions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDisposition, setEditingDisposition] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    conversion_category: 1
  });

  // Pagination State
  const [pagination, setPagination] = useState({
    current_page: 1,
    entries_per_page: 10,
    total_entries: 0,
    total_pages: 1
  });

  // Fetch dispositions with pagination
  const fetchDispositions = useCallback(async (page = 1, entries = pagination.entries_per_page) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiInstance('/statusManagement.php', 'GET', {
        page,
        entries_per_page: entries
      });
      
      if (response.status === 200) {
        setDispositions(response.data.data || []);
        setPagination({
          current_page: response.data.pagination?.current_page || 1,
          entries_per_page: response.data.pagination?.entries_per_page || entries,
          total_entries: response.data.pagination?.total_entries || 0,
          total_pages: response.data.pagination?.total_pages || 1
        });
      } else {
        setError('Failed to fetch dispositions');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching dispositions');
    } finally {
      setLoading(false);
    }
  }, [pagination.entries_per_page]);

  useEffect(() => {
    fetchDispositions(pagination.current_page, pagination.entries_per_page);
  }, [fetchDispositions, pagination.current_page, pagination.entries_per_page]);

  // Pagination Handlers
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      setPagination(prev => ({ ...prev, current_page: newPage }));
    }
  };

  const handleEntriesChange = (e) => {
    const newEntriesPerPage = parseInt(e.target.value);
    setPagination(prev => ({
      ...prev,
      entries_per_page: newEntriesPerPage,
      current_page: 1 // Reset to first page when changing entries per page
    }));
  };

  // CRUD Operations
  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await apiInstance('/statusManagement.php', 'POST', formData);
      if (response.status === 200) {
        setIsModalOpen(false);
        setFormData({ name: '', conversion_category: 1 });
        fetchDispositions(pagination.current_page, pagination.entries_per_page);
      } else {
        setError('Failed to create disposition');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while creating the disposition');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingDisposition) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await apiInstance(`/statusManagement.php?id=${editingDisposition.id}`, 'PUT', formData);
      if (response.status === 200) {
        setIsModalOpen(false);
        setEditingDisposition(null);
        setFormData({ name: '', conversion_category: 1 });
        fetchDispositions(pagination.current_page, pagination.entries_per_page);
      } else {
        setError('Failed to update disposition');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while updating the disposition');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this disposition? This action cannot be undone.')) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await apiInstance(`/statusManagement.php?id=${id}`, 'DELETE');
      if (response.status === 200) {
        // If we're on the last page and it's the last item, go to previous page
        if (dispositions.length === 1 && pagination.current_page > 1) {
          setPagination(prev => ({ ...prev, current_page: prev.current_page - 1 }));
        } else {
          fetchDispositions(pagination.current_page, pagination.entries_per_page);
        }
      } else {
        setError('Failed to delete disposition');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while deleting the disposition');
    } finally {
      setLoading(false);
    }
  };

  const openModal = (disposition = null) => {
    if (disposition) {
      setEditingDisposition(disposition);
      setFormData({
        name: disposition.name,
        conversion_category: disposition.conversion_category
      });
    } else {
      setEditingDisposition(null);
      setFormData({ name: '', conversion_category: 1 });
    }
    setIsModalOpen(true);
  };

  // Render Methods
  const renderPagination = () => (
    <div className="flex items-center justify-between mt-4 text-gray-600 text-sm">
      <div className="flex items-center gap-2">
        <span>Show</span>
        <select
          className="border border-gray-300 px-3 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
          value={pagination.entries_per_page}
          onChange={handleEntriesChange}
        >
          {ITEMS_PER_PAGE_OPTIONS.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <span>entries</span>
      </div>
      
      <div className="flex items-center gap-1">
        <span>
          Showing {dispositions.length === 0 ? 0 : ((pagination.current_page - 1) * pagination.entries_per_page + 1)} to{' '}
          {Math.min(((pagination.current_page - 1) * pagination.entries_per_page) + dispositions.length, pagination.total_entries)} of{' '}
          {pagination.total_entries} entries
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          className={`px-3 py-1 border border-gray-300 bg-white text-gray-600 font-medium rounded ${
            pagination.current_page === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
          }`}
          onClick={() => handlePageChange(1)}
          disabled={pagination.current_page === 1}
        >
          First
        </button>
        <button
          className={`px-3 py-1 border border-gray-300 bg-white text-gray-600 font-medium rounded ${
            pagination.current_page === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
          }`}
          onClick={() => handlePageChange(pagination.current_page - 1)}
          disabled={pagination.current_page === 1}
        >
          Previous
        </button>
        
        <span className="px-3 py-1 border border-blue-600 bg-blue-600 text-white font-semibold rounded">
          {pagination.current_page}
        </span>

        <button
          className={`px-3 py-1 border border-gray-300 bg-white text-gray-600 font-medium rounded ${
            pagination.current_page === pagination.total_pages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
          }`}
          onClick={() => handlePageChange(pagination.current_page + 1)}
          disabled={pagination.current_page === pagination.total_pages}
        >
          Next
        </button>
        <button
          className={`px-3 py-1 border border-gray-300 bg-white text-gray-600 font-medium rounded ${
            pagination.current_page === pagination.total_pages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'
          }`}
          onClick={() => handlePageChange(pagination.total_pages)}
          disabled={pagination.current_page === pagination.total_pages}
        >
          Last
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-[#f8f9fa] border border-gray-200 shadow-sm rounded-lg">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-700">Disposition Management</h2>
        <button
          onClick={() => openModal()}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors duration-200"
        >
          Add New Disposition
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading...</div>
      ) : (
        <>
          <div className="overflow-y-scroll overflow-x-auto border border-gray-200 bg-white rounded-lg shadow-sm max-h-[400px]">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#f3f3f3] text-gray-700 border-b">
                  <th className="px-4 py-3 text-left font-semibold">ID</th>
                  <th className="px-4 py-3 text-left font-semibold">Name</th>
                  <th className="px-4 py-3 text-left font-semibold">Conversion Category</th>
                  <th className="px-4 py-3 text-left font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {dispositions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-6 text-gray-500">
                      No dispositions available
                    </td>
                  </tr>
                ) : (
                  dispositions.map((disposition) => (
                    <tr key={disposition.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">{disposition.id}</td>
                      <td className="px-4 py-3">{disposition.name}</td>
                      <td className="px-4 py-3">{disposition.conversion_category}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openModal(disposition)}
                          className="mr-2 px-3 py-1 text-blue-600 hover:text-blue-800 transition-colors duration-200"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(disposition.id)}
                          className="px-3 py-1 text-red-600 hover:text-red-800 transition-colors duration-200"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {renderPagination()}
        </>
      )}

      {/* Modal for Create/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-96 shadow-xl">
            <h3 className="text-xl font-semibold mb-4">
              {editingDisposition ? 'Edit Disposition' : 'Add New Disposition'}
            </h3>
            <form onSubmit={editingDisposition ? handleUpdate : handleCreate}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
                  required
                  placeholder="Enter disposition name"
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  Conversion Category
                </label>
                <select
                  value={formData.conversion_category}
                  onChange={(e) => setFormData({ ...formData, conversion_category: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value={1}>Category 1</option>
                  <option value={2}>Category 2</option>
                  <option value={3}>Category 3</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors duration-200 disabled:opacity-50"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : editingDisposition ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DispositionLists;