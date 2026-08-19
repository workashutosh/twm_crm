import React, { useState, useEffect, useContext } from 'react';
import { User, Phone, MessageSquare, FileText, RefreshCw, Mail, ChevronDown, PhoneOff, Pause, CalendarClock, AlertCircle, Loader2, PhoneIncoming, Copy, BookCheck, MessageCircle, Play, SkipForward } from 'lucide-react';
import Select from 'react-select';
import apiInstance from "@api/apiInstance";
import { AppContext } from "@context/AppContext";
import { useDialer } from "@context/DialerContext";
import DatePicker from 'react-datepicker';
import { PulseLoader } from 'react-spinners';
import "react-datepicker/dist/react-datepicker.css";



const NinjaComponent = () => {
    const { activeUserData } = useContext(AppContext);
    const {
      isLoggedIn,
      isCallActive,
      isCallOnHold,
      callStatus,
      makeCall: dialerMakeCall,
      hangupCall,
      toggleHold,
      systemState,
      setSystemState
    } = useDialer();
    
    const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
    const [dropdownData, setDropdownData] = useState(null);
    const [lastDialedNumber, setLastDialedNumber] = useState(null);
    
    // Break system states
    const [isOnBreak, setIsOnBreak] = useState(false);
    const [breakStartTime, setBreakStartTime] = useState(null);
    const [timeElapsed, setTimeElapsed] = useState(0);
    const [breakType, setBreakType] = useState(null);
    const [currentStatus, setCurrentStatus] = useState({ type: 'online', label: 'Online' });

    // Lead management states
    const [currentLead, setCurrentLead] = useState(null);
    const [leadIDFollowupData, setLeadIDFollowupData] = useState(null);
    const [loaderActive, setLoaderActive] = useState(false);
    const FRESH_LEADS_STORAGE_KEY = `leads_${activeUserData?.user_id}`;
    const FRESH_LEADS_TIMESTAMP_KEY = `leads_timestamp_${activeUserData?.user_id}`;

    // Tagging states
    const [updateStatusType, setUpdateStatusType] = useState(null);
    const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
    const [updateRemark, setUpdateRemark] = useState('');

    // New states for auto-dialing
    const [activeTab, setActiveTab] = useState('ninja');
    const [isAutoDialing, setIsAutoDialing] = useState(false);
    const [autoDialTimer, setAutoDialTimer] = useState(null);
    const [disposeTimer, setDisposeTimer] = useState(null);
    const [isDisposeTimerActive, setIsDisposeTimerActive] = useState(false);

    // Add new state for disposition timer
    const [dispositionTimer, setDispositionTimer] = useState(null);
    const [dispositionTimeLeft, setDispositionTimeLeft] = useState(10);

    // Format time functions
    const formatLocalTime = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
    };

    const formatTime = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Date formatting function
    const formatDate = (dateString) => {
        if (!dateString) return 'Not Available';
        const date = new Date(dateString);
        
        // Get ordinal indicator (st, nd, rd, th)
        const getOrdinal = (day) => {
            if (day > 3 && day < 21) return 'th';
            switch (day % 10) {
                case 1: return 'st';
                case 2: return 'nd';
                case 3: return 'rd';
                default: return 'th';
            }
        };

        // Array of month names
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];

        const day = date.getDate();
        const month = months[date.getMonth()];
        const hours = date.getHours();
        const minutes = String(date.getMinutes()).padStart(2, '0');
        
        // Convert hours to 12-hour format and determine AM/PM
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const hours12 = hours % 12 || 12;

        return `${day}${getOrdinal(day)} ${month}, ${hours12}:${minutes} ${ampm}`;
    };

    // Break system effects
    useEffect(() => {
        const activeBreak = localStorage.getItem('activeBreak');
        if (activeBreak) {
            const { isOnBreak: storedIsOnBreak, startTime, breakType: storedBreakType } = JSON.parse(activeBreak);
            const startTimeDate = new Date(startTime);
            const now = new Date();
            const elapsed = Math.floor((now - startTimeDate) / 1000);

            setIsOnBreak(storedIsOnBreak);
            setBreakStartTime(startTimeDate);
            setTimeElapsed(elapsed);
            setBreakType(storedBreakType);
            setCurrentStatus({ type: 'break', label: storedBreakType });
        }
    }, []);

    useEffect(() => {
        let interval;
        if (isOnBreak) {
            interval = setInterval(() => {
                const now = new Date().getTime();
                const elapsed = Math.floor((now - breakStartTime) / 1000);
                setTimeElapsed(elapsed);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isOnBreak, breakStartTime]);

    const handleStatusChange = async (newStatus) => {
        setStatusDropdownOpen(false);

        // If currently on break and selecting a different status, end the break
        if (isOnBreak && newStatus.type !== 'break') {
            await endBreak();
        }

        // If selecting a break status
        if (newStatus.type === 'break' && !isOnBreak) {
            const startTime = new Date();
            setIsOnBreak(true);
            setBreakStartTime(startTime);
            setBreakType(newStatus.label.toLowerCase());
            
            const localStartTime = formatLocalTime(startTime);
            localStorage.setItem('activeBreak', JSON.stringify({
                isOnBreak: true,
                startTime: localStartTime,
                breakType: newStatus.label.toLowerCase(),
            }));
        }

        setCurrentStatus(newStatus);
    };

    const endBreak = async () => {
        if (!isOnBreak) return;

        const endTime = new Date();
        const duration = Math.floor((endTime - breakStartTime) / 1000);
        
        const localStartTime = formatLocalTime(breakStartTime);
        const localEndTime = formatLocalTime(endTime);
        
        const breakData = {
            user_id: activeUserData?.user_id?.replace("LNUSR", ""),
            start_time: localStartTime,
            end_time: localEndTime,
            duration: duration,
            break_type: breakType,
        };
        
        try {
            const response = await apiInstance('/break.php', 'PATCH', { breakData });
            if (response.data.status === 'success') {
                console.log('Break ended successfully');
            }
        } catch (error) {
            console.error('Error:', error);
        }
        
        localStorage.removeItem('activeBreak');
        setIsOnBreak(false);
        setBreakStartTime(null);
        setTimeElapsed(0);
        setBreakType(null);
        setCurrentStatus({ type: 'online', label: 'Online' });
    };

    const toggleDropdown = () => {
        setStatusDropdownOpen(!statusDropdownOpen);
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
        fetchDropdownData();
    }, []);

    // Format phone number for dialing
    const formatPhoneForDialing = (phone) => {
        if (!phone) return null;
        
        // Remove any non-digit characters
        const cleanNumber = phone.replace(/\D/g, '');
        
        // If it's an extension (less than 5 digits), return as is
        if (cleanNumber.length < 5) {
            return cleanNumber;
        }

        // If number already starts with 91 and has correct length
        if (cleanNumber.startsWith('91') && cleanNumber.length === 12) {
            return cleanNumber;
        }

        // If number is 10 digits, add 91
        if (cleanNumber.length === 10) {
            return `91${cleanNumber}`;
        }

        // If number starts with 91 but total length is wrong
        if (cleanNumber.startsWith('91')) {
            const withoutPrefix = cleanNumber.slice(2);
            if (withoutPrefix.length === 10) {
                return cleanNumber;
            }
        }

        // Return null for invalid numbers
        return null;
    };

    // Fetch Fresh Lead with error handling
    const fetchFreshLead = async () => {
        setLoaderActive(true);
        try {
            const user_id = activeUserData?.user_id?.replace('LNUSR', '');
            const requestBody = {
                user_id,
                page: 1,
                per_page: 10 
            };
            
            const response = await apiInstance('/agentLeadFlow.php', 'POST', requestBody);
            
            if (response.data.status === 'success') {
                if (response.data.data.length > 0) {
                    // Find the first lead that's different from the current one
                    const currentLeadId = currentLead?.lead_id;
                    let nextLead = null;
                    
                    if (currentLeadId) {
                        // If we have a current lead, find the next one in the list
                        nextLead = response.data.data.find(lead => lead.lead_id !== currentLeadId);
                    }
                    
                    // If no different lead found, use the first one
                    if (!nextLead && response.data.data.length > 0) {
                        nextLead = response.data.data[0];
                    }
                    
                    if (nextLead) {
                        setCurrentLead(nextLead);
                        fetchLeadHistory(nextLead.lead_id, user_id);
                        
                        // If auto-dialing is active, automatically connect to the new lead
                        if (isAutoDialing && nextLead.phone) {
                            setLastDialedNumber(nextLead.phone);
                            dialerMakeCall(nextLead.phone);
                        }
                    } else {
                        // No new leads available
                        setCurrentLead(null);
                        if (isAutoDialing) {
                            setIsAutoDialing(false);
                            alert('No more leads available for auto-dialing.');
                        }
                    }
                } else {
                    setCurrentLead(null);
                    if (isAutoDialing) {
                        setIsAutoDialing(false);
                        alert('No leads available for auto-dialing.');
                    }
                }
            } else {
                throw new Error('Failed to fetch lead data');
            }
        } catch (error) {
            console.error('Error fetching fresh lead:', error);
            setCurrentLead(null);
            if (isAutoDialing) {
                setIsAutoDialing(false);
                alert('Error fetching leads. Auto-dialing stopped.');
            }
        } finally {
            setLoaderActive(false);
        }
    };

    // Fetch Lead History
    const fetchLeadHistory = async (lead_id, agent_id) => {
        if (!lead_id || !agent_id) {
            console.error('Missing required parameters:', { lead_id, agent_id });
            return;
        }

        try {
            const response = await apiInstance(`/followupRemark.php?lead_id=${lead_id}&agent_id=${agent_id}`, 'GET');
            setLeadIDFollowupData(response.data?.data);
        } catch (error) {
            console.error('Error fetching lead history:', error);
            setLeadIDFollowupData(null);
        }
    };

    // New function for auto-dialing
    const startAutoDialing = async () => {
        if (!isLoggedIn) {
            alert('Please wait until the system is connected.');
            return;
        }

        setIsAutoDialing(true);
        try {
            await fetchFreshLead();
            // Automatically connect to the first number if we have a lead
            if (currentLead?.phone) {
                setLastDialedNumber(currentLead.phone);
                dialerMakeCall(currentLead.phone);
            }
        } catch (error) {
            console.error('Error in auto-dialing:', error);
            setIsAutoDialing(false);
        }
    };

    const stopAutoDialing = () => {
        setIsAutoDialing(false);
        if (autoDialTimer) {
            clearTimeout(autoDialTimer);
            setAutoDialTimer(null);
        }
        if (disposeTimer) {
            clearTimeout(disposeTimer);
            setDisposeTimer(null);
        }
        setIsDisposeTimerActive(false);
    };

    const handleSkipLead = async () => {
        if (isCallActive) {
            await hangupCall();
        }
        await fetchFreshLead();
    };

    // Add useEffect for disposition timer
    useEffect(() => {
        let interval;
        if (dispositionTimer) {
            interval = setInterval(() => {
                setDispositionTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        setDispositionTimer(null);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [dispositionTimer]);

    // Add function to start disposition timer
    const startDispositionTimer = () => {
        setDispositionTimeLeft(10);
        setDispositionTimer(Date.now());
    };

    // Modify handleUpdate to work with timer and auto-dialing
    const handleUpdate = async () => {
        if (!updateStatusType) {
            alert('Please select a status');
            return;
        }

        setIsSaving(true);
        const user_id = activeUserData?.user_id?.replace('LNUSR', '');
        const currentLeadId = currentLead?.lead_id;
        
        const requestBody = {
            status: updateStatusType,
            remark: updateRemark,
            user_id,
            lead_id: currentLeadId,
        };

        if ((updateStatusType === 16 || updateStatusType === 24) && updateNextFollowupDate) {
            requestBody.next_followup_date = formatLocalTime(updateNextFollowupDate);
        }

        try {
            setLoaderActive(true);
            const response = await apiInstance('/followupRemark.php', 'POST', requestBody);
            if (response.status === 200) {
                setUpdateStatusType(null);
                setUpdateRemark('');
                setUpdateNextFollowupDate(null);
                
                // Clear disposition timer
                if (dispositionTimer) {
                    clearInterval(dispositionTimer);
                    setDispositionTimer(null);
                }
                
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                if (isAutoDialing) {
                    // Fetch next lead and connect automatically
                    await fetchFreshLead();
                } else {
                    await fetchFreshLead();
                }
            }
        } catch (error) {
            console.error('Error updating lead:', error);
            alert('Error updating lead');
        } finally {
            setLoaderActive(false);
            setIsSaving(false);
        }
    };

    // Add effect to start disposition timer when call ends
    useEffect(() => {
        if (isAutoDialing && isCallActive === false && callStatus === 'Call Ended') {
            startDispositionTimer();
        }
    }, [isCallActive, callStatus, isAutoDialing]);

    useEffect(() => {
        if (activeUserData) {
            fetchDropdownData();
            fetchFreshLead();
        }
    }, [activeUserData]);

    // System Status Component
    const SystemStatus = () => {
        const statusMessage = isLoggedIn ? 'Phone system connected' : systemState.serverMessage;
        const connectionState = isLoggedIn ? 'connected' : systemState.connectionStatus;
        
        return (
            <div className="fixed bottom-4 right-4 z-50">
                <div className={`px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 ${
                    connectionState === 'connected' ? 'bg-green-50 text-green-700' :
                    connectionState === 'connecting' ? 'bg-yellow-50 text-yellow-700' :
                    'bg-red-50 text-red-700'
                }`}>
                    {connectionState === 'connecting' && <PulseLoader color="#B45309" size={8} margin={4} />}
                    {connectionState === 'connected' && <PhoneIncoming className="w-4 h-4" />}
                    {connectionState === 'error' && <AlertCircle className="w-4 h-4" />}
                    <span className="text-sm font-medium">{statusMessage}</span>
                </div>
            </div>
        );
    };

    // Empty State Component
    const EmptyState = () => (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)]">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <User className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Active Lead</h2>
            <p className="text-gray-500 text-center max-w-md mb-4">
                {systemState.error ? 
                    systemState.error :
                    "The system is currently allocating leads. Please wait for the next available contact."}
            </p>
            <button
                onClick={fetchFreshLead}
                disabled={loaderActive}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
            >
                {loaderActive ? (
                    <>
                        <PulseLoader color="#ffffff" size={8} margin={4} />
                        Checking...
                    </>
                ) : (
                    <>
                        <RefreshCw className="w-4 h-4" />
                        Check for New Lead
                    </>
                )}
            </button>
        </div>
    );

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

    const handleCallClick = (e, phoneNumber) => {
        e.stopPropagation(); // Prevent row click event
        dialerMakeCall(phoneNumber);
    };

    // Client Information Section
    const ClientInformation = ({ lead }) => {
        if (!lead) return null;
        
        const formattedPhone = lead.phone ? 
            (lead.phone.startsWith('+') ? lead.phone : `+${lead.phone}`).slice(0, -4) + 'XXXX' 
            : 'Not Available';

        const handleWhatsAppClick = () => {
            if (lead.phone) {
                // Remove any non-digit characters and ensure it starts with country code
                const whatsappNumber = lead.phone.replace(/\D/g, '');
                const whatsappUrl = `https://wa.me/${whatsappNumber}`;
                window.open(whatsappUrl, '_blank');
            }
        };

        return (
            <>
                <div className="border-b pb-2 pt-3 mb-4">
                    <h2 className="text-2xl text-gray-500 text-center">{lead.name || 'No Name'}</h2>
                    <p className="text-center text-gray-400">ID: {lead.lead_id || 'Not Available'}</p>
                </div>

                <div className="grid px-4 py-2 grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex items-start gap-2">
                        <User className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Lead ID</p>
                            <p className="text-gray-600">{lead.lead_id || 'Not Available'}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <Phone className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Phone</p>
                            <div className="flex items-center gap-1">
                                <p className="text-gray-600">
                                    {formattedPhone}
                                    {lead.phone?.startsWith('+') && <span className="ml-1">🔥</span>}
                                </p>
                                {lead.phone && (
                                    <div className="flex items-center">
                                        <button
                                            onClick={() => navigator.clipboard.writeText(lead.phone)}
                                            className="text-gray-400 hover:text-blue-500 p-1"
                                            title="Copy number"
                                        >
                                            <Copy size={12} />
                                        </button>
                                        <button
                                            onClick={handleWhatsAppClick}
                                            className="text-gray-400 hover:text-green-500 p-1"
                                            title="Message on WhatsApp"
                                        >
                                            <MessageCircle size={12} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <Mail className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Email</p>
                            <p className="text-gray-600">{lead.email || 'Not Provided'}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <CalendarClock className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Assigned At</p>
                            <p className="text-gray-600">{formatDate(lead.assigned_at)}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <FileText className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">State</p>
                            <p className="text-gray-600">{lead.state || 'Not Specified'}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <MessageSquare className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Language</p>
                            <p className="text-gray-600">{lead.language_chosen || 'Not Specified'}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <FileText className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Option Type</p>
                            <p className="text-gray-600">{lead.option_Type || 'Not Specified'}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-2">
                        <FileText className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Amount Range</p>
                            <p className="text-gray-600">{lead.amount_Range || 'Not Specified'}</p>
                        </div>
                    </div>
                </div>
                
                {/* Call Button Section */}
                <div className="px-4 py-3 border-t">
                    <div className="flex items-center justify-center gap-2">
                        {isLoggedIn && currentLead?.phone && !isCallActive && (
                            <>
                                <button
                                    onClick={makePhoneCall}
                                    className="w-[150px] px-4 py-2 mt-2 bg-green-500 text-white rounded-md hover:bg-green-600 flex items-center justify-center gap-2"
                                    disabled={!isLoggedIn}
                                >
                                    <Phone size={18} />
                                    <span>Connect</span>
                                </button>
                                {lastDialedNumber && (
                                    <button
                                        onClick={handleRedial}
                                        className="w-[150px] px-4 py-2 mt-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 flex items-center justify-center gap-2"
                                        title="Redial last number"
                                    >
                                        <RefreshCw size={18} />
                                        <span>Redial</span>
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </>
        );
    };

    const [isSaving, setIsSaving] = useState(false);

    return (
        <div className="flex flex-col h-screen w-full min-h-screen bg-gray-100">
            {/* Tab System */}
            <div className="bg-white border-b">
                <div className="flex">
                    <button
                        className={`flex-1 py-3 px-4 text-center font-medium ${
                            activeTab === 'ninja'
                                ? 'border-b-2 border-blue-600 text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        onClick={() => setActiveTab('ninja')}
                    >
                        Ninja
                    </button>
                    <button
                        className={`flex-1 py-3 px-4 text-center font-medium ${
                            activeTab === 'automatic'
                                ? 'border-b-2 border-blue-600 text-blue-600'
                                : 'text-gray-500 hover:text-gray-700'
                        }`}
                        onClick={() => {
                            setActiveTab('automatic');
                            stopAutoDialing();
                        }}
                    >
                        Automatic Ninja
                    </button>
                </div>
            </div>

            {/* Header */}
            <div className="flex justify-between items-center bg-blue-600 text-white p-4">
                <div className="text-xl font-semibold">
                    {systemState.connectionStatus === 'connected' ? 'Server Connected' : 'Connecting...'}
                </div>
                {activeTab === 'ninja' && (
                    <button 
                        className="flex items-center gap-2"
                        onClick={fetchFreshLead}
                        disabled={loaderActive || systemState.connectionStatus !== 'server connected'}
                    >
                        <span>{loaderActive ? 'Refreshing...' : 'Refresh'}</span>
                        {loaderActive ? (
                            <PulseLoader color="#ffffff" size={8} margin={4} />
                        ) : (
                            <RefreshCw className="w-5 h-5" />
                        )}
                    </button>
                )}
                {activeTab === 'automatic' && (
                    <button
                        className={`flex items-center gap-2 px-4 py-2 rounded-md ${
                            isAutoDialing ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                        }`}
                        onClick={isAutoDialing ? stopAutoDialing : startAutoDialing}
                        disabled={!isLoggedIn}
                    >
                        {isAutoDialing ? (
                            <>
                                <PhoneOff className="w-5 h-5" />
                                Stop Dialing
                            </>
                        ) : (
                            <>
                                <Play className="w-5 h-5" />
                                Start Dialing
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Main Content */}
            {systemState.isLoading ? (
                <div className="flex items-center justify-center h-[calc(100vh-64px)]">
                    <div className="flex flex-col items-center gap-4">
                        <PulseLoader color="#2563EB" size={12} margin={4} />
                        <p className="text-gray-600">{systemState.serverMessage}</p>
                    </div>
                </div>
            ) : !currentLead ? (
                <EmptyState />
            ) : (
                <div className="flex flex-col lg:flex-row">
                    {/* Left Panel - Client Details */}
                    <div className="flex-1 p-0 border-r border-gray-200">
                        <ClientInformation lead={currentLead} />

                        {/* Conclusion Section with TagLead functionality */}
                        <div className="mt-8 border border-gray-200">
                            <div className="bg-blue-600 flex justify-between items-center border-b border-blue-400 px-4 py-3">
                                <h3 className="text-base font-semibold text-white">Conclusion</h3>
                                <div className="flex items-center gap-2">
                                    {activeTab === 'automatic' && isAutoDialing && (
                                        <>
                                            <button
                                                onClick={handleSkipLead}
                                                className="px-3 py-1 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 flex items-center gap-1 text-sm"
                                                disabled={!isCallActive}
                                            >
                                                <SkipForward size={14} />
                                                Skip
                                            </button>
                                            {dispositionTimer && (
                                                <div className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                                                    Add disposition in {dispositionTimeLeft}s
                                                </div>
                                            )}
                                        </>
                                    )}
                                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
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
                                </div>
                            </div>
                            
                            <div className="p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <div className="flex items-center gap-3">
                                        {isCallActive && (
                                            <>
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
                                            </>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="space-y-4">
                                    <div className="">
                                        <Select
                                            value={dropdownData?.status_type?.find(status => status.id === updateStatusType)}
                                            onChange={(option) => setUpdateStatusType(option ? Number(option.value) : null)}
                                            options={dropdownData?.status_type?.map(status => ({
                                                value: status.id,
                                                label: status.name
                                            })) || []}
                                            styles={{
                                                control: (provided) => ({
                                                    ...provided,
                                                    minHeight: '36px',
                                                    borderColor: dispositionTimer ? '#ef4444' : '#e5e7eb',
                                                    borderRadius: '6px',
                                                    boxShadow: 'none',
                                                    '&:hover': {
                                                        borderColor: dispositionTimer ? '#dc2626' : '#d1d5db'
                                                    }
                                                }),
                                                option: (provided, state) => ({
                                                    ...provided,
                                                    backgroundColor: state.isSelected ? '#f3f4f6' : 'white',
                                                    color: '#374151',
                                                    '&:hover': {
                                                        backgroundColor: '#f9fafb'
                                                    }
                                                })
                                            }}
                                            placeholder={dispositionTimer ? "Add disposition quickly!" : "Select disposition..."}
                                            isClearable
                                            isSearchable
                                            className="text-sm"
                                        />
                                    </div>

                                    {(updateStatusType === 16 || updateStatusType === 24) && (
                                        <div className="mt-1 relative flex justify-center flex-col bg-gray-50 p-4 rounded-lg border border-gray-200">
                                            <label className="text-sm font-medium text-gray-700 mb-2">
                                                Next Follow-up Date and Time
                                            </label>
                                            <DatePicker
                                                selected={updateNextFollowupDate}
                                                onChange={(date) => setUpdateNextFollowupDate(date)}
                                                showTimeSelect
                                                minDate={new Date()}
                                                dateFormat="MMMM d, yyyy h:mm aa"
                                                timeFormat="h:mm aa"
                                                timeIntervals={15}
                                                timeCaption="Time"
                                                placeholderText="Select date and time"
                                                className="w-full p-2 border absolute rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                                filterTime={(time) => {
                                                    const hours = time.getHours();
                                                    return hours >= 9 && hours < 19;
                                                }}
                                                calendarClassName="custom-calendar"
                                                popperPlacement="bottom-end"
                                                popperModifiers={[
                                                    {
                                                        name: 'offset',
                                                        options: {
                                                            offset: [0, 10],
                                                        },
                                                    },
                                                ]}
                                            />
                                        </div>
                                    )}

                                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">
                                            Remark
                                        </label>
                                        <textarea
                                            value={updateRemark || ''}
                                            onChange={(e) => setUpdateRemark(e.target.value)}
                                            placeholder="Add your remark here..."
                                            rows={3}
                                            className="w-full p-2 border rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                                        />
                                    </div>

                                    <div className="flex justify-center mt-6">
                                        <button 
                                            onClick={handleUpdate}
                                            disabled={!updateStatusType || loaderActive}
                                            className={`px-6 py-2 max-w-[150px] text-white text-sm font-medium flex items-center justify-center gap-2 shadow-sm transition-all ${
                                                !updateStatusType || loaderActive
                                                    ? 'bg-gray-400 cursor-not-allowed opacity-50'
                                                    : dispositionTimer
                                                    ? 'bg-red-600 hover:bg-red-700 hover:shadow'
                                                    : 'bg-blue-600 hover:bg-blue-700 hover:shadow'
                                            }`}
                                        >
                                            {loaderActive ? (
                                                <>
                                                    <PulseLoader color="#ffffff" size={8} margin={4} />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    {dispositionTimer ? 'Save & Next' : 'Save'}
                                                    <BookCheck size={16} />
                                                </>
                                            )}
                                        </button>
                                    </div>
                            </div>
                        </div>
                    </div>

                    {/* Lead History Section */}
                        <div className="mt-4 border border-gray-200 rounded-lg overflow-hidden">
                            <div className="bg-blue-600 px-4 py-3">
                            <h3 className="text-base font-semibold text-white">Lead History</h3>
                        </div>
                        
                        <div className="p-4">
                                <div className="space-y-6">
                                    {leadIDFollowupData && leadIDFollowupData.length > 0 ? (
                                        leadIDFollowupData.slice(0, 3).map((item, index) => (
                                            <div key={index} className="relative pl-8">
                                                {/* Timeline line */}
                                                {index !== Math.min(leadIDFollowupData.length - 1, 2) && (
                                                    <div className="absolute left-[11px] top-6 bottom-0 w-[2px] bg-gray-200"></div>
                                                )}
                                                
                                                {/* Timeline dot */}
                                                <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full border-2 border-blue-500 bg-white flex items-center justify-center">
                                                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                                                </div>

                                                <div className="bg-white rounded-lg">
                                                    <div className="mb-1">
                                                        <span className="text-sm font-medium text-blue-600">
                                                            {formatDate(item.date)}
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                        <div className="flex items-start gap-2">
                                                            <div className="w-5 h-5 rounded-full bg-blue-100 flex-shrink-0 flex items-center justify-center mt-0.5">
                                                                <FileText size={12} className="text-blue-600" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium text-gray-900">
                                                                    {item.status_name}
                                                                </p>
                                                                <p className="text-sm text-gray-600 mt-1">
                                                                    {item.remark || 'No remark added'}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        {item.next_followup_date && (
                                                            <div className="mt-3 flex items-center gap-1.5">
                                                                <CalendarClock size={14} className="text-yellow-600" />
                                                                <span className="text-xs font-medium text-yellow-700">
                                                                    Next Follow-up: {formatDate(item.next_followup_date)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8">
                                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 mb-4">
                                                <FileText className="w-8 h-8 text-blue-500" />
                                            </div>
                                            <h3 className="text-lg font-medium text-gray-900 mb-1">No History Available</h3>
                                            <p className="text-sm text-gray-500 max-w-sm mx-auto">
                                                This lead hasn't been contacted yet. Update the lead status to start building history.
                                            </p>
                                        </div>
                                    )}
                                </div>
                        </div>
                    </div>
                </div>

                {/* Right Panel - Status and Actions */}
                <div className="w-full ml-6 lg:w-72 bg-white">
                    <div className="bg-gray-600 text-white p-4">
                        <h2 className="text-xl text-center">Breaks</h2>
                    </div>
                    
                    <div className="p-4">
                        {/* Status Dropdown */}
                        <div className="relative mb-4">
                            <button 
                                className="border border-gray-200 rounded-md p-3 flex items-center justify-between w-full"
                                onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                            >
                                <div className="flex items-center gap-2">
                                    <div className={`w-4 h-4 rounded-full ${
                                        currentStatus.type === 'online' ? 'bg-green-500' :
                                        currentStatus.type === 'offline' ? 'bg-red-500' :
                                        'bg-yellow-500'
                                    }`}></div>
                                    <span>{currentStatus.label}</span>
                                    {isOnBreak && <span className="text-xs text-gray-500">({formatTime(timeElapsed)})</span>}
                                </div>
                                <ChevronDown size={18} />
                            </button>
                            
                            {statusDropdownOpen && (
                                <div className="absolute top-full left-0 right-0 border border-gray-200 bg-white z-10 mt-1 rounded-md shadow-md">
                                    <ul>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'online', label: 'Online' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-green-500"></div>
                                            <span>Online</span>
                                        </li>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'offline', label: 'Offline' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-red-500"></div>
                                            <span>Offline</span>
                                        </li>
                                        <li className="border-t border-gray-200 my-1"></li>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'break', label: 'Tea' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                                            <span>Tea Break</span>
                                        </li>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'break', label: 'Washroom' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                                            <span>Washroom Break</span>
                                        </li>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'break', label: 'Lunch' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                                            <span>Lunch Break</span>
                                        </li>
                                        <li 
                                            className="p-3 flex items-center gap-2 hover:bg-gray-100 cursor-pointer"
                                            onClick={() => handleStatusChange({ type: 'break', label: 'Prayer' })}
                                        >
                                            <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                                            <span>Prayer Break</span>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Callbacks section */}
                        <div className="mt-8">
                            <div className="bg-gray-600 text-white p-3">
                                <h3 className="text-lg text-center">Callbacks</h3>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* System Status Indicator */}
            <SystemStatus />

            {/* Break Overlay */}
            {isOnBreak && (
                <div 
                    className="fixed inset-0" 
                    style={{
                        zIndex: 99999,
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.7)',
                        backdropFilter: 'blur(4px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    <div className="bg-white p-8 rounded-lg shadow-2xl">
                        <h2 className="text-2xl font-bold mb-4">You are on a {breakType} break</h2>
                        <div className="text-4xl font-mono mb-6">
                            {formatTime(timeElapsed)}
                        </div>
                        <button
                            onClick={endBreak}
                            className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600 transition-colors"
                        >
                            End Break
                        </button>
                    </div>
                </div>
            )}

            {/* Loading Overlay */}
            {isSaving && (
                <div 
                    className="fixed inset-0 bg-white/80 flex items-center justify-center z-[9999]"
                    style={{ backdropFilter: 'blur(8px)' }}
                >
                    <PulseLoader color="#3B82F6" size={12} margin={4} />
                </div>
            )}
        </div>
    );
}

export default NinjaComponent