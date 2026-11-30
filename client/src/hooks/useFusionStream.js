import { useCallback, useEffect, useRef, useState } from 'react'
import { streamFusionEndpoint } from '../pages/vibeFusion/api/fusionApi'

export function useFusionStream() {
  const abortRef = useRef(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamError, setStreamError] = useState(null)

  const stopStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    setIsStreaming(false)
  }, [])

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort()
      }
    }
  }, [])

  const runStream = useCallback(async (endpoint, payload, onEvent) => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
    const controller = new AbortController()
    abortRef.current = controller

    setStreamError(null)
    setIsStreaming(true)

    try {
      await streamFusionEndpoint(endpoint, payload, {
        signal: controller.signal,
        onEvent,
      })
    } catch (err) {
      if (err?.name === 'AbortError') {
        return
      }
      const message = err?.message || 'Streaming error occurred'
      setStreamError(message)
      onEvent?.('error', { error: message })
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setIsStreaming(false)
    }
  }, [])

  return {
    isStreaming,
    streamError,
    runStream,
    stopStream,
    setStreamError,
  }
}