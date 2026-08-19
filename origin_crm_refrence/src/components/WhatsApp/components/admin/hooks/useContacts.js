import { useCallback, useEffect, useState } from 'react'
import { API_BASE_URL, getAuthHeaders } from '../../../config/api'

const API_BASE = API_BASE_URL

function normalizeContacts(payload) {
  if (!Array.isArray(payload)) return []
  return payload.map((item) => {
    const name = item.name || item.full_name || item.phone_number || 'Unknown'
    const phone =
      item.phone ||
      item.phone_number ||
      item.msisdn ||
      item.contact_phone ||
      ''
    const lastActive =
      item.last_seen ||
      item.last_seen_at ||
      item.last_active ||
      item.lastMessageTime ||
      item.last_message_time ||
      item.updated_at ||
      ''

    return {
      ...item,
      id: item.id ?? item.contact_id ?? item.customer_id ?? phone ?? name,
      name,
      phone,
      lastActive,
      assignedAgent:
        item.assigned_agent || 
        item.agent_name || 
        item.assigned_to || 
        item.assigned_agent_name ||
        item.agent?.name ||
        null,
    }
  })
}

export default function useContacts(page = 1, perPage = 10) {
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total: 0,
    pages: 1,
  })

  const fetchContacts = useCallback(async (currentPage = page, currentPerPage = perPage) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API_BASE}/getContacts.php?page=${currentPage}&per_page=${currentPerPage}`, {
        method: 'GET',
        credentials: 'include',
        headers: getAuthHeaders(),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok !== true) {
        throw new Error(data?.error || 'Failed to load contacts')
      }
      const mapped = normalizeContacts(data.contacts || [])
      console.log('Contacts loaded:', mapped.length, 'contacts')
      console.log('Sample contact with assignment:', mapped.find(c => c.assignedAgent || c.assigned_agent || c.agent_name))
      setContacts(mapped)
      
      // Update pagination info
      if (data.pagination) {
        setPagination({
          page: data.pagination.page || currentPage,
          per_page: data.pagination.per_page || currentPerPage,
          total: data.pagination.total || 0,
          pages: data.pagination.pages || 1,
        })
      }
    } catch (err) {
      setError(err?.message || 'Failed to load contacts')
      setContacts([])
    } finally {
      setLoading(false)
    }
  }, [page, perPage])

  useEffect(() => {
    fetchContacts(page, perPage)
  }, [page, perPage, fetchContacts])

  const refresh = useCallback(() => {
    return fetchContacts(page, perPage)
  }, [fetchContacts, page, perPage])

  return { 
    contacts, 
    loading, 
    error, 
    pagination,
    refresh
  }
}

