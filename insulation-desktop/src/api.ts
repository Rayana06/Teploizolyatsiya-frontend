import { fetch } from '@tauri-apps/plugin-http';

export const API_URL = 'http://172.20.10.3:3001/api/insulation-materials';

export interface Material {
  id: number;
  name: string;
  imageUrl: string | null;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  insulationType: string | null;
  thicknessMm: number | null;
  priceRubM2: number | null;
  brand: string | null;
  application: string | null;
}

async function get(path: string, signal: AbortSignal) {
  const response = await fetch(API_URL + path, { signal, connectTimeout: 8000, maxRedirections: 0 });
  if (!response.ok) throw new Error(`Сервер ответил с кодом ${response.status}`);
  return response;
}

export async function listMaterials(search: string, thickness: string, signal: AbortSignal) {
  const params = new URLSearchParams({ view: 'rich', limit: '100' });
  if (search.trim()) params.set('search', search.trim());
  if (thickness) params.set('maxThicknessMm', thickness);
  const items: Material[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    params.set('page', String(page));
    const data: { items: Material[]; totalPages: number } = await (await get(`?${params}`, signal)).json();
    items.push(...data.items);
    totalPages = data.totalPages;
  }
  return items;
}

export async function getMaterial(id: number, signal: AbortSignal): Promise<Material> {
  return (await get(`/${id}`, signal)).json();
}

export async function getImage(id: number, signal: AbortSignal) {
  return (await get(`/${id}/image`, signal)).blob();
}
