import { useState } from 'react'

const DEFAULT_IMAGE = `${import.meta.env.BASE_URL}default-media/default-insulation.jpg`
const DEFAULT_VIDEO = `${import.meta.env.BASE_URL}default-media/default-insulation.mp4`
const DEMO_VIDEO = /\/(?:technolight-(?:optima|extra)-50|technolight-optima-100-draft|rafinad-(?:therm|facade)-50|logicpir-(?:banya|skhm)-50)\.mp4$/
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
  const videoSource = !videoUrl || videoFailed ? DEFAULT_VIDEO : videoUrl
  const usesDefaultImage = imageSource === DEFAULT_IMAGE
  const usesDefaultVideo = videoSource === DEFAULT_VIDEO
  const cropDemoVideo = usesDefaultVideo || DEMO_VIDEO.test(videoSource)

  return (
    <div className={`material-media${compact ? ' material-media--compact' : ''}`}>
      <div className="media-frame">
        <img src={imageSource} alt={`Материал «${name}»`} onError={() => setImageFailed(true)} />
        {usesDefaultImage && <span className="fallback-label"><i className="bi bi-image" /> изображение по умолчанию</span>}
      </div>
      {showVideo && (
        <div className="media-frame media-frame--video">
          <video
            key={videoSource}
            src={videoSource}
            className={cropDemoVideo ? 'draft-video-preview--default' : undefined}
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
          {usesDefaultVideo && <span className="fallback-label"><i className="bi bi-camera-video" /> видео по умолчанию</span>}
        </div>
      )}
    </div>
  )
}
