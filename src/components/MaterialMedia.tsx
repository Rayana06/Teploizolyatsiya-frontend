import { useState } from 'react'
import { DEFAULT_IMAGE, DEFAULT_VIDEO, getMaterialVideo } from '../utils/materialVideo'

interface MaterialMediaProps {
  imageUrl: string | null
  videoUrl?: string | null
  name: string
  showVideo?: boolean
  compact?: boolean
}

export function MaterialMedia({ imageUrl, videoUrl, name, showVideo = false, compact = false }: MaterialMediaProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const imageSource = !imageUrl || imageFailed ? DEFAULT_IMAGE : imageUrl
  const usesDefaultVideo = !videoUrl || videoFailed
  const { src: videoSource, poster, title: installation } = usesDefaultVideo
    ? getMaterialVideo(DEFAULT_VIDEO, '')
    : getMaterialVideo(videoUrl, name)
  const usesDefaultImage = imageSource === DEFAULT_IMAGE

  return (
    <div className={`material-media${compact ? ' material-media--compact' : ''}`}>
      <div className="media-frame">
        <img src={imageSource} alt={`Материал «${name}»`} onError={() => setImageFailed(true)} />
        {usesDefaultImage && <span className="fallback-label"><i className="bi bi-image" /> изображение по умолчанию</span>}
      </div>
      {showVideo && (
        <div className={`media-frame media-frame--video${installation ? ' media-frame--installation' : ''}`}>
          <video
            key={videoSource}
            src={videoSource}
            poster={poster}
            aria-label={installation || name}
            data-playing={videoPlaying}
            controls
            preload="metadata"
            playsInline
            onPlaying={() => setVideoPlaying(true)}
            onPause={() => setVideoPlaying(false)}
            onWaiting={() => setVideoPlaying(false)}
            onEnded={() => setVideoPlaying(false)}
            onError={() => {
              setVideoPlaying(false)
              setVideoFailed(true)
            }}
          />
          {installation && !usesDefaultVideo && <span className="installation-caption">3D · {installation}</span>}
          {usesDefaultVideo && <span className="fallback-label"><i className="bi bi-camera-video" /> видео по умолчанию</span>}
        </div>
      )}
    </div>
  )
}
