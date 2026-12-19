import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { env } from '@huggingface/transformers';
import { cosine, encoders } from '../src/clip.mjs';

const base = process.argv[2] ?? 'https://172.20.10.3:8443/api/insulation-materials';
env.cacheDir = '.cache/models';

async function request(path) {
  const response = await fetch(base + path);
  if (!response.ok) throw new Error(`${response.status} ${response.url}`);
  return response;
}

const { items } = await (await request('?view=rich&limit=100&hasEnglishDescription=true')).json();
const cards = items.filter(item => item.shortDescriptionEn).sort((a, b) => a.id - b.id);
const model = await encoders();
const texts = await Promise.all(cards.map(card => model.text(card.shortDescriptionEn)));
const queries = await Promise.all(cards.map(async ({ id }) =>
  [String(id), id, await (await request(`/${id}/image`)).blob()]));
queries.push(['Логотип', null, new Blob([await readFile(new URL('../src-tauri/icons/icon.png', import.meta.url))])]);
const results = [];
await mkdir('.cache/queries', { recursive: true });

for (const [label, expected, image] of queries) {
  if (image instanceof Blob) await writeFile(`.cache/queries/${label}.jpg`, Buffer.from(await image.arrayBuffer()));
  const embedding = await model.image(image);
  const scores = cards.map(({ id }, index) => ({ id, score: cosine(embedding, texts[index]) }))
    .sort((a, b) => b.score - a.score);
  results.push({ label, expected, scores });
  console.log(label, scores.map(({ id, score }) => `${id}=${score.toFixed(3)}`).join(' '));
}

const trials = [];
for (const threshold of [0.15, 0.18, 0.20, 0.21, 0.22, 0.23, 0.24, 0.25, 0.26, 0.27, 0.28, 0.30]) {
  for (const topK of [1, 2, 3]) {
    const matches = results.map(({ expected, scores }) =>
      ({ expected, shown: scores.filter(({ score }) => score >= threshold).slice(0, topK) }));
    trials.push({
      threshold, topK,
      found: matches.filter(({ expected, shown }) => shown.some(({ id }) => id === expected)).length,
      exactFirst: matches.filter(({ expected, shown }) => shown[0]?.id === expected).length,
      negativeHits: matches.filter(({ expected, shown }) => expected === null && shown.length).length,
      extra: matches.reduce((sum, { expected, shown }) => sum + shown.filter(({ id }) => id !== expected).length, 0),
    });
  }
}
console.table(trials);
await writeFile('.cache/calibration.json', JSON.stringify({ results, trials }, null, 2));
