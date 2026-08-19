import React, { useEffect, useState, useContext } from "react";
import LoaderComponent from "@components/common/LoaderComponent.jsx";
import apiInstance from "@api/apiInstance";
import { RefreshCcw, Copy, CopyCheck, PhoneCall, X, ChevronLeft, ChevronRight, Check, UserPlus, Search, IndianRupee, User , CirclePlus , HardDrive } from "lucide-react";
import { AppContext } from "@context/AppContext";


const Modal = ({ isOpen, onClose, onSubmit, activeUserData, selectedLead, dropdownData }) => {  
  const [formData, setFormData] = React.useState({});  
  const [showSuccessAnimation, setShowSuccessAnimation] = React.useState(false);
  const [isPartnership, setIsPartnership] = React.useState(false);
  const [partnerAmount, setPartnerAmount] = React.useState(0);
  const user_id = activeUserData?.user_id?.replace('LNUSR', ''); 

  React.useEffect(() => {  
    setFormData({  
      name: "",  
      transactionId: selectedLead?.phone || "",  
      amount: "",
      date: new Date().toISOString().split('T')[0], 
      remark: "",  
      lead_id: selectedLead?.lead_id || "",  
      added_by: user_id,
      part: "full",
      second_id: "",
      percent: "",
    });  
  }, [selectedLead, user_id]);  

  React.useEffect(() => {
    if (formData.amount && formData.percent) {
      const amount = parseFloat(formData.amount);
      const percent = parseFloat(formData.percent);
      setPartnerAmount((amount * percent) / 100);
    } else {
      setPartnerAmount(0);
    }
  }, [formData.amount, formData.percent]);

  const handleChange = (e) => {  
    const { name, value } = e.target;  
    setFormData((prevData) => ({  
      ...prevData,  
      [name]: value,  
    }));  
  };  

  const handleSubmit = async (e) => {  
    e.preventDefault();  

    try {  
      const form = new FormData();  
      form.append("name", formData.name);  
      form.append("transactionId", formData.transactionId);  
      form.append("amount", formData.amount);
      form.append("date", formData.date);
      form.append("remark", formData.remark);  
      form.append("lead_id", formData.lead_id);  
      form.append("added_by", formData.added_by);
      
      // Add partnership data
      if (isPartnership) {
        form.append("part", "divide");
        form.append("second_id", formData.second_id);
        form.append("percent", formData.percent);
      } else {
        form.append("part", "full");
      }

      const response = await apiInstance('/transactions.php', 'POST', form);  

      if (response.status === 200) {  
        setShowSuccessAnimation(true);
        // Hide success animation after 3 seconds
        setTimeout(() => {
          setShowSuccessAnimation(false);
          onSubmit(form);
          setFormData({  
            name: "",  
            transactionId: "",  
            amount: "",
            date: new Date().toISOString().split('T')[0],
            remark: "",  
            lead_id: "",  
            added_by: "",
            part: "full",
            second_id: "",
            percent: "",
          });  
          setIsPartnership(false);
          onClose();
        }, 3000);
      }  
    } catch (error) {  
      console.error('Error updating lead:', error);  
      alert('Error updating lead');  
    }  
  };  

  if (!isOpen) return null;  

  return (  
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 p-4 flex items-center justify-center">  
      <div className="bg-white rounded-xl w-full max-w-2xl mx-1 relative shadow-xl transform transition-all">  
        <button  
          onClick={onClose}  
          className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 hover:bg-gray-100 p-1 rounded-full transition-colors"  
        >  
          <X size={20} />  
        </button>  
        <form onSubmit={handleSubmit} className="p-5">  
          <h2 className="text-xl text-center font-semibold text-gray-900 mb-3">  
            Add Transaction  
          </h2>  

          <div className="space-y-6">  
            {/* Name Field */}  
            <div>  
              <label className="block text-sm font-medium text-gray-700 mb-2">  
                Name *  
              </label>  
              <input  
                type="text"  
                name="name"  
                value={formData.name}  
                onChange={handleChange}  
                required  
                placeholder="client name"  
                className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"  
              />  
            </div>  

            {/* Amount and Date Fields in a flex container */}
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">  
                  Amount *  
                </label>  
                <input  
                  type="number"  
                  name="amount"  
                  value={formData.amount}  
                  onChange={handleChange}  
                  placeholder="min 100"  
                  required  
                  className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"  
                />  
              </div>
              
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">  
                  Date *  
                </label>  
                <input  
                  type="date"  
                  name="date"  
                  value={formData.date}  
                  onChange={handleChange}  
                  required  
                  className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"  
                />  
              </div>

              <div>  
              <label className="block text-sm font-medium text-gray-700 mb-2">  
                Transaction ID (number) *  
              </label>  
              <input  
                type="number"  
                name="transactionId"  
                value={formData.transactionId}  
                onChange={handleChange}  
                placeholder="Client Number"  
                className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"  
              />  
            </div> 

            </div>

            {/* Partnership Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isPartnership"
                  checked={isPartnership}
                  onChange={(e) => {
                    setIsPartnership(e.target.checked);
                    if (!e.target.checked) {
                      setFormData(prev => ({
                        ...prev,
                        part: "full",
                        second_id: "",
                        percent: ""
                      }));
                    }
                  }}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <label htmlFor="isPartnership" className="text-sm font-medium text-gray-700">
                  This is a partnership transaction
                </label>
              </div>

              {isPartnership && (
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Partner *
                    </label>
                    <select
                      name="second_id"
                      value={formData.second_id}
                      onChange={handleChange}
                      required
                      className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Partner</option>
                      {dropdownData?.active_users?.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Partner's Percentage *
                    </label>
                    <input
                      type="number"
                      name="percent"
                      value={formData.percent}
                      onChange={handleChange}
                      required
                      min="1"
                      max="99"
                      placeholder="Percentage eg. 2"
                      className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Partner's Amount
                    </label>
                    <input
                      type="number"
                      value={partnerAmount}
                      disabled
                      className="w-full p-2 outline-none border border-gray-300 rounded-lg bg-gray-50"
                    />
                  </div>
                </div>
              )}
            </div>

             

            {/* Remark Field */}  
            <div>  
              <label className="block text-sm font-medium text-gray-700 mb-2">  
                Remark (optional)  
              </label>  
              <textarea  
                name="remark"  
                value={formData.remark}  
                onChange={handleChange}  
                placeholder="Add a remark..."  
                rows={4}  
                className="w-full p-2 outline-none border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"  
              />  
            </div>  

            {/* Submit Button */}  
            <button  
              type="submit"  
              className={`py-3 rounded-lg w-[200px] hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium ${  
                showSuccessAnimation  
                  ? 'bg-green-500 text-white'  
                  : 'bg-blue-600 text-white'  
              }`}  
            >  
              {showSuccessAnimation ? (  
                <div className="animate-bounce">  
                  <Check size={20} />  
                  <span>Transaction Added</span>  
                </div>  
              ) : (  
                <span className="">Submit</span>  
              )}  
            </button>  
          </div>  
        </form>  
        {showSuccessAnimation && (  
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl backdrop-blur-sm animate-fadeIn">  
            <div className="bg-green-500 text-white rounded-full p-4 animate-pulse">  
              <Check size={32} />  
            </div>  
          </div>  
        )}  
      </div>  
    </div>  
  );  
};  

