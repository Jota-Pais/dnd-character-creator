import { useState } from 'react'
import type { AbilityMethod } from '@rpg/rules/systems/dnd5e/types/character'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { rollAbilityScore } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { Button } from '../../../../../core/ui/actions/Button'
import { Note } from '../../../../../core/ui/content/Note'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import type { StepBodyProps } from '../types'
import { QuickBuildHelp } from './QuickBuildHelp'
import { AbilityMethodPicker } from './AbilityMethodPicker'
import { EMPTY_SCORES, assignNext, placeQuickBuild } from './abilityPool'
import { AssignTable } from './AssignTable'
import { ImprovementsSection } from './improvements/ImprovementsSection'
import { RaceBonusChoice } from './RaceBonusChoice'
import { SpendTable } from './SpendTable'
import {
  REROLL_QUESTION, describeAssign, describeMethodChange, describePlaced, describeReset, describeRolled, useAbilitiesStepView,
  type QuickSuggestion,
} from './useAbilitiesStepView'

/** A troca que espera o "sim" do diálogo. */
interface AskedChange {
  question: ChangeQuestion
  apply: () => void
}

/**
 * A etapa Atributos (o protótipo, sAtributos; fluxos F2, passo 6). O arranjo padrão já vem marcado; a
 * compra de pontos, a rolagem e o livre trocam a tabela embaixo. No arranjo e na rolagem, cada toque
 * num atributo dá o maior valor que sobrou, e o toque de novo o devolve; na compra e no livre, o "−" e
 * o "+". O final de cada atributo, com o modificador, fica ao lado, e o bônus à escolha da raça (o
 * meio-elfo, o humano variante) vem embaixo, com os Aprimoramentos depois, quando há: o talento do
 * humano variante e os incrementos de nível. Trocar de método e rolar de novo apagam o que foi feito,
 * e por isso perguntam antes.
 *
 * O foco: ao abrir, a etapa não o toma. Nenhum toque daqui tira o controle da tela: a linha do
 * atributo, o "Rolar" (que vira "Rolar de novo") e o "Recomeçar a distribuição" (que se apaga) ficam
 * no lugar. O que o toque fez é dito numa região viva, montada vazia.
 */
export function AbilitiesStep({ help, pending }: StepBodyProps) {
  const view = useAbilitiesStepView(help)
  const scores = useCharacterStore(state => state.draft.abilityScores)
  const setAbilityMethod = useCharacterStore(state => state.setAbilityMethod)
  const setAbilityScore = useCharacterStore(state => state.setAbilityScore)
  const setAbilityScores = useCharacterStore(state => state.setAbilityScores)
  const setRolledValues = useCharacterStore(state => state.setRolledValues)
  const updateRaceChoices = useCharacterStore(state => state.updateRaceChoices)
  const [asked, setAsked] = useState<AskedChange | null>(null)
  const [said, setSaid] = useState({ text: '', turn: 0 })
  const target = pending.length > 0 ? view.pendingTarget : null
  const pool = view.assign?.pool.map(item => item.value) ?? []

  const say = (text: string) => setSaid(previous => ({ text, turn: previous.turn + 1 }))

  function pickMethod(method: AbilityMethod) {
    if (method === view.method) {
      // Sem método na ficha, o marcado é só o da tela: o toque o grava, com os valores de agora.
      if (!view.methodSaved) setAbilityScores(scores, method)
      return
    }
    const apply = () => setAbilityMethod(method)
    if (view.methodLosses.length > 0) setAsked({ question: describeMethodChange(view.method, method, view.methodLosses), apply })
    else apply()
  }

  function tap(ability: AbilityScore) {
    const result = assignNext(pool, scores, ability)
    if (result.given !== null || result.returned !== null) setAbilityScores(result.scores, view.method)
    say(describeAssign(ability, result, pool))
  }

  function place(suggestion: QuickSuggestion) {
    const next = placeQuickBuild(pool, scores, suggestion.first, suggestion.second)
    setAbilityScores(next, view.method)
    say(describePlaced(suggestion.first, suggestion.second, pool, next))
  }

  function reset() {
    setAbilityScores(EMPTY_SCORES, view.method)
    say(describeReset(pool))
  }

  function rollAll() {
    // O sorteio é do motor de dados (4d6, os três maiores), como toda rolagem do app.
    const values = Array.from({ length: 6 }, () => rollAbilityScore().result)
    setRolledValues(values)
    say(describeRolled(values))
  }

  function toggleBonus(ability: AbilityScore) {
    const bonus = view.raceBonus
    if (!bonus) return
    const item = bonus.items.find(option => option.value === ability)
    // O rádio marcado continua marcado: a troca é tocar em outro.
    if (!item || (bonus.kind === 'radio' && item.checked)) return
    const next = toggleChoice(bonus.items.filter(option => option.checked).map(option => option.value), ability, bonus.count)
    if (next) updateRaceChoices({ abilityBonuses: next })
  }

  return (
    <div className="grid gap-6">
      <StepIntro
        title="Defina os atributos"
        lead="Escolha como gerar os seis valores e ponha um em cada atributo. O modificador, entre parênteses ao lado do valor final, é o que soma nas jogadas."
      />
      <div data-pending-target={target === 'method' ? '' : undefined}>
        <AbilityMethodPicker view={view} onPick={pickMethod} />
      </div>
      {view.help && <QuickBuildHelp help={view.help} onPlace={place} />}
      <div className="grid gap-4">
        {view.method === 'roll' && (
          <div data-pending-target={target === 'scores' && view.needsRoll ? '' : undefined}>
            <Button onClick={view.needsRoll ? rollAll : () => setAsked({ question: REROLL_QUESTION, apply: rollAll })}>
              {view.needsRoll ? 'Rolar os seis valores' : 'Rolar de novo'}
            </Button>
          </div>
        )}
        {view.assign && <AssignTable assign={view.assign} rows={view.rows} pending={target === 'scores'} onTap={tap} onReset={reset} />}
        {(view.method === 'point-buy' || view.method === 'custom') && (
          <SpendTable rows={view.rows} budget={view.budget} note={view.rangeNote} pending={target === 'scores'} onChange={setAbilityScore} />
        )}
        {!view.needsRoll && view.finalNote && <Note>{view.finalNote}</Note>}
      </div>
      {view.raceBonus && <RaceBonusChoice bonus={view.raceBonus} pending={target === 'raceBonus'} onToggle={toggleBonus} />}
      {view.improvements && <ImprovementsSection view={view.improvements} pending={target === 'improvements'} />}
      <LiveRegion hidden turn={said.turn}>
        {said.text}
      </LiveRegion>
      {asked && (
        <Dialog
          {...asked.question}
          onConfirm={() => {
            asked.apply()
            setAsked(null)
          }}
          onCancel={() => setAsked(null)}
        />
      )}
    </div>
  )
}
