import api from '../../../api/api'

const FUSION_PREFIX = '/api/vibefusion'

function getGatewayBaseUrl() {
  const configured = api.defaults.baseURL || import.meta.env.VITE_SERVER_URL || ''
  return String(configured).replace(/\/+$/, '')
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}

async function parseJsonSafe(res) {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { error: text }
  }
}

export async function fetchFusionModels(refresh = false) {
  try {
    const { data } = await api.get(`${FUSION_PREFIX}/models`, {
      params: refresh ? { refresh: 'true' } : undefined,
    })
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to load models'))
  }
}

export async function fetchConversations() {
  try {
    const { data } = await api.get(`${FUSION_PREFIX}/conversations`)
    return data.conversations || []
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to load conversations'))
  }
}

export async function createConversation({ title, activeModelId } = {}) {
  try {
    const { data } = await api.post(`${FUSION_PREFIX}/conversations`, {
      title,
      activeModelId,
    })
    return data.conversation
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to create conversation'))
  }
}

export async function getConversation(id) {
  try {
    const { data } = await api.get(`${FUSION_PREFIX}/conversations/${id}`)
    return data.conversation
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to fetch conversation'))
  }
}

export async function renameConversation(id, title) {
  try {
    const { data } = await api.patch(`${FUSION_PREFIX}/conversations/${id}`, {
      title,
    })
    return data.conversation
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to rename conversation'))
  }
}

export async function deleteConversation(id) {
  try {
    const { data } = await api.delete(`${FUSION_PREFIX}/conversations/${id}`)
    return data
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Failed to delete conversation'))
  }
}

export async function streamFusionEndpoint(endpoint, payload, { signal, onEvent }) {
  const gatewayBase = getGatewayBaseUrl()
  const url = `${gatewayBase}${FUSION_PREFIX}${endpoint}`

  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ ...payload, stream: true }),
    signal,
  })

  if (!res.ok) {
    const errData = await parseJsonSafe(res)
    throw new Error(errData.error || errData.message || `Stream request failed (${res.status})`)
  }

  if (!res.body) {
    throw new Error('Streaming response body is unavailable')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let currentEvent = 'message'

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const rawLine of lines) {
      const line = rawLine.trimEnd()
      if (!line) {
        currentEvent = 'message'
        continue
      }
      if (line.startsWith(':')) continue
      if (line.startsWith('event:')) {
        currentEvent = line.slice(6).trim()
        continue
      }
      if (line.startsWith('data:')) {
        const rawData = line.slice(5).trim()
        if (!rawData) continue
        try {
          const parsed = JSON.parse(rawData)
          onEvent?.(parsed.type || currentEvent, parsed)
        } catch {
          // Ignore partial/non-JSON frame
        }
      }
    }
  }
}