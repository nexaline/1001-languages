// Runs the NLLB-200 translation model on the phone, away from the screen's thread.
import { env, pipeline } from '@huggingface/transformers';

let translator;
self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (type === 'init') {
      // The files are on the phone, reached through a local web address, so they are
      // served as the "remote" host (the library skips its local check for web addresses).
      env.allowLocalModels = false;
      env.allowRemoteModels = true;
      env.remoteHost = data.base;
      env.remotePathTemplate = '{model}/';
      env.useBrowserCache = false;
      env.backends.onnx.wasm.wasmPaths = data.ort;
      env.backends.onnx.wasm.numThreads = 1;
      translator = await pipeline('translation', 'nllb', { dtype: 'q8', device: 'wasm' });
      self.postMessage({ id, ok: true });
    } else if (type === 'translate') {
      // One sentence at a time: batching makes this model ramble on after the real translation.
      const result = [];
      for (const text of data.texts) {
        const [o] = await translator(text, { src_lang: data.src, tgt_lang: data.tgt, max_new_tokens: Math.min(400, Math.ceil(text.length / 2) + 40) });
        let t = o.translation_text;
        if (data.tgt === 'pes_Arab') t = t.replace(/ي/g, 'ی').replace(/ك/g, 'ک');
        result.push(t);
      }
      self.postMessage({ id, ok: true, result });
    }
  } catch (e) {
    self.postMessage({ id, ok: false, error: String(e?.message || e) });
  }
};
