import type { Ref } from 'react'
import { Star } from 'lucide-react'
import type { RollMode } from '@rpg/rules/systems/dnd5e/types/condition'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Section } from '../../../../core/ui/content/Section'
import { SegmentedControl, type SegmentedOption } from '../../../../core/ui/fields/SegmentedControl'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { describeModeSentence } from './recipeFormat'

const TABLE_MODES: readonly SegmentedOption<RollMode>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'advantage', label: 'Vantagem' },
  { value: 'disadvantage', label: 'Desvantagem' },
]

/**
 * "Vantagem e desvantagem", nas jogadas de d20. O Normal / Vantagem / Desvantagem da mesa é a
 * circunstância que a ficha não conhece (o Mestre, o Ataque Descuidado, a ação Ajudar): entra como
 * mais uma fonte do modo (`withTableMode`), pela regra da pág. 175, e vale só enquanto a folha está
 * aberta. A Inspiração gasta (pág. 127) vem por cima: o "Usar", com Inspiração e sem ela gasta aqui,
 * e o "Devolver", depois do gasto. Nenhum dos dois muda o número: o aviso do modo, no "O que rolar",
 * diz o que resultou, e o leitor de tela ouve a frase nova a cada troca.
 */
export function TableCircumstance({
  entry, tableMode, onTableMode, canUseInspiration, canReturnInspiration, onUseInspiration, onReturnInspiration,
  inspireRef, returnRef,
}: {
  /** A jogada com a mesa e a Inspiração já somadas ao modo. */
  entry: RollGuideEntry
  tableMode: RollMode
  onTableMode: (mode: RollMode) => void
  canUseInspiration: boolean
  canReturnInspiration: boolean
  onUseInspiration: () => void
  onReturnInspiration: () => void
  inspireRef: Ref<HTMLButtonElement>
  returnRef: Ref<HTMLButtonElement>
}) {
  return (
    <Section title="Vantagem e desvantagem" level={3}>
      <ChangeAnnouncer text={describeModeSentence(entry)} />
      <SegmentedControl label="Vantagem ou desvantagem da mesa" options={TABLE_MODES} value={tableMode} onValueChange={onTableMode} />
      <p className="text-small text-ink-muted">
        O Mestre ou a cena dá vantagem ou impõe desvantagem? Marque aqui; a ficha junta com o que ela já sabe.
      </p>
      {canUseInspiration && (
        <Button ref={inspireRef} className="justify-self-start" icon={<Star size={18} strokeWidth={1.75} />} onClick={onUseInspiration}>
          Usar inspiração
        </Button>
      )}
      {canReturnInspiration && (
        <LinkButton ref={returnRef} className="justify-self-start" onClick={onReturnInspiration}>
          Devolver a inspiração
        </LinkButton>
      )}
    </Section>
  )
}
