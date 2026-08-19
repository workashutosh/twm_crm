// WhatsApp App component - adapted for integration into main CRM
import React, { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3 } from 'lucide-react'
import ChatList from './components/ChatList'
import ChatWindow from './components/ChatWindow'
import { authClient } from './authClient'
import { API_BASE_URL, getAuthHeaders } from './config/api'
// Import Admin Panel components
import AdminSidebar from './components/admin/Sidebar'
import AdminChatSection from './components/admin/ChatSection'
import AdminContactsSection from './components/admin/ContactsSection'
import AdminCRMSettingsSection from './components/admin/CRMSettingsSection'

// Agent loading screen (WhatsApp style with Lucide icons)
const AgentLoaderScreen = () => (
  <div className="flex h-screen items-center justify-center bg-[#0b141a] text-center">
    <div className="flex flex-col items-center gap-6">
      <div className="relative overflow-hidden rounded-3xl">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#00a884]/20 border border-[#00a884]/30 shadow-lg relative z-10">
          <img
            src="/whatsapp-seeklogo.png"
            alt="WhatsApp"
            className="h-12 w-12 opacity-100"
          />
        </div>
        <div className="absolute inset-0 rounded-3xl overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-r from-transparent via-[#00a884]/60 to-transparent animate-[shimmer_2s_ease-in-out_infinite] transform -skew-x-12"></div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="text-xl font-semibold text-[#e9edef] tracking-wide">WhatsApp</div>
        <div className="text-sm text-[#8696a0]">Connecting to your chats...</div>
      </div>
      <div className="w-52 h-1.5 bg-[#1f2c34] rounded-full overflow-hidden">
        <div className="loader-bar h-full bg-linear-to-r from-[#00a884] to-[#00d9bb]" />
      </div>
      <div className="flex items-center gap-2">
        <div className="animate-spin inline-block size-4 border-2 border-current border-t-transparent text-[#00a884] rounded-full" role="status" aria-label="loading">
          <span className="sr-only">Loading...</span>
        </div>
        <div className="text-sm text-[#8696a0] flex items-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#8696a0]"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>End-to-end encrypted</span>
        </div>
      </div>
    </div>
    <style>{`
      @keyframes shimmer {
        0% {
          transform: translateX(-150%) skewX(-12deg);
        }
        100% {
          transform: translateX(150%) skewX(-12deg);
        }
      }
    `}</style>
  </div>
)

// Admin loading screen
const AdminLoaderScreen = () => (
  <div className="flex h-screen items-center justify-center bg-slate-900 text-center">
    <div className="flex flex-col items-center gap-6">
      <div className="relative overflow-hidden rounded-3xl">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/20 border border-emerald-500/30 shadow-lg relative z-10">
          <BarChart3 className="text-emerald-400" size={40} />
        </div>
        <div className="absolute inset-0 rounded-3xl overflow-hidden">
          <div className="absolute inset-0 bg-linear-to-r from-transparent via-emerald-400/60 to-transparent animate-[shimmer_2s_ease-in-out_infinite] transform -skew-x-12"></div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm uppercase tracking-[0.24em] text-slate-400 font-semibold">
          TNS
        </p>
        <h1 className="text-2xl font-semibold text-slate-100">Admin Panel</h1>
      </div>
      <div className="w-52 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className="loader-bar h-full bg-linear-to-r from-emerald-500 to-emerald-400" />
      </div>
      <div className="flex items-center gap-2">
        <div className="animate-spin inline-block size-4 border-2 border-current border-t-transparent text-emerald-500 rounded-full" role="status" aria-label="loading">
          <span className="sr-only">Loading...</span>
        </div>
        <div className="text-sm text-slate-400">Loading dashboard...</div>
      </div>
    </div>
    <style>{`
      @keyframes shimmer {
        0% {
          transform: translateX(-150%) skewX(-12deg);
        }
        100% {
          transform: translateX(150%) skewX(-12deg);
        }
      }
    `}</style>
  </div>
)

