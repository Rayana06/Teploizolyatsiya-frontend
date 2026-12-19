import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { API_URL, getMaterial, listMaterials, type Filters, type Material } from './api';
import { BottomNav } from './components/BottomNav';
import { CatalogFilters } from './components/CatalogFilters';
import { CatalogPagination } from './components/CatalogPagination';
import { FeedPage } from './components/FeedPage';
import { DetailsMedia } from './components/DetailsMedia';
import { MaterialImage } from './components/MaterialImage';
import { formatDate, formatPrice } from './formatters';
import { searchImage } from './search';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './style.css';

const MAX_PRICE = 1570.15;
const MIN_PRICE = 229.63;
const initialFilters: Filters = { search: '', thickness: '', insulationType: '', maxPriceRubM2: '', indexMode: 'on' };
type Result = { item: Material; score?: number };

function MaterialFacts({ item, showApplication = false }: { item: Material; showApplication?: boolean }) {
  return <div className="material-facts">
    {item.thicknessMm != null && <span><i className="bi bi-layers" /> {item.thicknessMm} мм</span>}
    {item.priceRubM2 != null && <span><i className="bi bi-tag" /> {formatPrice(item.priceRubM2)} / м²</span>}
    {showApplication && item.application && <span><i className="bi bi-house" /> {item.application}</span>}
  </div>;
}

function Tile({ item, score }: Result) {
  return <div className="col-md-6 col-xl-4">
    <article className="card material-card material-card--tile">
      <div className="material-media material-media--compact">
        <div className="media-frame"><MaterialImage key={item.imageUrl} item={item} /></div>
      </div>
      <div className="card-body">
        <div className="card-kicker"><span className="badge">{item.insulationType}</span></div>
        <h2 className="card-title">{item.name}</h2>
        <div className="brand-name">{item.brand}</div>
        <MaterialFacts item={item} />
        {score !== undefined && <span className="brand-name">Сходство {score.toFixed(3)}</span>}
        <div className="card-actions">
          <Link to={`/?material=${item.id}`} className="btn btn-dark">Подробнее</Link>
          <span className="likes"><i className="bi bi-heart" /> {item.likeCount ?? 0}</span>
        </div>
      </div>
    </article>
  </div>;
}

interface CatalogState {
  draft: Filters;
  applied: Filters;
  page: number;
  file?: File;
}

