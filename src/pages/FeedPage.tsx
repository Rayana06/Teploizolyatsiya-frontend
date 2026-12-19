import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { useCatalogMaterial } from '../store/useCatalogMaterial'
import { loadFirstFeedMaterial, loadNextFeedMaterial, toggleFeedLike } from '../store/materialsSlice'
import { formatPrice } from '../utils/formatters'
import { DEFAULT_IMAGE, getMaterialVideo } from '../utils/materialVideo'
import type { InsulationMaterial } from '../types/material'

function FeedMedia({ material }: { material: InsulationMaterial }) {
  const player = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const image = material.feedImageUrl ?? material.imageUrl ?? DEFAULT_IMAGE
  const clip = material.videoUrl && getMaterialVideo(material.videoUrl, material.name)

  useEffect(() => {
    const video = player.current
    if (!video) return
    video.muted = true
    void video.play().catch(error => {
      if (error.name === 'NotAllowedError') {
        setPaused(true)
      }
    })
    return () => video.pause()
  }, [])

  if (!clip || failed) {
    return <img className="feed-stage__image" src={image} alt={`Материал «${material.name}»`} />
  }

  function togglePlayback() {
    const video = player.current
    if (!video) return
    if (video.paused) void video.play().catch(() => setPaused(true))
    else video.pause()
  }

  return (
    <button
      type="button"
      className={`feed-player${clip.title ? ' feed-player--studio' : ''}`}
      aria-label={paused ? 'Воспроизвести видео' : 'Приостановить видео'}
      onClick={togglePlayback}
    >
      <video
        ref={player}
        src={clip.src}
        data-visible={visible}
        autoPlay muted loop playsInline
        onPlaying={() => setPaused(false)}
        onTimeUpdate={({ currentTarget }) => {
          if (!currentTarget.paused && currentTarget.currentTime > 0) setVisible(true)
        }}
        onPause={() => setPaused(true)}
        onError={() => setFailed(true)}
      />
      {paused && <i className="bi bi-play-fill" aria-hidden="true" />}
    </button>
  )
}

export function FeedPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const selectedId = params.get('material')
  const selected = useCatalogMaterial(selectedId === null ? null : Number(selectedId))
  const feed = useAppSelector((state) => state.materials.feed)
  const error = useAppSelector((state) => state.materials.error)
  const user = useAppSelector((state) => state.auth.user)
  const [like, setLike] = useState<ReturnType<typeof toggleFeedLike.fulfilled>['payload'] | null>(null)

  useEffect(() => { if (!feed) void dispatch(loadFirstFeedMaterial()) }, [dispatch, feed])
  const fromCatalog = selectedId !== null
  const material = fromCatalog ? selected.material : feed
  if (selected.loading) return <main className="feed-page" role="status">Загрузка материала…</main>
  if (fromCatalog && !material) {
    return <main className="not-found"><h1>Материал не найден</h1><Link to="/catalog">Вернуться в каталог</Link></main>
  }
  if (!material) return <main className="feed-page">{error && <div className="alert alert-danger m-4">{error}</div>}</main>
  const currentLike = like?.id === material.id ? like : material

  const next = async () => {
    // В Redis можно продвинуться только от текущей карточки сессии.
    if (!fromCatalog || feed?.id === material.id) {
      const result = await dispatch(loadNextFeedMaterial())
      if (loadNextFeedMaterial.rejected.match(result)) return
    }
    if (fromCatalog) navigate('/', { replace: true })
  }

  const toggleLike = async () => {
    const result = await dispatch(toggleFeedLike(currentLike))
    if (toggleFeedLike.fulfilled.match(result)) setLike(result.payload)
  }

  return (
    <main className="feed-page">
      <section className="feed-stage">
        <FeedMedia key={`${material.id}-${material.feedSequence}`} material={material} />
        <div className="feed-stage__shade" />
        <div className="feed-stage__copy">
          <span className="material-kind">{material.insulationType}</span>
          {material.feedPosition && <span className="feed-batch-number">№ {material.feedSequence} · Партия {material.feedBatch} · Карточка {material.feedPosition} из {material.feedBatchSize}</span>}
          <h1>{material.name}</h1>
          <details className="feed-description" key={`${material.id}-${selectedId}`} open={fromCatalog}>
            <summary>
              <span className="feed-description__brief"><i className="bi bi-caret-right-fill" /> {material.shortDescription}</span>
              <span className="feed-description__toggle">Подробнее</span>
              <span className="feed-description__collapse">Свернуть описание <i className="bi bi-chevron-up" /></span>
            </summary>
            <div className="feed-description__content">
              <p>{material.shortDescription}</p>
              {material.application && <p><strong>Назначение:</strong> {material.application}</p>}
              <p><strong>Тип утеплителя:</strong> {material.insulationType}</p>
              <p><strong>Толщина:</strong> {material.thicknessMm} мм</p>
            </div>
          </details>
          <div className="feed-stage__meta">{material.thicknessMm} мм · {material.priceRubM2 > 0 ? `${formatPrice(material.priceRubM2)} / м²` : 'цена не указана'} · {material.source === 'mock' ? 'mock' : 'web-service'}</div>
        </div>
        <aside className="feed-stage__tools">
          <button type="button" className="feed-like feed-tool-button" disabled={!user || material.source === 'mock'} onClick={() => void toggleLike()} title={user ? 'Лайк' : 'Войдите для лайка'}>
            <span className="feed-like__icon" aria-hidden="true">
              <svg width="23" height="23" viewBox="0 0 24 24" fill={currentLike.liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
                <path d="M12 21S2 15 2 8.5a5 5 0 0 1 10-1.5 5 5 0 0 1 10 1.5C22 15 12 21 12 21Z" />
              </svg>
            </span>
            <span>{currentLike.likeCount}</span>
          </button>
          <button type="button" className="feed-next" onClick={() => void next()} aria-label="Следующая услуга">
            <strong><i className="bi bi-arrow-right" /></strong><span>Следующая</span>
          </button>
        </aside>
      </section>
    </main>
  )
}
