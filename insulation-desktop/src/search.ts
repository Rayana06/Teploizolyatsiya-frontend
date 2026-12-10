import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Material } from './api';
import { cosine, encoders } from './clip.mjs';

export const THRESHOLD = 0.24;
export const TOP_K = 2;

type CachedEmbedding = { description: string; vector: number[] };
const embeddings = createSlice({
  name: 'embeddings',
  initialState: {} as Record<number, CachedEmbedding>,
  reducers: {
    remember(state, action: PayloadAction<CachedEmbedding & { id: number }>) {
      const { id, description, vector } = action.payload;
      state[id] = { description, vector };
    },
  },
});

export const store = configureStore({ reducer: { embeddings: embeddings.reducer } });

export async function searchImage(file: File, items: Material[], signal: AbortSignal) {
  const searchable = items.filter(item => item.shortDescriptionEn);
  if (!searchable.length) return [];
  const model = await encoders();
  signal.throwIfAborted();
  const image = await model.image(file);
  const matches = [];
  for (const item of searchable) {
    signal.throwIfAborted();
    const description = item.shortDescriptionEn!;
    const cached = store.getState().embeddings[item.id];
    const vector = cached?.description === description ? cached.vector : await model.text(description);
    if (vector !== cached?.vector) store.dispatch(embeddings.actions.remember({ id: item.id, description, vector }));
    const score = cosine(image, vector);
    if (score >= THRESHOLD) matches.push({ item, score });
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, TOP_K);
}
