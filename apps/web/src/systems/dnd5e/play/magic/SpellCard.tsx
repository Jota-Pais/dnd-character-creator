import type { SpellbookEntry, SpellbookList, SpellbookStatus } from '@rpg/rules/systems/dnd5e/types/spellbook'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { spellFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { getSpellMechanics, scalesWithCharacterLevel } from '@rpg/rules/systems/dnd5e/utils/spellMechanics'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { FavoriteStar } from '../lines/FavoriteStar'
import { castButtonLabel } from '../playFormat'
import type { PlayTabProps } from '../usePlayView'
import { recipeFacts, recipeRolls } from './recipeParts'
import { RecipeFacts, RecipeLine, RecipeNotes } from './SpellRecipe'

/** Como a magia está no grimório, na pista; o truque não diz nada. */
const STATUS_LABEL: Record<SpellbookStatus, string | null> = {
  cantrip: null,
  prepared: 'preparada',
  known: 'conhecida',
  inSpellbook: 'no grimório',
  perRest: '1×/descanso longo',
}

/**
 * A pista embaixo do nome: o tempo de conjuração (sem o gatilho da reação), a concentração, o
 * ritual (só quando a ficha o faz), como ela está no grimório, a origem e, no truque que cresce, o
 * nível de personagem de que a conta parte (decisão de 2026-10-29).
 */
function spellMeta(spell: Spell, entry: SpellbookEntry, characterLevel: number): string {
  const mech = getSpellMechanics(spell.id)
  return [
    spell.castingTime.split(',')[0],
    spell.concentration ? 'concentração' : null,
    entry.ritual ? 'ritual' : null,
    STATUS_LABEL[entry.status],
    entry.origin,
    spell.level === 0 && mech && scalesWithCharacterLevel(mech) ? `escala pelo nível de personagem: ${characterLevel}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * O nome da magia na estrela: com a conjuração quando ela está em mais de uma (o Detectar Magia do
 * clérigo e do mago são duas linhas nos Favoritos), como o nome do "Conjurar" (`castButtonLabel`).
 */
function favoriteName(spellbook: readonly SpellbookList[], spell: Spell, source: string): string {
  const lists = spellbook.filter(list => list.spells.some(s => s.spellId === spell.id)).length
  return lists > 1 ? `${spell.name} — ${source}` : spell.name
}

/**
 * Uma magia do grimório, num cartão: o nome, o "Conjurar" (que abre a folha de conjurar) e a estrela
 * dos Favoritos; a pista; e, nas magias revisadas com algo a rolar, o que rolar (`getCasterSpellGuides`,
 * no espaço mais baixo): o TR do alvo e as linhas do ataque, do dano e da cura, que abrem a receita.
 */
export function SpellCard({ list, entry, spell, guide, view }: {
  list: SpellbookList
  entry: SpellbookEntry
  spell: Spell
  guide: SpellGuide | undefined
  view: PlayTabProps
}) {
  const rolls = guide ? recipeRolls(guide) : []
  const facts = guide ? recipeFacts(guide) : []
  const notes = guide?.notes ?? []
  return (
    <Card as="li" list>
      <div className="grid gap-0.5 py-2.5">
        <div className="flex items-center gap-1">
          <p className="min-w-0 flex-1 font-semibold">{spell.name}</p>
          <Button
            aria-label={castButtonLabel(view.sheet.spellbook, spell.id, spell.name, list.label)}
            aria-haspopup="dialog"
            onClick={() => view.openCast({ casterKey: list.key, spellId: spell.id })}
          >
            Conjurar
          </Button>
          <FavoriteStar id={spellFavoriteId(list.key, spell.id)} name={favoriteName(view.sheet.spellbook, spell, list.label)} />
        </div>
        <p className="text-meta text-ink-faint">{spellMeta(spell, entry, view.draft.level ?? 1)}</p>
      </div>
      {rolls.length + facts.length + notes.length > 0 && (
        <div className="grid gap-2 border-t border-line py-2.5">
          <RecipeFacts facts={facts} />
          {rolls.length > 0 && (
            <div>
              {rolls.map(roll => (
                <RecipeLine key={roll.entry.id} roll={roll} openRecipe={view.openRecipe} />
              ))}
            </div>
          )}
          <RecipeNotes notes={notes} />
        </div>
      )}
    </Card>
  )
}
