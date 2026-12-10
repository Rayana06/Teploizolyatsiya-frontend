import { access, cp, mkdir } from 'node:fs/promises';
import { env } from '@huggingface/transformers';
import { encoders, MODEL } from '../src/clip.mjs';

env.cacheDir = '.cache/models';
const source = `${env.cacheDir}/${MODEL}`;
const files = [
  'config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
  'onnx/text_model_quantized.onnx', 'onnx/vision_model_quantized.onnx',
];
const cached = await Promise.allSettled(files.map(file => access(`${source}/${file}`)));
if (cached.some(result => result.status === 'rejected')) await encoders();
await mkdir(`public/models/${MODEL}/onnx`, { recursive: true });
await Promise.all(files.map(file => cp(`${source}/${file}`, `public/models/${MODEL}/${file}`)));

const runtime = 'node_modules/@huggingface/transformers/dist';
await mkdir('public/onnx', { recursive: true });
await Promise.all(['mjs', 'wasm'].map(extension => {
  const name = `ort-wasm-simd-threaded.jsep.${extension}`;
  return cp(`${runtime}/${name}`, `public/onnx/${name}`);
}));
