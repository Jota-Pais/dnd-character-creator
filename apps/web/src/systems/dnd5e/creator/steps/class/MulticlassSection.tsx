import { useEffect, useId, useRef, type Ref } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../../../../../core/ui/actions/Button'
import { Stepper } from '../../../../../core/ui/choice/Stepper'
import { Card } from '../../../../../core/ui/content/Card'
import { GainList } from '../../../../../core/ui/content/GainList'
import { PENDING_TARGET } from '../../../../../core/ui/creator/pendingTarget'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { AddedClassView, MulticlassView } from './multiclassView'

export interface MulticlassSectionProps {
  view: MulticlassView
  /** A classe que acabou de chegar pela folha: o nome dela leva o foco, porque a folha sumiu. */
  arrived: string | null
  /** O "Adicionar classe", que recebe o foco quando a classe removida leva o botão dela. */
  addRef: Ref<HTMLButtonElement>
  onAdd: () => void
  onLevel: (added: AddedClassView, level: number) => void
  onRemove: (added: AddedClassView) => void
}

/** Uma classe adicionada: o nome, os níveis nela, o que ela é e o "Remover". */
function AddedClassCard({ added, autoFocus, pendingTarget, onLevel, onRemove }: {
  added: AddedClassView
  autoFocus: boolean
  pendingTarget: boolean
  onLevel: MulticlassSectionProps['onLevel']
  onRemove: MulticlassSectionProps['onRemove']
}) {
  const title = useRef<HTMLHeadingElement>(null)
  const focusOnMount = useRef(autoFocus)

  useEffect(() => {
    if (focusOnMount.current) title.current?.focus()
  }, [])

  return (
    <Card as="li" className="grid gap-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h4 ref={title} tabIndex={-1} className="font-sans text-body font-semibold text-ink">
            {added.name}
          </h4>
          <p className="text-meta text-ink-faint">
            {added.limit}
          </p>
        </div>
        {/* Os níveis que passam do total (a ficha importada) se resolvem aqui: o "Resolver agora" vem ao "−". */}
        <div {...(pendingTarget ? { [PENDING_TARGET]: '' } : {})}>
          <Stepper
            label={`Níveis de ${added.name}`}
            value={added.level}
            min={1}
            max={added.maxLevel}
            onValueChange={level => onLevel(added, level)}
            decreaseLabel={`Diminuir os níveis de ${added.name}`}
            increaseLabel={`Aumentar os níveis de ${added.name}`}
          />
        </div>
      </div>
      <GainList items={added.gains} />
      <Button variant="ghost" icon={<Trash2 aria-hidden size={18} strokeWidth={1.75} />} onClick={() => onRemove(added)} className="justify-self-start">
        Remover {added.name}
      </Button>
    </Card>
  )
}

/**
 * A multiclasse na etapa Classe (fluxo F3): a divisão dos níveis, o pré-requisito da primeira classe,
 * um cartão por classe adicionada e o "Adicionar classe". Os níveis se dividem pelo contador de cada
 * adicionada, e a primeira fica com o resto, nunca menos de 1. O pré-requisito de atributo é texto:
 * a etapa Atributos vem depois, e quem o cobra é a Revisão.
 */
export function MulticlassSection({ view, arrived, addRef, onAdd, onLevel, onRemove }: MulticlassSectionProps) {
  const blockedId = useId()
  return (
    <StepSection title="Multiclasse">
      <p className="text-small text-ink-muted">{view.split}</p>
      {view.primaryPrerequisite && <p className="text-small text-ink-muted">{view.primaryPrerequisite}</p>}
      {view.added.length > 0 && (
        <ul className="grid gap-2">
          {view.added.map((added, index) => (
            <AddedClassCard
              key={added.classId}
              added={added}
              autoFocus={added.classId === arrived}
              pendingTarget={view.overBudget && index === 0}
              onLevel={onLevel}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
      <div className="grid justify-items-start gap-1">
        <Button
          ref={addRef}
          icon={<Plus aria-hidden size={18} strokeWidth={1.75} />}
          disabled={view.addBlocked !== null}
          aria-describedby={view.addBlocked ? blockedId : undefined}
          onClick={onAdd}
        >
          Adicionar classe
        </Button>
        {view.addBlocked && (
          <p id={blockedId} className="text-meta text-ink-faint">
            {view.addBlocked}
          </p>
        )}
      </div>
    </StepSection>
  )
}
