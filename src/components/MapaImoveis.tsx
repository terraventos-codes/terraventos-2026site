import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './MapaImoveis.css';

/* Mapa público dos imóveis à venda, embutido na home logo abaixo de Oportunidades.
   A página do mapa é estática (public/mapa/); aqui ela entra num iframe em modo embutido.
   O mapa só responde ao toque depois de ativado, para não prender a rolagem da página. */
const COPY = {
  pt: { title: 'IMÓVEIS NO MAPA', activate: 'Toque para explorar o mapa', lock: 'Travar mapa para rolar a página', full: 'Abrir mapa completo' },
  en: { title: 'PROPERTIES ON THE MAP', activate: 'Tap to explore the map', lock: 'Lock map to scroll the page', full: 'Open full map' },
  es: { title: 'PROPIEDADES EN EL MAPA', activate: 'Toque para explorar el mapa', lock: 'Bloquear mapa para desplazar la página', full: 'Abrir mapa completo' },
};

export default function MapaImoveis() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('en') ? 'en' : i18n.language?.startsWith('es') ? 'es' : 'pt';
  const c = COPY[lang];
  const q = lang === 'pt' ? '' : `&lang=${lang}`;
  const [active, setActive] = useState(false);

  return (
    <section id="mapa-imoveis" className="mapa-imoveis-section">
      <h2 className="mapa-imoveis-title">{c.title}</h2>
      <div className={`mapa-imoveis-viewport ${active ? 'active' : ''}`}>
        {!active && (
          <button type="button" className="mapa-imoveis-overlay" onClick={() => setActive(true)}>
            <span>{c.activate}</span>
          </button>
        )}
        <iframe
          src={`/mapa/?embed=1${q}`}
          title={c.title}
          loading="lazy"
          style={{ pointerEvents: active ? 'auto' : 'none' }}
        ></iframe>
      </div>
      <div className="mapa-imoveis-actions">
        {active && (
          <button type="button" className="mapa-imoveis-lock" onClick={() => setActive(false)}>
            {c.lock}
          </button>
        )}
        <a className="mapa-imoveis-full" href={`/mapa/${lang === 'pt' ? '' : `?lang=${lang}`}`}>{c.full}</a>
      </div>
    </section>
  );
}
