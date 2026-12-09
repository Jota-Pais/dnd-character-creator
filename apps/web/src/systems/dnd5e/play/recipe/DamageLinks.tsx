import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { Section } from '../../../../core/ui/content/Section'
import { canRollEntry } from './playDice'
import type { RecipeLink } from './recipeFormat'

/**
 * "Acertou? Role o dano", no fim da receita do ataque: cada dano abre a receita dele, e o "crítico" ao
 * lado a abre com os dados dobrados (pág. 198). Com os dados do app, o natural a partir da margem de
 * crítico troca o botão pelo dano do crítico; o 1 natural, que erra sempre (pág. 196), tira o bloco
 * (quem decide é a folha).
 */
export function DamageLinks({ links, critHit, onOpenLink }: {
  links: readonly RecipeLink[]
  /** O ataque rolado pelo app deu crítico. */
  critHit: boolean
  onOpenLink: (entry: RollGuideEntry, options: { crit: boolean }) => void
}) {
  return (
    <Section title="Acertou? Role o dano" level={3}>
      <ul className="grid gap-2">
        {links.map(link => {
          const canCrit = link.entry.crit !== undefined && canRollEntry(link.entry)
          return (
            <li key={link.entry.id} className="flex flex-wrap items-center gap-2">
              {critHit && canCrit ? (
                <Button onClick={() => onOpenLink(link.entry, { crit: true })}>
                  {link.label} do crítico: {link.entry.crit?.formula}
                </Button>
              ) : (
                <>
                  <Button onClick={() => onOpenLink(link.entry, { crit: false })}>
                    {link.label}: {link.entry.formula}
                  </Button>
                  {canCrit && (
                    <Button variant="ghost" aria-label={`${link.label} do crítico`} onClick={() => onOpenLink(link.entry, { crit: true })}>
                      crítico
                    </Button>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
