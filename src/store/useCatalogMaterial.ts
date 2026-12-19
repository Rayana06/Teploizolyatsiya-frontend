import { useEffect } from 'react'
import { materialsMock } from '../data/materials'
import { useAppDispatch, useAppSelector } from './hooks'
import { loadCatalog } from './materialsSlice'

const pagesMock = import.meta.env.VITE_DEPLOY_TARGET === 'pages'

export function useCatalogMaterial(id: number | null) {
  const dispatch = useAppDispatch()
  const { catalog, source, error } = useAppSelector(state => state.materials)
  const valid = id !== null && Number.isSafeInteger(id) && id > 0

  useEffect(() => {
    if (valid && !pagesMock && !source) void dispatch(loadCatalog())
  }, [dispatch, source, valid])

  const materials = pagesMock || source === 'mock' ? materialsMock : catalog
  return {
    material: valid ? materials.find(item => item.id === id) : undefined,
    loading: valid && !pagesMock && !source && !error,
  }
}
