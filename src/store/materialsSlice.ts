import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import {
  getMyInsulationMaterialDraft,
  startInsulationMaterialDraft,
  fillInsulationMaterialDraft,
  publishInsulationMaterial,
  deleteInsulationMaterial,
  getFirstFeedMaterial,
  getInsulationMaterials,
  getNextFeedMaterial,
  setInsulationMaterialLike,
} from '../api/generated/insulationMaterialsApi'
import type { FeedMaterial, CatalogMaterial, StartDraft, FillDraft, MaterialDetails } from '../api/generated/models'
import { materialsMock } from '../data/materials'
import type { InsulationMaterial } from '../types/material'
import type { RootState } from './store'

const pagesMock = import.meta.env.VITE_DEPLOY_TARGET === 'pages'

function filteredMock(state: RootState): InsulationMaterial[] {
  const { applied } = state.filters
  const search = applied.search.trim().toLocaleLowerCase('ru-RU')
  return materialsMock.filter((item) =>
    item.thicknessMm <= applied.maxThicknessMm
    && item.priceRubM2 <= applied.maxPriceRubM2
    && (!applied.insulationType || item.insulationType === applied.insulationType)
    && (!search || item.name.toLocaleLowerCase('ru-RU').includes(search)),
  )
}

export const fromCatalog = (item: CatalogMaterial): InsulationMaterial => ({
  id: item.id,
  name: item.name,
  brand: item.brand ?? 'ТЕПЛОЩИТ',
  shortDescription: item.shortDescription ?? '',
  insulationType: item.insulationType ?? 'Другое',
  application: item.application ?? '',
  thicknessMm: item.thicknessMm ?? 0,
  priceRubM2: item.priceRubM2 ?? 0,
  publishedAt: item.publishedAt ?? '',
  imageUrl: proxySiloUrl(item.imageUrl),
  feedImageUrl: null,
  videoUrl: proxySiloUrl(item.videoUrl ?? null),
  likeCount: item.likeCount,
  isCreator: item.isCreator,
  liked: 0,
  source: 'backend',
})

const fromFeed = (item: FeedMaterial): InsulationMaterial => ({
  ...fromCatalog(item),
  shortDescription: item.shortDescription ?? 'Без описания',
  videoUrl: proxySiloUrl(item.videoUrl),
  liked: item.liked,
  feedPosition: item.feedPosition,
  feedBatch: item.feedBatch,
  feedBatchSize: item.feedBatchSize,
  feedSequence: item.feedSequence,
})

function proxySiloUrl(url: string | null): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return `/silo${parsed.pathname}`
  } catch {
    return url
  }
}

function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error && 'message' in error) return String(error.message)
  return 'Не удалось выполнить запрос'
}

export const loadCatalog = createAsyncThunk<
  { items: InsulationMaterial[]; source: 'backend' | 'mock'; total: number; totalPages: number; queryMs: number | null; plan: string; signature: string; indexMode: 'on' | 'off' },
  void,
  { state: RootState; rejectValue: string }
>('materials/loadCatalog', async (_, { getState, rejectWithValue }) => {
  const { applied } = getState().filters
  const { currentPage, indexMode } = getState().materials
  const signature = JSON.stringify({ applied, currentPage })
  if (pagesMock) {
    const filtered = filteredMock(getState())
    return { items: filtered.slice((currentPage - 1) * 12, currentPage * 12), source: 'mock', total: filtered.length, totalPages: Math.ceil(filtered.length / 12), queryMs: null, plan: 'mock', signature, indexMode }
  }
  try {
    const response = await getInsulationMaterials({
      search: applied.search || undefined,
      insulationType: applied.insulationType || undefined,
      maxThicknessMm: applied.maxThicknessMm < 1000 ? applied.maxThicknessMm : undefined,
      maxPriceRubM2: applied.maxPriceRubM2 < 1570.15 ? applied.maxPriceRubM2 : undefined,
      view: 'rich',
      page: currentPage,
      limit: 12,
      indexMode,
    })
    return { items: response.items.map(fromCatalog), source: 'backend', total: response.total, totalPages: response.totalPages, queryMs: response.queryMs, plan: response.plan, signature, indexMode }
  } catch (error) {
    if (getState().auth.user) return rejectWithValue(errorMessage(error))
    const filtered = filteredMock(getState())
    return { items: filtered.slice((currentPage - 1) * 12, currentPage * 12), source: 'mock', total: filtered.length, totalPages: Math.ceil(filtered.length / 12), queryMs: null, plan: 'mock', signature, indexMode }
  }
})

