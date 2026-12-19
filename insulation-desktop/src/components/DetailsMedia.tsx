import { useEffect, useState } from 'react';
import type { Material } from '../api';
import { DetailsVideo } from './DetailsVideo';
import { MaterialImage } from './MaterialImage';
import { getInstallation, useMaterialVideo } from './useMaterialVideo';

export function DetailsMedia({ item }: { item: Material }) {
  const [failed, setFailed] = useState(false);
  const usesFallback = failed || !item.videoUrl;
  const installation = usesFallback ? undefined : getInstallation(item);

  return <div className="material-media details-media">
    <div className="media-frame"><MaterialImage item={item} /></div>
    <div className={`media-frame media-frame--video${installation ? ' media-frame--installation' : ''}`}>
      <DetailsClip key={String(usesFallback)} item={item} installation={installation} fallback={usesFallback} onFallback={() => setFailed(true)} />
    </div>
  </div>;
}

function DetailsClip({ item, installation, fallback, onFallback }: {
  item: Material;
  installation: ReturnType<typeof getInstallation>;
  fallback: boolean;
  onFallback: () => void;
}) {
  const video = useMaterialVideo(item, fallback ? '/default-media/default-insulation.mp4' : installation?.src);
  const [failed, setFailed] = useState(false);
  if (!fallback && video.failed) return <VideoFallback onFallback={onFallback} />;
  if (video.failed || failed) return <span className="fallback-label" role="status">Видео недоступно</span>;
  if (!video.src) return <span className="fallback-label" role="status">Загружаем видео…</span>;
  return <>
    <DetailsVideo key={video.src} src={video.src}
      poster={installation?.poster ?? (fallback ? '/catalog-video/technolight-optima-50.jpg' : undefined)}
      title={installation?.title}
      onError={fallback ? () => setFailed(true) : onFallback} />
    {fallback && <span className="fallback-label"><i className="bi bi-camera-video" /> Видео по умолчанию</span>}
  </>;
}

function VideoFallback({ onFallback }: { onFallback: () => void }) {
  useEffect(onFallback, [onFallback]);
  return null;
}