const AddClientModal = ({ isOpen, onClose, activeUserData }) => {
  const [formData, setFormData] = React.useState({
    name: '',
    phoneNumber: '',
    packageAmount: '',
    investmentAmount: '',
    expiryDate: '',
    status: 'active'
  });
  const [errors, setErrors] = React.useState({});
  const [isLoading, setIsLoading] = React.useState(false);
  const [submitStatus, setSubmitStatus] = React.useState(null);
  const user_id = activeUserData?.user_id?.replace('LNUSR', '');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Telephone number is required';
    } else if (!/^\d{10}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid 10-digit phone number';
    }
    if (!formData.packageAmount) {
      newErrors.packageAmount = 'Package amount is required';
    } else if (parseFloat(formData.packageAmount) <= 0) {
      newErrors.packageAmount = 'Package amount must be greater than 0';
    }
    if (formData.investmentAmount && parseFloat(formData.investmentAmount) < 0) {
      newErrors.investmentAmount = 'Investment amount cannot be negative';
    }
    if (!formData.expiryDate) newErrors.expiryDate = 'Expiry date is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
  
    setIsLoading(true);
    setSubmitStatus(null);
  
    try {
      const response = await apiInstance('/pc.php', 'PUT', {
        action: 'add_client',
        user_id: user_id,
        name: formData.name,
        phone: formData.phoneNumber,
        package_amount: parseFloat(formData.packageAmount),
        investment_amount: formData.investmentAmount ? parseFloat(formData.investmentAmount) : 0,
        expiry_date: formData.expiryDate,
        status: formData.status,
      });
  
      // Axios provides the parsed data in response.data
      const result = response.data;
  
      if (result.status === 'success') {
        setSubmitStatus({ type: 'success', message: 'Client added successfully' });
        setTimeout(() => {
          onClose();
          setFormData({
            name: '',
            phoneNumber: '',
            packageAmount: '',
            investmentAmount: '',
            expiryDate: '',
            status: 'active',
          });
        }, 1500);
      } else {
        setSubmitStatus({ type: 'error', message: result.message || 'Failed to add client' });
      }
    } catch (error) {
      setSubmitStatus({ type: 'error', message: 'An error occurred while adding the client' });
      console.error('Error:', error); // Log the error for debugging
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null; 

  return (
    <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-md z-50 p-6 flex items-center justify-center">
      <div className="bg-white h-[550px] max-w-2xl rounded-lg w-full border border-gray-200 mx-1 relative flex flex-col shadow-2xl transform transition-all duration-300">
        <div className="h-16 rounded-t-lg justify-between px-6 items-center flex bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
          <h2 className="text-xl text-gray-800 font-medium tracking-tight">New Client Registration</h2>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="absolute right-4 top-4 text-gray-600 hover:text-gray-800 hover:bg-gray-200 p-1.5 rounded-full transition-all duration-200 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-8 flex-1 overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 ${errors.name ? 'border-red-500' : 'border-gray-200'}`}
                placeholder="Enter client's full name"
                disabled={isLoading}
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Telephone Number</label>
              <input
                type="tel"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 ${errors.phoneNumber ? 'border-red-500' : 'border-gray-200'}`}
                placeholder="Enter telephone number"
                disabled={isLoading}
              />
              {errors.phoneNumber && <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Package Amount (₹)</label>
              <input
                type="number"
                name="packageAmount"
                value={formData.packageAmount}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 ${errors.packageAmount ? 'border-red-500' : 'border-gray-200'}`}
                placeholder="Enter package amount"
                disabled={isLoading}
              />
              {errors.packageAmount && <p className="mt-1 text-sm text-red-600">{errors.packageAmount}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Investment Amount (₹)</label>
              <input
                type="number"
                name="investmentAmount"
                value={formData.investmentAmount}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 ${errors.investmentAmount ? 'border-red-500' : 'border-gray-200'}`}
                placeholder="Enter capital amount"
                disabled={isLoading}
              />
              {errors.investmentAmount && <p className="mt-1 text-sm text-red-600">{errors.investmentAmount}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Expiry Date</label>
              <input
                type="date"
                name="expiryDate"
                value={formData.expiryDate}
                onChange={handleChange}
                className={`mt-1 block w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 ${errors.expiryDate ? 'border-red-500' : 'border-gray-200'}`}
                disabled={isLoading}  
              />
              {errors.expiryDate && <p className="mt-1 text-sm text-red-600">{errors.expiryDate}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Client Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-gray-700 shadow-sm focus:border-indigo-500 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200"
                disabled={isLoading}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {submitStatus && (
              <div className={`text-sm p-3 rounded-lg ${submitStatus.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {submitStatus.message}
              </div>
            )}

            <div className="flex justify-end space-x-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 focus:ring focus:ring-gray-200 focus:ring-opacity-40 transition-all duration-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:ring focus:ring-indigo-200 focus:ring-opacity-40 transition-all duration-200 disabled:bg-indigo-400"
              >
                {isLoading ? 'Adding...' : 'Add Client'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const TransactionUpdate = ({ name, number, transactionId, addedBy, amount, date, time }) => (
  <div className="flex items-start gap-3 p-4 border-b  hover:bg-gray-50 transition-colors">
    <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center">
      <User size={14} className="text-gray-500" />
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex justify-between items-start">
        <p className="text-sm font-medium text-gray-900">{name}</p>
        <span className="text-sm font-medium text-green-600 flex items-center gap-1">
          <IndianRupee size={14} />
          {amount}
        </span>
      </div>
      <p className="text-sm text-gray-600 mt-1">+91 {number}</p>
      <p className="text-sm text-gray-500 mt-1">ID: {transactionId}</p>
      <div className="flex justify-between items-center mt-2">
        <p className="text-xs text-gray-400">Added by {addedBy}</p>
        <p className="text-xs text-gray-400">{date} {time}</p>
      </div>
    </div>
  </div>
);

const Paidclients = () => {
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [newClientModalOpen , setNewclientModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    per_page: 10
  });
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState(null);
  const { activeUserData } = useContext(AppContext);
  const [transactionsData , settransactionsData] = useState([]);

  const fetchLeads = async (page = 1) => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    
    try {
      const response = await apiInstance('/paidClients.php', 'POST', {
        user_id,
        fresh_leads: true,
        page,
        per_page: 10
      });
      
      if (response.data.status === 'success') {
        setData(response.data.data);
        setPagination({
          current_page: response.data.pagination.current_page,
          total_pages: response.data.pagination.total_pages,
          total_records: response.data.pagination.total_records,
          per_page: response.data.pagination.per_page
        });
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  const fetchTransactions = async () => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    
    try {
      const response = await apiInstance(`/transactions.php?lead_id=${user_id}`, 'GET');
      
      if (response.data.status === 'success') {
        settransactionsData(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    }
  };


  useEffect(() => {
    if (activeUserData) {
      fetchLeads(1);
      fetchDropdownData();
      fetchTransactions();
    }
  }, [activeUserData]);


  const handleLeadClick = (lead) => {
    setSelectedLead(lead);
    setIsUpdateModalOpen(true);
    setUpdateStatusType(null);
    setUpdateNextFollowupDate(null);
    setUpdateRemark(null);
  };

  const handleCopy = (text, id) => {
    const sanitizedText = text.replace(/\s+/g, '');
    navigator.clipboard.writeText(sanitizedText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchLeads(newPage);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="w-[20%] bg-white border-r border-gray-200 overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Transaction Updates</h2>
            <CirclePlus size={18} className="mt-2 cursor-pointer" onClick={() => handleLeadClick("")}/>
        </div>
        <div className="divide-y max-h-screen divide-gray-100">
          {transactionsData && transactionsData.length === 0 ? (
            <p className="p-4 text-gray-400 justify-center flex gap-2">No transactions <span><HardDrive /></span></p>
          ) : (
            transactionsData.map((update, index) => (
              <TransactionUpdate 
                key={index}
                name={update.name}
                number={update.transaction_id}
                transactionId={update.transaction_id}
                addedBy={update.added_by_name}
                amount={update.amount}
                date={update.transaction_date}
                time={update.time}
              />
            ))
          )}
        </div>

      </div>
      <div className="w-[80%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loaderActive && <LoaderComponent />}
        
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Paid Clients</h1>
              <p className="text-gray-500 mt-1">Manage and track your paid client interactions</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="bg-[#0052CC] text-white px-2 py-1 flex gap-2 rounded"
              onClick={() => setNewclientModalOpen(true)}
              >
                <UserPlus size={22} />Add client</button>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search clients..."
                  className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                />
                <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
              </div>
              <button
                onClick={() => fetchLeads(pagination.current_page)}
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCcw size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b">Lead ID</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b">Phone</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b">Converted At</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.length > 0 ? (
                  data.map((lead) => (
                    <tr
                      key={lead.lead_id}
                      onClick={() => handleLeadClick(lead)}
                      className="hover:bg-blue-50/50 transition-colors cursor-pointer group"
                    >
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium gap-1 flex text-gray-900"><User size={18}/>{lead.lead_id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-900">{lead.phone}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(lead.phone, lead.lead_id);
                            }}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-all"
                          >
                            {copiedId === lead.lead_id ? (
                              <CopyCheck size={16} />
                            ) : (
                              <Copy size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{lead.conversion_date}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`https://wa.me/91${lead.phone.replace(/\s+/g, '')}`, '_blank');
                            }}
                            className="text-gray-400 hover:text-green-600 transition-colors p-2 rounded-full hover:bg-green-50"
                          >
                            <PhoneCall size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between">
            <span className="text-sm text-gray-600">
              Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total_records)} of {pagination.total_records} entries
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="px-4 py-2 bg-white rounded-lg border text-sm">
                Page {pagination.current_page} of {pagination.total_pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.total_pages}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Update Modal */}
      <Modal
          isOpen={isUpdateModalOpen}
          activeUserData={activeUserData}
          selectedLead={selectedLead}
          onClose={() => setIsUpdateModalOpen(false)}
          onSubmit={(form) => {
            console.log('');
          }}
          dropdownData={dropdownData}
        />

      {/* Add Client Modal */}
      <AddClientModal
        isOpen={newClientModalOpen}
        activeUserData={activeUserData}
        onClose={() => setNewclientModalOpen(false)}
      />

    </div>
  );
};

export default Paidclients;