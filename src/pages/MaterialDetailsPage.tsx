import { useCatalogMaterial } from '../store/useCatalogMaterial'
import { Container } from 'react-bootstrap'
import { Link, useParams } from 'react-router-dom'
import { MaterialFacts } from '../components/MaterialFacts'
import { MaterialMedia } from '../components/MaterialMedia'
import { formatDate } from '../utils/formatters'
import { useAppSelector } from '../store/hooks'

export function MaterialDetailsPage() {
  const { materialId } = useParams()
  const user = useAppSelector((state) => state.auth.user)
  const { material, loading } = useCatalogMaterial(Number(materialId))

  if (loading) return <main className="details-page"><Container className="content-shell page-section">Загрузка материала…</Container></main>

  if (!material) {
    return (
      <main className="not-found">
        <i className="bi bi-exclamation-circle" />
        <h1>Материал не найден</h1>
        <Link to="/catalog" className="btn btn-dark">Вернуться в каталог</Link>
      </main>
    )
  }

  return (
    <main className="details-page">
      <Container className="content-shell page-section">
        <div className="details-grid">
          <MaterialMedia imageUrl={material.imageUrl} videoUrl={material.videoUrl} name={material.name} showVideo />
          <article className="details-copy">
            <span className="eyebrow">{material.insulationType}</span>
            <h1>{material.name}</h1>
            <div className="brand-name">{material.brand}</div>
            <p className="details-lead">{material.shortDescription}</p>
            <MaterialFacts material={material} />
            <dl className="details-list">
              <div><dt>Назначение</dt><dd>{material.application}</dd></div>
              <div><dt>Источник</dt><dd>{material.source === 'mock' ? 'mock' : 'web-service'}</dd></div>
              {material.publishedAt && <div><dt>Опубликовано</dt><dd>{formatDate(material.publishedAt)}</dd></div>}
              <div><dt>Нравится</dt><dd><i className="bi bi-heart" /> {material.likeCount}</dd></div>
            </dl>
            {!user && <div className="guest-note"><i className="bi bi-info-circle" /> Лайки, добавление и удаление доступны после входа.</div>}
          </article>
        </div>
      </Container>
    </main>
  )
}
