import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './GuiaReformaPage.css';

// Página de entrega do guia "Como avaliar uma casa para reformar no Preá".
// É para cá que a DM da automação VILA (Instagram) manda a pessoa: um botão
// grande e claro de download, sem a pessoa cair direto num PDF solto.
const PDF_URL = '/documentos/guia-terra-ventos-casa-para-reformar-no-prea.pdf';
const CAPA_URL = '/documentos/guia-terra-ventos-casa-para-reformar-no-prea-capa.webp';
const WHATSAPP_URL =
  'https://wa.me/5585985572807?text=' +
  encodeURIComponent('Oi! Baixei o guia de casa para reformar no Preá e quero conversar sobre uma casa.');

const TITLE = 'Guia grátis: como avaliar uma casa para reformar no Preá | Terra Ventos';
const DESCRIPTION =
  'Baixe o guia da Terra Ventos: o caso real da Vila do Inglês, as 4 decisões que fizeram diferença e o checklist antes de fechar negócio.';

const CONTEUDO = [
  { n: '01', titulo: 'O caso real', texto: 'A mesma casa no Preá, antes e depois: compra, reforma e valor de mercado hoje.' },
  { n: '02', titulo: 'Quatro decisões', texto: 'Localização, projeto antes da obra, identidade local e uso pensado desde o início.' },
  { n: '03', titulo: 'Checklist', texto: 'Documentos, litoral, estrutura da casa e região: o que conferir antes de fechar.' },
];

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <polyline points="7 10 12 15 17 10" />
      <path d="M5 21h14" />
    </svg>
  );
}

export default function GuiaReformaPage() {
  useEffect(() => {
    document.title = TITLE;
    const image = `${window.location.origin}/og/guia-casa-para-reformar.webp`;
    setMeta('name', 'description', DESCRIPTION);
    setMeta('property', 'og:title', TITLE);
    setMeta('property', 'og:description', DESCRIPTION);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:url', window.location.href);
    setMeta('name', 'twitter:title', TITLE);
    setMeta('name', 'twitter:description', DESCRIPTION);
    setMeta('name', 'twitter:image', image);
  }, []);

  return (
    <main className="guia-page">
      <section className="guia-hero">
        <div className="guia-hero-text">
          <span className="guia-pill">Guia grátis · PDF</span>
          <h1 className="guia-title">
            Como avaliar uma casa para reformar <em>no Preá</em>
          </h1>
          <p className="guia-lead">
            O que olhar antes de comprar: localização, documentação, projeto e custos. Com o caso real da Vila do
            Inglês, do antes ao depois.
          </p>

          <a className="guia-download" href={PDF_URL} download>
            <DownloadIcon />
            <span>Baixar o guia</span>
          </a>
          <p className="guia-download-note">PDF · 6 páginas · 2,6 MB</p>

          <div className="guia-secondary">
            <a className="guia-whatsapp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              Falar com a equipe no WhatsApp
            </a>
            <Link className="guia-link" to="/propriedade/vila-do-ingles">
              Ver a Vila do Inglês →
            </Link>
          </div>
        </div>

        <a className="guia-cover" href={PDF_URL} download aria-label="Baixar o guia em PDF">
          <img src={CAPA_URL} alt="Capa do guia Como avaliar uma casa para reformar no Preá" width={900} height={1125} />
        </a>
      </section>

      <section className="guia-conteudo">
        <h2 className="guia-conteudo-title">O que você encontra no guia</h2>
        <div className="guia-conteudo-grid">
          {CONTEUDO.map((item) => (
            <div key={item.n} className="guia-card">
              <span className="guia-card-n">{item.n}</span>
              <h3>{item.titulo}</h3>
              <p>{item.texto}</p>
            </div>
          ))}
        </div>
        <a className="guia-download guia-download--center" href={PDF_URL} download>
          <DownloadIcon />
          <span>Baixar o guia</span>
        </a>
      </section>
    </main>
  );
}
