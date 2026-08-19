// Centralized API configuration
import { authClient } from '../authClient';

export const API_BASE_URL = 'https://wapi.twmresearchalert.com/backendphp/api'
//export const TNSAPI_BASE_URL = 'https://tnsapi.twmresearchalert.com/tnsapi'
export const TNSAPI_BASE_URL = 'https://tnsapi.twmresearchalert.com/tnsapi'

// Get auth headers dynamically from authClient
export function getAuthHeaders() {
  return authClient.getAuthHeaders();
}

