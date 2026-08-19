import React, { useState } from 'react';
import Select from 'react-select';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const AssignTrade = () => {
  const subtypes = [
    { value: 1, label: "Updated Gold Basic" },
    { value: 2, label: "Equity Pro" },
    { value: 3, label: "Stock Option Basic" },
    { value: 4, label: "Stock Option Pro" },
    { value: 5, label: "Stock Future Basic" },
    { value: 6, label: "Stock Future Pro" },
    { value: 7, label: "Index Option Basic" },
    { value: 8, label: "Index Option Classic" },
    { value: 9, label: "Index Option Pro" },
    { value: 10, label: "Index Future Pro" },
    { value: 11, label: "MCX Commodities" },
    { value: 12, label: "Premium MCX Advisory" },
    { value: 13, label: "Forex Option" },
    { value: 14, label: "Forex Package" },
    { value: 15, label: "Commodities Package" },
    { value: 16, label: "Bullion Package" },
    { value: 17, label: "Equity Package" },
    { value: 18, label: "Equity Package" },
    { value: 19, label: "Gold Basic" },
    { value: 20, label: "Corporate Bonds" }
  ];

  const [formData, setFormData] = useState({
    client_package_id: 0,
    offer_package_id: 0,
    stock_symbol: '',
    buying_price: '',
    trade_type: '',
    target_price: '',
    stop_loss: '',
    risk_level: '',
    category: '',
    is_micro_trade: 0,
    valid_until: null,
    performance_status: '',
    trade_date: '',
    description: '',
    package_subtype_ids: []
  });

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleSubtypeChange = (selectedOptions) => {
    setFormData(prev => ({
      ...prev,
      package_subtype_ids: selectedOptions ? selectedOptions.map(option => option.value) : []
    }));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setMessage({ type: '', text: '' });

    const submitData = { ...formData };
    submitData.created_by = 1;
    // Convert valid_until to ISO string if it exists
    if (submitData.valid_until) {
      submitData.valid_until = submitData.valid_until.toISOString();
    }

    Object.keys(submitData).forEach(key => {
      if (submitData[key] === '' || submitData[key] === null) {
        delete submitData[key];
      }
    });

    try {
      const response = await fetch('https://gateway.twmsresearchalert.com/trades', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData)
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: result.message || 'Trade created successfully!' });
        setFormData({
          client_package_id: 0,
          offer_package_id: 0,
          stock_symbol: '',
          buying_price: '',
          trade_type: '',
          target_price: '',
          stop_loss: '',
          risk_level: '',
          category: '',
          is_micro_trade: 0,
          valid_until: null,
          performance_status: '',
          trade_date: '',
          description: '',
          package_subtype_ids: []
        });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to create trade' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Network error: ' + error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white border border-gray-300">
      <div className="bg-gray-50 border-b border-gray-300 px-4 py-3">
        <h2 className="text-lg font-medium text-gray-900">Create New Trade</h2>
      </div>
      
      <div className="p-4">
        {message.text && (
          <div className={`mb-4 p-3 border text-sm ${
            message.type === 'success' 
              ? 'bg-green-50 border-green-200 text-green-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {message.text}
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stock Symbol <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                name="stock_symbol"
                value={formData.stock_symbol}
                onChange={handleInputChange}
                maxLength="10"
                required
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Buying Price
              </label>
              <input
                type="number"
                step="0.01"
                name="buying_price"
                value={formData.buying_price}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trade Type <span className="text-red-600">*</span>
              </label>
              <select
                name="trade_type"
                value={formData.trade_type}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">Select</option>
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
                <option value="hold">Hold</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Price
              </label>
              <input
                type="number"
                step="0.01"
                name="target_price"
                value={formData.target_price}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stop Loss
              </label>
              <input
                type="number"
                step="0.01"
                name="stop_loss"
                value={formData.stop_loss}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Risk Level
              </label>
              <select
                name="risk_level"
                value={formData.risk_level}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">Select</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                maxLength="50"
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Micro Trade
              </label>
              <select
                name="is_micro_trade"
                value={formData.is_micro_trade}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value={0}>No</option>
                <option value={1}>Yes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Performance Status
              </label>
              <select
                name="performance_status"
                value={formData.performance_status}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              >
                <option value="">Select</option>
                <option value="pending">Pending</option>
                <option value="hit_target">Hit Target</option>
                <option value="hit_stop_loss">Hit Stop Loss</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trade Date <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                name="trade_date"
                value={formData.trade_date}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valid Until
              </label>
              <div className="w-full">
                <DatePicker
                  selected={formData.valid_until}
                  onChange={date => setFormData(prev => ({ ...prev, valid_until: date }))}
                  showTimeSelect
                  timeFormat="HH:mm"
                  timeIntervals={15}
                  dateFormat="yyyy-MM-dd HH:mm"
                  minDate={new Date()}
                  placeholderText="Select date and time"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Package Subtype IDs
            </label>
            <Select
              isMulti
              name="package_subtype_ids"
              options={subtypes}
              value={subtypes.filter(subtype => formData.package_subtype_ids.includes(subtype.value))}
              onChange={handleSubtypeChange}
              className="basic-multi-select"
              classNamePrefix="select"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 text-sm focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div className="border-t border-gray-300 pt-4">
            <button
              onClick={handleSubmit}
              disabled={isLoading}
              className={`px-4 py-2 text-sm font-medium border ${
                isLoading
                  ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                  : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 hover:border-blue-700'
              }`}
            >
              {isLoading ? 'Processing...' : 'Create Trade'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignTrade;