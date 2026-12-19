import { useEffect, useRef, useState } from 'react';
import { getFeed, getMaterial, type Material } from '../api';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getInstallation, useMaterialVideo } from './useMaterialVideo';
import { MaterialImage } from './MaterialImage';

function FeedMedia({ material }: { material: Material }) {
  const installation = getInstallation(material);
  const video = useMaterialVideo(material, installation?.src);
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const current = player.current;
    if (!current) return;
    current.muted = true;
    void current.play().catch(error => {
      if (error.name === 'NotAllowedError') {
        setPaused(true);
      }
    });
  }, [video.src]);

  if (failed || video.failed || !material.videoUrl) {
    return <MaterialImage item={material} className="feed-stage__image" />;
  }

  if (!video.src) return <div className={`feed-player${installation ? ' feed-player--studio' : ''}`} />;

  return <button type="button" className={`feed-player${installation ? ' feed-player--studio' : ''}`}
    aria-label={paused ? 'Воспроизвести видео' : 'Приостановить видео'}
    onClick={() => {
      const current = player.current;
      if (!current) return;
      if (current.paused) void current.play().catch(() => setPaused(true));
      else current.pause();
    }}>
    <video ref={player} src={video.src} data-visible={visible} muted loop playsInline
      onPlaying={() => setPaused(false)}
      onTimeUpdate={({ currentTarget }) => {
        if (!currentTarget.paused && currentTarget.currentTime > 0 &&
          currentTarget.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
          setVisible(true);
        }
      }}
      onPause={() => { if (visible) setPaused(true); }} onError={() => setFailed(true)} />
    {paused && <i className="bi bi-play-fill" aria-hidden="true" />}
  </button>;
}

export function FeedPage({ feed, onFeed }: { feed?: Material; onFeed: (item: Material) => void }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const selectedId = params.get('material');
  const [selected, setSelected] = useState<Material>();
  const material = selectedId === null ? feed : selected?.id === Number(selectedId) ? selected : undefined;
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!material);
  const request = useRef<AbortController | null>(null);

  async function load(next = false) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    try {
      if (!next && selectedId !== null) {
        const id = Number(selectedId);
        if (!Number.isSafeInteger(id) || id < 1) throw new Error('Материал не найден');
        const item = await getMaterial(id, controller.signal);
        if (!controller.signal.aborted) setSelected(item);
      } else {
        const item = await getFeed(controller.signal, next ? feed?.id : undefined);
        if (!controller.signal.aborted) onFeed(item);
      }
      return !controller.signal.aborted;
    } catch (reason) {
      if (!controller.signal.aborted) setError(String(reason));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    if (selectedId !== null || !feed) void load();
    else {
      setError('');
      setLoading(false);
    }
    return () => request.current?.abort();
  }, [selectedId]);

  async function next() {
    if (selectedId !== null && feed && feed.id !== material?.id) {
      navigate('/', { replace: true });
    } else if (await load(true) && selectedId !== null) {
      navigate('/', { replace: true });
    }
  }

  return <main className="feed-page">
    <section className="feed-stage">
      {material && <>
        <FeedMedia key={`${material.id}-${material.feedSequence}-${material.videoUrl}`} material={material} />
        <div className="feed-stage__shade" />
      </>}
      <div className="feed-stage__copy">
        {error && <div role="alert" className="alert alert-danger">
          {error} <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => void load()}>Обновить</button>
        </div>}
        {loading && !material && <p role="status">Загружаем ленту…</p>}
        {material && <>
          <span className="material-kind">{material.insulationType}</span>
          {material.feedPosition && <span className="feed-batch-number">№ {material.feedSequence} · Партия {material.feedBatch} · Карточка {material.feedPosition} из {material.feedBatchSize}</span>}
          <h1>{material.name}</h1>
          <details className="feed-description" key={`${material.id}-${selectedId}`} open={selectedId !== null}>
            <summary>
              <span className="feed-description__brief"><i className="bi bi-caret-right-fill" /> {material.shortDescription}</span>
              <span className="feed-description__toggle">Подробнее</span>
              <span className="feed-description__collapse">Свернуть описание <i className="bi bi-chevron-up" /></span>
            </summary>
            <div className="feed-description__content">
              <p>{material.shortDescription}</p>
              {material.application && <p><strong>Назначение</strong> {material.application}</p>}
              <p><strong>Тип утеплителя</strong> {material.insulationType}</p>
              <p><strong>Толщина</strong> {material.thicknessMm} мм</p>
            </div>
          </details>
          <div className="feed-stage__meta">{material.thicknessMm} мм · {material.priceRubM2 == null ? 'цена не указана' : `${material.priceRubM2.toLocaleString('ru-RU')} ₽/м²`}</div>
        </>}
      </div>
      {material && <aside className="feed-stage__tools">
        <button type="button" className="feed-like feed-tool-button" disabled title="Войдите для лайка"><i className="bi bi-heart" /><span>{material.likeCount ?? 0}</span></button>
        <button type="button" className="feed-next" disabled={loading} onClick={() => void next()} aria-label="Следующая услуга">
          <strong><i className="bi bi-arrow-right" /></strong><span>Следующая</span>
        </button>
      </aside>}
    </section>
  </main>;
}
