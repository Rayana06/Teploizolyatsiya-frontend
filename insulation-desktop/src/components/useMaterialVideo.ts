import { useEffect, useState } from 'react';
import { getVideo, type Material } from '../api';

const installationTitles: Record<string, string> = {
  'technolight-optima': 'Монтаж каменной ваты',
  'technolight-extra': 'Утепление скатной кровли',
  'rafinad-therm': 'Укладка пенополистирола на пол',
  'rafinad-facade': 'Утепление фасада',
  'logicpir-banya': 'Монтаж фольгированных PIR-плит',
  'logicpir-skhm': 'Укладка PIR-плит на кровлю',
};

export function getInstallation(item: Material) {
  let product = item.videoUrl?.match(/\/products\/([a-z-]+)-50\.mp4(?:[?#]|$)/)?.[1];
  if (product === 'technolight-optima' && /^Утепление (кровли|мансарды) — /i.test(item.name)) {
    product = 'technolight-extra';
  }
  if (product === 'rafinad-facade' && /^Утепление (пола|перекрытия) — /i.test(item.name)) {
    product = 'rafinad-therm';
  }
  if (!product || !Object.hasOwn(installationTitles, product)) return undefined;
  return {
    src: `/catalog-video/${product}-50.mp4`,
    poster: `/catalog-video/${product}-install.jpg`,
    title: installationTitles[product],
  };
}

export function useMaterialVideo(item: Material, asset?: string) {
  const { id, videoUrl } = item;
  const [video, setVideo] = useState({ src: '', failed: false });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let url = '';
    setVideo({ src: '', failed: false });

    async function load() {
      if (!asset && !videoUrl) return;
      const bytes = asset
        ? await fetch(asset, { signal }).then(response => {
            if (!response.ok) throw new Error('Видеофайл недоступен');
            return response.arrayBuffer();
          })
        : await getVideo(id, signal);
      if (signal.aborted) return;
      const type = !asset && /\.webm(?:[?#]|$)/i.test(videoUrl ?? '') ? 'video/webm' : 'video/mp4';
      url = URL.createObjectURL(new Blob([bytes], { type }));
      setVideo({ src: url, failed: false });
    }

    void load().catch(() => {
      if (!signal.aborted) setVideo({ src: '', failed: true });
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [asset, id, videoUrl]);
  return video;
}
