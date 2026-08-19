import React, { useEffect, useRef, useState, useCallback, useMemo, useContext } from 'react'
import Pusher from 'pusher-js'
import axios from 'axios'
import { Send, Smile, Paperclip, Users, MessageSquare, Shield } from 'lucide-react'
import { AppContext } from "@context/AppContext";
import LoadingBar from 'react-top-loading-bar';

export default function AppAgentChatComponent({
    agentId,
    className = '',
    apiBaseUrl,
    pusherKey,
    pusherCluster,
    limit,
    page,
    onPageChange
}) {
    const [customers, setCustomers] = useState([])
    const [customerPagination, setCustomerPagination] = useState({
        current_page: page,
        total_pages: 1,
        total_records: 0,
        records_per_page: 10
    })
    const [selectedCustomerId, setSelectedCustomerId] = useState(null)
    const [messages, setMessages] = useState([])
    const [text, setText] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [unreadCounts, setUnreadCounts] = useState({}) // { customer_id: unread_count }
    const { totalUnreadChats, setTotalUnreadChats } = useContext(AppContext);
    const [searchUsername, setSearchUsername] = useState('')
    const [searchMobile, setSearchMobile] = useState('')
    const [searchResults, setSearchResults] = useState(null) // null = show all, array = show search results

    const messagesEndRef = useRef(null)
    const customerListRef = useRef(null)
    const pusherRef = useRef(null)
    const channelRef = useRef(null)
    const selectedCustomerIdRef = useRef(null)
    const loadingBarRef = useRef(null)

    // API configuration
    const baseURL = apiBaseUrl || import.meta.env?.VITE_BACKEND_BASE_URL || 'https://hrm.twmresearchalert.com/'
    const pusherAppKey = pusherKey || import.meta.env?.VITE_PUSHER_KEY || 'a85a8d585c3584c6a92b'
    const pusherAppCluster = pusherCluster || import.meta.env?.VITE_PUSHER_CLUSTER || 'ap2'

    // Create axios instance (memoized to prevent recreation on every render)
    const api = useMemo(() => axios.create({
        baseURL,
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000
    }), [baseURL])

    // API functions
    const getCustomers = async (agent_id, page = 1, limit = limit) => {
        // Use the admin endpoint to get customers with pagination
        const url = 'https://tnsadmin.twmresearchalert.com/api/activeclients.php'
        return axios.get(url, { params: { asc_id: agent_id, page, limit } })
            .then(r => {
                const data = r.data
                if (data.status === 'success' && Array.isArray(data.data)) {
                    return {
                        status: 'success',
                        customers: data.data.map(c => ({
                            id: Number(c.Id),
                            username: c.UserName,
                            mobile: c.MobileNo,
                            firstName: c.FirstName,
                            lastName: c.LastName
                        })),
                        pagination: data.pagination || {
                            current_page: page,
                            total_pages: 1,
                            total_records: data.data.length,
                            records_per_page: limit
                        }
                    }
                }
                return { status: 'error', customers: [], pagination: null }
            })
            .catch(err => {
                console.error('API Error:', err)
                return { status: 'error', customers: [], pagination: null }
            })
    }

    const getMessages = async (customer_id) => {
        return api.get('/getMessages.php', { params: { customer_id } }).then(r => r.data)
    }

    const sendMessageAPI = async (payload) => {
        // Agent messages are 'outgoing' from backend perspective
        const enhancedPayload = {
            ...payload,
            agent_id: Number(agentId),
            type: 'outgoing',
            sender: 'agent',
            is_agent: 1,
            asc_id: Number(agentId),
            user_id: Number(agentId),
            admin: true
        }
        return api.post('/sendMessage.php', enhancedPayload).then(r => r.data)
    }

    const fetchUnreadCounts = useCallback(async () => {
        if (!agentId) return

        try {
            const response = await api.get('/getUnreadCounts.php', {
                params: { agent_id: agentId }
            })

            if (response.data.status === 'success') {
                setUnreadCounts(response.data.unread_counts || {})
                const newTotal = response.data.total_customers_with_unread || 0;
                setTotalUnreadChats(newTotal);
            }
        } catch (err) {
            console.error('Failed to fetch unread counts:', err)
            // Optional: fallback to empty
            setUnreadCounts({})
            setTotalUnreadChats(0)
        }
    }, [agentId, api])

    const handleSearch = async () => {
        if (!searchUsername.trim() && !searchMobile.trim()) {
            setError('Please enter at least username or mobile')
            return
        }

        setLoading(true)
        setError(null)
        if (loadingBarRef.current) {
            loadingBarRef.current.continuousStart()
        }
        try {
            const params = {asc_id: agentId}
                if (searchUsername.trim()) params.username = searchUsername.trim()
                if (searchMobile.trim()) params.mobile = searchMobile.trim()

            const response = await axios.get('https://tnsadmin.twmresearchalert.com/api/searchActiveClient.php', { params})
            
            if (response.data.status === 'success' && Array.isArray(response.data.data)) {
                const searchedCustomers = response.data.data.map(c => ({
                    id: Number(c.Id),
                    username: c.UserName,
                    mobile: c.MobileNo,
                    firstName: c.FirstName,
                    lastName: c.LastName,
                    agent_name: c.asc_name,
                }))
                setSearchResults(searchedCustomers)
                setTimeout(scrollCustomersToTop, 50)
            } else {
                setSearchResults([])
            }
        } catch (err) {
            console.error('Search failed:', err)
            setError('Search failed. Please try again.')
            setSearchResults([])
        } finally {
            setLoading(false)
            if (loadingBarRef.current) {
                loadingBarRef.current.complete()
            }
        }
    }

    // Scroll to bottom helper
    const scrollToBottom = () => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
        }
    }

    // Format timestamp
    const formatTime = (timestamp) => {
        if (!timestamp) return ''
        const date = new Date(timestamp)
        let hours = date.getHours()
        const minutes = date.getMinutes()
        const ampm = hours >= 12 ? 'pm' : 'am'
        hours = hours % 12
        hours = hours || 12
        const minutesStr = minutes < 10 ? '0' + minutes : minutes
        return `${hours}:${minutesStr} ${ampm}`
    }

    // Load customers on mount
    useEffect(() => {
        if (!agentId) {
            setError('Agent ID is required')
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)
        if (loadingBarRef.current) {
            loadingBarRef.current.continuousStart()
        }

        async function loadCustomers(page = 1) {
            try {
                const res = await getCustomers(agentId, page, limit)
                if (res.status === 'success') {
                    // Deduplicate customers by ID
                    const uniqueCustomers = Array.from(
                        new Map(res.customers.map(c => [c.id, c])).values()
                    )
                    setCustomers(uniqueCustomers)
                    if (res.pagination) {
                        setCustomerPagination(res.pagination)
                    }
                    setTimeout(scrollCustomersToTop, 50)

                    await fetchUnreadCounts() // Fetch unread counts after customers are loaded
                } else {
                    setError('Failed to load customers')
                }
            } catch (err) {
                console.error('Failed to load customers', err)
                setError('Failed to load customers. Please refresh the page.')
            } finally {
                setLoading(false)
                if (loadingBarRef.current) {
                    loadingBarRef.current.complete()
                }
            }
        }

        loadCustomers(1)
    }, [agentId, limit, fetchUnreadCounts])

    const loadMessages = useCallback(async (customerId) => {
        if (!customerId) return
        // if (loadingBarRef.current) {
        //     loadingBarRef.current.continuousStart()
        // }
        try {
            const res = await getMessages(customerId)
            if (res.status === 'success') {
                setMessages(res.messages || [])
                setTimeout(scrollToBottom, 50)
            }
        } catch (err) {
            console.error('Failed to load messages', err)
        } finally {
                // if (loadingBarRef.current) {
                //     loadingBarRef.current.complete()
                // }
        }
    }, [])

    useEffect(() => {
        selectedCustomerIdRef.current = selectedCustomerId
    }, [selectedCustomerId])

    // Load messages when customer is selected
    useEffect(() => {
        if (!selectedCustomerId) {
            setMessages([])
            return
        }
        setMessages([])
        loadMessages(selectedCustomerId)

        return () => { }
    }, [selectedCustomerId, loadMessages])

    // Polling fallback to keep messages live even if Pusher misses events
    useEffect(() => {
        if (!selectedCustomerId) return
        const interval = setInterval(() => {
            loadMessages(selectedCustomerIdRef.current)
        }, 5000)
        return () => clearInterval(interval)
    }, [selectedCustomerId, loadMessages])

    // Subscribe to Pusher for real-time updates
    useEffect(() => {
        if (!selectedCustomerId || !pusherAppKey) {
            if (!pusherAppKey) {
                console.warn('Pusher key not configured - real-time updates will not work')
            }
            return
        }

        console.log('Initializing Pusher connection...')
        const pusher = new Pusher(pusherAppKey, {
            cluster: pusherAppCluster,
            forceTLS: true
        })
        pusherRef.current = pusher

        const channelName = `chat_channel_${selectedCustomerId}`
        console.log('Subscribing to channel:', channelName)
        const channel = pusher.subscribe(channelName)
        channelRef.current = channel

        const handler = (payload) => {
            console.log('Pusher received:', payload)
            const incomingCustomerId = Number(payload.customer_id)
            const currentOpenChatId = selectedCustomerIdRef.current

            // Always refresh the currently open chat (if it matches)
            if (incomingCustomerId === currentOpenChatId) {
                loadMessages(currentOpenChatId)
                return
            }

            // If message is from a DIFFERENT customer AND it's incoming → optimistic update
            if (payload.type === 'incoming') {
                setUnreadCounts(prev => {
                    const newCount = (prev[incomingCustomerId] || 0) + 1
                    return { ...prev, [incomingCustomerId]: newCount }
                })
            }
        }

        channel.bind('new_message', handler)

        return () => {
            console.log('Cleaning up Pusher connection...')
            if (channel) {
                channel.unbind('new_message')
                pusher.unsubscribe(channelName)
            }
            if (pusher) {
                pusher.disconnect()
            }
        }
    }, [selectedCustomerId, pusherAppKey, pusherAppCluster])

    // Periodic refresh of unread counts (in case Pusher misses something)
    useEffect(() => {
        const interval = setInterval(() => {
            fetchUnreadCounts()
        }, 10000) // Every 10 seconds

        return () => clearInterval(interval)
    }, [fetchUnreadCounts])

    // Send message handler
    const handleSend = async () => {
        if (!text.trim() || !selectedCustomerId) return

        const messageText = text.trim()
        setText('') // Clear input immediately for better UX
        if (loadingBarRef.current) {
            loadingBarRef.current.continuousStart()
        }

        const payload = {
            customer_id: Number(selectedCustomerId),
            message: messageText
        }

        try {
            const res = await sendMessageAPI(payload)
            if (res.status === 'success') {
                // Message will appear via Pusher
                console.log('Message sent successfully')
            } else {
                console.error('Send failed', res)
                setText(messageText) // Restore text on failure
                setError('Failed to send message. Please try again.')
            }
        } catch (err) {
            console.error('Send error', err)
            setText(messageText) // Restore text on error
            setError('Failed to send message. Please check your connection.')
        } finally {
            if (loadingBarRef.current) {
                loadingBarRef.current.complete()
            }
        }
    }

    // Enter key to send
    const onKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    // Show error state if agentId is not provided
    if (!agentId) {
        return (
            <div className={`flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg border border-slate-200 ${className}`}>
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <Shield className="h-8 w-8 text-slate-400" />
                </div>
                <p className="text-slate-600 font-medium">Agent ID is required</p>
                <p className="text-sm text-slate-400 mt-1">Please provide agentId as a prop</p>
            </div >
        )
    }

    // Scroll helper to top of customer list
    const scrollCustomersToTop = () => {
        if (customerListRef.current) {
            customerListRef.current.scrollTop = 0
        }
    }

    const handleCustomerPageChange = async (direction) => {
        const targetPage = customerPagination.current_page + direction
        if (targetPage < 1 || targetPage > customerPagination.total_pages) return
        setLoading(true)
        if (loadingBarRef.current) {
            loadingBarRef.current.continuousStart()
        }
        let res = null
        try {
            res = await getCustomers(agentId, targetPage, limit)
            if (res.status === 'success') {
                const uniqueCustomers = Array.from(
                    new Map(res.customers.map(c => [c.id, c])).values()
                )
                setCustomers(uniqueCustomers)
                if (res.pagination) setCustomerPagination(res.pagination)
                setTimeout(scrollCustomersToTop, 50)
            }
        } catch (err) {
            console.error('Failed to change page', err)
        } finally {
            if (res && res.status === 'success') {
                setSelectedCustomerId(null)
                selectedCustomerIdRef.current = null
            }
            setLoading(false)
            if (loadingBarRef.current) {
                loadingBarRef.current.complete()
            }
        }
    }
    
    // Show loading state
    if (loading) {
        return (
            <div className={`flex flex-col items-center justify-center p-8 bg-slate-50 rounded-lg ${className}`}>
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-600 font-medium">Loading customers...</p>
            </div >
        )
    }

    return (
        <div>
            <div className="fixed top-14 lg:top-16 left-0 right-0 z-50">
                <LoadingBar
                    ref={loadingBarRef}
                    color="#4f46e5"
                    height={3}
                />
            </div>
            <div className="flex items-center justify-end gap-3 mb-2 px-4 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-600 whitespace-nowrap">Username :</label>
                    <input
                        type="text"
                        value={searchUsername}
                        onChange={(e) => setSearchUsername(e.target.value)}
                        placeholder="Username"
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-28"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-600 whitespace-nowrap">Mobile :</label>
                    <input
                        type="text"
                        value={searchMobile}
                        onChange={(e) => setSearchMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="Mobile"
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-28"
                    />
                </div>
                <button
                    onClick={handleSearch}
                    className="px-3 py-1.5 bg-indigo-600 text-white text-xs rounded-md hover:bg-indigo-700 transition-colors whitespace-nowrap"
                >
                    Search
                </button>
                {searchResults !== null && (
                    <button
                        onClick={() => {
                            setSearchResults(null)
                            setSearchUsername('')
                            setSearchMobile('')
                            setSelectedCustomerId(null)
                            selectedCustomerIdRef.current = null
                        }}
                        className="px-3 py-1.5 text-xs text-slate-600 bg-slate-200 rounded-md hover:bg-slate-300 transition-colors whitespace-nowrap"
                    >
                        Clear
                    </button>
                )}
            </div>
         <div className={`h - full flex bg-white overflow-hidden rounded-lg border border-slate-200 shadow-sm w-full max-w-none h-[680px] md:h-[calc(100vh-180px)] lg:h-[calc(100vh-160px)] xl:h-[calc(100vh-120px)]`}>
            {/* Sidebar */}
            <div className="w-80 flex-shrink-0 border-r border-slate-100 bg-slate-50 relative z-9 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)]">
                {/* Header */}
                <div className="p-4 border-b border-slate-100 bg-white">
                    <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-md shadow-indigo-100">
                            <MessageSquare size={16} className="text-white" />
                        </div>
                        <span className="tracking-tight">Agent Console</span>
                    </h1>
                </div>

                {/* Customer List */}
                <div>
                    <div className="px-5 pt-4 pb-2">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Users size={12} />
                            Your Customers
                        </h2>
                    </div>

                    {error && (
                        <div className="px-5 py-2">
                            <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{error}</p>
                        </div>
                    )}

                    {((searchResults !== null ? (!searchResults || searchResults.length === 0) : (!customers || customers.length === 0))) && !error && (
                        <div className="px-5 py-4 text-center">
                            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Users size={20} className="text-slate-300" />
                            </div>
                            <p className="text-sm text-slate-400 font-medium">
                                {searchResults !== null ? 'No search results found' : 'No customers assigned'}
                            </p>
                        </div>
                    )}  
                    {searchResults === null &&(
                        <div className="px-5 pb-3 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>
                                Page {customerPagination.current_page} of {customerPagination.total_pages}
                            </span>
                            <span>
                                {customerPagination.total_records} total
                            </span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleCustomerPageChange(-1)}
                                disabled={customerPagination.current_page === 1}
                                className={`flex-1 text-xs py-2 rounded-lg border transition-colors ${customerPagination.current_page === 1
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                                    }`}
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => handleCustomerPageChange(1)}
                                disabled={customerPagination.current_page === customerPagination.total_pages}
                                className={`flex-1 text-xs py-2 rounded-lg border transition-colors ${customerPagination.current_page === customerPagination.total_pages
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                                    }`}
                            >
                                Next
                            </button>
                        </div>
                        </div>
                    )}

                    <div
                        ref={customerListRef}
                        className="px-3 space-y-1 overflow-y-auto"
                        style={{ maxHeight: 'calc(100vh - 320px)', scrollbarWidth: 'thin' }}
                    >
                        <ul className="space-y-1">
                            {(searchResults !== null ? searchResults : customers) && (searchResults !== null ? searchResults : customers).map((c) => {
                                const isActive = selectedCustomerId === c.id
                                return (
                                    <li key={c.id}>
                                        <button
                                            onClick={() => {
                                                setSelectedCustomerId(c.id)
                                                setUnreadCounts(prev => {
                                                    const newCounts = { ...prev }
                                                    delete newCounts[c.id]
                                                    return newCounts
                                                })
                                            }}
                                            className={`w-full text-left p-3 rounded-xl transition-all group relative ${isActive
                                                ? 'bg-white shadow-sm border border-indigo-100 ring-1 ring-indigo-500/10'
                                                : 'hover:bg-white hover:shadow-sm hover:border-slate-100 border border-transparent'
                                                }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-colors relative ${isActive
                                                        ? 'bg-indigo-100 text-indigo-700'
                                                        : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600'
                                                        }`}
                                                >
                                                    {c.username ? c.username.charAt(0).toUpperCase() : '#'}

                                                    {/* Blue Dot + Count Badge */}
                                                    {unreadCounts[c.id] > 0 && (
                                                        <div className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full shadow-lg border-2 border-white">
                                                            {unreadCounts[c.id] > 9 ? '9+' : unreadCounts[c.id]}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-center mb-0.5">
                                                        <span
                                                            className={`text-sm font-semibold truncate ${isActive ? 'text-slate-900' : 'text-slate-700'
                                                                }`}
                                                        >
                                                            {c.username || `Customer #${c.id}`}
                                                        </span>
                                                    </div>
                                                    <p
                                                        className={`text-xs truncate ${isActive ? 'text-indigo-600/80' : 'text-slate-400'
                                                            }`}
                                                    >
                                                        {unreadCounts[c.id] > 0
                                                            ? `${unreadCounts[c.id]} new message${unreadCounts[c.id] > 1 ? 's' : ''}`
                                                            : 'Click to view chat'}

                                                    </p>
                                                </div>
                                            </div>
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Chat Window */}
            <div className="flex-1 flex flex-col h-full min-w-0 bg-white">
                {selectedCustomerId ? (() => {
                    const customerList = searchResults !== null ? searchResults : customers
                    const selectedCustomer = customerList.find(c => c.id === selectedCustomerId)
                    const displayName = selectedCustomer?.username || `Customer #${selectedCustomerId}`
                    const avatarInitial = selectedCustomer?.username?.charAt(0).toUpperCase() || '#'
                    return (
                        <div className="flex flex-col h-full bg-slate-50 relative">
                            {/* Header */}
                            <div className="px-6 py-3 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold shadow-md">
                                        {avatarInitial}
                                    </div>
                                    <div>
                                        <div className="font-bold text-slate-800 leading-tight">
                                            {displayName} {`[${selectedCustomerId}]`}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Error Banner */}
                            {error && (
                                <div className="px-6 py-2 bg-red-50 border-b border-red-100">
                                    <p className="text-sm text-red-600">{error}</p>
                                </div>
                            )}

                            {/* Messages */}
                            <div
                                className="flex-1 overflow-y-auto p-6 bg-slate-50 scroll-smooth"
                                style={{ scrollbarWidth: 'thin' }}
                            >
                                <div className="max-w-4xl mx-auto">
                                    {messages.length === 0 && (
                                        <div className="flex flex-col items-center justify-center h-64 text-center">
                                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                                <Smile size={32} className="text-slate-300" />
                                            </div>
                                            <p className="text-slate-500 font-medium">No messages yet</p>
                                            <p className="text-sm text-slate-400">Start the conversation!</p>
                                        </div>
                                    )}

                                    <div className="space-y-6 pb-4">
                                        {messages.map((m) => {
                                            // Agent messages are 'outgoing' from backend perspective
                                            const isMine = m.type === 'outgoing'

                                            return (
                                                <div
                                                    key={m.id ? `${m.type}-${m.id}` : `local-${Date.now()}-${Math.random()}`}
                                                    className={`flex w-full ${isMine ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div
                                                        className={`flex max-w-[75%] md:max-w-[60%] ${isMine ? 'flex-row-reverse' : 'flex-row'
                                                            } items-end gap-2`}
                                                    >
                                                        {!isMine && (
                                                            <div className="w-6 h-6 rounded-full bg-slate-200 flex-shrink-0 mb-1" />
                                                        )}

                                                        <div
                                                            className={`group relative p-3.5 px-5 rounded-2xl shadow-sm transition-all hover:shadow-md ${isMine
                                                                ? 'bg-indigo-600 text-white rounded-br-sm'
                                                                : 'bg-white text-slate-700 border border-slate-100 rounded-bl-sm'
                                                                }`}
                                                        >
                                                            <div className="text-[15px] leading-relaxed break-words">{m.message}</div>
                                                            <div
                                                                className={`text-[10px] font-medium mt-1 text-right opacity-70 ${isMine ? 'text-indigo-100' : 'text-slate-400'
                                                                    }`}
                                                            >
                                                                {formatTime(m.created_at)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                        <div ref={messagesEndRef} />
                                    </div>
                                </div>
                            </div>

                            {/* Input */}
                            <div className="p-4 bg-white border-t border-slate-100">
                                <div className="max-w-4xl mx-auto flex items-end gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-500/10 transition-all shadow-sm">
                                    <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors self-center">
                                        <Paperclip size={20} />
                                    </button>

                                    <textarea
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        onKeyDown={onKeyDown}
                                        placeholder="Type your message..."
                                        className="flex-1 bg-transparent resize-none p-2.5 focus:outline-none text-slate-700 placeholder:text-slate-400 max-h-32"
                                        rows={1}
                                        style={{ minHeight: '44px' }}
                                    />

                                    <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors self-center">
                                        <Smile size={20} />
                                    </button>

                                    <button
                                        onClick={handleSend}
                                        disabled={!text.trim()}
                                        className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-200 transition-all hover:scale-105 active:scale-95 self-center"
                                    >
                                        <Send size={18} />
                                    </button>
                                </div>
                                <div className="text-center mt-2.5">
                                    <p className="text-[10px] text-slate-400">
                                        Press <kbd className="font-sans px-1 py-0.5 bg-slate-100 border rounded text-slate-500">Enter</kbd> to send
                                    </p>
                                </div>
                            </div>
                        </div>
                    )
                })() : (
                    <div className="h-full flex flex-col items-center justify-center bg-slate-50/50 text-slate-400">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-10 w-10 text-slate-300"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                />
                            </svg>
                        </div>
                        <p className="text-lg font-medium text-slate-600">No Chat Selected</p>
                        <p className="text-sm mt-1">Select a customer from the sidebar to start messaging</p>
                    </div>
                )}
            </div>
          </div >
         </div>
    )
}