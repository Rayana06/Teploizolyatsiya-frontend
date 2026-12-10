import {
  AutoProcessor, AutoTokenizer, CLIPTextModelWithProjection,
  CLIPVisionModelWithProjection, env, RawImage,
} from '@huggingface/transformers';

const inWebView = typeof window !== 'undefined';
env.allowLocalModels = inWebView;
env.allowRemoteModels = !inWebView;
if (inWebView) {
  env.localModelPath = '/models/';
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = new URL('/onnx/', window.location.href).href;
}

export const MODEL = 'Xenova/clip-vit-base-patch32';
const options = { dtype: 'q8' };
let loading;

export async function encoders() {
  loading ??= Promise.all([
    AutoTokenizer.from_pretrained(MODEL),
    AutoProcessor.from_pretrained(MODEL),
    CLIPTextModelWithProjection.from_pretrained(MODEL, options),
    CLIPVisionModelWithProjection.from_pretrained(MODEL, options),
  ]).then(([tokenizer, processor, textModel, visionModel]) => ({
    async text(description) {
      const { text_embeds } = await textModel(tokenizer(description, { truncation: true }));
      return normalize(text_embeds.data);
    },
    async image(source) {
      const { image_embeds } = await visionModel(await processor(await RawImage.read(source)));
      return normalize(image_embeds.data);
    },
  })).catch(error => {
    loading = undefined;
    throw error;
  });
  return loading;
}

function normalize(vector) {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return Array.from(vector, value => value / length);
}

export function cosine(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}
