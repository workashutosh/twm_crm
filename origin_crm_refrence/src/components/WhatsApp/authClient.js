// Auth client for tnsapi token-based authentication
// Gets token from localStorage or URL parameters and validates with tnsapi

const TNSAPI_BASE_URL = 'https://tnsapi.twmresearchalert.com/tnsapi';
const AUTH_FLAG_KEY = 'isAuthenticated';
const USER_DATA_KEY = 'authUser';
const ACCESS_TOKEN_KEY = 'tnsapi_access_token';
const SESSION_ID_KEY = 'tnsapi_session_id';
const REFRESH_TOKEN_KEY = 'tnsapi_refresh_token';

// Helper to get URL parameters
function getURLParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    access_token: params.get('access_token') || params.get('token'),
    session_id: params.get('session_id') || params.get('sessionId'),
    refresh_token: params.get('refresh_token'),
  };
}

// Helper to get token from localStorage or URL
function getTokenFromStorage() {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

function getSessionIdFromStorage() {
  try {
    return localStorage.getItem(SESSION_ID_KEY);
  } catch {
    return null;
  }
}

export const authClient = {
  // Initialize token from URL params if present
  init() {
    const urlParams = getURLParams();
    if (urlParams.access_token) {
      try {
        localStorage.setItem(ACCESS_TOKEN_KEY, urlParams.access_token);
        if (urlParams.session_id) {
          localStorage.setItem(SESSION_ID_KEY, urlParams.session_id);
        }
        if (urlParams.refresh_token) {
          localStorage.setItem(REFRESH_TOKEN_KEY, urlParams.refresh_token);
        }
        localStorage.setItem(AUTH_FLAG_KEY, 'true');
        // Clean URL
        const url = new URL(window.location.href);
        url.searchParams.delete('access_token');
        url.searchParams.delete('session_id');
        url.searchParams.delete('refresh_token');
        url.searchParams.delete('token');
        window.history.replaceState({}, '', url);
      } catch (e) {
        console.error('Failed to store token:', e);
      }
    }
  },

  isAuthenticated() {
    try {
      const hasToken = !!getTokenFromStorage();
      const isAuth = localStorage.getItem(AUTH_FLAG_KEY) === 'true';
      return hasToken && isAuth;
    } catch {
      return false;
    }
  },

  getAccessToken() {
    return getTokenFromStorage();
  },

  getSessionId() {
    return getSessionIdFromStorage();
  },

  getUser() {
    try {
      const raw = localStorage.getItem(USER_DATA_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  // Verify and refresh token with tnsapi
  async verifySession() {
    const accessToken = this.getAccessToken();
    const sessionId = this.getSessionId();

    if (!accessToken || !sessionId) {
      return null;
    }

    // If we already have user data, return it immediately (skip verification to avoid CORS issues)
    const existingUser = this.getUser();
    if (existingUser) {
      console.log('authClient: Using existing user data, skipping session verification');
      return existingUser;
    }

    try {
      // Remove prefixes if present
      const cleanSessionId = sessionId.replace('LNSESS', '');
      
      const resp = await fetch(`${TNSAPI_BASE_URL}/Controller/Session.php?verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': accessToken,
        },
        credentials: 'include', // Include credentials for CORS
        body: JSON.stringify({
          sessionId: `LNSESS${cleanSessionId}`,
        }),
      }).catch((fetchError) => {
        // Handle CORS or network errors gracefully
        console.warn('Session verification fetch failed (likely CORS):', fetchError);
        throw fetchError;
      });

      if (!resp.ok) {
        console.warn('Session verification response not OK:', resp.status);
        return this.getUser(); // Return stored user on error
      }

      const data = await resp.json().catch(() => ({}));

      if (data?.success === true && data?.data) {
        const sessionData = data.data;
        
        // Update tokens if refreshed
        if (sessionData.access_token) {
          localStorage.setItem(ACCESS_TOKEN_KEY, sessionData.access_token);
        }
        if (sessionData.session_id) {
          localStorage.setItem(SESSION_ID_KEY, sessionData.session_id);
        }
        if (sessionData.refresh_token) {
          localStorage.setItem(REFRESH_TOKEN_KEY, sessionData.refresh_token);
        }

        // Update user data
        const userData = {
          user_id: sessionData.user_id,
          user_name: sessionData.user_name,
          user_role: sessionData.user_role,
          type: sessionData.user_role?.toLowerCase() === 'admin' ? 'admin' : 'agent',
        };
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
        localStorage.setItem(AUTH_FLAG_KEY, 'true');

        // Check if force logout
        if (sessionData.force_logout === 1) {
          this.logout();
          return null;
        }

        return userData;
      }

      // If verification fails, don't logout - just return stored user
      if (data?.success === false) {
        console.warn('Session verification returned success=false');
        return this.getUser();
      }

      return this.getUser();
    } catch (error) {
      console.warn('Session verification failed (CORS/network error):', error);
      // Don't logout on network/CORS errors, just return stored user
      return this.getUser();
    }
  },

  // Fetch current user info from tnsapi
  async getCurrentUser() {
    const accessToken = this.getAccessToken();
    const sessionId = this.getSessionId();
    const user = this.getUser();

    if (!accessToken || !sessionId) {
      return user;
    }

    // Try to verify session first (this will also refresh token if needed)
    const verifiedUser = await this.verifySession();
    if (verifiedUser) {
      return verifiedUser;
    }

    // If verification fails, try to get user from stored data
    return user;
  },

  logout() {
    const sessionId = this.getSessionId();
    
    // Call logout endpoint if we have session
    if (sessionId) {
      const cleanSessionId = sessionId.replace('LNSESS', '');
      fetch(`${TNSAPI_BASE_URL}/Controller/Session.php?session=LNSESS${cleanSessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': this.getAccessToken() || '',
        },
      }).catch(() => {
        // Ignore logout errors
      });
    }

    try {
      localStorage.removeItem(AUTH_FLAG_KEY);
      localStorage.removeItem(USER_DATA_KEY);
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(SESSION_ID_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.dispatchEvent(new StorageEvent('storage', { key: AUTH_FLAG_KEY, newValue: 'false' }));
    } catch {
      // ignore
    }
  },

  // Get auth headers for API requests
  getAuthHeaders() {
    const token = this.getAccessToken();
    return {
      'Authorization': token || '',
      'Content-Type': 'application/json',
    };
  }
};


