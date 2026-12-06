import { Button } from '../../../../../core/ui/actions/Button'
import { ChoiceGroup } from '../../../../../core/ui/choice/ChoiceGroup'
import { Callout } from '../../../../../core/ui/content/Callout'
import { GainList } from '../../../../../core/ui/content/GainList'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useCharacterStore } from '../../../stores/characterStore'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { StepBodyProps } from '../types'
import { BackgroundItemSection } from './BackgroundItemSection'
import { ClassChoiceSection } from './ClassChoiceSection'
import { EquipmentShop } from './EquipmentShop'
import { useEquipmentActions } from './useEquipmentActions'
import { useEquipmentStepView } from './useEquipmentStepView'
import { WealthSection } from './WealthSection'

const INTRO = (
  <StepIntro
    title="Escolha o equipamento"
    lead="O que a classe e o antecedente dão, ou o ouro para comprar o seu. Cada opção mostra o que dá."
  />
)

/**
 * A etapa Equipamento (o protótipo, sEquipamento; fluxos F2, passo 9). O equipamento inicial vem
 * marcado: cada escolha da classe numa seção que abre e fecha, com o que cada opção dá e, na que pede,
 * a arma, o instrumento ou o foco dentro dela. Comprar com ouro troca as escolhas da classe pelo ouro
 * da tabela e pela loja; o item à escolha do antecedente vale nos dois (PHB p. 145). Com a Ajuda, a CA
 * e o ataque de cada opção, com os atributos da ficha, sem destaque: o livro não sugere equipamento.
 *
 * O foco: ao abrir, a etapa não o toma. O toque marca no lugar; a seção que se completa fecha e leva o
 * foco ao botão dela (`CollapsibleChoice`). Trocar de método não apaga nada: as escolhas da classe e
 * as compras esperam a volta.
 */
export function EquipmentStep({ help, pending }: StepBodyProps) {
  const view = useEquipmentStepView(help)
  const draft = useCharacterStore(state => state.draft)
  const goToStep = useCharacterStore(state => state.goToStep)
  const actions = useEquipmentActions(view)
  const target = pending.length > 0 ? view.firstPending : null
  const mark = (key: string) => (target === key ? '' : undefined)

  const backgroundItems = view.backgroundChoices.map(choice => (
    <BackgroundItemSection key={choice.key} choice={choice} pendingTarget={target === choice.key} onPick={actions.pickBackgroundItem} />
  ))
  const choices = view.classChoices.length > 0 || backgroundItems.length > 0 ? (
    <StepSection title="Escolhas">
      <div className="grid gap-1">
        {view.classChoices.map(choice => (
          <ClassChoiceSection
            key={choice.key}
            choice={choice}
            pendingTarget={target === choice.key}
            onOption={actions.pickOption}
            onPick={actions.pickItem}
          />
        ))}
        {backgroundItems}
      </div>
    </StepSection>
  ) : null

  if (view.missing) {
    return (
      <div className="grid gap-6">
        {INTRO}
        <Callout title="Falta escolher a classe." text="O equipamento inicial e o ouro para comprar o seu vêm dela.">
          <div data-pending-target={mark('class')}>
            <Button onClick={() => goToStep('class')}>Ir para Classe</Button>
          </div>
        </Callout>
        {choices}
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      {INTRO}
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      <div data-pending-target={mark('method')}>
        <ChoiceGroup label="Como se equipar" kind="radio" layout="picks" activation="manual" items={view.methods} onToggle={actions.pickMethod}>
          <p className="text-small text-ink-muted">{view.methodLine}</p>
        </ChoiceGroup>
      </div>
      {view.had.length > 0 && (
        <StepSection title="Você já tem">
          <GainList items={view.had} />
        </StepSection>
      )}
      {view.wealth && <WealthSection wealth={view.wealth} pendingTarget={target === 'gold'} onGold={actions.setGold} />}
      {choices}
      {view.wealth?.budget && <EquipmentShop draft={draft} budget={view.wealth.budget} onQuantity={actions.setQuantity} />}
    </div>
  )
}