function Catalog({ state, onChange }: { state: CatalogState; onChange: (state: CatalogState) => void }) {
  const { draft, applied, page, file } = state;
  const [cards, setCards] = useState<Result[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [measurements, setMeasurements] = useState<Partial<Record<Filters['indexMode'], number>>>({});
  const [plan, setPlan] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [revision, setRevision] = useState(0);
  const picker = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    setStatus(file ? 'Поиск по фото…' : 'Загружаем каталог…');
    setCards([]);
    async function load() {
      if (file) {
        const first = await listMaterials(applied, 1, 100, signal, true);
        const candidates = [...first.items];
        for (let next = 2; next <= first.totalPages; next++) {
          candidates.push(...(await listMaterials(applied, next, 100, signal, true)).items);
        }
        const ranked = await searchImage(file, candidates, signal);
        if (!signal.aborted) setCards(ranked);
      } else {
        const response = await listMaterials(applied, page, 12, signal);
        if (signal.aborted) return;
        if (page > 1 && page > response.totalPages) {
          onChange({ ...state, page: Math.max(1, response.totalPages) });
          return;
        }
        setTotal(response.total);
        setPages(response.totalPages);
        setMeasurements(previous => ({ ...previous, [applied.indexMode]: response.queryMs }));
        setPlan(response.plan ?? '');
        setCards(response.items.map(item => ({ item })));
      }
      if (!signal.aborted) setStatus('');
    }
    void load().catch(reason => {
      if (signal.aborted) return;
      setStatus('');
      setError(reason instanceof Error ? reason.message : String(reason));
    });
    return () => controller.abort();
  }, [applied, page, file, revision]);

  const setDraft = (values: Partial<Filters>) => onChange({ ...state, draft: { ...draft, ...values } });
  return <main className="catalog-page" ref={main}>
    <div className="container content-shell page-section">
      <div className="desktop-heading"><h1>Каталог материалов</h1><button className="btn btn-sm btn-outline-secondary" onClick={() => setRevision(n => n + 1)}>Обновить</button></div>
      <div className="catalog-controls">
      <CatalogFilters price={draft.maxPriceRubM2 ? Number(draft.maxPriceRubM2) : MAX_PRICE} minPrice={MIN_PRICE} maxPrice={MAX_PRICE}
        onPriceChange={value => setDraft({ maxPriceRubM2: String(value) })}
        insulationType={draft.insulationType} onTypeChange={value => setDraft({ insulationType: value })}
        onApply={() => onChange({ ...state, applied: { ...draft }, page: 1 })}>
        <div className="desktop-filter-fields mb-3">
          <label className="form-label">Название<input className="form-control" value={draft.search} onChange={event => setDraft({ search: event.target.value })} placeholder="Например, Технолайт" /></label>
          <label className="form-label">Толщина до, мм<input className="form-control" type="number" min="1" max="1000" value={draft.thickness} onChange={event => setDraft({ thickness: event.target.value })} placeholder="Все" /></label>
        </div>
      </CatalogFilters>
      {!file && <section className="index-demo-controls" aria-labelledby="index-title">
        <div className="catalog-control-heading">
          <strong id="index-title">Поиск по индексу</strong>
          <span className="index-demo-controls__metric" role="status">
            {status ? 'Выполняется запрос…' : draft.indexMode !== applied.indexMode
              ? 'Нажмите «Подобрать»' : plan && `План запроса · ${plan}`}
          </span>
        </div>
        <div className="index-modes" role="group" aria-labelledby="index-title">
          {(['on', 'off'] as const).map(mode => <button key={mode} type="button"
            className="index-mode-button"
            aria-pressed={draft.indexMode === mode} onClick={() => setDraft({ indexMode: mode })}>
            {mode === 'on' ? 'Включён' : 'Отключён'}
          </button>)}
        </div>
        <div className="index-demo-results" aria-live="polite">
          <span>С индексом <strong>{measurements.on == null ? '—' : `${measurements.on.toFixed(2)} мс`}</strong></span>
          <span>Без индекса <strong>{measurements.off == null ? '—' : `${measurements.off.toFixed(2)} мс`}</strong></span>
        </div>
      </section>}
      </div>
      <div className="filter-panel desktop-photo">
        <label className="form-label" htmlFor="photo">Поиск по фото</label>
        <div>
          <input id="photo" className="form-control" type="file" accept="image/png,image/jpeg,image/webp" ref={picker} onChange={event => onChange({ ...state, file: event.target.files?.[0], page: 1 })} />
          {file && <button className="btn btn-sm btn-outline-secondary" onClick={() => { if (picker.current) picker.current.value = ''; onChange({ ...state, file: undefined }); }}>Сбросить фото</button>}
        </div>
      </div>
      {status && <p role="status" className="catalog-meta">{status}</p>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {!status && !error && <>
        <div className="catalog-meta">{file ? `Найдено по фото: ${cards.length}` : `Найдено: ${total.toLocaleString('ru-RU')} · Страница ${page} из ${pages || 1} · На странице: ${cards.length}`}</div>
        {cards.length > 0 ? <div className="row g-4">{cards.map(card => <Tile key={card.item.id} {...card} />)}</div> :
          <div className="empty-state"><i className="bi bi-search" /><h3>Материалы не найдены</h3></div>}
        {!file && <CatalogPagination currentPage={page} totalPages={pages} onPageChange={newPage => {
          onChange({ ...state, page: newPage });
          main.current?.scrollTo({ top: 0 });
        }} />}
      </>}
    </div>
  </main>;
}

function Details() {
  const { id } = useParams();
  const [item, setItem] = useState<Material>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setItem(undefined);
    setError('');
    void getMaterial(Number(id), controller.signal).then(material => {
      if (!controller.signal.aborted) setItem(material);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(String(reason));
    });
    return () => controller.abort();
  }, [id]);

  return <main className="details-page"><div className="container content-shell page-section">
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {!item && !error && <p role="status">Загружаем карточку…</p>}
    {item && <div className="details-grid">
      <DetailsMedia key={item.id} item={item} />
      <article className="details-copy">
        <span className="eyebrow">{item.insulationType}</span>
        <h1>{item.name}</h1>
        <div className="brand-name">{item.brand}</div>
        <p className="details-lead">{item.shortDescription}</p>
        <MaterialFacts item={item} showApplication />
        <dl className="details-list">
          {item.application && <div><dt>Назначение</dt><dd>{item.application}</dd></div>}
          <div><dt>Источник</dt><dd>web-service</dd></div>
          {item.publishedAt && <div><dt>Опубликовано</dt><dd>{formatDate(item.publishedAt)}</dd></div>}
          <div><dt>Нравится</dt><dd><i className="bi bi-heart" /> {item.likeCount ?? 0}</dd></div>
        </dl>
        <div className="guest-note"><i className="bi bi-info-circle" /> Лайки, добавление и удаление доступны после входа.</div>
      </article>
    </div>}
  </div></main>;
}

function App() {
  const [feed, setFeed] = useState<Material>();
  const [catalog, setCatalog] = useState<CatalogState>({ draft: initialFilters, applied: initialFilters, page: 1 });
  return <div className="app-shell">
    <header className="brand-header navbar"><div className="container content-shell">
      <Link to="/" className="navbar-brand brand-lockup"><span className="brand-mark" aria-hidden="true">Т</span><strong>ТЕПЛОЩИТ</strong></Link>
      <span className="desktop-server">{new URL(API_URL).host}</span>
    </div></header>
    <Routes>
      <Route path="/" element={<FeedPage feed={feed} onFeed={setFeed} />} />
      <Route path="/catalog" element={<Catalog state={catalog} onChange={setCatalog} />} />
      <Route path="/materials/:id" element={<Details />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <BottomNav />
  </div>;
}

createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>);
