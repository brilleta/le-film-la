import { motion } from 'motion/react'
import { useEffect, type ReactNode } from 'react'
import { pageItemVariants } from '@/lib/motion'

/** Contact affiché dans les mentions légales et la politique de confidentialité. */
export const CONTACT_EMAIL = 'contact@brilleta.fr'

/** Date de dernière mise à jour des textes légaux : à changer à chaque modification de fond. */
export const LEGAL_UPDATED_AT = '14 décembre 2026'

/** Mise en page commune des pages légales : texte long, lisible, titres de section. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Mais Si ! Le film là !`
    return () => {
      document.title = 'Mais Si ! Le film là !'
    }
  }, [title])

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 text-sm leading-relaxed sm:text-base">
      <motion.header variants={pageItemVariants} className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="text-muted-foreground">Dernière mise à jour : {LEGAL_UPDATED_AT}</p>
      </motion.header>
      {children}
    </article>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section variants={pageItemVariants} className="flex flex-col gap-3 text-muted-foreground [&_strong]:text-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4">
      <h2 className="font-heading text-xl font-semibold text-foreground">{title}</h2>
      {children}
    </motion.section>
  )
}

export function ContactLink() {
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
}
