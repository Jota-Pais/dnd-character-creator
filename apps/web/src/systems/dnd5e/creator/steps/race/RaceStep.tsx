import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { useAskedChange } from '../../../../../core/ui/creator/changeQuestion'
import { useCharacterStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { RaceCatalog } from './RaceCatalog'
import { RaceFocus } from './RaceFocus'
import { describeRaceChange, describeSubraceChange, useRaceStepView } from './useRaceStepView'

/**
 * A etapa Raça (o protótipo, sRaca; fluxos F2, passo 4). Sem raça, a lista; escolhida, só ela, com o
 * "Trocar de raça", o "Você ganha" e a sub-raça, quando há (o humano já vem com o Padrão marcado). As
 * escolhas que a raça abre moram nas etapas donas delas: trocar de raça, ou de sub-raça, apaga essas
 * escolhas (o `setRace` e o `setSubrace` da store), e a troca pergunta antes, com o que se perde.
 *
 * O foco: ao abrir, a etapa não o toma (a casca o deixa no "Continuar"). Depois de um toque que troca
 * a tela, ele vai ao que entrou no lugar: o nome da raça escolhida ou a raça marcada na lista. A
 * sub-raça marcada fica onde está, com o foco nela.
 */
export function RaceStep({ help, pending }: StepBodyProps) {
  const view = useRaceStepView(help)
  const setRace = useCharacterStore(state => state.setRace)
  const setSubrace = useCharacterStore(state => state.setSubrace)
  const goToStep = useCharacterStore(state => state.goToStep)
  const { browsing, moved, browse, showChosen } = useCatalogFocus()
  const asking = useAskedChange()

  function pickRace(raceId: string) {
    if (raceId === view.raceId) return showChosen()
    const apply = () => {
      setRace(raceId)
      showChosen()
    }
    const to = view.catalog.items.find(item => item.id === raceId)?.name ?? raceId
    if (view.focus && view.losses.length > 0) asking.ask({ question: describeRaceChange(view.focus.name, to, view.losses), apply })
    else apply()
  }

  function pickSubrace(value: string) {
    const choice = view.subrace
    const option = choice?.options.find(item => item.value === value)
    if (!choice || !option || option.checked) return
    // A opção de base (o Humano Padrão) leva o id da raça: marcá-la é ficar sem sub-raça.
    const apply = () => setSubrace(value === view.raceId ? null : value)
    if (view.losses.length === 0) return apply()
    const from = choice.options.find(item => item.checked)?.name ?? null
    asking.ask({ question: describeSubraceChange(choice.noun, from, option.name, view.losses), apply })
  }

  const focus = browsing ? null : view.focus
  return (
    <>
      {focus ? (
        <RaceFocus
          focus={focus}
          subrace={view.subrace}
          autoFocus={moved}
          onChange={browse}
          onPickSubrace={pickSubrace}
          caused={view.caused}
          onResolveCaused={() => goToStep('proficiencies')}
        />
      ) : (
        <RaceCatalog catalog={view.catalog} chosen={view.raceId} pending={pending.length > 0} autoFocus={moved} onPick={pickRace} />
      )}
      <ChangeDialog asking={asking} />
    </>
  )
}
