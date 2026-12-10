import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { API_URL, getImage, getMaterial, listMaterials, type Material } from './api';
import { searchImage } from './search';
import './style.css';

function Picture({ item }: { item: Material }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let url = '';
    if (item.imageUrl) {
      getImage(item.id, controller.signal).then(blob => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      }).catch(() => undefined);
    }
    return () => {
      controller.abort();
      URL.revokeObjectURL(url);
    };
  }, [item.id, item.imageUrl]);
  return <div className="picture">{src ? <img src={src} alt={item.name} /> : <span>Фото недоступно</span>}</div>;
}

function Summary({ item }: { item: Material }) {
  return <p className="spec">{[item.insulationType, item.thicknessMm && `${item.thicknessMm} мм`].filter(Boolean).join(' · ')}</p>;
}

function Price({ item }: { item: Material }) {
  return item.priceRubM2 === null ? null : <strong>{item.priceRubM2.toLocaleString('ru-RU')} ₽/м²</strong>;
}

function App() {
  const [id, setId] = useState<number>();
  const [search, setSearch] = useState('');
  const [thickness, setThickness] = useState('');
  const [filters, setFilters] = useState({ search: '', thickness: '' });
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [revision, setRevision] = useState(0);
  const [cards, setCards] = useState<{ item: Material; score?: number }[]>([]);
  const [detail, setDetail] = useState<Material>();
  const [status, setStatus] = useState('Загружаем каталог…');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    setStatus(id ? 'Загружаем карточку…' : 'Загружаем каталог…');
    setDetail(undefined);
    setCards([]);
    async function load() {
      if (id) {
        const item = await getMaterial(id, signal);
        if (!signal.aborted) setDetail(item);
      } else {
        const items = await listMaterials(filters.search, filters.thickness, signal);
        if (signal.aborted) return;
        if (file) {
          setStatus('Поиск по фото… Загружаем модель CLIP.');
          const ranked = await searchImage(file, items, signal);
          if (!signal.aborted) setCards(ranked);
        } else {
          setCards(items.map(item => ({ item })));
        }
      }
      if (!signal.aborted) setStatus('');
    }
    load().catch(reason => {
      if (signal.aborted) return;
      setStatus('');
      setError(reason instanceof Error ? reason.message : String(reason));
    });
    return () => controller.abort();
  }, [id, filters, file, revision]);

  function submit(event: FormEvent) {
    event.preventDefault();
    setFilters({ search, thickness });
  }

  return <>
    <header><span className="mark" aria-hidden="true">Т</span><strong>Теплощит</strong><span className="service">{new URL(API_URL).host}</span></header>
    <main>
      {id ? <div className="toolbar"><button onClick={() => setId(undefined)}>← Список услуг</button><button onClick={() => setRevision(revision + 1)}>Обновить</button></div> : <>
        <div className="heading"><h1>Список услуг</h1><button onClick={() => setRevision(revision + 1)}>Обновить</button></div>
        <form onSubmit={submit}>
          <label>Название<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Например, Технолайт" /></label>
          <label>Толщина до, мм<input type="number" min="1" max="1000" value={thickness} onChange={event => setThickness(event.target.value)} placeholder="Все" /></label>
          <button className="primary">Найти</button>
        </form>
        <div className="upload">
          <label>Поиск по фото<input type="file" accept="image/png,image/jpeg,image/webp" ref={picker} onChange={event => setFile(event.target.files?.[0])} /></label>
          {file && <button onClick={() => { if (picker.current) picker.current.value = ''; setFile(undefined); }}>Сбросить фото</button>}
        </div>
      </>}
      {status && <p role="status">{status}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!id && !status && !error && !cards.length && <p>{file ? 'Похожих материалов не найдено.' : 'Нет услуг по заданным фильтрам.'}</p>}
      {!id && <div className="grid">{cards.map(({ item, score }) => <article key={item.id}>
        <Picture item={item} />
        <div className="card">
          <h2>{item.name}</h2><Summary item={item} /><Price item={item} />
          {score !== undefined && <p className="spec">Сходство {score.toFixed(3)}</p>}
          <button onClick={() => setId(item.id)}>Подробнее →</button>
        </div>
      </article>)}</div>}
      {id && detail && <section className="detail">
        <Picture key={detail.imageUrl} item={detail} />
        <div><h1>{detail.name}</h1><Summary item={detail} /><Price item={detail} />
          <p>{detail.shortDescription}</p>
          <dl>{detail.brand && <><dt>Бренд</dt><dd>{detail.brand}</dd></>}
          {detail.application && <><dt>Применение</dt><dd>{detail.application}</dd></>}</dl>
        </div>
      </section>}
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
