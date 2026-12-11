import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useTransitionNavigate } from '../router/useTransitionNavigate';
import { REGIOES_COM_IMOVEIS, TIPOS_COM_IMOVEIS } from '../utils/propertyFacets';
import './BuscaImoveisHome.css';

/** Busca de imóveis logo abaixo do banner da home: leva para /propriedades já filtrado. */
export default function BuscaImoveisHome() {
  const { t } = useTranslation();
  const transitionNavigate = useTransitionNavigate();
  const [q, setQ] = useState('');
  const [regiao, setRegiao] = useState('');
  const [tipo, setTipo] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (regiao) params.set('regiao', regiao);
    if (tipo) params.set('tipo', tipo);
    const query = params.toString();
    transitionNavigate(`/propriedades${query ? `?${query}` : ''}`);
  };

  return (
    <section className="busca-home" aria-label={t('menuImoveis.titulo')}>
      <form className="busca-home-form" onSubmit={handleSubmit}>
        <label className="busca-home-field busca-home-field--texto">
          <span>{t('buscaHome.oQue')}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('buscaHome.placeholder')}
          />
        </label>
        <label className="busca-home-field">
          <span>{t('menuImoveis.porRegiao')}</span>
          <select value={regiao} onChange={(e) => setRegiao(e.target.value)}>
            <option value="">{t('menuImoveis.todasRegioes')}</option>
            {REGIOES_COM_IMOVEIS.map((r) => (
              <option key={r} value={r}>{t(`menuImoveis.regioes.${r}`)}</option>
            ))}
          </select>
        </label>
        <label className="busca-home-field">
          <span>{t('menuImoveis.porTipo')}</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">{t('menuImoveis.todosTipos')}</option>
            {TIPOS_COM_IMOVEIS.filter((tp) => tp !== 'temporada').map((tp) => (
              <option key={tp} value={tp}>{t(`menuImoveis.tipos.${tp}`)}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="busca-home-botao">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          {t('buscaHome.buscar')}
        </button>
      </form>
    </section>
  );
}
