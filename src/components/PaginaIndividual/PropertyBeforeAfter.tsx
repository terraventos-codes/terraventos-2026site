import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { antesDepois } from '../../data/antesDepois';
import './PropertyBeforeAfter.css';

const TEXTOS = {
  pt: { antes: 'Hoje', depois: 'Simulação', controle: 'Comparar o terreno hoje com a simulação' },
  en: { antes: 'Today', depois: 'Simulation', controle: 'Compare the land today with the simulation' },
  es: { antes: 'Hoy', depois: 'Simulación', controle: 'Comparar el terreno hoy con la simulación' },
};

export default function PropertyBeforeAfter({ slug }: { slug: string }) {
  const { i18n } = useTranslation();
  const [pos, setPos] = useState(50);
  const dados = antesDepois[slug];
  if (!dados) return null;

  const code = i18n.language?.slice(0, 2);
  const lang = code === 'en' || code === 'es' ? code : 'pt';
  const txt = TEXTOS[lang];

  return (
    <section className="pi-ba">
      <h3 className="pi-section-subtitle">{dados.titulo[lang]}</h3>
      <div className="pi-ba-frame">
        <img src={dados.depois} alt={txt.depois} width={1080} height={1350} loading="lazy" draggable={false} />
        <img
          src={dados.antes}
          alt={txt.antes}
          width={1080}
          height={1350}
          loading="lazy"
          draggable={false}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        />
        <span className="pi-ba-tag pi-ba-tag--antes" style={{ opacity: pos < 22 ? 0 : 1 }}>{txt.antes}</span>
        <span className="pi-ba-tag pi-ba-tag--depois" style={{ opacity: pos > 72 ? 0 : 1 }}>{txt.depois}</span>
        <span className="pi-ba-linha" style={{ left: `${pos}%` }} aria-hidden="true">
          <span className="pi-ba-alca">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={txt.controle}
          aria-valuetext={`${txt.antes}: ${Math.round(pos)}%`}
        />
      </div>
      <p className="pi-ba-nota">{dados.texto[lang]}</p>
    </section>
  );
}
