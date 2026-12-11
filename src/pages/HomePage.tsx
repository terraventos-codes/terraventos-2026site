import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Oportunidades from '../components/Oportunidades';
import ProjetosDestaque from '../components/ProjetosDestaque';
import VillaCondudu from '../components/VillaCondudu';
import Cidades from '../components/Cidades';
import EstudoVentos from '../components/EstudoVentos';
import Mapa from '../components/Mapa';
import Assessoria from '../components/Assessoria';
import Depoimentos from '../components/Depoimentos';
import FormularioLuxo from '../components/FormularioLuxo';
import BlogSection from '../components/BlogSection';
import { oportunidadesData, type OportunidadeDetalhe } from '../data/oportunidadesData';
import { getOportunidadesData } from '../data/oportunidadesDataI18n';
import { useTransitionNavigate } from '../router/useTransitionNavigate';
import { scrollToSection } from '../utils/scrollToSection';

// Slides do cabeçalho: abertura da marca, imóveis em destaque (mais recentes) e a Casa Terra Ventos.
// Para trocar um imóvel em destaque, basta trocar o id abaixo (o id do imóvel em oportunidadesData).
type HeroSlide =
  | { kind: 'brand'; image: string; copyIndex: number; action: 'contato' | 'regioes' }
  | { kind: 'property'; id: string };

const heroSlides: HeroSlide[] = [
  { kind: 'brand', image: '/banners/banners-04.webp', copyIndex: 3, action: 'contato' },
  { kind: 'property', id: 'piticcaia-lodge-pe-na-areia-prea' },
  { kind: 'property', id: 'vilarejo-barlavento-moreias-camocim' },
  { kind: 'property', id: 'villa-casa-suica-kite-villas-guajiru' },
  { kind: 'brand', image: '/banners/banners-03.webp', copyIndex: 2, action: 'regioes' },
];

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const transitionNavigate = useTransitionNavigate();
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 9000);
    return () => window.clearInterval(intervalId);
  }, []);

  const handleSelectOpportunity = (item: OportunidadeDetalhe) => {
    transitionNavigate(`/propriedade/${item.slug}`);
  };

  const localizedOps = getOportunidadesData(i18n.language);
  const titles = t('hero.titles', { returnObjects: true }) as string[];
  const subtitles = t('hero.subtitles', { returnObjects: true }) as string[];
  const tags = t('hero.tags', { returnObjects: true }) as string[];

  const resolvedSlides = heroSlides.flatMap((slide) => {
    if (slide.kind === 'brand') {
      return [{
        key: slide.image,
        image: slide.image,
        tag: tags[slide.copyIndex],
        title: titles[slide.copyIndex],
        subtitle: subtitles[slide.copyIndex],
        cta: slide.action === 'regioes' ? t('nav.regioes') : t('hero.saberMais'),
        onClick: () => scrollToSection(slide.action),
      }];
    }
    const item = oportunidadesData.find((o) => o.id === slide.id);
    const local = localizedOps.find((o) => o.id === slide.id);
    if (!item || !local || item.unlisted) return [];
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
                setHeroSlideIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
              }
              aria-label="Anterior"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <button
              className="hero-nav-arrow next"
              onClick={() => setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length)}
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

      {/* SEO: Conteúdo descritivo visível para buscadores e leitores */}
      <section className="seo-intro-content">
        <div className="seo-intro-container">
          <p>{t('seo.intro')}</p>
        </div>
      </section>

      <Oportunidades onSelect={handleSelectOpportunity} />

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
    </>
  );
}
