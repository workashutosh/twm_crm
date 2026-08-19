import React, { useEffect, useState, useContext } from "react";
import HeartHandshakeButton from "@components/common/HeartHandshakeButton";
import apiInstance from "@api/apiInstance";
import { RefreshCcw, BookCheck, Copy, CopyCheck, ChevronRight, ChevronLeft, Tag, Phone, PhoneOff, Pause } from "lucide-react";
import { AppContext } from "@context/AppContext";
import { useAmount } from "@context/AmountContext";
import { useDialer } from "@context/DialerContext";
import IMAGES from "@images";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import DialerComponent from "../Dailer/DialerComponent";



// Utility function to get the current time in Kolkata timezone
const getCurrentTimeInKolkata = () => {
  const kolkataTime = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  return new Date(kolkataTime);
};

const TagLead = () => {
  // State Management
  const [loaderActive, setLoaderActive] = useState(false);
  const [data, setData] = useState([]);
  const [dropdownData, setDropdownData] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isClientConverted, setIsClientConverted] = useState(false);
  const [userCredentials , setUserCredentials] = useState(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_records: 0,
    per_page: 10,
  });
  const [showTaggedLeads, setShowTaggedLeads] = useState(false);
  const [updateStatusType, setUpdateStatusType] = useState(null);
  const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
  const [updateRemark, setUpdateRemark] = useState(null);
  const [leadIDFollowupData, setLeadIDFollowupData] = useState(null);
  const [isCopied, setIsCopied] = useState(false);
  const { activeUserData } = useContext(AppContext);
  const { setFreshCount, setTaggedCount } = useAmount();
  const FRESH_LEADS_STORAGE_KEY = `leads_${activeUserData?.user_id}`;
  const FRESH_LEADS_TIMESTAMP_KEY = `leads_timestamp_${activeUserData?.user_id}`;
  const TAGGED_LEADS_STORAGE_KEY = `tagged_leads_${activeUserData?.user_id}`;
  const TAGGED_LEADS_TIMESTAMP_KEY = `tagged_leads_timestamp_${activeUserData?.user_id}`;
  const {
    isLoggedIn,
    isCallActive,
    isCallOnHold,
    callStatus,
    makeCall: dialerMakeCall,
    hangupCall,
    toggleHold,
    systemState
  } = useDialer();
  const [lastDialedNumber, setLastDialedNumber] = useState(null);

  // Fetch Dropdown Data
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

  const agent_user_id = activeUserData?.user_id?.replace('LNUSR', '');

  const fetchUserDailerCredentials = async (agent_user_id) => {
    setLoaderActive(true);
    try {
      const response = await apiInstance(`/dailerUserApi.php?user_id=${agent_user_id}`, 'GET');
      setUserCredentials(response.data);
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  useEffect(() => {    
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    fetchUserDailerCredentials(user_id);
  }, [activeUserData]);


  // Fetch Tagged Leads
  const fetchTaggedLeads = async () => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    try {
      const storedLeads = JSON.parse(localStorage.getItem(TAGGED_LEADS_STORAGE_KEY) || '[]');
      const storedTimestamp = localStorage.getItem(TAGGED_LEADS_TIMESTAMP_KEY);
      const currentTime = Date.now();
      const isStale = !storedTimestamp || (currentTime - parseInt(storedTimestamp) > 3600000);
      if (storedLeads.length > 0 && !isStale) {
        setData(storedLeads);
        setPagination({
          current_page: 1,
          total_records: storedLeads.length,
          per_page: 10,
        });
        setTaggedCount(storedLeads.length);
        setLoaderActive(false);
        return;
      }
      const response = await apiInstance('/taggedLeads.php', 'POST', { user_id });
      if (response.data?.data) {
        let filteredData = response.data.data.filter(row => 
          row.latest_followup_status || row.latest_followup_date
        );
        setData(filteredData);
        setPagination({
          current_page: 1,
          total_records: filteredData.length,
          per_page: 10,
        });
        setTaggedCount(filteredData.length);
        localStorage.setItem(TAGGED_LEADS_STORAGE_KEY, JSON.stringify(filteredData));
        localStorage.setItem(TAGGED_LEADS_TIMESTAMP_KEY, currentTime.toString());
      }
    } catch (error) {
      console.error('Error fetching tagged leads:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  // Fetch Fresh Leads with Pagination
  const fetchFreshLeads = async (page = 1, additionalParams = {}) => {
    setLoaderActive(true);
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    try {
      const storedLeads = JSON.parse(localStorage.getItem(FRESH_LEADS_STORAGE_KEY) || '[]');
      const storedTimestamp = localStorage.getItem(FRESH_LEADS_TIMESTAMP_KEY);
      const currentTime = Date.now();
      const isStale = !storedTimestamp || (currentTime - parseInt(storedTimestamp) > 3600000);
      if (page === 1 && storedLeads.length > 0 && !isStale) {
        setData(storedLeads);
        setPagination({
          current_page: 1,
          total_records: storedLeads.length,
          per_page: 10,
        });
        setFreshCount(storedLeads.length);
        setLoaderActive(false);
        return;
      }
      const requestBody = {
        user_id,
        page,
        per_page: 10,
        fresh_leads: true,
        ...additionalParams,
      };
      const response = await apiInstance('/freshLeads.php', 'POST', requestBody);
      if (response.data.status === 'success') {
        const newLeads = page === 1 ? response.data.data : [...data, ...response.data.data];
        setData(newLeads);
        setPagination(response.data.pagination);
        setFreshCount(response.data.pagination.total_records);
        if (page === 1) {
          localStorage.setItem(FRESH_LEADS_STORAGE_KEY, JSON.stringify(newLeads));
          localStorage.setItem(FRESH_LEADS_TIMESTAMP_KEY, currentTime.toString());
        }
      }
    } catch (error) {
      console.error('Error fetching fresh leads:', error);
    } finally {
      setLoaderActive(false);
    }
  };

  const fetchLeads = async (page = 1, additionalParams = {}) => {
    if (showTaggedLeads) {
      await fetchTaggedLeads();
    } else {
      await fetchFreshLeads(page, additionalParams);
    }
    setCurrentIndex(0);
  };

  const toggleLeadType = () => {
    setShowTaggedLeads(!showTaggedLeads);
    setLeadIDFollowupData(null); // Reset follow-up data when toggling lead type
  };

  useEffect(() => {
    if (activeUserData) {
      fetchLeads(1);
    }
  }, [showTaggedLeads, activeUserData]);


  const fetchLeadHistory = async (lead_id , agent_id) => {
    setLoaderActive(true);
    try {
      const response = await apiInstance(`/followupRemark.php?lead_id=${lead_id}&agent_id=${agent_id}`, 'GET');
      setLeadIDFollowupData(response.data?.data);
    } catch (error) {
      console.error('Error fetching lead history:', error);
      setLeadIDFollowupData(null); // Reset on error
    } finally {
      setLoaderActive(false);
    }
  };

  const handleUpdate = async () => {
    if (!updateStatusType) {
      alert('Please select a Disposition status');
      return;
    }
    const originalDate = new Date(updateNextFollowupDate);
    const year = originalDate.getFullYear();
    const month = String(originalDate.getMonth() + 1).padStart(2, '0');
    const day = String(originalDate.getDate()).padStart(2, '0');
    const hours = String(originalDate.getHours()).padStart(2, '0');
    const minutes = String(originalDate.getMinutes()).padStart(2, '0');
    const seconds = String(originalDate.getSeconds()).padStart(2, '0');
    const formattedDateString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const nextFollowupDateToSend = (updateStatusType === 16 || updateStatusType === 24) 
        ? formattedDateString 
        : null;
    const requestBody = {
      status: updateStatusType,
      next_followup_date: nextFollowupDateToSend ? nextFollowupDateToSend : null,
      remark: updateRemark,
      user_id,
      lead_id: data[currentIndex]?.lead_id,
    };
    try {
      const response = await apiInstance('/followupRemark.php', 'POST', requestBody);
      if (response.status === 200) {
        const updatedData = [...data];
        updatedData.splice(currentIndex, 1);
        setData(updatedData);
        if (showTaggedLeads) {
          localStorage.setItem(TAGGED_LEADS_STORAGE_KEY, JSON.stringify(updatedData));
        } else {
          localStorage.setItem(FRESH_LEADS_STORAGE_KEY, JSON.stringify(updatedData));
        }
        setUpdateNextFollowupDate(null);
        setUpdateRemark(null);
        setUpdateStatusType(null);
        const updatedLeadsCount = data.length - updatedData.length;
        if (!showTaggedLeads && updatedLeadsCount === 7) {
          const nextPage = pagination.current_page + 1;
          await fetchFreshLeads(nextPage);
        }
        if (updatedData.length === 0) {
          if (showTaggedLeads) {
            localStorage.removeItem(TAGGED_LEADS_STORAGE_KEY);
            localStorage.removeItem(TAGGED_LEADS_TIMESTAMP_KEY);
            fetchTaggedLeads();
          } else {
            localStorage.removeItem(FRESH_LEADS_STORAGE_KEY);
            localStorage.removeItem(FRESH_LEADS_TIMESTAMP_KEY);
            fetchFreshLeads(pagination.current_page + 1);
          }
        } else {
          setCurrentIndex(Math.min(currentIndex, updatedData.length - 1));
        }
        
        // Check the response data to see if conversion was successful or skipped
        if (updateStatusType === 46) {
          if (response.data?.status === 'warning') {
            // Lead was already converted by another agent
            alert(response.data?.message || 'This lead has already been converted by another agent.');
          } else if (response.data?.status === 'success') {
            // Conversion was successful
            alert(response.data?.message || 'Congratulations! You have converted a lead.');
          } else {
            // Fallback message
            alert('Congratulations! You have converted a lead.');
          }
        } else {
          alert('Lead Updated Successfully');
        }
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  const markPaid = async () => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    const requestBody = {
      user_id,
      lead_id: data[currentIndex]?.lead_id,
    };
    try {
      const response = await apiInstance('/followupRemark.php', 'PATCH', requestBody);
      if (response.status === 200) {
        setIsClientConverted(true);
        alert('Congratulations! You have converted a client.');
      }
    } catch (error) {
      console.error('Error updating lead:', error);
      alert('Error updating lead');
    }
  };

  const handleCopy = (text) => {
    const sanitizedText = text.replace(/[\s+]+/g, ''); // Removes whitespace and +
    navigator.clipboard.writeText(sanitizedText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
};

  const handleNext = () => {
    if (currentIndex < data.length - 1) {
      setCurrentIndex(currentIndex + 1);
      if (showTaggedLeads) {
        setLeadIDFollowupData(null); 
      }
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      if (showTaggedLeads) {
        setLeadIDFollowupData(null); 
      }
    }
  };

  useEffect(() => {
    if (activeUserData) {
      fetchDropdownData();
      fetchLeads(1);
    }
  }, [activeUserData]);

  useEffect(() => {
    if (!showTaggedLeads && currentIndex >= data.length - 3 && pagination.has_next) {
      fetchFreshLeads(pagination.current_page + 1);
    }
  }, [currentIndex, data, pagination, showTaggedLeads]);

  const currentLead = data[currentIndex];
  const phoneNumber = currentLead?.phone?.startsWith('+91') ? currentLead?.phone?.slice(4) : currentLead?.phone;
  const sanitizedPhoneNumber = phoneNumber?.replace(/\s+/g, '');
  const countryCode = '91';

  useEffect(() => {
    const user_id = activeUserData?.user_id?.replace('LNUSR', '');
    if (showTaggedLeads && currentLead?.ID) {
        fetchLeadHistory(currentLead.ID , user_id);
    } else {
      setLeadIDFollowupData(null); 
    }
  }, [currentLead, data, showTaggedLeads , activeUserData]);



  const makePhoneCall = () => {
    if (!isLoggedIn) {
      alert('Please wait until the system is connected.');
      return;
    }

    if (!currentLead?.phone) {
      alert('No valid phone number available.');
      return;
    }

    setLastDialedNumber(currentLead.phone);
    dialerMakeCall(currentLead.phone);
  };

  const handleRedial = () => {
    if (!isLoggedIn) {
      alert('Please wait until the system is connected.');
      return;
    }

    if (!lastDialedNumber) {
      alert('No number to redial.');
      return;
    }

    dialerMakeCall(lastDialedNumber);
  };

  return (
    <>
      <section className="flex-1 w-full p-2">
        <div className="flex justify-between items-center pb-2 border-b border-gray-300">
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <span className="text-sm font-medium">
              Lead {currentIndex + 1} of {data.length}
            </span>
            <button
              onClick={handleNext}
              disabled={currentIndex === data.length - 1}
              className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              className={`px-3 py-2 text-xs rounded-md flex items-center gap-2 ${
                showTaggedLeads ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
              onClick={toggleLeadType}
            >
              <Tag size={15} />
              {showTaggedLeads ? 'Viewing Tagged' : 'Tag Disposed'}
            </button>
            <button
              className="bg-blue-600 text-white px-3 py-2 text-xs rounded-md flex items-center gap-2 hover:bg-blue-700"
              onClick={() => fetchLeads(1)}
            >
              <RefreshCcw size={15} />
              Reload
            </button>
          </div>
        </div>
        {currentLead && (
          <div className="p-4 w-[100%] bg-gray-50 flex gap-6">
            <div className="w-[75%] space-y-6">
              <div className="bg-white rounded-lg shadow-lg">
                <div className="p-4 border-b">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-blue-700">Lead Details</h2>
                    <div className="flex items-center gap-2">
                      {isLoggedIn && currentLead?.phone && !isCallActive && (
                        <>
                          <button
                            onClick={makePhoneCall}
                            className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 flex items-center gap-2"
                            disabled={!isLoggedIn}
                          >
                            <Phone size={18} />
                            <span>Connect</span>
                          </button>
                          {lastDialedNumber && (
                            <button
                              onClick={handleRedial}
                              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 flex items-center gap-2"
                              title="Redial last number"
                            >
                              <RefreshCcw size={18} />
                              <span>Redial</span>
                            </button>
                          )}
                        </>
                      )}
                      {isCallActive && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={toggleHold}
                            className={`px-4 py-2 flex items-center gap-2 rounded text-sm font-medium ${
                              isCallOnHold 
                              ? 'bg-blue-600 text-white hover:bg-blue-700' 
                              : 'bg-gray-50 border border-gray-300 text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            <Pause size={16} />
                            {isCallOnHold ? 'Unhold' : 'Hold'}
                          </button>
                          <button
                            onClick={hangupCall}
                            className="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700 flex items-center gap-2"
                          >
                            <PhoneOff size={16} />
                            End Call
                          </button>
                        </div>
                      )}
                      {/* whatsapp button hidden for now */}
                      {/* <img
                        src={IMAGES.Whatsapp}
                        alt="WhatsApp"
                        className="h-5 w-5 cursor-pointer hover:opacity-80"
                        onClick={() => window.open(`https://wa.me/${countryCode}${sanitizedPhoneNumber}`, '_blank')}
                      /> */}
                    </div>
                  </div>
                  {callStatus && (
                    <div className={`mt-2 px-3 py-1 rounded-full text-sm font-medium inline-block ${
                      callStatus === 'Connected' || callStatus === 'Call Connected' 
                        ? 'bg-green-100 text-green-800'
                        : callStatus === 'Calling...' 
                        ? 'bg-yellow-100 text-yellow-800'
                        : callStatus === 'Call On Hold'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {callStatus}
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-4">
                  {Object.entries(currentLead).map(([key, value]) => (
                    [
                      'ID',
                      'lead_id',
                      'name',
                      'phone',
                      'state',
                      'utc',
                      'Submission_Date',
                      'latest_followup_date',
                      //'option_Type',
                      //'amount_Range',
                      'assign_remark',
                      'assigned_at',
                      'assigned_by_name',
                      'ip',
                      'language_chosen',
                    ].includes(key) && (
                      <div key={key}>
                        <label className="text-xs font-medium text-gray-500 uppercase">{key}</label>
                        <div className="mt-1">
                          {key === 'phone' ? (
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{value}</span>
                              <button onClick={() => handleCopy(value)} className="text-blue-600 hover:text-blue-800">
                                {isCopied ? <CopyCheck size={14} /> : <Copy size={14} />}
                              </button>
                            </div>
                          ) : (
                            <span className="text-sm">{value}</span>
                          )}
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-lg">
                <div className="p-4 border-b border-gray-200 flex justify-between">
                  <h2 className="text-lg font-semibold text-blue-700">Add Disposition</h2>
                  {!showTaggedLeads && (
                    <span>
                      <HeartHandshakeButton
                        data={data}
                        currentIndex={currentIndex}
                        onClick={markPaid}
                      />
                    </span>
                  )}
                </div>
                <div className="p-2">
                  <div className="space-y-6">
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 26, label: 'Not Interested' },
                        { id: 3, label: 'No Answer' },
                        { id: 42, label: 'Ringing' },
                        { id: 24, label: 'Follow Up' },
                        { id: 16, label: 'Call Back' },
                        { id: 23, label: 'Interested' },
                        { id: 14, label: 'Not Connected' },
                      ].map((button) => (
                        <button
                          key={button.id}
                          onClick={() => setUpdateStatusType(button.id)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                        >
                          {button.label}
                        </button>
                      ))}
                    </div>
                    <select
                      value={updateStatusType}
                      onChange={(e) => setUpdateStatusType(e.target.value)}
                      className="w-full p-2 border rounded"
                    >
                      <option value="">Select Status</option>
                      {dropdownData?.status_type
                        .filter((status) => 
                          status.name !== "Free Trail" && status.name !== "paid client"
                        )
                        .map((status) => (
                          <option key={status.id} value={status.id}>{status.name}</option>
                        ))}
                    </select>
                    {(updateStatusType === 24 || updateStatusType === 16) && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Next Follow-up Date and Time
                        </label>
                        <DatePicker
                          selected={updateNextFollowupDate}
                          onChange={(date) => setUpdateNextFollowupDate(date)}
                          showTimeSelect
                          minDate={getCurrentTimeInKolkata()}
                          dateFormat="yyyy-MM-dd h:mm aa"
                          timeFormat="h:mm aa"
                          className="w-full p-2 border rounded"
                        />
                      </div>
                    )}
                    <div>
                      <textarea
                        value={updateRemark}
                        onChange={(e) => setUpdateRemark(e.target.value)}
                        placeholder="Add a remark..."
                        rows={4}
                        className="w-full p-2 border rounded resize-none"
                      />
                    </div>
                    <button
                      onClick={handleUpdate}
                      className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                    >
                      Update
                      <BookCheck size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-[25%] items-center flex">
            {agent_user_id  && userCredentials?.data && userCredentials?.data[0] && userCredentials?.data[0]?.dailer_id != null &&(
              <div className="bg-white rounded-lg shadow-lg h-full">
                <div className="p-4 border-b flex justify-center">
                  <h2 className="text-lg font-semibold text-blue-700">Dialer</h2>
                </div>
                <div className="p-2">
                     <DialerComponent agentId={userCredentials?.data[0]?.dailer_id} password={userCredentials?.data[0]?.dailer_password} server={'sbcind.telecmi.com'} /> 
                     {/* <AutoDialerComponent agentId={userCredentials?.data[0]?.dailer_id} password={userCredentials?.data[0]?.dailer_password} server={'sbcind.telecmi.com'} phoneNumbers={phoneNumbers} /> */}
                </div>
              </div>
              )}
            </div>
            {showTaggedLeads && (
              <div className="w-full bg-white rounded-lg shadow-lg mt-6">
                <div className="p-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-blue-700">Lead History</h2>
                </div>
                <div className="p-4">
                  {leadIDFollowupData && leadIDFollowupData.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr>
                            <th className="text-left p-2">Date</th>
                            <th className="text-left p-2">Next Followup</th>
                            <th className="text-left p-2">Status</th>
                            <th className="text-left p-2">Remark</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leadIDFollowupData.slice(0, 3).map((item, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="p-2">{item.date || 'None'}</td>
                              <td className="p-2">{item.next_followup_date || 'None'}</td>
                              <td className="p-2">{item.status_name || 'None'}</td>
                              <td className="p-2">{item.remark || 'None'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-4">
                      {loaderActive ? 'Loading history...' : 'No history found'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
};

export default TagLead;