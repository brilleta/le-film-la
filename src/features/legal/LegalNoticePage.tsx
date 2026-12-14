import { Link } from '@tanstack/react-router'
import { ContactLink, LegalPage, LegalSection } from './LegalPage'

export function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <LegalSection title="Éditeur">
        <p>
          Ce site est édité par <strong>Aurélien Brillet</strong>, particulier, à titre personnel et non commercial.
          Il est aussi le directeur de la publication.
        </p>
        <p>
          Contact : <ContactLink />
        </p>
      </LegalSection>

      <LegalSection title="Hébergement">
        <p>
          <strong>Hetzner Online GmbH</strong>, Industriestr. 25, 91710 Gunzenhausen, Allemagne. Téléphone : +49 (0)9831
          505-0. Site : <a href="https://www.hetzner.com" target="_blank" rel="noreferrer">hetzner.com</a>
        </p>
      </LegalSection>

      <LegalSection title="Données sur les films et séries">
        <p>
          Les informations sur les films, séries et personnes, ainsi que les affiches et photos, proviennent de{' '}
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">The Movie Database (TMDB)</a>. Ce site
          utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB. Les images restent la propriété de leurs
          ayants droit.
        </p>
        <p>
          Les offres de streaming, de location et d'achat viennent de{' '}
          <a href="https://www.justwatch.com" target="_blank" rel="noreferrer">JustWatch</a>.
        </p>
      </LegalSection>

      <LegalSection title="Contenus publiés par les membres">
        <p>
          Les avis publiés par les membres engagent leurs auteurs. Pour signaler un contenu qui te paraît illicite,
          écris à <ContactLink /> en indiquant la page concernée : il sera examiné et retiré s'il y a lieu.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          Voir la <Link to="/confidentialite">politique de confidentialité</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
