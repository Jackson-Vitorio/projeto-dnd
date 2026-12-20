import { useCallback, useEffect, useState } from 'react'
import type { BaseEntry, DataLoadState } from '@/types'
import { type DataSetName, loadDataSetItems } from '@/utils/data'

export function useDataSet<T extends BaseEntry>(dataset?: DataSetName) {
  const [items, setItems] = useState<T[]>([])
  const [state, setState] = useState<DataLoadState>({ loading: Boolean(dataset), error: null, loaded: false })

  const load = useCallback(async () => {
    if (!dataset) {
      setItems([])
      setState({ loading: false, error: 'Categoria não encontrada.', loaded: false })
      return
    }

    setState({ loading: true, error: null, loaded: false })
    try {
      const data = await loadDataSetItems<T>(dataset)
      setItems(data)
      setState({ loading: false, error: null, loaded: true })
    } catch (error) {
      setItems([])
      setState({
        loading: false,
        error: error instanceof Error ? error.message : 'Não foi possível carregar os dados.',
        loaded: false,
      })
    }
  }, [dataset])

  useEffect(() => {
    void load()
  }, [load])

  return { items, ...state, reload: load }
}

/** Carrega um único item de um dataset (útil para páginas de detalhe sob demanda). */
export async function loadSingleDataSetItem<T extends BaseEntry>(name: DataSetName, itemName: string): Promise<T | null> {
  const items = await loadDataSetItems<T>(name)
  return items.find((item) => item.name === itemName) ?? null
}
