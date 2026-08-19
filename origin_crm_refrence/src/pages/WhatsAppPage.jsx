// WhatsApp Page wrapper that integrates WhatsApp UI into the main CRM
import React, { useEffect, useState, useContext } from 'react';
import secureLocalStorage from "react-secure-storage";
import { AppContext } from '../context/AppContext';
import WhatsAppApp from '../components/WhatsApp/WhatsAppApp';
import { authClient } from '../components/WhatsApp/authClient';

export default function WhatsAppPage() {
  const [tokensInitialized, setTokensInitialized] = useState(false);
  const { activeUserData } = useContext(AppContext);

  useEffect(() => {
    // Initialize tokens immediately
    try {
      // Get tokens from secureLocalStorage (main CRM storage)
      const lsData = secureLocalStorage.getItem("data");
      
      if (lsData && lsData.access_token && lsData.session_id) {
        // Initialize WhatsApp authClient with tokens from main CRM
        localStorage.setItem('tnsapi_access_token', lsData.access_token);
        localStorage.setItem('tnsapi_session_id', lsData.session_id);
        if (lsData.refresh_token) {
          localStorage.setItem('tnsapi_refresh_token', lsData.refresh_token);
        }
        localStorage.setItem('isAuthenticated', 'true');
        
        // Store user data from AppContext (main CRM user data)
        if (activeUserData) {
          const userData = {
            user_id: activeUserData.user_id || activeUserData.id,
            user_name: activeUserData.user_full_name || activeUserData.user_name || activeUserData.name,
            user_role: activeUserData.user_position || activeUserData.user_role || activeUserData.position,
            // Map user_position: "1" = admin, "2" = manager, "3" = sales/agent
            type: activeUserData.user_position === "1" ? 'admin' : 'agent',
          };
          localStorage.setItem('authUser', JSON.stringify(userData));
        } else if (lsData.user_id || lsData.user_name) {
          // Fallback to secureLocalStorage data if AppContext not available
          const userData = {
            user_id: lsData.user_id,
            user_name: lsData.user_name,
            user_role: lsData.user_position || lsData.user_role,
            type: lsData.user_position === "1" ? 'admin' : 'agent',
          };
          localStorage.setItem('authUser', JSON.stringify(userData));
        }
      } else {
        console.warn('No authentication tokens found in secureLocalStorage');
      }
    } catch (error) {
      console.error('Failed to initialize WhatsApp tokens:', error);
    } finally {
      // Always set initialized to true so the app can render and handle auth errors
      setTokensInitialized(true);
    }
  }, [activeUserData]);

  if (!tokensInitialized) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0b141a]">
        <div className="text-center">
          <div className="animate-spin inline-block size-8 border-2 border-current border-t-transparent text-emerald-500 rounded-full mb-4" />
          <p className="text-white/60">Initializing WhatsApp...</p>
        </div>
      </div>
    );
  }

  return <WhatsAppApp />;
}

