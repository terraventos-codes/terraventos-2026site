import { useTranslation } from 'react-i18next';
import './Fundador.css';

export default function Fundador() {
  const { t } = useTranslation();

  return (
    <section id="fundador" className="fundador-section">
      <div className="fundador-container">
        <img
          className="fundador-retrato"
          src="/fundador-bernardo.webp"
          alt={t('fundador.alt')}
          width={720}
          height={958}
          loading="lazy"
        />
        <div className="fundador-texto">
          <span className="fundador-badge">{t('fundador.badge')}</span>
          <h2 className="fundador-nome">Bernardo Carvalho Wertheim</h2>
          <p className="fundador-cargo">{t('fundador.cargo')}</p>
          <p className="fundador-bio">{t('fundador.bio1')}</p>
          <p className="fundador-bio">{t('fundador.bio2')}</p>
          <a className="fundador-link" href="/aboutme">{t('fundador.cta')}</a>
        </div>
      </div>
    </section>
  );
}
