// PackageManager.jsx
import React, { useState, useEffect } from 'react';
import apiInstance from "@api/apiInstance";
import { Search, SearchX, Edit, Trash2, Plus } from "lucide-react";

const PackageManager = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    client_name: '',
    client_no: '',
    start_date: '',
    end_date: ''
  });
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    client_name: '',
    client_no: '',
    start_date: '',
    end_date: '',
    package_amount: ''
  });

  const itemsPerPage = 10;

  // Fetch packages
  const fetchPackages = async (page = 1) => {
    try {
      setLoading(true);
      const response = await apiInstance(
        `package.php?page=${page}&per_page=${itemsPerPage}`,
        'POST',
        filters
      );
      setPackages(response.data.data);
      setTotalPages(Math.ceil(response.data.total / itemsPerPage));
      setCurrentPage(page);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  // Handle filter changes
  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  // Handle form changes
  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Create or Update package
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const method = formData.id ? 'PATCH' : 'POST';
      //const url = formData.id ? `/packages/${formData.id}` : '/packages';
      
      await apiInstance('package.php', method, {
        ...formData,
        added_by: '1', // Add your value here
        lead_id: '7'    // Add your value here
      });
      
      fetchPackages(currentPage);
      setShowModal(false);
      setFormData({ id: null, client_name: '', client_no: '', start_date: '', end_date: '', package_amount: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete package
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this package?')) {
      try {
        setLoading(true);
        await apiInstance(`package.php${id}`, 'DELETE');
        fetchPackages(currentPage);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  // Edit package
  const handleEdit = (pkg) => {
    setFormData(pkg);
    setShowModal(true);
  };

  return (
    <div className="p-2">
      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-2 mb-4">
        <div className="grid grid-cols-1 justify-between md:grid-cols-6 gap-2">
          <input
            type="text"
            name="client_name"
            placeholder="Filter by name"
            value={filters.client_name}
            onChange={handleFilterChange}
            className="w-full p-1 border rounded"
          />
          <input
            type="text"
            name="client_no"
            placeholder="Filter by number"
            value={filters.client_no}
            onChange={handleFilterChange}
            className="w-full p-1 border rounded"
          />
          <input
            type="date"
            name="start_date"
            value={filters.start_date}
            onChange={handleFilterChange}
            className="w-full p-1 border rounded"
          />
          <input
            type="date"
            name="end_date"
            value={filters.end_date}
            onChange={handleFilterChange}
            className="w-full p-1 border rounded"
          />
        
        <button
          onClick={() => fetchPackages(1)}
          className="mt-1 bg-blue-500 text-white px-2 py-2 w-[80px] rounded hover:bg-blue-600 flex items-center"
        >
          <Search size={16} className="mr-2" /> Filter
        </button>
        <button
        onClick={() => setShowModal(true)}
        className="mb-1 bg-green-500 text-white px-2 py-2 rounded hover:bg-green-600 flex items-center"
      >
        <Plus size={16} className="mr-2" /> Add Package
      </button>
        </div>
      </div>

      {/* Add Button */}

      {/* Packages Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-left text-sm font-semibold">Name</th>
              <th className="p-3 text-left text-sm font-semibold">Number</th>
              <th className="p-3 text-left text-sm font-semibold">Start Date</th>
              <th className="p-3 text-left text-sm font-semibold">End Date</th>
              <th className="p-3 text-left text-sm font-semibold">Amount</th>
              <th className="p-3 text-left text-sm font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="p-3 text-center">Loading...</td></tr>
            ) : packages.length === 0 ? (
              <tr><td colSpan="6" className="p-3 text-center">No packages found</td></tr>
            ) : (
              packages.map(pkg => (
                <tr key={pkg.id} className="border-t">
                  <td className="p-3">{pkg.client_name}</td>
                  <td className="p-3">{pkg.client_no}</td>
                  <td className="p-3">{pkg.start_date}</td>
                  <td className="p-3">{pkg.end_date}</td>
                  <td className="p-3">{pkg.package_amount}</td>
                  <td className="p-3">
                    <button
                      onClick={() => handleEdit(pkg)}
                      className="text-blue-500 mr-2"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(pkg.id)}
                      className="text-red-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          <button
            onClick={() => fetchPackages(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="px-3 py-1">Page {currentPage} of {totalPages}</span>
          <button
            onClick={() => fetchPackages(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">
              {formData.id ? 'Edit Package' : 'Add Package'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <input
                  type="text"
                  name="client_name"
                  placeholder="Client Name"
                  value={formData.client_name}
                  onChange={handleFormChange}
                  className="w-full p-1 border rounded"
                  required
                />
                <input
                  type="text"
                  name="client_no"
                  placeholder="Client Number"
                  value={formData.client_no}
                  onChange={handleFormChange}
                  className="w-full p-1 border rounded"
                  required
                />
                <input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleFormChange}
                  className="w-full p-1 border rounded"
                  required
                />
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleFormChange}
                  className="w-full p-1 border rounded"
                  required
                />
                <input
                  type="text"
                  name="package_amount"
                  placeholder="Package Amount"
                  value={formData.package_amount}
                  onChange={handleFormChange}
                  className="w-full p-1 border rounded"
                  required
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-2 py-2 rounded bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-2 py-2 rounded bg-blue-500 text-white hover:bg-blue-600"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PackageManager;