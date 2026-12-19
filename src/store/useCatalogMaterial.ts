import { useEffect, useState } from 'react'
import { getInsulationMaterialById } from '../api/generated/insulationMaterialsApi'
import { materialsMock } from '../data/materials'
import type { InsulationMaterial } from '../types/material'
import { useAppSelector } from './hooks'
import { fromCatalog } from './materialsSlice'

const pagesMock = import.meta.env.VITE_DEPLOY_TARGET === 'pages'

export function useCatalogMaterial(id: number | null) {
  const user = useAppSelector((state) => state.auth.user)
  const cached = useAppSelector((state) => state.materials.catalog.find(item => item.id === id))
  const [loaded, setLoaded] = useState<{ id: number; material: InsulationMaterial | null } | null>(null)
  const valid = id !== null && Number.isSafeInteger(id) && id > 0
  const mock = pagesMock || !user ? materialsMock.find(item => item.id === id) : undefined

  useEffect(() => {
    if (!valid || cached || pagesMock) return
    let active = true
    void getInsulationMaterialById(id)
      .then(item => { if (active) setLoaded({ id, material: fromCatalog(item) }) })
      .catch(() => { if (active) setLoaded({ id, material: mock ?? null }) })
    return () => { active = false }
  }, [id, valid, cached, mock])

  const material = cached ?? (pagesMock ? mock : loaded?.id === id ? loaded.material : null)
  return { material, loading: valid && !cached && !pagesMock && loaded?.id !== id }
}
