import React, { useState, useEffect } from 'react';
import apiInstance from "@api/apiInstance";
import { ChevronDown, ChevronUp } from 'lucide-react';
import Select from 'react-select';

const actions = [
  'Add Lead',
  'Download Sample CSV',
  'Upload Leads(CSV)',
  'View Leads'
];

const option_Type = [
  { value: 'Equity', label: 'Equity' },
  { value: 'Stock Option', label: 'Stock Option' },
  { value: 'Stock Future', label: 'Stock Future' },
  { value: 'Index Option', label: 'Index Option' },
  { value: 'Index Future', label: 'Index Future' },
  { value: 'Swing Trading', label: 'Swing Trading' },
  { value: 'TWM Package (All In One)', label: 'TWM Package (All In One)' },
  { value: 'MCX Commodities', label: 'MCX Commodities' },
  { value: 'Forex', label: 'Forex' },
  { value: 'International Club Commodities', label: 'International Club Commodities' }
];
const amount_Range = [
  { value: '10000 to 20000', label: '10000 to 20000' },
  { value: '20001 to 30000', label: '20001 to 30000' },
  { value: '30001 to 40000', label: '30001 to 40000' },
  { value: '40001 to 50000', label: '40001 to 50000' },
  { value: '50001 to 75000', label: '50001 to 75000' },
  { value: '75000 to 100000', label: '75000 to 100000' },
  { value: 'Above Rs 1 Lakhs', label: 'Above Rs 1 Lakhs' },
  { value: 'Above Rs 3 Lakhs', label: 'Above Rs 3 Lakhs' },
  { value: 'Above Rs 5 Lakhs', label: 'Above Rs 5 Lakhs' }
];
const languages = [
  { value: 'hindi', label: 'Hindi' },
  { value: 'english', label: 'English' },
  { value: 'andh', label: 'Andh' },
  { value: 'arabi', label: 'Arabic' },
  { value: 'asami', label: 'Assamese' },
  { value: 'beng', label: 'Bengali' },
  { value: 'bodo', label: 'Bodo' },
  { value: 'dogri', label: 'Dogri' },
  { value: 'gujarati', label: 'Gujarati' },
  { value: 'kan', label: 'Kannada' },
  { value: 'kashmiri', label: 'Kashmiri' },
  { value: 'konkani', label: 'Konkani' },
  { value: 'maithili', label: 'Maithili' },
  { value: 'malayalam', label: 'Malayalam' },
  { value: 'manipuri', label: 'Manipuri' },
  { value: 'marathi', label: 'Marathi' },
  { value: 'nepali', label: 'Nepali' },
  { value: 'odia', label: 'Odia' },
  { value: 'punjabi', label: 'Punjabi' },
  { value: 'sanskrit', label: 'Sanskrit' },
  { value: 'santhali', label: 'Santhali' },
  { value: 'sindhi', label: 'Sindhi' },
  { value: 'tamil', label: 'Tamil' },
  { value: 'telugu', label: 'Telugu' },
  { value: 'urdu', label: 'Urdu' }
];
const states = [
  { value: 'Andhra Pradesh', label: 'Andhra Pradesh' },
  { value: 'Arunachal Pradesh', label: 'Arunachal Pradesh' },
  { value: 'Assam', label: 'Assam' },
  { value: 'Bihar', label: 'Bihar' },
  { value: 'Chhattisgarh', label: 'Chhattisgarh' },
  { value: 'Goa', label: 'Goa' },
  { value: 'Gujarat', label: 'Gujarat' },
  { value: 'Haryana', label: 'Haryana' },
  { value: 'Himachal Pradesh', label: 'Himachal Pradesh' },
  { value: 'Jharkhand', label: 'Jharkhand' },
  { value: 'Karnataka', label: 'Karnataka' },
  { value: 'Kerala', label: 'Kerala' },
  { value: 'Madhya Pradesh', label: 'Madhya Pradesh' },
  { value: 'Maharashtra', label: 'Maharashtra' },
  { value: 'Manipur', label: 'Manipur' },
  { value: 'Meghalaya', label: 'Meghalaya' },
  { value: 'Mizoram', label: 'Mizoram' },
  { value: 'Nagaland', label: 'Nagaland' },
  { value: 'Odisha', label: 'Odisha' },
  { value: 'Punjab', label: 'Punjab' },
  { value: 'Rajasthan', label: 'Rajasthan' },
  { value: 'Sikkim', label: 'Sikkim' },
  { value: 'Tamil Nadu', label: 'Tamil Nadu' },
  { value: 'Telangana', label: 'Telangana' },
  { value: 'Tripura', label: 'Tripura' },
  { value: 'Uttar Pradesh', label: 'Uttar Pradesh' },
  { value: 'Uttarakhand', label: 'Uttarakhand' },
  { value: 'West Bengal', label: 'West Bengal' },
  { value: 'Andaman and Nicobar Islands', label: 'Andaman and Nicobar Islands' },
  { value: 'Chandigarh', label: 'Chandigarh' },
  { value: 'Dadra and Nagar Haveli and Daman and Diu', label: 'Dadra and Nagar Haveli and Daman and Diu' },
  { value: 'Delhi', label: 'Delhi' },
  { value: 'Jammu and Kashmir', label: 'Jammu and Kashmir' },
  { value: 'Ladakh', label: 'Ladakh' },
  { value: 'Lakshadweep', label: 'Lakshadweep' },
  { value: 'Puducherry', label: 'Puducherry' }
];

