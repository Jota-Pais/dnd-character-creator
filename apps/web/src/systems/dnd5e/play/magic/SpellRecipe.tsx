import { formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { describeRollGuide, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import type { SpellGuide } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { useSheetSteps } from '../../../../core/ui/layers/sheetSteps'
import { usePlayStore } from '../../stores/playStore'
import { RollMarks } from '../lines/RollMarks'
import { describeRollReasons } from '../lines/rollReasons'
import { spellDamageLinks } from '../recipe/recipeFormat'
import { RollRecipeBody } from '../recipe/RollRecipeBody'
import type { PlayTabProps } from '../usePlayView'
import { recipeFacts, recipeRolls, type RecipeRoll } from './recipeParts'
import { Spoken } from './Spoken'

type OpenRecipe = PlayTabProps['openRecipe']

/**
 * A fórmula na linha: na de d20, o modificador com as marcas ("+5", o selo da vantagem, o "+1d4" da
 * Bênção); nas outras, a fórmula inteira ("1d10 fogo"). O leitor de tela ouve a frase do guia, com o
 * modo e quem o deu.
 */
export function RollFormula({ entry }: { entry: RollGuideEntry }) {
  const shown =
    entry.kind === 'd20' ? (
      <span className="inline-flex flex-wrap items-center justify-end gap-1">
        {formatModifier(entry.modifier)} <RollMarks entry={entry} />
      </span>
    ) : (
      entry.formula
    )
  return <Spoken shown={shown} spoken={describeRollGuide(entry)} />
}

/**
 * Uma jogada da magia na linha: à vista, o nome curto e a fórmula; no nome da linha, o rótulo do guia
 * e a frase dele ("Raio de Fogo — ataque: 1d20 + 5"), que dizem de qual magia é. A condição que muda
 * o modo vem na sublinha. O toque abre a receita (o ataque leva ao dano).
 */
export function RecipeLine({ roll, openRecipe }: { roll: RecipeRoll; openRecipe: OpenRecipe }) {
  return (
    <RollLine
      name={<Spoken shown={roll.short} spoken={`${roll.entry.label}:`} />}
      formula={<RollFormula entry={roll.entry} />}
      sub={describeRollReasons(roll.entry) ?? undefined}
      onOpen={() => openRecipe(roll.entry)}
    />
  )
}

/** As linhas de texto antes das jogadas (`recipeFacts`). */
export function RecipeFacts({ facts }: { facts: readonly string[] }) {
  if (facts.length === 0) return null
  return (
    <div className="grid gap-1">
      {facts.map(fact => (
        <p key={fact} className="font-sans text-small text-ink-muted">
          {fact}
        </p>
      ))}
    </div>
  )
}

/** As notas do guia: o bônus da ficha que a fórmula ainda não inclui, o espaço de Pacto. */
export function RecipeNotes({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null
  return (
    <div className="grid gap-1.5">
      {notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
    </div>
  )
}

/**
 * O que rolar numa magia, pelo guia dela (`getSpellGuide`): o TR do alvo com a CD (e o condicional
 * dele), os feixes, os alvos e o ganho do nível maior numa linha cada; o ataque, o dano, a cura e os
 * PV temporários, num cartão de linhas que abrem a receita (o ataque leva ao dano). A folha de
 * conjurar e a folha da magia na aba Regras a mostram assim; a aba Magia usa as mesmas peças dentro
 * do cartão de cada magia. Nenhum número é montado aqui. Dentro de uma folha (a de conjurar, a da
 * magia), a receita abre como passo dela, com o "←" de volta à magia; fora, na folha da tela.
 */
export function SpellRecipe({ guide, openRecipe }: { guide: SpellGuide; openRecipe: OpenRecipe }) {
  const steps = useSheetSteps()
  const appDice = usePlayStore(s => s.prefs.appDice)
  const rolls = recipeRolls(guide)
  const open: OpenRecipe = steps
    ? entry =>
      steps.push({
        title: entry.label,
        backLabel: 'Voltar à magia',
        content: <RollRecipeBody entry={entry} appDice={appDice} links={entry.id === guide.attack?.id ? spellDamageLinks(guide) : []} />,
      })
    : openRecipe
  return (
    <div className="grid gap-2.5">
      <RecipeFacts facts={recipeFacts(guide)} />
      {rolls.length > 0 && (
        <Card list>
          {rolls.map(roll => (
            <RecipeLine key={roll.entry.id} roll={roll} openRecipe={open} />
          ))}
        </Card>
      )}
      <RecipeNotes notes={guide.notes} />
    </div>
  )
}
