import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import apiInstance from "@api/apiInstance";
import axios from "axios";
import {
  RefreshCcw, Copy, CopyCheck,
  BookCheck, X,
  ChevronLeft, ChevronRight,
  Mail, Phone, Globe, MessageCircle
} from "lucide-react";
import { AppContext } from "@context/AppContext";
import { useAmount } from "@context/AmountContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { getLocalStorage } from "@utils/getLocalStorage";




const TagLead = () => {
  const navigate = useNavigate();
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    per_page: 20,
  });

  const redirectToCall = (phone) => {
    console.log(phone);
    // Validate phone: only digits
    if (!/^\d+$/.test(phone)) {
      throw new Error('Phone number must contain only digits (no +, -, or special characters).');
    }

    const url = `https://kenyavoice.rpdigitalphone.com/Browser-Phone/Phone/indexNew.php?mobile=${phone}`;

    // Redirect the user to the URL
    window.open(url, '_blank');
  };




  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState("");

  const { activeUserData } = useContext(AppContext);
  const { setFreshCount } = useAmount();

  //console.log(activeUserData?.user_id?.replace("LNUSR", ""));

  async function initiateClickToCall(customerNumber) {
    console.log(customerNumber);

    if (!/^\d+$/.test(customerNumber)) {
      throw new Error('Phone number must contain only digits (no +, -, or special characters).');
    }
    const username = 'cba946-aad579-301579-5510b0-1d9857';
    const password = '8be9a6-81b2dc-fc2698-73f47b-e310cb';   
    const user_id = activeUserData?.user_id?.replace("LNUSR", "");

    try {
      const user_number_response = await apiInstance(`/dailerCred.php?user_id=${user_id}`, 'GET');
      
      if (!user_number_response?.data?.data?.dailer_id) {
        throw new Error('Failed to get dialer credentials');
      }

      const agentNumber = user_number_response.data.data.dailer_id;
      console.log('Agent number retrieved:', agentNumber);
  
      const auth = btoa(`${username}:${password}`);
  
      const params = {
        calling_party_a: agentNumber,           // usually the agent / executive
        calling_party_b: customerNumber,        // the destination / customer number
        deskphone:     '00917316920836',
        waittime:      '30',
        CallLimit:     '6516839',
        uid:           '3641'
      };
  
      console.log('Initiating rpdigital API call with params:', params);
      const response = await axios.get(
        'https://indiavoice.rpdigitalphone.com/api_v3/click_to_call_v2',
        {
          params,
          headers: {
            Authorization: `Basic ${auth}`
          },
          timeout: 12000
        }
      );
  
      console.log('rpdigital API response:', response.data);
      return {
        success: true,
        data: response.data,
        status: response.status
      };
    } catch (error) {
      console.error('Error in initiateClickToCall:', error);
      return {
        success: false,
        error: error.response?.data || error.message,
        status: error.response?.status || null
      };
    }
  }

  const fetchLeads = async (page = 1) => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace("LNUSR", "");
    try {
      const response = await apiInstance("/freshLeads.php", "POST", {
        user_id,
        fresh_leads: true,
        page,
        per_page: 20,
      });
      if (response.data.status === "success") {
        setData(response.data.data);
        setPagination({
          current_page: response.data.pagination.current_page,
          total_pages: response.data.pagination.total_pages,
          total_records: response.data.pagination.total_records,
          per_page: response.data.pagination.per_page,
        });
        setFreshCount(response.data.pagination.total_records);
      }
    } catch (error) {
      console.error("Error fetching leads:", error);
    } finally {
      setLoaderActive(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const response = await apiInstance("/dropdowndata.php", "POST");
      setDropdownData(response.data);
    } catch (error) {
      console.error("Error fetching dropdown data:", error);
    }
  };

  useEffect(() => {
    if (activeUserData) {
      fetchLeads(1);
      fetchDropdownData();
    }
  }, [activeUserData]);

  const handleLeadClick = (lead) => {
    setSelectedLead(lead);
    setUpdateStatusType(null);
    setUpdateNextFollowupDate(null);
    setUpdateRemark("");
  };

  const handleCopy = (text, id) => {
    const sanitizedText = text.replace(/\s+/g, "");
    navigator.clipboard.writeText(sanitizedText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleUpdate = async () => {
    if (!updateStatusType) {
      alert("Please select a Disposition status");
      return;
    }

    const formatDate = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      const seconds = String(date.getSeconds()).padStart(2, "0");
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    };

    const user_id = activeUserData?.user_id?.replace("LNUSR", "");
    const nextFollowupDateToSend =
      updateStatusType === 16 || updateStatusType === 24
        ? formatDate(updateNextFollowupDate)
        : null;

    const requestBody = {
      status: updateStatusType,
      next_followup_date: nextFollowupDateToSend,
      remark: updateRemark,
      user_id,
      lead_id: selectedLead?.lead_id,
    };

    try {
      const response = await apiInstance("/followupRemark.php", "POST", requestBody);
      if (response.status === 200) {
        setSelectedLead(null);
        fetchLeads(pagination.current_page);

        // Check the response data to see if conversion was successful or skipped
        if (updateStatusType === 46) {
          if (response.data?.status === 'warning') {
            // Lead was already converted by another agent
            alert(response.data?.message || "This lead has already been converted by another agent.");
          } else if (response.data?.status === 'success') {
            // Conversion was successful
            alert(response.data?.message || "Congratulations you have converted a lead!");
          } else {
            // Fallback message
            alert("Congratulations you have converted a lead!");
          }
        } else {
          alert("Lead Updated Successfully");
        }
      }
    } catch (error) {
      console.error("Error updating lead:", error);
      alert("Error updating lead");
    }
  };

  const markPaid = async () => {
    const user_id = activeUserData?.user_id?.replace("LNUSR", "");
    const requestBody = {
      user_id,
      lead_id: selectedLead?.lead_id,
    };
    try {
      const response = await apiInstance("/followupRemark.php", "PATCH", requestBody);
      if (response.status === 200) {
        alert("Congratulations! You have converted a client.");
        setSelectedLead(null);
        fetchLeads(pagination.current_page);
      }
    } catch (error) {
      console.error("Error marking as paid:", error);
      alert("Error updating lead");
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.total_pages) {
      fetchLeads(newPage);
    }
  };

  const formatDateTime = (dateTimeStr) => {
    if (!dateTimeStr) return "";
    const date = new Date(dateTimeStr);
    const day = date.getDate();
    const month = date.toLocaleString("default", { month: "short" });
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    const formattedHours = hours % 12 || 12;
    return `${day} ${month} ${formattedHours}:${minutes} ${ampm}`;
  };

  return (
    <section className="flex-1 p-3 flex">
      <div className="flex-1">
        <div className="flex justify-between items-center mb-3">
          <h1 className="text-xl font-semibold text-gray-800">Fresh Leads</h1>
          <button
            onClick={() => fetchLeads(1)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 transition"
          >
            <RefreshCcw size={14} />
            Refresh
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 font-medium text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 border py-2 text-left">Name</th>
                  <th className="px-4 border py-2 text-left">Email</th>
                  <th className="px-4 border py-2 text-left">Assigned At</th>
                  <th className="px-4 border py-2 text-left">Language</th>
                  <th className="px-4 border py-2 text-left">Option Type</th>
                  <th className="px-4 border py-2 text-left">Utc</th>
                  <th className="px-4 border py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map((lead) => (
                  <tr
                    key={lead.lead_id}
                    onClick={() => handleLeadClick(lead)}
                    className="hover:bg-gray-25 cursor-pointer text-gray-700"
                  >
                    <td className="px-4 border py-2">{lead.name || "N/A"}</td>
                    <td className="px-4 border py-2">{lead.email || "N/A"}</td>
                    <td className="px-4 border py-2">{lead.assigned_at || "N/A"}</td>
                    <td className="px-4 border py-2">{lead.language_chosen || "N/A"}</td>
                    <td className="px-4 border py-2">
                      {lead.option_Type || "N/A"}
                    </td>
                    <td className="px-4 border py-2">{lead.utc || "N/A"}</td>
                    <td className="px-4 border py-2 flex space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopy(lead.phone, lead.lead_id);
                        }}
                        className="text-gray-500  hover:text-gray-700"
                      >
                        {copiedId === lead.lead_id ? <CopyCheck size={14} /> : <Copy size={14} />}
                      </button>
                      <button 
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            const result = await initiateClickToCall(lead.phone.replace(/\D/g, ""));
                            if (result.success) {
                              console.log("Call initiated successfully:", result.data);
                            } else {
                              console.error("Call initiation failed:", result.error);
                              alert("Failed to initiate call: " + (result.error?.message || result.error || "Unknown error"));
                            }
                          } catch (error) {
                            console.error("Error initiating call:", error);
                            alert("Error initiating call: " + error.message);
                          }
                        }}
                      >
                        <Phone size={15} color="green" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // Clean phone number: remove all non-digit characters
                          const cleanPhone = lead.phone.replace(/\D/g, "");
                          // Remove country code if already present, then add 91
                          const phoneNumber = cleanPhone.startsWith("91")
                            ? cleanPhone
                            : `91${cleanPhone}`;
                          window.open(`https://wa.me/${phoneNumber}`, "_blank");
                        }}
                        className="text-green-600 hover:text-green-800"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                        </svg>
                      </button>
                      {/* <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          const leadId = lead.lead_id;
                          
                          if (!leadId) {
                            alert("Lead ID not available");
                            return;
                          }
                          
                          // Extract agent_id from user_id (remove LNUSR prefix if present)
                          let agent_id = activeUserData?.user_id;
                          if (agent_id) {
                            agent_id = agent_id.replace("LNUSR", "");
                            // Convert to integer
                            agent_id = parseInt(agent_id, 10);
                          }
                          
                          if (!agent_id || isNaN(agent_id)) {
                            alert("Unable to identify user. Please refresh the page and try again.");
                            return;
                          }
                          
                          try {
                            // Get auth token from localStorage
                            const localStorageData = getLocalStorage();
                            const authToken = localStorageData?.access_token;
                            
                            if (!authToken) {
                              alert("Authentication token not found. Please log in again.");
                              return;
                            }
                            
                            // Call backend endpoint to open chat using lead_id
                            const response = await fetch("https://wapi.twmresearchalert.com/backendphp/api/openChat.php", {
                              method: "POST",
                              headers: {
                                "Content-Type": "application/json",
                                "Authorization": authToken
                              },
                              credentials: "include",
                              body: JSON.stringify({
                                lead_id: leadId,
                                agent_id: agent_id
                              })
                            });
                            
                            // Check if response is ok
                            if (!response.ok) {
                              const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}: ${response.statusText}` }));
                              throw new Error(errorData?.error || `HTTP ${response.status}: ${response.statusText}`);
                            }
                            
                            const data = await response.json();
                            
                            if (data?.ok && data?.id) {
                              // Open WhatsApp page with contact ID in new window
                              const whatsappUrl = `${window.location.origin}/whatsapp?contact_id=${data.id}`;
                              window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
                            } else {
                              console.error("Error opening chat:", data?.error);
                              alert(data?.error || "Failed to open chat");
                            }
                          } catch (error) {
                            console.error("Error opening WhatsApp chat:", error);
                            alert(error.message || "Failed to open WhatsApp chat. Please try again.");
                          }
                        }}
                        className="text-green-600 hover:text-green-800"
                        title="Open WhatsApp Chat"
                      >
                        <MessageCircle size={14} />
                      </button> */}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-2 bg-gray-50 border-t flex items-center justify-between text-xs text-gray-600">
            <span>
              {((pagination.current_page - 1) * pagination.per_page) + 1} -{" "}
              {Math.min(pagination.current_page * pagination.per_page, pagination.total_records)} of{" "}
              {pagination.total_records}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(pagination.current_page - 1)}
                disabled={pagination.current_page === 1}
                className="p-1.5 rounded border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 py-1">
                {pagination.current_page} / {pagination.total_pages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.current_page + 1)}
                disabled={pagination.current_page === pagination.total_pages}
                className="p-1.5 rounded border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selectedLead && (
        <div className="fixed inset-y-0 right-0 w-[500px] bg-white border-l shadow-gray-500 shadow-lg z-40 transform transition-transform duration-300 ease-in-out">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
              <h3 className="text-sm font-medium text-gray-800">{selectedLead.name}</h3>
              <button
                onClick={() => setSelectedLead(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 p-4 space-y-2 bg-gray-100 overflow-y-auto">
              <div className="flex items-center gap-2 bg-white p-3 border border-gray-300 rounded-md">
                <Mail size={16} className="text-gray-400" />
                <div>
                  <label className="block text-xs font-medium text-gray-600">Email</label>
                  <p className="text-sm font-medium text-gray-800">{selectedLead.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-3 border border-gray-300 rounded-md">
                <Phone size={16} className="text-gray-400" />
                <div>
                  <label className="block text-xs font-medium text-gray-600">Phone</label>
                  <p className="text-sm font-medium text-gray-800">{selectedLead.phone}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-3 border border-gray-300 rounded-md">
                <Globe size={16} className="text-gray-400" />
                <div>
                  <label className="block text-xs font-medium text-gray-600">Assigned At</label>
                  <p className="text-sm font-medium text-gray-800">{selectedLead.assigned_at || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-3 border border-gray-300 rounded-md">
                <Globe size={16} className="text-gray-400" />
                <div>
                  <label className="block text-xs font-medium text-gray-600">Language</label>
                  <p className="text-sm font-medium text-gray-800">{selectedLead.language_chosen || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-3 border border-gray-300 rounded-md">
                <Globe size={16} className="text-gray-400" />
                <div>
                  <label className="block text-xs font-medium text-gray-600">UTC</label>
                  <p className="text-sm font-medium text-gray-800">{selectedLead.utc || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 bg-white p-3 border border-gray-300 rounded-md">
                <label className="block text-xs font-medium text-gray-600">Update Status</label>
                <select
                  value={updateStatusType || ""}
                  onChange={(e) => setUpdateStatusType(Number(e.target.value))}
                  className="w-full p-1.5 text-sm border rounded border-gray-300 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">Select Status</option>
                  {dropdownData?.status_type?.filter((status) =>
                    status.name !== "Free Trail" && status.name !== "paid client"
                  )
                    .map((status) => (
                      <option key={status.id} value={status.id}>
                        {status.name}
                      </option>
                    ))}
                </select>
              </div>

              {(updateStatusType === 16 || updateStatusType === 24) && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Follow-up Date & Time
                  </label>
                  <DatePicker
                    selected={updateNextFollowupDate}
                    onChange={(date) => setUpdateNextFollowupDate(date)}
                    showTimeSelect
                    timeIntervals={15}
                    minDate={new Date()}
                    dateFormat="MMM d, h:mm aa"
                    className="w-full p-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                    placeholderText="Select"
                    isClearable
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Remark</label>
                <textarea
                  value={updateRemark}
                  onChange={(e) => setUpdateRemark(e.target.value)}
                  rows={3}
                  className="w-full p-1.5 text-sm border border-gray-300 rounded resize-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Add note..."
                />
              </div>

              <button
                onClick={markPaid}
                className="w-full mt-2 py-1.5 text-xs bg-green-50 text-green-700 border border-green-200 rounded hover:bg-green-100 transition"
              >
                Mark as Paid Client
              </button>
            </div>

            <div className="p-4 border-t bg-gray-50">
              <button
                onClick={handleUpdate}
                className="w-full py-2 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-1.5 transition"
              >
                <BookCheck size={14} />
                Update Lead
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default TagLead;