const LeadList = () => {
  const [leadLists, setLeadLists] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedAction, setSelectedAction] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({
    total_records: 0,
    current_page: 1,
    entries_per_page: 10,
    total_pages: 1
  });
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [addLeadImportName, setAddLeadImportName] = useState('');
  const [leadForm, setLeadForm] = useState({ form_id: '', name: '', phone: '', email: '', state: '', language_chosen: null, option_Type: null, amount_Range: null, import_name: '' });
  const [leadsList, setLeadsList] = useState([]);
  const [addLeadError, setAddLeadError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [showAddLeadListModal, setShowAddLeadListModal] = useState(false);
  const [addLeadListFile, setAddLeadListFile] = useState(null);

  const phoneRegex = /^\d{10}$/;

  const fetchLeadLists = async (page = 1, entries = entriesPerPage, searchTerm = search) => {
    try {
      setLoading(true);
      const response = await apiInstance(
        `leadListApi.php?page=${page}&entries=${entries}&search=${searchTerm}`,
        'GET'
      );
      if (response.status === 200) {
        setLeadLists(response.data.data);
        setPagination(response.data.pagination);
        setCurrentPage(response.data.pagination.current_page);
      } else {
        setError('Failed to fetch lead lists');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadLists();
  }, []);

  const handleActionChange = (id, value) => {
    setSelectedAction((prev) => ({ ...prev, [id]: value }));
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearch(value);
    fetchLeadLists(1, entriesPerPage, value);
  };

  const handleEntriesChange = (e) => {
    const value = parseInt(e.target.value);
    setEntriesPerPage(value);
    fetchLeadLists(1, value, search);
  };

  const handlePageChange = (page) => {
    fetchLeadLists(page, entriesPerPage, search);
  };

  const handleDownloadSampleCSV = (row) => {
    const headers = ['form_id', 'name', 'phone', 'import_name'];
    const csvRows = [headers.join(','), `,,,${row.name || ''}`];
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sample_${row.name || 'import'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const openAddLeadModal = (importName) => {
    setLeadForm({ form_id: '', name: '', phone: '', email: '', state: '', language_chosen: null, option_Type: null, amount_Range: null, import_name: importName });
    setLeadsList([]);
    setAddLeadImportName(importName);
    setShowAddLeadModal(true);
    setAddLeadError('');
  };
  const closeAddLeadModal = () => {
    setShowAddLeadModal(false);
    setAddLeadError('');
  };
  const handleAddLeadField = (field, value) => {
    if (field === 'phone') {
      if (!phoneRegex.test(value)) {
        setPhoneError('Phone number must be exactly 10 digits.');
      } else {
        setPhoneError('');
      }
    }
    setLeadForm((prev) => ({ ...prev, [field]: value }));
  };
  const validateLead = (lead) => {
    return lead.name && lead.phone && lead.import_name && phoneRegex.test(lead.phone);
  };
  const handleSaveAndAddNext = () => {
    if (!validateLead(leadForm)) {
      setAddLeadError(phoneError || 'Name, Phone, and Import Name are required.');
      return;
    }
    setLeadsList((prev) => [...prev, leadForm]);
    setLeadForm({ form_id: '', name: '', phone: '', email: '', state: '', language_chosen: null, option_Type: null, amount_Range: null, import_name: addLeadImportName });
    setAddLeadError('');
    setPhoneError('');
  };
  const handleSaveLeads = async () => {
    let allLeads = [...leadsList];
    if (validateLead(leadForm)) {
      allLeads.push(leadForm);
    } else if (allLeads.length === 0) {
      setAddLeadError(phoneError || 'Name, Phone, and Import Name are required.');
      return;
    }
    // Prepare data
    const payload = allLeads.map(lead => ({
      ...lead,
      state: lead.state ? lead.state.value : null,
      language_chosen: lead.language_chosen ? lead.language_chosen.value : null,
      option_Type: lead.option_Type ? lead.option_Type.value : null,
      amount_Range: lead.amount_Range ? lead.amount_Range.value : null
    }));
    try {
      setAddLeadError('');
      setPhoneError('');
      const response = await apiInstance('leadListApi.php', 'POST', payload);
      if (response.status === 200) {
        setShowAddLeadModal(false);
        fetchLeadLists();
      } else {
        setAddLeadError('Failed to save leads.');
      }
    } catch (err) {
      setAddLeadError('Error: ' + err.message);
    }
  };

  const handleAddLeadListFileChange = (e) => {
    setAddLeadListFile(e.target.files[0]);
  };

  const handleProcessAddLeadListCSV = () => {
    if (!addLeadListFile) {
      alert('Please select a file first');
      return;
    }
    // TODO: Implement actual upload/processing logic here
    alert('File ready to be processed: ' + addLeadListFile.name);
    setShowAddLeadListModal(false);
    setAddLeadListFile(null);
  };

  return (
    <div className="p-6 bg-[#f8f9fa]  border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold text-gray-700">Lead Lists</h2>
        <div className="flex gap-2">
          <button
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2  hover:bg-gray-100"
            onClick={() => setShowAddLeadListModal(true)}
          >
            Add Lead List
          </button>
        </div>
      </div>
      <div className="flex items-center mb-4 gap-4">
        <div className="flex items-center gap-2">
          <span className="text-gray-700">Show</span>
          <div className="relative">
            <select
              className="appearance-none border border-gray-300  px-3 py-1 pr-8 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
              value={entriesPerPage}
              onChange={handleEntriesChange}
              style={{ minWidth: 60 }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span className="pointer-events-none absolute right-2 top-1.5 text-gray-400">
              <ChevronDown size={16} />
            </span>
          </div>
          <span className="text-gray-700">entries</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-gray-700">Search:</span>
          <input
            className="border border-gray-300  px-3 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200 min-w-[200px]"
            type="text"
            value={search}
            onChange={handleSearch}
            placeholder=""
          />
          
        </div>
      </div>
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading...</div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">{error}</div>
      ) : (
        <>
          <div className="overflow-y-scroll overflow-x-auto border border-gray-200 bg-white max-h-[400px]">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#f3f3f3] text-gray-700 border-b border-gray-200">
                  <th className="border-r border-gray-200 px-4 py-2 text-left font-semibold align-middle whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      S.No.
                      <span className="flex flex-col ml-1 text-gray-400">
                        <ChevronUp size={12} className="-mb-1" />
                        <ChevronDown size={12} className="-mt-1" />
                      </span>
                    </div>
                  </th>
                  <th className="border-r border-gray-200 px-4 py-2 text-left font-semibold align-middle whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Name
                      <span className="flex flex-col ml-1 text-gray-400">
                        <ChevronUp size={12} className="-mb-1" />
                        <ChevronDown size={12} className="-mt-1" />
                      </span>
                    </div>
                  </th>
                  <th className="border-r border-gray-200 px-4 py-2 text-left font-semibold align-middle whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Date
                      <span className="flex flex-col ml-1 text-gray-400">
                        <ChevronUp size={12} className="-mb-1" />
                        <ChevronDown size={12} className="-mt-1" />
                      </span>
                    </div>
                  </th>
                  <th className="border-r border-gray-200 px-4 py-2 text-left font-semibold align-middle whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      Description
                      <span className="flex flex-col ml-1 text-gray-400">
                        <ChevronUp size={12} className="-mb-1" />
                        <ChevronDown size={12} className="-mt-1" />
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-2 text-left font-semibold align-middle whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody>
                {leadLists.map((list, idx) => (
                  <tr key={list.s_no} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="border-r border-gray-100 px-4 py-2 align-middle">{list.s_no}</td>
                    <td className="border-r border-gray-100 px-4 py-2 align-middle">
                      <span
                        className="text-blue-700 cursor-pointer hover:underline"
                        onClick={() => window.location.href = `/vLeadList?list=${encodeURIComponent(list.name)}`}
                      >
                        {list.name}
                      </span>
                    </td>
                    <td className="border-r border-gray-100 px-4 py-2 align-middle">
                      {list.date ? list.date.split(' ')[0] : ''}
                    </td>
                    <td className="border-r border-gray-100 px-4 py-2 align-middle">{list.description}</td>
                    <td className="px-4 py-2 align-middle">
                      <div className="relative w-48 max-w-xs">
                        <select
                          className="appearance-none border border-gray-300  px-3 py-1 pr-8 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200 w-full"
                          value={selectedAction[list.s_no] || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            handleActionChange(list.s_no, value);
                            if (value === 'Download Sample CSV') {
                              handleDownloadSampleCSV(list);
                              setTimeout(() => handleActionChange(list.s_no, ''), 200);
                            } else if (value === 'Add Lead') {
                              openAddLeadModal(list.name);
                              setTimeout(() => handleActionChange(list.s_no, ''), 200);
                            }
                          }}
                        >
                          <option value="">Select an Action</option>
                          {actions.map((action) => (
                            <option key={action} value={action}>{action}</option>
                          ))}
                        </select>
                        <span className="pointer-events-none absolute right-2 top-1.5 text-gray-400">
                          <ChevronDown size={16} />
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-4 text-gray-600 text-sm">
            <span>
              Showing {((pagination.current_page - 1) * pagination.entries_per_page) + 1} to{' '}
              {Math.min(pagination.current_page * pagination.entries_per_page, pagination.total_records)} of{' '}
              {pagination.total_records} entries
            </span>
            <div className="flex items-center gap-1">
              <button
                className={`px-3 py-1  border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === 1 ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === 1}
                onClick={() => handlePageChange(1)}
              >
                First
              </button>
              <button
                className={`px-3 py-1  border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === 1 ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === 1}
                onClick={() => handlePageChange(pagination.current_page - 1)}
              >
                Previous
              </button>
              <button className="px-3 py-1  border border-blue-600 bg-blue-600 text-white font-semibold">
                {pagination.current_page}
              </button>
              <button
                className={`px-3 py-1  border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === pagination.total_pages ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === pagination.total_pages}
                onClick={() => handlePageChange(pagination.current_page + 1)}
              >
                Next
              </button>
              <button
                className={`px-3 py-1  border border-gray-300 bg-gray-100 text-gray-400 font-medium ${pagination.current_page === pagination.total_pages ? 'cursor-not-allowed' : 'hover:bg-gray-200'}`}
                disabled={pagination.current_page === pagination.total_pages}
                onClick={() => handlePageChange(pagination.total_pages)}
              >
                Last
              </button>
            </div>
          </div>
          {/* Add Lead Modal */}
          {showAddLeadModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
              <div className="bg-white -lg shadow-lg p-8 w-full max-w-3xl mx-4 relative">
                <h3 className="text-2xl font-semibold mb-6 text-gray-800">Add Lead(s)</h3>
                {addLeadError && <div className="mb-4 text-red-600">{addLeadError}</div>}
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b pb-6 mb-4">
                    <div>
                      <label className="block mb-1 font-medium">Form ID</label>
                      <input type="text" className="w-full border  px-3 py-2" value={leadForm.form_id} onChange={e => handleAddLeadField('form_id', e.target.value)} />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium text-red-600">Name *</label>
                      <input type="text" className="w-full border  px-3 py-2" value={leadForm.name} onChange={e => handleAddLeadField('name', e.target.value)} required />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium text-red-600">Phone *</label>
                      <input
                        type="number"
                        className={`w-full border  px-3 py-2 ${phoneError ? 'border-red-500' : ''}`}
                        value={leadForm.phone}
                        onChange={e => handleAddLeadField('phone', e.target.value)}
                        required
                        maxLength={10}
                        pattern="\\d{10}"
                        inputMode="numeric"
                      />
                      {phoneError && <div className="text-red-500 text-sm mt-1">{phoneError}</div>}
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">Email</label>
                      <input type="email" className="w-full border  px-3 py-2" value={leadForm.email} onChange={e => handleAddLeadField('email', e.target.value)} />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">State</label>
                      <Select options={states} value={leadForm.state} onChange={val => handleAddLeadField('state', val)} isClearable isSearchable classNamePrefix="react-select" />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">Language Chosen</label>
                      <Select options={languages} value={leadForm.language_chosen} onChange={val => handleAddLeadField('language_chosen', val)} isClearable isSearchable classNamePrefix="react-select" />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">Option Type</label>
                      <Select options={option_Type} value={leadForm.option_Type} onChange={val => handleAddLeadField('option_Type', val)} isClearable isSearchable classNamePrefix="react-select" />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium">Amount Range</label>
                      <Select options={amount_Range} value={leadForm.amount_Range} onChange={val => handleAddLeadField('amount_Range', val)} isClearable isSearchable classNamePrefix="react-select" />
                    </div>
                    <div>
                      <label className="block mb-1 font-medium text-red-600">Import Name *</label>
                      <input type="text" className="w-full border  px-3 py-2 bg-gray-100" value={leadForm.import_name} readOnly />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button type="button" className="px-6 py-2 bg-blue-600 text-white  hover:bg-blue-700" onClick={handleSaveLeads}>Add</button>
                  <button type="button" className="px-6 py-2 bg-green-600 text-white  hover:bg-green-700" onClick={handleSaveAndAddNext}>Save and Add Next</button>
                  <button type="button" className="px-6 py-2 bg-gray-400 text-white  hover:bg-gray-500" onClick={closeAddLeadModal}>Cancel</button>
                </div>
              </div>
            </div>
          )}
          {/* Add Lead List Modal */}
          {showAddLeadListModal && (
            <div className="fixed inset-0 flex w-full z-50 items-center justify-center bg-black bg-opacity-40">
              <div className="bg-white -xl shadow-2xl w-full max-w-lg mx-4 animate-fade-in">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 -t-xl bg-gradient-to-r from-blue-50 to-white">
                  <h3 className="text-lg font-semibold text-gray-800">Add Lead List</h3>
                  <button onClick={() => setShowAddLeadListModal(false)} className="text-gray-400 hover:text-red-600 text-2xl font-bold transition-colors duration-150">&times;</button>
                </div>
                <div className="px-6 py-6">
                  <div className="border-2 border-dashed border-gray-300 -lg p-6 text-center bg-gray-50">
                    <p className="text-gray-700 mb-2">Drag and drop a CSV file here, or</p>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleAddLeadListFileChange}
                      className="mt-2 block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file: file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                  <div className="flex justify-end mt-6">
                    <button
                      onClick={handleProcessAddLeadListCSV}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2  shadow-sm transition-colors duration-150"
                    >
                      Process
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LeadList; 