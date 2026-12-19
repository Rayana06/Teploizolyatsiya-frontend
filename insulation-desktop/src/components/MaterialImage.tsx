import { useEffect, useState } from 'react';
import { getImage, type Material } from '../api';

export function MaterialImage({ item, className }: { item: Material; className?: string }) {
  const filename = item.imageUrl?.match(/\/products\/((?:technolight-(?:optima|extra)|rafinad-(?:facade|therm)|logicpir-(?:banya|skhm))-50\.jpg)(?:[?#]|$)/)?.[1];
  const bundled = filename ? `/catalog-video/${filename}` : '';
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (bundled) return;
    setSrc('');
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
      if (url) URL.revokeObjectURL(url);
    };
  }, [bundled, item.id, item.imageUrl]);
  return <img className={[className, bundled && 'material-product-image'].filter(Boolean).join(' ')} src={bundled || src || '/default-media/default-insulation.jpg'} alt={item.name} />;
}
