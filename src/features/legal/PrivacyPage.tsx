import { Link } from '@tanstack/react-router'
import { ContactLink, LegalPage, LegalSection } from './LegalPage'

export function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <LegalSection title="En bref">
        <ul className="list-disc space-y-1 pl-5">
          <li>Aucune publicité, aucun outil de mesure d'audience, aucune donnée vendue.</li>
          <li>Pour chercher des films et jouer au film du jour, pas besoin de compte.</li>
          <li>
            Avec un compte, tes données restent tant que le compte existe, et tu peux le supprimer toi-même à tout
            moment depuis <Link to="/account">Mon compte</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Responsable du traitement">
        <p>
          Aurélien Brillet, éditeur du site (voir les <Link to="/mentions-legales">mentions légales</Link>). Contact
          pour toute question sur tes données : <ContactLink />
        </p>
      </LegalSection>

      <LegalSection title="Ce qui est collecté, et pourquoi">
        <p>
          <strong>Si tu crées un compte</strong> : ton email, ton pseudo et ton mot de passe (enregistré sous forme
          chiffrée irréversible, jamais en clair), puis ce que tu fais avec ce compte : ta liste de titres à voir et
          vus, tes notes et avis, tes parties du film du jour, et tes demandes d'accès à la recherche IA avec les
          décisions prises. Ces données servent uniquement à faire fonctionner ton compte (base légale : l'exécution du
          service que tu demandes). Ton pseudo est affiché à côté de tes avis, visibles des autres membres connectés.
        </p>
        <p>
          <strong>Recherches</strong> : le texte des recherches est enregistré sans aucun lien avec ton compte ni ton
          adresse IP, pour des statistiques globales (recherches les plus fréquentes, temps de réponse). Base légale :
          l'intérêt légitime à améliorer le service.
        </p>
        <p>
          <strong>Film du jour sans compte</strong> : ta partie est gardée dans ton navigateur, pas sur le serveur. À la
          fin de la partie, seul le résultat (trouvé ou non, nombre d'essais) est compté, anonymement, dans les
          statistiques du jour.
        </p>
        <p>
          <strong>Données techniques</strong> : ton adresse IP sert, en mémoire seulement, à limiter le nombre de
          requêtes pour protéger le site contre les abus. Les journaux techniques (pages appelées, erreurs, temps de
          réponse) servent à détecter et corriger les pannes. Base légale : l'intérêt légitime à assurer la sécurité et
          le bon fonctionnement du site.
        </p>
      </LegalSection>

      <LegalSection title="Combien de temps">
        <ul className="list-disc space-y-1 pl-5">
          <li>Compte et données associées : tant que le compte existe.</li>
          <li>
            Après la suppression du compte : effacement immédiat de la base, puis disparition des sauvegardes au bout
            de 30 jours au plus, et des messages internes de l'application au bout de 7 jours.
          </li>
          <li>Statistiques des recherches : 7 jours au plus.</li>
          <li>Journaux techniques : 14 jours.</li>
          <li>Statistiques du film du jour : sans limite, car entièrement anonymes.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Qui y a accès">
        <p>
          Seul l'éditeur administre le site. Les données ne sont transmises qu'aux prestataires nécessaires à son
          fonctionnement :
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Hetzner</strong> (Allemagne) : hébergement du serveur et de la base de données.
          </li>
          <li>
            <strong>Backblaze</strong> (Pays-Bas) : sauvegardes chiffrées de la base.
          </li>
          <li>
            <strong>Grafana Labs</strong> : supervision technique (journaux et traces des requêtes).
          </li>
          <li>
            <strong>Anthropic</strong> (États-Unis) : la description saisie dans la recherche IA lui est envoyée pour
            trouver le film. N'y mets pas d'informations personnelles.
          </li>
          <li>
            <strong>TMDB</strong> (États-Unis) : les affiches et photos sont chargées par ton navigateur directement
            depuis TMDB, qui voit donc ton adresse IP.
          </li>
        </ul>
        <p>
          Les transferts hors de l'Union européenne s'appuient sur les garanties prévues par le RGPD (décision
          d'adéquation ou clauses contractuelles types de la Commission européenne).
        </p>
      </LegalSection>

      <LegalSection title="Cookies et stockage dans le navigateur">
        <p>Le site n'utilise que ce qui est strictement nécessaire à son fonctionnement :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>auth_token</strong> : garde ta session ouverte une fois connecté (24 heures).
          </li>
          <li>
            <strong>XSRF-TOKEN</strong> : protège tes actions contre les requêtes envoyées par d'autres sites.
          </li>
          <li>
            <strong>Stockage local</strong> : ta partie du film du jour quand tu joues sans compte, et le fait que tu as
            déjà vu les règles du jeu.
          </li>
        </ul>
        <p>
          Aucun cookie publicitaire ni de mesure d'audience : comme le prévoient les règles de la CNIL, ces éléments
          indispensables ne demandent pas de consentement.
        </p>
      </LegalSection>

      <LegalSection title="Tes droits">
        <p>
          Tu peux demander à accéder à tes données, à les corriger, à les recevoir dans un format lisible, à limiter
          leur utilisation ou à t'y opposer, en écrivant à <ContactLink />. Une réponse t'est apportée dans un délai
          d'un mois.
        </p>
        <p>
          Pour <strong>tout effacer</strong>, pas besoin d'écrire : le bouton « Supprimer mon compte » de la page{' '}
          <Link to="/account">Mon compte</Link> supprime immédiatement ton compte et tout ce qui s'y rattache.
        </p>
        <p>
          Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL :{' '}
          <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">cnil.fr/fr/plaintes</a>.
        </p>
      </LegalSection>

      <LegalSection title="Sécurité">
        <p>
          Les échanges avec le site sont chiffrés (HTTPS), les mots de passe sont stockés sous forme de hachage BCrypt,
          la base de données n'est pas accessible depuis Internet et ses sauvegardes sont chiffrées.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
