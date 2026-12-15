import { useEffect, useState } from 'react'
import type { SearchResult } from '@/types'
import { searchIndex } from '@/utils/search'

interface SearchIndexState {
  ready: boolean
  error: string | null
}

let searchIndexState: SearchIndexState = { ready: false, error: null }
const listeners = new Set<(state: SearchIndexState) => void>()

function notify() {
  for (const listener of listeners) listener(searchIndexState)
}

function initializeSearchIndex() {
  if (searchIndexState.ready || searchIndexState.error) return

  void searchIndex.build()
    .then(() => {
      searchIndexState = { ready: true, error: null }
      notify()
    })
    .catch((error: unknown) => {
      searchIndexState = {
        ready: false,
        error: error instanceof Error ? error.message : 'Não foi possível indexar os dados.',
      }
      notify()
    })
}

export function useSearchIndex() {
  const [state, setState] = useState(searchIndexState)

  useEffect(() => {
    listeners.add(setState)
    initializeSearchIndex()
    return () => {
      listeners.delete(setState)
    }
  }, [])

  return state
}

export function useSearch(query: string, limit = 50) {
  const { ready, error } = useSearchIndex()
  const [results, setResults] = useState<SearchResult[]>([])

  useEffect(() => {
    if (!ready || !query.trim()) {
      setResults([])
      return
    }
    setResults(searchIndex.search(query, limit))
  }, [query, ready, limit])

  return { results, loading: !ready && !error, ready, error }
}
