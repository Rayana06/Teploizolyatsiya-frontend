import { invoke } from '@tauri-apps/api/core';

export const API_URL = 'https://172.20.10.3:8443/api/insulation-materials';

export interface Material {
  id: number;
  name: string;
  imageUrl: string | null;
  videoUrl?: string | null;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  insulationType: string | null;
  thicknessMm: number | null;
  priceRubM2: number | null;
  brand: string | null;
  application: string | null;
  likeCount?: number;
  publishedAt?: string | null;
  feedPosition?: number;
  feedSequence?: number;
  feedBatch?: number;
  feedBatchSize?: number;
}

async function get(path: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const body = await invoke<ArrayBuffer>('catalog_get', { path }).catch(error => {
    throw new Error(String(error));
  });
  signal.throwIfAborted();
  return new Response(body);
}

export interface Filters {
  search: string;
  thickness: string;
  insulationType: string;
  maxPriceRubM2: string;
  indexMode: 'on' | 'off';
}

export interface CatalogPage {
  items: Material[];
  total: number;
  totalPages: number;
  queryMs?: number;
  plan?: string;
}

export async function listMaterials(filters: Filters, page: number, limit: number, signal: AbortSignal, forPhoto = false): Promise<CatalogPage> {
  const params = new URLSearchParams({ view: 'rich', page: String(page), limit: String(limit) });
  if (forPhoto) params.set('hasEnglishDescription', 'true');
  else params.set('indexMode', filters.indexMode);
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.thickness) params.set('maxThicknessMm', filters.thickness);
  if (filters.insulationType) params.set('insulationType', filters.insulationType);
  if (filters.maxPriceRubM2) params.set('maxPriceRubM2', filters.maxPriceRubM2);
  return (await get(`?${params}`, signal)).json();
}

export async function getFeed(signal: AbortSignal, id?: number): Promise<Material> {
  const route = id === undefined ? '/feed?view=rich' : `/feed/${id}?next=true&view=rich`;
  return (await get(route, signal)).json();
}

export async function getMaterial(id: number, signal: AbortSignal): Promise<Material> {
  return (await get(`/${id}`, signal)).json();
}

export async function getImage(id: number, signal: AbortSignal) {
  return (await get(`/${id}/image`, signal)).blob();
}

export async function getVideo(id: number, signal: AbortSignal) {
  return (await get(`/${id}/video`, signal)).arrayBuffer();
}
