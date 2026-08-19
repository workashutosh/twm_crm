import React, { useState, useEffect, useContext } from "react";
import { AppContext } from "@context/AppContext";
import apiInstance from "@api/apiInstance";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { X } from "lucide-react";

const AddClientModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    status: "",
    remark: "",
    next_followup_date: null
  });
  const [dropdownData, setDropdownData] = useState(null);
  const [loaderActive, setLoaderActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  
  const { activeUserData } = useContext(AppContext);
  const user_id = activeUserData?.user_id?.replace('LNUSR', '');
  
  // Status IDs that require follow-up date
  const followupRequiredStatuses = [16, 24, 35];
  
  useEffect(() => {
    if (isOpen) {
      fetchDropdownData();
    }
  }, [isOpen]);

  const fetchDropdownData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
      setError("Failed to load dropdown data. Please try again.");
    } finally {
      setLoaderActive(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Reset follow-up date if status doesn't require it
    if (name === "status" && !followupRequiredStatuses.includes(Number(value))) {
      setFormData(prev => ({
        ...prev,
        next_followup_date: null
      }));
    }
  };

  const handleDateChange = (date) => {
    if (date) {
      // Format date as YYYY-MM-DD HH:MM:SS
      const formattedDate = date.toISOString().slice(0, 19).replace('T', ' ');
      setFormData({
        ...formData,
        next_followup_date: formattedDate
      });
    } else {
      setFormData({
        ...formData,
        next_followup_date: null
      });
    }
  };

  const validateForm = () => {
    if (!formData.fullName.trim()) return "Name is required";
    if (!formData.phone.trim()) return "Phone number is required";
    if (!formData.status) return "Disposition status is required";
    
    // Phone validation (10 digits)
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      return "Phone number must be 10 digits";
    }
    
    // Require follow-up date for specific statuses
    if (followupRequiredStatuses.includes(Number(formData.status)) && !formData.next_followup_date) {
      return "Follow-up date is required for this status";
    }
    
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setError("");
    setSubmitting(true);
    
    try {
      const payload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        status: formData.status,
        remark: formData.remark.trim() || null,
        next_followup_date: formData.next_followup_date,
        assigned_to: user_id
      };
      
      const response = await apiInstance('/addClient.php', 'POST', payload);
      
      if (response.data.status === "success") {
        setSuccess("Client added successfully!");
        // Reset form
        setFormData({
          fullName: "",
          phone: "",
          status: "",
          remark: "",
          next_followup_date: null
        });
        
        // Close modal after success
        setTimeout(() => {
          onClose();
          setSuccess("");
        }, 1500);
      } else {
        setError(response.data.message || "Failed to add client");
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      setError("An error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative w-full max-w-md mx-auto bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800">Add New Lead</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        <div className="p-6">
          {loaderActive ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-t-blue-500 border-gray-200 rounded-full animate-spin"></div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="p-3 mb-4 text-sm text-red-700 bg-red-100 rounded-md">
                  {error}
                </div>
              )}
              
              {success && (
                <div className="p-3 mb-4 text-sm text-green-700 bg-green-100 rounded-md">
                  {success}
                </div>
              )}
              
              <div className="mb-4">
                <label htmlFor="fullName" className="block mb-2 text-sm font-medium text-gray-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label htmlFor="phone" className="block mb-2 text-sm font-medium text-gray-700">
                  Phone Number * (10 digits)
                </label>
                <input
                  type="text"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label htmlFor="status" className="block mb-2 text-sm font-medium text-gray-700">
                  Disposition Status *
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select Status</option>
                  {dropdownData?.status_type?.map(status => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>
              
              {followupRequiredStatuses.includes(Number(formData.status)) && (
                <div className="mb-4">
                  <label htmlFor="next_followup_date" className="block mb-2 text-sm font-medium text-gray-700">
                    Next Follow-up Date & Time *
                  </label>
                  <DatePicker
                    selected={formData.next_followup_date ? new Date(formData.next_followup_date) : null}
                    onChange={handleDateChange}
                    showTimeSelect
                    timeFormat="HH:mm"
                    timeIntervals={15}
                    timeCaption="Time"
                    dateFormat="yyyy-MM-dd HH:mm:ss"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    minDate={new Date()}
                    placeholderText="Select date and time"
                  />
                </div>
              )}
              
              <div className="mb-4">
                <label htmlFor="remark" className="block mb-2 text-sm font-medium text-gray-700">
                  Remark
                </label>
                <textarea
                  id="remark"
                  name="remark"
                  value={formData.remark}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>
              
              <div className="flex justify-end mt-6">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 mr-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-blue-300"
                >
                  {submitting ? 'Submitting...' : 'Add Lead'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddClientModal;