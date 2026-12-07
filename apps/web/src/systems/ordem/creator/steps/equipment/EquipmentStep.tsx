import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Plus } from 'lucide-react'
import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { LiveRegion } from '../../../../../core/ui/layers/LiveRegion'
import { useOrdemStore } from '../../../stores/characterStore'
import { ElementLabel } from '../../common/ElementLabel'
import type { StepBodyProps } from '../types'
import { CatalogSheet } from './CatalogSheet'
import { ModsSheet } from './ModsSheet'
import { getModsSheetView } from './modsSheetView'
import { PatenteSection } from './PatenteSection'
import { UnitCard } from './UnitCard'
import { describeRemoval } from './unitLosses'
import type { UnitView } from './units'
import { useEquipmentActions } from './useEquipmentActions'
import { useEquipmentStepView } from './useEquipmentStepView'

/**
 * A etapa Equipamento e patente (C5). Em cima, a patente e o que ela libera: as vagas de cada
 * categoria e a carga. Embaixo, os itens da ficha, um cartão por unidade, com a categoria efetiva, o
 * que o item é, as modificações e maldições (na folha "Modificar") e as escolhas da unidade: a perícia
 * do acessório, o kit, o elemento, o que a maldição pede e, na arma, o ritual armazenado e a perícia
 * de ataque. O "Adicionar item" abre o catálogo. O equipamento padrão do livro e o dinheiro ficam de
 * fora. Com a Ajuda, o ataque e o dano de cada arma e a Defesa de cada proteção, pelas contas do motor.
 *
 * Nada some em silêncio: a unidade que não cabe mais fica na lista, com o motivo, e a pendência diz o
 * que fazer. Remover a unidade com escolhas pergunta antes, com o que se perde.
 *
 * O foco: ao abrir, a etapa não o toma. Removida uma unidade, ele vai ao "Adicionar item", que fica;
 * as folhas o devolvem a quem as abriu.
 */
export function EquipmentStep({ help, pending }: StepBodyProps) {
  const view = useEquipmentStepView(help)
  const draft = useOrdemStore(state => state.draft)
  const actions = useEquipmentActions()
  const [adding, setAdding] = useState(false)
  const [modifying, setModifying] = useState<string | null>(null)
  const [asked, setAsked] = useState<UnitView | null>(null)
  const [removed, setRemoved] = useState<{ text: string; turn: number } | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const target = pending.length > 0 ? view.firstPending : null
  const focusAdd = () => addButton.current?.focus()

  function removeNow(unit: UnitView) {
    actions.remove(unit.uid)
    setRemoved(previous => ({ text: `${unit.label} saiu da lista.`, turn: (previous?.turn ?? 0) + 1 }))
  }

  // A unidade removida leva o cartão dela, com o "Remover": o foco vai ao "Adicionar item", que fica.
  function remove(unit: UnitView) {
    if (unit.losses.length > 0) return setAsked(unit)
    flushSync(() => removeNow(unit))
    focusAdd()
  }

  const modsView = modifying ? getModsSheetView(draft, modifying) : null
  return (
    <div className="grid gap-6">
      <StepIntro
        title="Requisite o equipamento"
        lead="A patente diz quantos itens de cada categoria a Ordem libera para você, e a Força, quanto você carrega."
      />
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      <PatenteSection view={view.patente} pendingTarget={target === 'patente'} onPatente={actions.setPatente} />
      <StepSection title="Seus itens">
        <div role="group" aria-label="Seus itens" tabIndex={-1} data-pending-target={target === 'units' ? '' : undefined}>
          {view.units.length > 0 ? (
            <ul className="grid gap-3">
              {view.units.map(unit => (
                <UnitCard
                  key={unit.uid}
                  unit={unit}
                  target={target}
                  onRemove={remove}
                  onModify={setModifying}
                  onChoice={(choice, value) => actions.apply(current => choice.patch(current, value))}
                  onPower={actions.togglePower}
                />
              ))}
            </ul>
          ) : (
            <p className="text-small text-ink-muted">Nenhum item ainda. Adicione armas, proteções e o que mais a missão pedir.</p>
          )}
        </div>
        <div>
          <Button ref={addButton} icon={<Plus size={20} strokeWidth={1.75} />} onClick={() => setAdding(true)}>
            Adicionar item
          </Button>
        </div>
        <LiveRegion hidden turn={removed?.turn}>
          {removed?.text}
        </LiveRegion>
      </StepSection>
      {view.notices.map(notice => (
        <Callout key={notice.key} title={notice.title} text={notice.text}>
          {notice.elements && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {notice.elements.map(element => (
                <li key={element}>
                  <ElementLabel element={element} />
                </li>
              ))}
            </ul>
          )}
        </Callout>
      ))}
      {adding && <CatalogSheet draft={draft} help={help} patente={view.patente} onAdd={actions.add} onClose={() => setAdding(false)} />}
      {modsView && (
        <ModsSheet view={modsView} onToggleMod={actions.toggleModification} onToggleCurse={actions.toggleCurse} onClose={() => setModifying(null)} />
      )}
      {asked && (
        <Dialog
          {...describeRemoval(asked.label, asked.losses)}
          onConfirm={() => {
            removeNow(asked)
            setAsked(null)
          }}
          onCancel={() => setAsked(null)}
          onFocusAway={focusAdd}
        />
      )}
    </div>
  )
}
