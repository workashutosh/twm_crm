import React, { useState, useEffect, useContext } from "react";
import { CircleX , BookCheck } from "lucide-react";
import apiInstance from "@api/apiInstance";
import { AppContext } from "@context/AppContext";
import IMAGES from "@images";

const LeadUpdate = ({ lead_id, user_id, onClose }) => {
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState(null);
  const [leadIDFollowupData, setLeadIDFollowupData] = useState(null);
  const [dropdownData, setDropdownData] = useState(null);
  const [leadData, setLeadData] = useState(null);
  const [loaderActive, setLoaderActive] = useState(false);
  const { activeUserData } = useContext(AppContext);

  // Fetch dropdown data
  const fetchDropdownData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance('/dropdowndata.php', 'POST');
      setDropdownData(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Fetch lead history based on lead_id and filter by user_id
  const fetchLeadHistory = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance(`/followupRemark.php?lead_id=${lead_id}`, 'GET');
      if (response.data?.data) {
        const filteredHistory = response.data.data.filter(
          (item) => item.added_by === user_id
        );
        setLeadIDFollowupData(filteredHistory);
      }
    } catch (error) {
      console.error('Error fetching lead history:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Fetch lead details based on lead_id and user_id
  const fetchLeadData = async () => {
    setLoaderActive(true);
    try {
      const response = await apiInstance(`/taggedLeads.php`, 'POST', { user_id, lead_id });
      if (response.data.status === "success" && response.data.data.length > 0) {
        setLeadData(response.data.data[0]);
      }
    } catch (error) {
      console.error('Error fetching lead data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
    if (lead_id && user_id) {
      fetchLeadHistory();
      fetchLeadData();
    }
  }, [lead_id, user_id]);

  const handleUpdate = async () => {
    const activeUserId = activeUserData?.user_id?.replace('LNUSR', '');
    if (!updateStatusType) {
      alert('Please select a Deposition status');
      return;
    }
    
    // Conditionally set next_followup_date based on updateStatusType
    const nextFollowupDateToSend = (updateStatusType === 16 || updateStatusType === 24) 
        ? updateNextFollowupDate 
        : null;

    const requestBody = {
      status: updateStatusType,
      next_followup_date: nextFollowupDateToSend,
      remark: updateRemark,
      user_id: activeUserId,
      lead_id: lead_id,
    };
    
    const response = await apiInstance('/followupRemark.php', 'POST', requestBody);
    if (response.status === 200) {
      setUpdateStatusType(""); 
      setUpdateNextFollowupDate(null);
      setUpdateRemark("");
      setUpdateStatusType(null);
      fetchLeadHistory(); 
      fetchLeadData(); 
      alert('Lead Updated Successfully');
    }
};

  const markPaid = async () => {
    const activeUserId = activeUserData?.user_id?.replace('LNUSR', '');
    const requestBody = {
      user_id: activeUserId,
      lead_id: lead_id,
    };
    try {
      const response = await apiInstance('/followupRemark.php', 'PATCH', requestBody);
      if (response.status === 200) {
        alert('Congratulations! You have converted a client.');
        fetchLeadHistory(); // Refresh history after marking as paid
        fetchLeadData(); // Refresh lead data after marking as paid
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  const phoneNumber = leadData?.phone?.startsWith('+91') ? leadData?.phone?.slice(4) : leadData?.phone;
  const sanitizedPhoneNumber = phoneNumber?.replace(/\s+/g, '');
  const countryCode = '91';

  return (
    <div className="p-1 bg-gray-50 overflow-y-auto">
  <div className="flex flex-col gap-6"> {/* Changed from flex-row to flex-col */}
    {/* Lead Details Card */}
    <div className="w-full rounded-lg">
      <div className="p-2 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-blue-700">Lead Details</h2>
        {leadData?.phone && (
          <img
            src={IMAGES.Whatsapp}
            alt="WhatsApp"
            className="h-5 w-5 cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() =>
              window.open(`https://wa.me/${countryCode}${sanitizedPhoneNumber}`, '_blank')
            }
          />
        )}
      </div>
      <div className="p-2 space-y-4">
        {loaderActive ? (
          <p className="text-center text-sm text-gray-500">Loading...</p>
        ) : leadData ? (
          <div className="space-y-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                ID
              </label>
              <p className="mt-1 text-sm text-gray-900">{leadData.ID || 'None'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Name
              </label>
              <p className="mt-1 text-sm text-gray-900">{leadData.name || 'None'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Phone
              </label>
              <p className="mt-1 text-sm text-gray-900">{leadData.phone || 'None'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Email
              </label>
              <p className="mt-1 text-sm text-gray-900">{leadData.email || 'None'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Latest Followup Date
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {leadData.latest_followup_date || 'None'}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Latest Followup Status
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {leadData.latest_followup_status || 'None'}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Assigned At
              </label>
              <p className="mt-1 text-sm text-gray-900">{leadData.assigned_at || 'None'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Assigned By
              </label>
              <p className="mt-1 text-sm text-gray-900">
                {leadData.assigned_by_name || 'None'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-center text-sm text-gray-500">No lead data available</p>
        )}
      </div>
    </div>

    {/* Update and History Section */}
    <div className="w-full space-y-6">
      {/* Update Section */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200">
        <div className="p-2 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-blue-700">Add Disposition</h2>
          {/* <CircleX
            size={20}
            className="text-gray-400 hover:text-gray-600 cursor-pointer transition-colors"
            onClick={onClose}
          /> */}
        </div>
        <div className="p-4 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <select
              value={updateStatusType || ""}
              onChange={(e) => setUpdateStatusType(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select Status</option>
              {dropdownData?.status_type?.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 26, label: 'Not Interested' },
                { id: 3, label: 'No Answer' },
                { id: 24, label: 'Follow Up' },
                { id: 16, label: 'Call Back' },
                { id: 23, label: 'Interested' },
                { id: 14, label: 'Not Connected' },
              ].map((button) => (
                <button
                  key={button.id}
                  onClick={() => setUpdateStatusType(button.id)}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors"
                >
                  {button.label}
                </button>
              ))}
              <button
                onClick={markPaid}
                className="px-3 py-1.5 text-sm font-medium rounded bg-green-500 text-white hover:bg-green-600"
              >
                Mark as Paid
              </button>
            </div>
          </div>

          {(updateStatusType === 24 || updateStatusType === 16) && (
            <div className="max-w-xs">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Next Follow-up Date & Time
              </label>
              <input
                type="datetime-local"
                value={updateNextFollowupDate || ""}
                onChange={(e) => setUpdateNextFollowupDate(e.target.value)}
                min={new Date().toISOString().split(".")[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <textarea
              value={updateRemark || ""}
              onChange={(e) => setUpdateRemark(e.target.value)}
              placeholder="Add a remark..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <div className="flex justify-end mt-3">
              <button
                onClick={handleUpdate}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
              >
                Update
                <BookCheck size={16} className="ml-2" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* History Section */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-blue-700">Lead History</h2>
        </div>
        <div className="p-4">
          {loaderActive ? (
            <p className="text-center text-sm text-gray-500 py-4">Loading...</p>
          ) : leadIDFollowupData && leadIDFollowupData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    {["Lead ID", "Added By", "Date", "Next Followup", "Remark", "Status"].map(
                      (header) => (
                        <th
                          key={header}
                          className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider text-left"
                        >
                          {header}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {leadIDFollowupData.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2 text-sm text-gray-900">{item.lead_id}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{item.added_by}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{item.date || 'None'}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {item.next_followup_date || 'None'}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900">{item.remark || 'None'}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">
                        {item.status_name || 'None'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-sm text-gray-500 py-4">
              No history found for this user.
            </p>
          )}
        </div>
      </div>
    </div>
  </div>
</div>
  );
};

export default LeadUpdate;