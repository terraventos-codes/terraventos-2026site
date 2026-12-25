import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './Mapa.css';

export default function Mapa() {
  const { t, i18n } = useTranslation();
  // link para o mapa público dos imóveis (página estática em /mapa/, fora do roteador)
  const mapLang = i18n.language?.startsWith('en') ? 'en' : i18n.language?.startsWith('es') ? 'es' : 'pt';
  const mapHref = `/mapa/${mapLang === 'pt' ? '' : `?lang=${mapLang}`}`;
  const mapLabel = { pt: 'Ver imóveis à venda no mapa', en: 'See properties for sale on the map', es: 'Ver propiedades en venta en el mapa' }[mapLang];
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // State to manage map activity to prevent scroll hijacking
  const [isMapActive, setIsMapActive] = useState(false);

  // Google My Maps Embed URL derived from the user provided viewer link
  const embedUrl = "https://www.google.com/maps/d/embed?mid=1y7OKHOzgcZOWFNI0996lAhlUT250Uj8&ehbc=2E312F&z=11";

  return (
    <section 
      ref={sectionRef} 
      id="mapa" 
      className={`mapa-section ${isVisible ? 'is-visible' : ''}`}
    >
      {/* ── Custom Title Div (Above the Map) ── */}
      <div className="mapa-header">
        <h2 className="mapa-title">{t('mapa.title')}</h2>
      </div>

      {/* ── Interactive Map Viewport (Cropped to hide owner name) ── */}
      <div className={`mapa-viewport ${isMapActive ? 'active' : ''}`}>
        {!isMapActive && (
          <div className="mapa-overlay" onClick={() => setIsMapActive(true)}>
            <div className="mapa-overlay-content">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <span>{t('mapa.activateInstructions') || 'Clique para explorar o mapa'}</span>
            </div>
          </div>
        )}
        <iframe 
          src={embedUrl} 
          width="100%" 
          height="100%" 
          style={{ border: 0, pointerEvents: isMapActive ? 'auto' : 'none' }}
          allowFullScreen
          loading="lazy"
          title={t('mapa.title')}
        ></iframe>
      </div>
      
      <a className="mapa-venda-link" href={mapHref}>{mapLabel}</a>

      {isMapActive && (
        <button className="mapa-deactivate" onClick={() => setIsMapActive(false)}>
          {t('mapa.deactivate') || 'Travar mapa para scroll'}
        </button>
      )}
    </section>
  );
}
