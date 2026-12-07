import type { SpellbookList } from '@rpg/rules/systems/dnd5e/types/spellbook'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { GLOSSARY } from '@rpg/rules/systems/dnd5e/utils/glossary'
import type { SpellcastingGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { Section } from '../../../../core/ui/content/Section'
import { FavoriteStar } from '../lines/FavoriteStar'
import { describeRollReasons } from '../lines/rollReasons'
import { ordinal } from '../playFormat'
import { spellSaveDcSource } from '../recipe/numberSources'
import type { PlayTabProps } from '../usePlayView'
import { SpellCard } from './SpellCard'
import { RollFormula } from './SpellRecipe'
import { Spoken } from './Spoken'

/** As magias da lista, por nível (os truques primeiro) e nome, cada uma com o texto dela. */
function spellsByLevel(list: SpellbookList) {
  const spells = list.spells
    .flatMap(entry => {
      const spell = getSpell(entry.spellId)
      return spell ? [{ entry, spell }] : []
    })
    .sort((a, b) => a.spell.level - b.spell.level || a.spell.name.localeCompare(b.spell.name, 'pt-BR'))
  return [...new Set(spells.map(s => s.spell.level))].map(level => ({ level, spells: spells.filter(s => s.spell.level === level) }))
}

/**
 * Uma conjuração do grimório (a classe, o talento, a raça, o truque da subclasse), com o título dela:
 * a CD, que abre o "de onde vem", e o ataque de magia, que abre a receita, com a condição que muda o
 * modo na sublinha e a estrela dos Favoritos; a nota da lista (as preparadas do mago); e as magias por
 * nível. `explain` põe o glossário embaixo da CD e do ataque: só na primeira conjuração da aba.
 */
export function CasterSection({ sc, list, guides, view, explain }: {
  sc: SpellcastingGuide
  list: SpellbookList | null
  guides: ReadonlyMap<string, SpellGuide> | undefined
  view: PlayTabProps
  explain: boolean
}) {
  const levels = list ? spellsByLevel(list) : []
  return (
    <Section title={sc.label}>
      <Card list>
        <RollLine
          name="CD de magia"
          formula={<Spoken shown={sc.saveDc} spoken={`${sc.saveDc}: de onde vem`} />}
          sub={explain ? GLOSSARY['cd-de-magia'].definition : undefined}
          onOpen={() => view.openSource(spellSaveDcSource(sc))}
          end={<span aria-hidden="true" className="size-11 shrink-0" />}
        />
        <RollLine
          name={<Spoken shown="Ataque de magia" spoken={`${sc.attack.label}:`} />}
          formula={<RollFormula entry={sc.attack} />}
          sub={describeRollReasons(sc.attack) ?? (explain ? GLOSSARY['bonus-ataque-magia'].definition : undefined)}
          onOpen={() => view.openRecipe(sc.attack)}
          end={<FavoriteStar id={rollFavoriteId(sc.attack.id)} name={sc.attack.label} />}
        />
      </Card>
      {list?.note && <Note>{list.note}</Note>}
      {list && levels.length > 0 && (
        <div className="grid gap-5 pt-3">
          {levels.map(({ level, spells }) => (
            <Section key={level} title={level === 0 ? 'Truques' : `${ordinal(level)} nível`} level={3}>
              <ul className="grid gap-2">
                {spells.map(({ entry, spell }) => (
                  <SpellCard key={spell.id} list={list} entry={entry} spell={spell} guide={guides?.get(spell.id)} view={view} />
                ))}
              </ul>
            </Section>
          ))}
        </div>
      )}
    </Section>
  )
}
