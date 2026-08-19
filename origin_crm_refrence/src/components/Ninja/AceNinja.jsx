import React, { useState, useEffect, useContext } from 'react';
import { User, Phone, MessageSquare, FileText, RefreshCw, Mail, ChevronDown, PhoneOff, Pause, CalendarClock, AlertCircle, Loader2, PhoneIncoming, Copy, BookCheck, MessageCircle, Play, SkipForward } from 'lucide-react';
import Select from 'react-select';
import apiInstance from "@api/apiInstance";
import { AppContext } from "@context/AppContext";
import DatePicker from 'react-datepicker';
import { PulseLoader } from 'react-spinners';
import axios from 'axios';
import "react-datepicker/dist/react-datepicker.css";

const AceNinja = () => {
    const { activeUserData } = useContext(AppContext);
    
    // System states
    const [systemState, setSystemState] = useState({
        isLoading: true,
        error: null,
        connectionStatus: 'connecting',
        serverMessage: 'Initializing system...'
    });
    
    // Lead management states
    const [currentLead, setCurrentLead] = useState(null);
    const [leadIDFollowupData, setLeadIDFollowupData] = useState(null);
    const [loaderActive, setLoaderActive] = useState(false);
    const [lastDialedNumber, setLastDialedNumber] = useState(null);
    const [apiKey, setApiKey] = useState('');
    const FRESH_LEADS_STORAGE_KEY = `leads_${activeUserData?.user_id}`;
    const FRESH_LEADS_TIMESTAMP_KEY = `leads_timestamp_${activeUserData?.user_id}`;

    // Tagging states
    const [updateStatusType, setUpdateStatusType] = useState(null);
    const [updateNextFollowupDate, setUpdateNextFollowupDate] = useState(null);
    const [updateRemark, setUpdateRemark] = useState('');

    // Auto-dialing states
    const [activeTab, setActiveTab] = useState('ninja');
    const [isAutoDialing, setIsAutoDialing] = useState(false);
    const [autoDialTimer, setAutoDialTimer] = useState(null);
    const [disposeTimer, setDisposeTimer] = useState(null);
    const [isDisposeTimerActive, setIsDisposeTimerActive] = useState(false);

    // Disposition timer states
    const [dispositionTimer, setDispositionTimer] = useState(null);
    const [dispositionTimeLeft, setDispositionTimeLeft] = useState(10);
    const [isSaving, setIsSaving] = useState(false);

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

    // Fetch API key when component mounts
    useEffect(() => {
        if (activeUserData?.user_id) {
            fetchApiKey();
        }
    }, [activeUserData]);

    const fetchApiKey = async () => {
        try {
            const muser_id = activeUserData.user_id.replace("LNUSR", "");
            const response = await apiInstance(`/acefone.php?user_id=${muser_id}`, 'GET');
            if (response.data.success && response.data.data.length > 0) {
                setApiKey(response.data.data[0].token);
                setSystemState(prev => ({
                    ...prev,
                    isLoading: false,
                    connectionStatus: 'connected',
                    serverMessage: 'Phone system connected'
                }));
            } else {
                setSystemState(prev => ({
                    ...prev,
                    isLoading: false,
                    connectionStatus: 'error',
                    error: 'No API key found for this user'
                }));
            }
        } catch (error) {
            console.error('Error fetching API key:', error);
            setSystemState(prev => ({
                ...prev,
                isLoading: false,
                connectionStatus: 'error',
                error: 'Failed to fetch API key'
            }));
        }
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
                            makeCall(nextLead.phone);
                        }
                    }
                } else {
                    setCurrentLead(null);
                    if (isAutoDialing) {
                        setIsAutoDialing(false);
                        alert('No more leads available for auto-dialing.');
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

    // Make call using Acefone API
    const makeCall = async (phoneNumber) => {
        if (!apiKey) {
            alert('No API key available. Please contact administrator.');
            return;
        }

        if (!phoneNumber) {
            alert('No valid phone number available.');
            return;
        }

        try {
            setLoaderActive(true);
            const response = await axios.post('https://api.acefone.in/v1/click_to_call_support', {
                api_key: apiKey,
                customer_number: phoneNumber.replace(/\D/g, '')
            }, {
                headers: {
                    'accept': 'application/json',
                    'content-type': 'application/json'
                }
            });

            if (response.data.success) {
                setLastDialedNumber(phoneNumber);
                // Start disposition timer for auto-dialing
                if (isAutoDialing) {
                    startDispositionTimer();
                }
            } else {
                alert(response.data.message || 'Failed to initiate call');
            }
        } catch (error) {
            console.error('Error making call:', error);
            alert(error.response?.data?.message || 'Failed to initiate call');
        } finally {
            setLoaderActive(false);
        }
    };

    // Auto-dialing functions
    const startAutoDialing = async () => {
        if (!apiKey) {
            alert('No API key available. Please contact administrator.');
            return;
        }

        setIsAutoDialing(true);
        try {
            await fetchFreshLead();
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
        await fetchFreshLead();
    };

    // Disposition timer functions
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

    const startDispositionTimer = () => {
        setDispositionTimeLeft(10);
        setDispositionTimer(Date.now());
    };

    // Handle lead update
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
                
                if (dispositionTimer) {
                    clearInterval(dispositionTimer);
                    setDispositionTimer(null);
                }
                
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                if (isAutoDialing) {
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

    // Initial data fetch
    useEffect(() => {
        if (activeUserData) {
            fetchFreshLead();
        }
    }, [activeUserData]);

    // System Status Component
    const SystemStatus = () => {
        const statusMessage = systemState.connectionStatus === 'connected' ? 'Phone system connected' : systemState.serverMessage;
        const connectionState = systemState.connectionStatus;
        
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

    // Client Information Component
    const ClientInformation = ({ lead }) => {
        if (!lead) return null;
        
        const formattedPhone = lead.phone ? 
            (lead.phone.startsWith('+') ? lead.phone : `+${lead.phone}`).slice(0, -4) + 'XXXX' 
            : 'Not Available';

        const handleWhatsAppClick = () => {
            if (lead.phone) {
                const whatsappNumber = lead.phone.replace(/\D/g, '');
                const whatsappUrl = `https://wa.me/${whatsappNumber}`;
                window.open(whatsappUrl, '_blank');
            }
        };

        return (
            <div className="bg-white rounded-lg shadow-lg">
                <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-blue-700">Lead Information</h2>
                </div>
                <div className="p-4 space-y-4">
                    <div className="flex items-start gap-2">
                        <User className="text-gray-400 mt-1 flex-shrink-0" size={18} />
                        <div>
                            <p className="text-sm font-medium text-gray-500">Name</p>
                            <p className="text-gray-600">{lead.name || 'Not Provided'}</p>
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
                            <p className="text-gray-600">{lead.assigned_at || 'Not Available'}</p>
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
                        {apiKey && currentLead?.phone && (
                            <>
                                <button
                                    onClick={() => makeCall(currentLead.phone)}
                                    className="w-[150px] px-4 py-2 mt-2 bg-green-500 text-white rounded-md hover:bg-green-600 flex items-center justify-center gap-2"
                                    disabled={loaderActive}
                                >
                                    <Phone size={18} />
                                    <span>Connect</span>
                                </button>
                                {lastDialedNumber && (
                                    <button
                                        onClick={() => makeCall(lastDialedNumber)}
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
            </div>
        );
    };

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
                        disabled={loaderActive || systemState.connectionStatus !== 'connected'}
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
                        disabled={!apiKey}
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
            <div className="flex-1 overflow-auto p-4">
                {!currentLead ? (
                    <EmptyState />
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2">
                            <ClientInformation lead={currentLead} />
                        </div>
                        <div className="space-y-4">
                            {/* Lead History */}
                            <div className="bg-white rounded-lg shadow-lg">
                                <div className="p-4 border-b">
                                    <h2 className="text-lg font-semibold text-blue-700">Lead History</h2>
                                </div>
                                <div className="p-4">
                                    {leadIDFollowupData ? (
                                        <div className="space-y-4">
                                            {leadIDFollowupData.map((history, index) => (
                                                <div key={index} className="border-b pb-4 last:border-b-0">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <span className="text-sm font-medium text-gray-700">
                                                            {history.status_name}
                                                        </span>
                                                        <span className="text-xs text-gray-500">
                                                            {history.created_at}
                                                        </span>
                                                    </div>
                                                    {history.remark && (
                                                        <p className="text-sm text-gray-600">{history.remark}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-center py-4">No history available</p>
                                    )}
                                </div>
                            </div>

                            {/* Conclusion Section */}
                            <div className="mt-8 border border-gray-200">
                                <div className="bg-blue-600 flex justify-between items-center border-b border-blue-400 px-4 py-3">
                                    <h3 className="text-base font-semibold text-white">Conclusion</h3>
                                    <div className="flex items-center gap-2">
                                        {activeTab === 'automatic' && isAutoDialing && (
                                            <>
                                                <button
                                                    onClick={handleSkipLead}
                                                    className="px-3 py-1 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 flex items-center gap-1 text-sm"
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
                                    </div>
                                </div>
                                <div className="p-4 space-y-4">
                                    {/* Status Selection */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Status
                                        </label>
                                        <Select
                                            options={[
                                                { value: 1, label: 'New Lead' },
                                                { value: 2, label: 'Not Interested' },
                                                { value: 3, label: 'Call Back Later' },
                                                { value: 4, label: 'Wrong Number' },
                                                { value: 5, label: 'Converted' },
                                                // Add more status options as needed
                                            ]}
                                            value={updateStatusType ? { value: updateStatusType, label: 'Selected Status' } : null}
                                            onChange={(option) => setUpdateStatusType(option.value)}
                                            className="basic-single"
                                            classNamePrefix="select"
                                            placeholder="Select Status"
                                        />
                                    </div>

                                    {/* Next Follow-up Date */}
                                    {(updateStatusType === 16 || updateStatusType === 24) && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Next Follow-up Date
                                            </label>
                                            <DatePicker
                                                selected={updateNextFollowupDate}
                                                onChange={setUpdateNextFollowupDate}
                                                className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                dateFormat="dd/MM/yyyy"
                                                minDate={new Date()}
                                            />
                                        </div>
                                    )}

                                    {/* Remark */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Remark
                                        </label>
                                        <textarea
                                            value={updateRemark}
                                            onChange={(e) => setUpdateRemark(e.target.value)}
                                            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            rows="3"
                                            placeholder="Enter your remark here..."
                                        />
                                    </div>

                                    {/* Update Button */}
                                    <button
                                        onClick={handleUpdate}
                                        disabled={isSaving || !updateStatusType}
                                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                    >
                                        {isSaving ? (
                                            <>
                                                <PulseLoader color="#ffffff" size={8} margin={4} />
                                                Updating...
                                            </>
                                        ) : (
                                            <>
                                                <BookCheck className="w-4 h-4" />
                                                Update Lead
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* System Status */}
            <SystemStatus />
        </div>
    );
};

export default AceNinja;