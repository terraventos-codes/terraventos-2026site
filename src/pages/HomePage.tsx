import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Oportunidades from '../components/Oportunidades';
import ProjetosDestaque from '../components/ProjetosDestaque';
import VillaCondudu from '../components/VillaCondudu';
import Cidades from '../components/Cidades';
import EstudoVentos from '../components/EstudoVentos';
import Mapa from '../components/Mapa';
import MapaImoveis from '../components/MapaImoveis';
import Assessoria from '../components/Assessoria';
import Depoimentos from '../components/Depoimentos';
import FormularioLuxo from '../components/FormularioLuxo';
import Fundador from '../components/Fundador';
import BlogSection from '../components/BlogSection';
import BuscaImoveisHome from '../components/BuscaImoveisHome';
import heroImages from '../data/heroImages.json';
import { oportunidadesData, type OportunidadeDetalhe } from '../data/oportunidadesData';
import { getOportunidadesData } from '../data/oportunidadesDataI18n';
import { useTransitionNavigate } from '../router/useTransitionNavigate';

// Slides do cabeçalho: só imóveis à venda do site. A seleção muda todo dia
// (sorteio fixo por data, no fuso de Fortaleza), então cada dia mostra outros imóveis
// e todos os visitantes do mesmo dia veem os mesmos destaques.
// Só imóveis com foto principal em alta resolução e horizontal (lista gerada no build).
const HERO_OK = new Set<string>(heroImages);
const HERO_SLIDE_COUNT = 5;
const FORTALEZA_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickDailyHeroProperties(): OportunidadeDetalhe[] {
  const eligible = oportunidadesData.filter(
    (item) =>
      !item.unlisted &&
      item.category !== 'temporada' &&
      HERO_OK.has(item.slug) &&
      Boolean(item.gallery?.main || item.image) &&
      Boolean(item.price),
  );
  const dayNumber = Math.floor((Date.now() - FORTALEZA_UTC_OFFSET_MS) / 86_400_000);
  const random = mulberry32(dayNumber * 2654435761);
  const shuffled = [...eligible];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, HERO_SLIDE_COUNT);
}

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const transitionNavigate = useTransitionNavigate();
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [heroProperties] = useState(pickDailyHeroProperties);
  const slideCount = Math.max(heroProperties.length, 1);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % slideCount);
    }, 9000);
    return () => window.clearInterval(intervalId);
  }, [slideCount]);

  const handleSelectOpportunity = (item: OportunidadeDetalhe) => {
    transitionNavigate(`/propriedade/${item.slug}`);
  };

  const localizedOps = getOportunidadesData(i18n.language);
  const resolvedSlides = heroProperties.flatMap((item) => {
    const local = localizedOps.find((o) => o.id === item.id);
    if (!local) return [];
    const [name, ...rest] = local.propertyTitle.split(' — ');
    return [{
      key: item.id,
      image: item.gallery?.main || item.image,
      tag: local.badge,
      title: name,
      subtitle: [rest.join(' — '), local.location, [local.priceTag, local.price].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join('<br />'),
      cta: t('hero.verImovel'),
      onClick: () => handleSelectOpportunity(item),
    }];
  });

  return (
    <>
      <div className="hero-background">
        <section className="hero" id="inicio">
          <div className="hero-slides" aria-hidden="true">
            {resolvedSlides.map((slide, index) => (
              <div
                key={slide.key}
                className={`hero-slide ${index === heroSlideIndex ? 'is-active' : ''}`}
                style={{ backgroundImage: `url('${slide.image}')` }}
              />
            ))}
          </div>
          <div className="hero-overlay" aria-hidden="true" />

          <div className="hero-nav-arrows">
            <button
              className="hero-nav-arrow prev"
              onClick={() =>
                setHeroSlideIndex((prev) => (prev - 1 + slideCount) % slideCount)
              }
              aria-label="Anterior"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <button
              className="hero-nav-arrow next"
              onClick={() => setHeroSlideIndex((prev) => (prev + 1) % slideCount)}
              aria-label="Próximo"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>

          <div className="hero-text-container">
            {resolvedSlides.map((slide, index) => (
              <div key={slide.key} className={`hero-content-group ${heroSlideIndex === index ? 'is-active' : ''}`}>
                <div className="hero-tag">{slide.tag}</div>
                <h2 className="hero-title" dangerouslySetInnerHTML={{ __html: slide.title }} />
                <p className="hero-subtitle" dangerouslySetInnerHTML={{ __html: slide.subtitle }} />

                <div className="hero-cta-wrapper">
                  <button className="cta-button secondary" type="button" onClick={slide.onClick}>
                    {slide.cta}
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7"></line>
                      <polyline points="7 7 17 7 17 17"></polyline>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="floating-card">
            <div className="avatars">
              <img src="/mulher.jpg" alt="Avatar 1" />
              <img src="/pessoa2.avif" alt="Avatar 2" />
              <img src="/pessoa3.avif" alt="Avatar 3" />
            </div>
            <div className="card-info">
              <p dangerouslySetInnerHTML={{ __html: t('hero.card.experience').replace('\n', '<br />') }}></p>
              <div className="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
            </div>
          </div>
        </section>
      </div>

      <BuscaImoveisHome />

      {/* SEO: Conteúdo descritivo visível para buscadores e leitores */}
      <section className="seo-intro-content">
        <div className="seo-intro-container">
          <p>{t('seo.intro')}</p>
        </div>
      </section>

      <Oportunidades onSelect={handleSelectOpportunity} />
      <MapaImoveis />

      <section className="beach-banner"></section>

      <ProjetosDestaque onSelect={handleSelectOpportunity} />

      <VillaCondudu onSelect={handleSelectOpportunity} />

      <Cidades />

      <EstudoVentos />
      <BlogSection />

      <Mapa />

      <Assessoria />

      <section className="beach-banner beach-banner--dji"></section>
      <Depoimentos />
      <FormularioLuxo />
      <Fundador />
    </>
  );
}
