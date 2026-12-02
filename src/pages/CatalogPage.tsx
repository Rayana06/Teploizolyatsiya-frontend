import { useEffect, useState } from 'react'
import { Col, Container, Row } from 'react-bootstrap'
import { CatalogFilters } from '../components/CatalogFilters'
import { MaterialCard } from '../components/MaterialCard'
import { CatalogPagination } from '../components/CatalogPagination'
import { materialsMock } from '../data/materials'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { applyFilters, setDraftFilter } from '../store/filtersSlice'
import { loadCatalog, removeMaterial, resetCatalogPage, setCurrentPage, setIndexMode } from '../store/materialsSlice'

const MIN_PRICE = Math.min(...materialsMock.map((material) => material.priceRubM2))
const MAX_PRICE = Math.max(...materialsMock.map((material) => material.priceRubM2))

export function CatalogPage() {
  const dispatch = useAppDispatch()
  const filters = useAppSelector((state) => state.filters.draft)
  const { catalog, source, error, currentPage, total, totalPages, queryMs, plan, indexMode, comparison, catalogLoading } = useAppSelector((state) => state.materials)
  const applied = useAppSelector((state) => state.filters.applied)
  const user = useAppSelector((state) => state.auth.user)
  const [selectedIndexMode, setSelectedIndexMode] = useState<'on' | 'off'>(indexMode)

  useEffect(() => { void dispatch(loadCatalog()) }, [dispatch, applied, currentPage, indexMode])
  useEffect(() => {
    document.title = `Плитка (${catalog.length}) — Теплощит`
    return () => { document.title = 'Теплощит — теплоизоляционные материалы' }
  }, [catalog.length])

  const submitFilters = () => {
    dispatch(applyFilters())
    dispatch(resetCatalogPage())
    dispatch(setIndexMode(selectedIndexMode))
  }

  return (
    <main className="catalog-page">
      <Container className="content-shell page-section">
        <h1>Каталог материалов</h1>
        <CatalogFilters
          price={filters.maxPriceRubM2}
          minPrice={MIN_PRICE}
          maxPrice={MAX_PRICE}
          onPriceChange={(value) => dispatch(setDraftFilter({ key: 'maxPriceRubM2', value }))}
          onApply={submitFilters}
          insulationType={filters.insulationType}
          onTypeChange={(value) => dispatch(setDraftFilter({ key: 'insulationType', value }))}
        />
        {source === 'backend' && <div className="index-demo-controls" role="group" aria-label="Использование индекса">
          <strong className="index-demo-controls__title">Поиск по индексу</strong>
          <button type="button" className={`index-mode-button${selectedIndexMode === 'on' ? ' is-active' : ''}`} aria-pressed={selectedIndexMode === 'on'} onClick={() => setSelectedIndexMode('on')}>Включён</button>
          <button type="button" className={`index-mode-button${selectedIndexMode === 'off' ? ' is-active' : ''}`} aria-pressed={selectedIndexMode === 'off'} onClick={() => setSelectedIndexMode('off')}>Отключён</button>
          <span className="index-demo-controls__hint">Выберите режим и нажмите «Подобрать». Карточки останутся теми же — сравните время поиска.</span>
          <div className="index-demo-results" aria-live="polite">
            <span>С индексом <strong>{comparison.on === null ? '—' : `${comparison.on.toFixed(2)} мс`}</strong></span>
            <span>Без индекса <strong>{comparison.off === null ? '—' : `${comparison.off.toFixed(2)} мс`}</strong></span>
          </div>
          <span className="index-demo-controls__metric">{catalogLoading ? 'Выполняется запрос…' : `Последний запрос: индекс ${indexMode === 'on' ? 'включён' : 'отключён'} · ${queryMs === null ? '—' : `${queryMs.toFixed(2)} мс`} · ${plan || '—'}`}</span>
        </div>}
        <div className="catalog-meta">
          <span>Найдено: {total.toLocaleString('ru-RU')} · Страница {currentPage} из {totalPages || 1} · На странице: {catalog.length}</span>
          <small>{source === 'mock' ? (import.meta.env.VITE_DEPLOY_TARGET === 'pages' ? 'mock · офлайн' : 'mock · backend недоступен') : 'web-service · AJAX'}</small>
        </div>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        {catalog.length > 0 ? (
          <Row className="g-4">
            {catalog.map((material) => (
              <Col md={6} xl={4} key={material.id}>
                <MaterialCard material={material} variant="tile" canDelete={Boolean(user && material.isCreator)} onDelete={() => void dispatch(removeMaterial(material.id))} />
              </Col>
            ))}
          </Row>
        ) : (
          <div className="empty-state"><i className="bi bi-search" /><h3>Материалы не найдены</h3><p>Измените фильтры.</p></div>
        )}
        <CatalogPagination currentPage={currentPage} totalPages={totalPages} onPageChange={(page) => { dispatch(setCurrentPage(page)); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
      </Container>
    </main>
  )
}
