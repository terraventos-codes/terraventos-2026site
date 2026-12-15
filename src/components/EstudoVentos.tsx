import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './EstudoVentos.css';
import { useTranslation } from 'react-i18next';

// Pesquisa de Mercado - Lotes na Rota do Vento (dez/2026), PDF em português
const PESQUISA_URL = 'https://drive.google.com/uc?export=download&id=1bIg9k6I9AYLt5n29R7GgPahEV-w9DRkR';

const VIDEO_ID = '1177444750';

export default function EstudoVentos() {
  const { t } = useTranslation();
  const videoInfo = t('estudo.videoInfo', { returnObjects: true }) as string[];
  const stats = t('estudo.stats', { returnObjects: true }) as Record<string, string>;
  const [modalOpen, setModalOpen] = useState(false);
  const previewRef = useRef<HTMLIFrameElement>(null);

  // Seek preview back to 0 every 15 seconds to avoid iframe refresh blink
  useEffect(() => {
    const interval = setInterval(() => {
      if (previewRef.current && previewRef.current.contentWindow) {
        // Vimeo player.js API via postMessage
        previewRef.current.contentWindow.postMessage(JSON.stringify({
          method: 'setCurrentTime',
          value: 0
        }), '*');
        
        // Also ensure it keeps playing
        previewRef.current.contentWindow.postMessage(JSON.stringify({
          method: 'play'
        }), '*');
      }
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = modalOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [modalOpen]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModalOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const modal = modalOpen ? createPortal(
    <div
      className="estudo-modal-backdrop"
      onClick={() => setModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Vídeo em tela cheia"
    >
      <div className="estudo-modal-inner" onClick={(e) => e.stopPropagation()}>
        <button
          className="estudo-modal-close"
          onClick={() => setModalOpen(false)}
          aria-label="Fechar"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="estudo-modal-video">
          <iframe
            src={`https://player.vimeo.com/video/${VIDEO_ID}?autoplay=1&title=0&byline=0&portrait=0`}
            title="Terra Ventos"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <>
      <section id="estudo" data-reveal-managed="false" className="estudo-section">
        <div className="estudo-container">

          {/* ── Left: Video preview ── */}
          <div className="estudo-media">
            <div className="estudo-video-wrapper">
              {/* Silent looping background preview - uses postMessage to loop every 15s smoothly */}
              <iframe
                ref={previewRef}
                className="estudo-video-preview"
                src={`https://player.vimeo.com/video/${VIDEO_ID}?background=1&autoplay=1&loop=1&autopause=0&quality=720p&api=1`}
                title="Preview — Terra Ventos"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />

              {/* Dark overlay so play button stands out */}
              <div className="estudo-preview-overlay" />

              {/* Play button */}
              <button
                className="estudo-play-btn"
                type="button"
                aria-label={videoInfo[2] ?? 'Assistir vídeo'}
                onClick={() => setModalOpen(true)}
              >
                <div className="estudo-play-icon-container">
                  <svg viewBox="0 0 80 80" fill="none" className="estudo-play-icon">
                    <circle cx="40" cy="40" r="39" stroke="white" strokeWidth="2" fill="rgba(0,0,0,0.35)" />
                    <polygon points="32,24 60,40 32,56" fill="white" />
                  </svg>
                </div>
                <span className="estudo-play-label">{t('estudo.watchFull')}</span>
              </button>

              <div className="estudo-video-info">
                <img
                  className="estudo-video-retrato"
                  src="/bernardo-retrato.webp"
                  alt="Bernardo Carvalho Wertheim"
                  width={480}
                  height={480}
                  loading="lazy"
                />
                <div>
                  <h4>Bernardo Carvalho Wertheim</h4>
                  <p>{videoInfo[0]}</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: Content ── */}
          <div className="estudo-content">
            <h2 className="estudo-title reveal-title" dangerouslySetInnerHTML={{ __html: t('estudo.title') }} />
            <p className="estudo-desc" dangerouslySetInnerHTML={{ __html: t('estudo.desc') }} />

            <div className="estudo-stats">
              <div className="estudo-stat">
                <span className="stat-value">11</span>
                <span className="stat-label">{stats['1']}</span>
              </div>
              <div className="estudo-stat">
                <span className="stat-value">R$ 650–1.000</span>
                <span className="stat-label">{stats['2']}</span>
              </div>
              <div className="estudo-stat">
                <span className="stat-value">4–12x</span>
                <span className="stat-label">{stats['3']}</span>
              </div>
              <div className="estudo-stat">
                <span className="stat-value">26%</span>
                <span className="stat-label">{stats['4']}</span>
              </div>
            </div>

            <a
              className="estudo-btn"
              href={PESQUISA_URL}
              target="_blank"
              rel="noreferrer"
            >
              {t('estudo.cta')}
            </a>
          </div>
        </div>
      </section>

      {/* Modal rendered directly inside document.body via portal */}
      {modal}

    </>
  );
}
