import { Link } from '@tanstack/react-router'
import tmdbLogo from '@/assets/tmdb-logo.svg'

export function Footer() {
  return (
    <footer className="border-t border-border/60 py-6 text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-center sm:flex-row sm:text-left">
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 rounded-sm"
        >
          <img src={tmdbLogo} alt="The Movie Database (TMDB)" className="h-3" />
        </a>
        <p>This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
        <nav aria-label="Informations légales" className="flex shrink-0 gap-3 sm:ml-auto">
          <Link to="/mentions-legales" className="hover:text-foreground hover:underline underline-offset-4">
            Mentions légales
          </Link>
          <Link to="/confidentialite" className="hover:text-foreground hover:underline underline-offset-4">
            Confidentialité
          </Link>
        </nav>
        <p className="shrink-0">
          Conçu et développé par{' '}
          <a
            href="https://brilleta.github.io"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Aurélien Brillet
          </a>
        </p>
      </div>
    </footer>
  )
}