export const loadFirstFeedMaterial = createAsyncThunk<InsulationMaterial, void, { state: RootState; rejectValue: string }>(
  'materials/loadFirstFeedMaterial',
  async (_, { getState, rejectWithValue }) => {
    if (pagesMock) return materialsMock[0]
    try {
      return fromFeed(await getFirstFeedMaterial({ view: 'rich' }))
    } catch (error) {
      if (getState().auth.user) return rejectWithValue(errorMessage(error))
      return materialsMock[0]
    }
  },
  { condition: (_, { getState }) => !getState().materials.feedInitializing && !getState().materials.feed },
)

export const loadNextFeedMaterial = createAsyncThunk<InsulationMaterial, void, { state: RootState; rejectValue: string }>(
  'materials/loadNextFeedMaterial',
  async (_, { getState, rejectWithValue }) => {
    const current = getState().materials.feed
    if (!current || current.source === 'mock') {
      const index = materialsMock.findIndex((item) => item.id === current?.id)
      return materialsMock[(index + 1) % materialsMock.length]
    }
    try {
      return fromFeed(await getNextFeedMaterial(current.id, { next: 'true', view: 'rich' }))
    } catch (error) {
      return rejectWithValue(errorMessage(error))
    }
  },
)

export const loadMyDraft = createAsyncThunk<MaterialDetails | null, void, { rejectValue: string }>(
  'materials/loadMyDraft', async (_, { rejectWithValue }) => {
    try { return (await getMyInsulationMaterialDraft()) || null }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export const startMaterialDraft = createAsyncThunk<MaterialDetails, StartDraft, { rejectValue: string }>(
  'materials/startMaterialDraft', async (form, { rejectWithValue }) => {
    try { return await startInsulationMaterialDraft(form) }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export const publishMaterialDraft = createAsyncThunk<MaterialDetails, { id: number; fields: FillDraft }, { rejectValue: string }>(
  'materials/publishMaterialDraft', async ({ id, fields }, { rejectWithValue }) => {
    try {
      await fillInsulationMaterialDraft(id, fields)
      return await publishInsulationMaterial(id)
    } catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export const removeMaterial = createAsyncThunk<number, number, { rejectValue: string }>(
  'materials/removeMaterial',
  async (id, { rejectWithValue }) => {
    try { await deleteInsulationMaterial(id); return id }
    catch (error) { return rejectWithValue(errorMessage(error)) }
  },
)

export const toggleFeedLike = createAsyncThunk<
  { id: number; liked: 0 | 1; likeCount: number },
  Pick<InsulationMaterial, 'id' | 'liked'>,
  { rejectValue: string }
>('materials/toggleFeedLike', async (current, { rejectWithValue }) => {
  const liked = current.liked ? 0 : 1
  try { return await setInsulationMaterialLike(current.id, { liked }) }
  catch (error) { return rejectWithValue(errorMessage(error)) }
})

interface MaterialsState {
  catalog: InsulationMaterial[]
  feed: InsulationMaterial | null
  draft: MaterialDetails | null
  source: 'backend' | 'mock' | null
  pending: number
  error: string | null
  currentPage: number
  total: number
  totalPages: number
  queryMs: number | null
  plan: string
  indexMode: 'on' | 'off'
  catalogRequestId: string | null
  catalogLoading: boolean
  comparisonKey: string | null
  comparison: { on: number | null; off: number | null }
  feedInitializing: boolean
}

const initialState: MaterialsState = { catalog: [], feed: null, draft: null, source: null, pending: 0, error: null, currentPage: 1, total: 0, totalPages: 0, queryMs: null, plan: '', indexMode: 'on', catalogRequestId: null, catalogLoading: false, comparisonKey: null, comparison: { on: null, off: null }, feedInitializing: false }

const materialsSlice = createSlice({
  name: 'materials',
  initialState,
  reducers: {
    setCurrentPage(state, action: PayloadAction<number>) {
      state.currentPage = Math.max(1, Math.min(action.payload, state.totalPages || 1))
    },
    resetCatalogPage(state) { state.currentPage = 1 },
    setIndexMode(state, action: PayloadAction<'on' | 'off'>) { state.indexMode = action.payload },
    resetFeed(state) { state.feed = null },
    clearPrivateMaterials(state) {
      state.draft = null
      state.feed = null
      state.catalog = []
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loadCatalog.pending, (state, action) => { state.catalogRequestId = action.meta.requestId; state.catalogLoading = true })
      .addCase(loadCatalog.fulfilled, (state, action) => {
        if (state.catalogRequestId !== action.meta.requestId) return
        state.catalogLoading = false
        state.catalog = action.payload.items
        state.source = action.payload.source
        state.total = action.payload.total
        state.totalPages = action.payload.totalPages
        state.queryMs = action.payload.queryMs
        state.plan = action.payload.plan
        if (state.comparisonKey !== action.payload.signature) {
          state.comparisonKey = action.payload.signature
          state.comparison = { on: null, off: null }
        }
        state.comparison[action.payload.indexMode] = action.payload.queryMs
      })
      .addCase(loadCatalog.rejected, (state, action) => {
        if (state.catalogRequestId === action.meta.requestId) state.catalogLoading = false
      })
      .addCase(loadFirstFeedMaterial.pending, (state) => { state.feedInitializing = true })
      .addCase(loadFirstFeedMaterial.fulfilled, (state, action) => { state.feed = action.payload; state.feedInitializing = false })
      .addCase(loadFirstFeedMaterial.rejected, (state) => { state.feedInitializing = false })
      .addCase(loadNextFeedMaterial.fulfilled, (state, action) => { state.feed = action.payload })
      .addCase(loadMyDraft.fulfilled, (state, action) => { state.draft = action.payload })
      .addCase(startMaterialDraft.fulfilled, (state, action) => { state.draft = action.payload })
      .addCase(publishMaterialDraft.fulfilled, (state) => { state.draft = null })
      .addCase(removeMaterial.fulfilled, (state, action) => {
        state.catalog = state.catalog.filter((item) => item.id !== action.payload)
      })
      .addCase(toggleFeedLike.fulfilled, (state, action) => {
        const item = state.catalog.find((entry) => entry.id === action.payload.id)
        if (item) Object.assign(item, action.payload)
        if (state.feed?.id === action.payload.id) {
          state.feed.liked = action.payload.liked
          state.feed.likeCount = action.payload.likeCount
        }
      })
      .addMatcher((action) => action.type.startsWith('materials/') && action.type.endsWith('/pending'), (state) => {
        state.pending += 1
        state.error = null
      })
      .addMatcher((action) => action.type.startsWith('materials/') && action.type.endsWith('/fulfilled'), (state) => {
        state.pending = Math.max(0, state.pending - 1)
      })
      .addMatcher((action) => action.type.startsWith('materials/') && action.type.endsWith('/rejected'), (state, action) => {
        state.pending = Math.max(0, state.pending - 1)
        const payload = (action as { payload?: unknown }).payload
        state.error = typeof payload === 'string' ? payload : 'Ошибка AJAX-запроса'
      })
  },
})

export const { clearPrivateMaterials, setCurrentPage, resetCatalogPage, setIndexMode, resetFeed } = materialsSlice.actions
export default materialsSlice.reducer