export default function WhatsAppApp() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeChatId, setActiveChatId] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const contactIdProcessedRef = useRef(false) // Track if we've processed contact_id from URL
  const [isAuthed, setIsAuthed] = useState(false)
  const [contacts, setContacts] = useState([])
  const [showLoader, setShowLoader] = useState(true)
  const [userType, setUserType] = useState(null) // 'admin' or 'agent'
  const [leadFilter, setLeadFilter] = useState('all') // 'fresh' or 'all' - only for agents
  const [loadingUserType, setLoadingUserType] = useState(true)
  const [adminActiveSection, setAdminActiveSection] = useState('chat') // For admin panel navigation
  const [error, setError] = useState(null)

  // Initialize auth client and check for token
  useEffect(() => {
    console.log('WhatsAppApp: Initializing...');
    try {
      // Check if authenticated (tokens should already be set by WhatsAppPage)
      const authenticated = authClient.isAuthenticated();
      console.log('WhatsAppApp: Authenticated?', authenticated);
      
      // Get user data from localStorage (set by WhatsAppPage)
      const storedUser = authClient.getUser();
      console.log('WhatsAppApp: Stored user:', storedUser);
      
      if (authenticated && storedUser) {
        // We already have user data from CRM, use it directly
        console.log('WhatsAppApp: Using stored user data, skipping session verification');
        setIsAuthed(true);
        const type = storedUser?.type || storedUser?.user_type || storedUser?.userType || 'agent';
        console.log('WhatsAppApp: User type:', type);
        setUserType(type);
        setLoadingUserType(false);
        setShowLoader(false);
      } else if (authenticated) {
        // Only verify session if we don't have user data
        console.log('WhatsAppApp: No stored user data, attempting session verification');
        authClient.verifySession().then((user) => {
          console.log('WhatsAppApp: Session verified, user:', user);
          if (user) {
            setIsAuthed(true);
            const type = user?.type || user?.user_type || user?.userType || 'agent';
            console.log('WhatsAppApp: User type:', type);
            setUserType(type);
          } else {
            console.log('WhatsAppApp: No user returned from verifySession, using stored data');
            // Fallback to stored user if verification fails
            const fallbackUser = authClient.getUser();
            if (fallbackUser) {
              setIsAuthed(true);
              const type = fallbackUser?.type || fallbackUser?.user_type || fallbackUser?.userType || 'agent';
              setUserType(type);
            } else {
              setIsAuthed(false);
            }
          }
          setLoadingUserType(false);
          setShowLoader(false);
        }).catch((err) => {
          console.error('WhatsAppApp: Session verification error (CORS likely):', err);
          // On CORS error, use stored user data as fallback
          const fallbackUser = authClient.getUser();
          if (fallbackUser) {
            console.log('WhatsAppApp: Using fallback user data after verification error');
            setIsAuthed(true);
            const type = fallbackUser?.type || fallbackUser?.user_type || fallbackUser?.userType || 'agent';
            setUserType(type);
          } else {
            setIsAuthed(false);
          }
          setLoadingUserType(false);
          setShowLoader(false);
        });
      } else {
        console.log('WhatsAppApp: Not authenticated, setting loading to false');
        setLoadingUserType(false);
        setShowLoader(false);
      }
    } catch (err) {
      console.error('WhatsAppApp: Initialization error:', err);
      setError(err.message);
      setLoadingUserType(false);
      setShowLoader(false);
    }
  }, []);

  // Fetch user type after authentication
  useEffect(() => {
    if (!isAuthed) {
      setUserType(null)
      setLoadingUserType(false)
      return
    }

    async function fetchUserType() {
      setLoadingUserType(true)
      try {
        // Method 1: Try to get user type from stored user
        const storedUser = authClient.getUser()
        console.log('Stored user from localStorage:', storedUser)
        let type = storedUser?.type || storedUser?.user_type || storedUser?.userType
        
        // Method 2: If not found, try to fetch from backend getCurrentUser endpoint
        if (!type) {
          try {
            const user = await authClient.getCurrentUser()
            type = user?.type || user?.user_type || user?.userType
            console.log('User type from getCurrentUser:', type)
          } catch {
            console.log('getCurrentUser endpoint not available, trying alternative method')
          }
        }
        
        // Method 3: Infer from getContacts response
        if (!type) {
          try {
            const resp = await fetch(
              `${API_BASE_URL}/getContacts.php`,
              {
                method: "GET",
                credentials: "include",
                headers: getAuthHeaders(),
              }
            )
            const data = await resp.json()
            console.log('getContacts response for user type detection:', data)
            type = 'agent'
          } catch (e) {
            console.error('Failed to fetch contacts for user type detection:', e)
            type = 'agent'
          }
        }
        
        console.log('Final determined user type:', type)
        setUserType(type || 'agent')
      } catch (error) {
        console.error('Failed to fetch user type:', error)
        setUserType('agent') // Default to agent on error
      } finally {
        setLoadingUserType(false)
      }
    }

    fetchUserType()
  }, [isAuthed])

  // Check for contact_id in URL and ensure it's set as active when contacts are loaded
  // This ensures the contact is set as active after contacts state is updated
  useEffect(() => {
    if (isAuthed && userType === 'agent' && contacts.length > 0) {
      const contactIdFromUrl = searchParams.get('contact_id');
      if (contactIdFromUrl && !contactIdProcessedRef.current) {
        const contactId = String(contactIdFromUrl);
        const foundContact = contacts.find(c => String(c.id) === contactId);
        if (foundContact) {
          // Only set if not already set to avoid unnecessary re-renders
          if (String(activeChatId) !== contactId) {
            console.log('WhatsAppApp - Setting active chat from URL (useEffect):', contactId, 'Found contact:', foundContact);
            setActiveChatId(contactId);
            setMobileOpen(true);
            contactIdProcessedRef.current = true; // Mark as processed
          }
          // Clear the URL parameter after selecting (but don't trigger refetch)
          const newSearchParams = new URLSearchParams(searchParams);
          newSearchParams.delete('contact_id');
          setSearchParams(newSearchParams, { replace: true });
        } else {
          // Contact not found in current contacts list, try to fetch it
          console.log('WhatsAppApp - Contact not found in list, attempting to fetch:', contactId);
          contactIdProcessedRef.current = true; // Mark as processing to prevent duplicate fetches
          async function fetchMissingContact() {
            try {
              const msgResp = await fetch(
                `${API_BASE_URL}/getMessages.php?contact_id=${contactId}&page=1&per_page=1`,
                {
                  method: "GET",
                  credentials: "include",
                  headers: getAuthHeaders(),
                }
              );
              const msgData = await msgResp.json();
              if (msgData?.ok && msgData?.contact) {
                const contactFromApi = {
                  id: String(msgData.contact.id),
                  name: msgData.contact.name || msgData.contact.phone_number || "Unknown",
                  phone_number: msgData.contact.phone_number,
                  last_message: "",
                  last_message_time: "",
                  last_seen: "",
                  avatar: (msgData.contact.name || msgData.contact.phone_number || "?").slice(0, 2).toUpperCase(),
                };
                // Add to contacts and set as active
                setContacts(prev => [contactFromApi, ...prev]);
                setActiveChatId(String(contactFromApi.id));
                setMobileOpen(true);
                // Clear the URL parameter
                const newSearchParams = new URLSearchParams(searchParams);
                newSearchParams.delete('contact_id');
                setSearchParams(newSearchParams, { replace: true });
                console.log('WhatsAppApp - Fetched and added missing contact:', contactFromApi);
              }
            } catch (e) {
              console.error('WhatsAppApp - Failed to fetch missing contact:', e);
              contactIdProcessedRef.current = false; // Reset on error so we can retry
            }
          }
          fetchMissingContact();
        }
      }
    }
  }, [isAuthed, userType, contacts, searchParams, activeChatId, setSearchParams]);

  // Reset processed ref and clear active chat when filter changes
  useEffect(() => {
    if (userType === 'agent') {
      contactIdProcessedRef.current = false;
      // Clear active chat when filter changes to avoid showing wrong contact
      setActiveChatId(null);
      setMobileOpen(false);
    }
  }, [leadFilter, userType]);

  // Fetch contacts when authenticated (only for agents)
  // Only fetch once when authenticated, not when searchParams change (to avoid refetch loop)
  useEffect(() => {
    if (!isAuthed || userType !== 'agent') {
      console.log('WhatsAppApp - Skipping contacts fetch:', { isAuthed, userType });
      return;
    }
    
    // Reset the processed ref when user changes or re-authenticates
    contactIdProcessedRef.current = false;
    
    async function fetchContacts() {
      console.log('WhatsAppApp - Fetching contacts for agent...', { leadFilter });
      const contactIdFromUrl = searchParams.get('contact_id');
      
      // Build URL with filter parameter for fresh leads
      const url = new URL(`${API_BASE_URL}/getContacts.php`);
      if (leadFilter === 'fresh') {
        url.searchParams.append('fresh_leads', 'true');
      }
      
      try {
        const resp = await fetch(
          url.toString(),
          {
            method: "GET",
            credentials: "include",
            headers: getAuthHeaders(),
          }
        );
        const data = await resp.json();
        console.log('WhatsAppApp - getContacts response:', {
          status: resp.status,
          ok: data?.ok,
          contactCount: data?.contacts?.length || 0,
        });
        
        if (data?.ok && data.contacts) {
          const mapped = data.contacts.map((c) => ({
            id: String(c.id), // Ensure ID is always a string for consistent comparison
            name: c.name || c.phone_number || "Unknown",
            phone_number: c.phone_number,
            last_message: c.last_message || "",
            last_message_time: c.last_message_time || c.last_seen || "",
            last_seen: c.last_seen || "",
            avatar: (c.name || c.phone_number || "?").slice(0, 2).toUpperCase(),
          }));
          console.log('WhatsAppApp - Mapped contacts:', mapped.length, 'contacts');
          
          // If we have a contact_id in URL but it's not in the fetched contacts, fetch it separately
          if (contactIdFromUrl) {
            const contactId = String(contactIdFromUrl);
            let foundContact = mapped.find(c => String(c.id) === contactId);
            
            if (!foundContact) {
              console.log('WhatsAppApp - Contact not in first page, fetching contact details...');
              // Try to get contact info from getMessages API (it returns contact info)
              try {
                const msgResp = await fetch(
                  `${API_BASE_URL}/getMessages.php?contact_id=${contactId}&page=1&per_page=1`,
                  {
                    method: "GET",
                    credentials: "include",
                    headers: getAuthHeaders(),
                  }
                );
                const msgData = await msgResp.json();
                if (msgData?.ok && msgData?.contact) {
                  const contactFromApi = {
                    id: String(msgData.contact.id), // Ensure ID is always a string
                    name: msgData.contact.name || msgData.contact.phone_number || "Unknown",
                    phone_number: msgData.contact.phone_number,
                    last_message: "",
                    last_message_time: "",
                    last_seen: "",
                    avatar: (msgData.contact.name || msgData.contact.phone_number || "?").slice(0, 2).toUpperCase(),
                  };
                  // Add the contact to the list
                  mapped.unshift(contactFromApi);
                  foundContact = contactFromApi;
                  console.log('WhatsAppApp - Added contact from API:', contactFromApi);
                }
              } catch (e) {
                console.warn('WhatsAppApp - Could not fetch contact details:', e);
                // Create a minimal contact object
                const minimalContact = {
                  id: String(contactId), // Ensure ID is always a string
                  name: "Contact",
                  phone_number: "",
                  last_message: "",
                  last_message_time: "",
                  last_seen: "",
                  avatar: "?",
                };
                mapped.unshift(minimalContact);
                foundContact = minimalContact;
              }
            }
            
            // Set contacts first - the useEffect will handle setting activeChatId after contacts are updated
            setContacts(mapped);
            // Don't set activeChatId here - let the useEffect handle it after contacts state is updated
          } else {
            // No contact_id in URL, just set contacts normally
            setContacts(mapped);
          }
        } else {
          console.error('WhatsAppApp - getContacts failed:', data);
        }
      } catch (e) {
        console.error("WhatsAppApp - Failed to load contacts:", e);
      }
    }
    fetchContacts();
    // Depend on leadFilter to refetch when filter changes
  }, [isAuthed, userType, leadFilter]);

  useEffect(() => {
    if (isAuthed) {
      setShowLoader(true)
      const timer = setTimeout(() => setShowLoader(false), 2000)
      return () => clearTimeout(timer)
    }
    setShowLoader(false)
  }, [isAuthed])

  // Add a safety timeout to prevent infinite loading
  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      if (showLoader || loadingUserType) {
        console.warn('WhatsAppApp: Loading timeout, forcing render');
        setShowLoader(false);
        setLoadingUserType(false);
      }
    }, 5000); // 5 second timeout
    
    return () => clearTimeout(safetyTimer);
  }, [showLoader, loadingUserType])

  // Check for contact_id in URL params and switch to chat section if found (for admin)
  useEffect(() => {
    if (userType === 'admin') {
      const contactIdFromUrl = searchParams.get('contact_id');
      if (contactIdFromUrl && adminActiveSection !== 'chat') {
        setAdminActiveSection('chat');
      }
    }
  }, [userType, searchParams, adminActiveSection]);

  function handleLogout() {
    // Don't logout from main CRM, just clear WhatsApp auth
    authClient.logout()
    setIsAuthed(false)
  }

  function handleCloseChat() {
    setActiveChatId(null)
    setMobileOpen(false)
  }

  // Find active chat info from contacts (ensure consistent string comparison)
  const activeChat = activeChatId ? contacts.find(c => String(c.id) === String(activeChatId)) : null
  
  // Debug logging
  if (activeChatId && !activeChat) {
    console.warn('WhatsAppApp - activeChatId is set but contact not found:', {
      activeChatId,
      activeChatIdType: typeof activeChatId,
      contactsCount: contacts.length,
      contactIds: contacts.map(c => ({ id: c.id, idType: typeof c.id })).slice(0, 5)
    });
  }

  function handleSelect(chatId) {
    setActiveChatId(chatId)
    setMobileOpen(true)
  }

  // Show error if there was an initialization error
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b141a] px-5">
        <div className="text-center max-w-md">
          <h1 className="text-[#e9edef] text-2xl font-medium mb-2">Error Loading WhatsApp</h1>
          <p className="text-[#8696a0] text-sm">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            Reload Page
          </button>
        </div>
      </div>
    )
  }

  // Show error message if not authenticated
  if (!isAuthed && !loadingUserType && !showLoader) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b141a] px-5">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <h1 className="text-[#e9edef] text-2xl font-medium mb-2">Authentication Required</h1>
            <p className="text-[#8696a0] text-sm">
              Please log in to the main CRM to access WhatsApp.
            </p>
            <p className="text-[#8696a0] text-xs mt-2">
              If you are already logged in, please refresh the page.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (showLoader || loadingUserType) {
    const storedUser = authClient.getUser()
    const detectedType = userType || storedUser?.type || storedUser?.user_type || storedUser?.userType
    
    if (detectedType === 'admin') {
      return <AdminLoaderScreen />
    }
    return <AgentLoaderScreen />
  }

  // Render Admin Panel if user is admin
  if (userType === 'admin') {
    return (
      <div className="flex h-screen bg-[#0d1117] text-white overflow-hidden">
        <AdminSidebar active={adminActiveSection} setActive={setAdminActiveSection} onLogout={handleLogout} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-hidden">
            <div className="h-full w-full flex flex-col">
              <div className="flex-1 min-h-0">
                {adminActiveSection === 'dashboard' && (
                  <div className="flex h-full flex-col bg-[#0d1117]">
                    <header className="border-b border-white/10 px-8 py-6 bg-[#0f141a]/80 backdrop-blur-md">
                      <h2 className="text-xl font-semibold text-white">Dashboard</h2>
                      <p className="text-sm text-white/60">Overview of your workspace activity and metrics.</p>
                    </header>
                    <div className="flex flex-1 items-center justify-center px-6">
                      <div className="text-center max-w-md">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-900/40 border border-emerald-800/30 shadow-lg shadow-emerald-900/30">
                          <BarChart3 className="text-emerald-400" size={32} />
                        </div>
                        <p className="text-lg font-semibold mb-2 text-white">Welcome to Dashboard</p>
                        <p className="text-sm text-white/60">Select a section from the sidebar to get started</p>
                      </div>
                    </div>
                  </div>
                )}
                {adminActiveSection === 'chat' && <AdminChatSection />}
                {adminActiveSection === 'contacts' && (
                  <AdminContactsSection onNavigateToSection={setAdminActiveSection} />
                )}
                {adminActiveSection === 'crm' && <AdminCRMSettingsSection />}
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  // Default to agent view if userType is null or 'agent'
  // Render Chat Interface for agents
  return (
    <div className="min-h-screen bg-(--color-chatBg) flex items-center justify-center">
      <div className="hidden md:flex w-full max-w-[1600px]">
        {/* Left column: Chat list */}
        <div className="w-[30%] bg-[#111b21] border-r border-[#2a3942]">
          <div className="h-screen max-h-screen">
            <ChatList 
              chats={contacts} 
              activeId={activeChatId} 
              onSelect={handleSelect} 
              onLogout={handleLogout}
              leadFilter={leadFilter}
              onLeadFilterChange={setLeadFilter}
              userType={userType}
            />
          </div>
        </div>
        {/* Right column: Chat window */}
        <div className="w-[70%]">
          <div className="h-screen max-h-screen wa-wallpaper">
            {activeChatId && activeChat ? (
              <ChatWindow
                activeChat={activeChatId}
                contact={activeChat}
                onCloseChat={handleCloseChat}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-5 bg-[#0b141a] text-center text-[#e9edef] px-6">
                <img
                  src="/whatsapp-seeklogo.png"
                  alt="WhatsApp"
                  className="h-20 w-20 opacity-80"
                />
                <p className="text-sm text-[#8696a0] flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Your personal messages are end-to-end encrypted
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile layout */}
      <div className="w-full md:hidden">
        {!mobileOpen && (
          <div className="h-screen bg-[#111b21] overflow-hidden">
            <ChatList 
              chats={contacts} 
              activeId={activeChatId} 
              onSelect={handleSelect} 
              onLogout={handleLogout}
              leadFilter={leadFilter}
              onLeadFilterChange={setLeadFilter}
              userType={userType}
            />
          </div>
        )}

        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-(--color-chatBg) wa-wallpaper">
            {activeChatId && activeChat ? (
              <ChatWindow
                activeChat={activeChatId}
                contact={activeChat}
                onBack={() => setMobileOpen(false)}
                onCloseChat={handleCloseChat}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-textSecondary">
                Select a contact to start chatting
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

