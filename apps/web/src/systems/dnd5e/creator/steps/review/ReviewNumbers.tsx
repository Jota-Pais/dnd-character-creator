import { useState } from 'react'
import type { HpMethod } from '@rpg/rules/systems/dnd5e/types/character'
import { Button } from '../../../../../core/ui/actions/Button'
import { Note } from '../../../../../core/ui/content/Note'
import { Stat } from '../../../../../core/ui/content/Stat'
import { StatGrid } from '../../../../../core/ui/content/StatGrid'
import { SheetSummary } from '../../../../../core/ui/creator/SheetSummary'
import { SegmentedControl } from '../../../../../core/ui/fields/SegmentedControl'
import { ChangeAnnouncer } from '../../../../../core/ui/layers/ChangeAnnouncer'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import type { ReviewNumbersView } from './useReviewStepView'

const HP_METHODS: readonly { value: HpMethod; label: string }[] = [
  { value: 'average', label: 'Média' },
  { value: 'roll', label: 'Rolar' },
]

/** Rolar de novo e voltar à média apagam as rolagens, e por isso perguntam antes, como na etapa Atributos. */
const REROLL: ChangeQuestion = {
  title: 'Rolar de novo?',
  text: 'As rolagens de agora saem, e o PV muda.',
  confirmLabel: 'Rolar de novo',
  cancelLabel: 'Manter as rolagens',
}
const TO_AVERAGE: ChangeQuestion = {
  title: 'Usar a média?',
  text: 'As rolagens de agora saem, e o PV muda.',
  confirmLabel: 'Usar a média',
  cancelLabel: 'Manter as rolagens',
}

/** O número que ainda não dá para calcular: o traço à vista, e as palavras para o leitor de tela. */
function NoValue() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">sem valor ainda</span>
    </>
  )
}

/**
 * O topo da Revisão: o nome, a linha e os números em grade (`SheetSummary`), e os pontos de vida
 * acima do 1º nível, pela média ou pelos dados, como na Revisão de hoje. O PV novo vai à região viva
 * (`ChangeAnnouncer`): ele só muda no número.
 */
export function ReviewNumbers({ numbers }: { numbers: ReviewNumbersView }) {
  const setHpMethod = useCharacterStore(state => state.setHpMethod)
  const rollHpForLevel = useCharacterStore(state => state.rollHpForLevel)
  const [asked, setAsked] = useState<{ question: ChangeQuestion; apply: () => void } | null>(null)
  const hp = numbers.hp

  const rollAll = () => hp?.levels.forEach(level => rollHpForLevel(level))

  function pickMethod(method: HpMethod) {
    if (!hp || method === hp.method) return
    const apply = () => setHpMethod(method)
    if (hp.rolled) setAsked({ question: TO_AVERAGE, apply })
    else apply()
  }

  return (
    <div className="grid gap-4">
      <ChangeAnnouncer text={numbers.hpAnnouncement} />
      <SheetSummary name={numbers.name} unnamed={numbers.unnamed} line={numbers.line}>
        <StatGrid>
          {numbers.stats.map(stat => (
            <Stat key={stat.label} label={stat.label} value={stat.value ?? <NoValue />} />
          ))}
        </StatGrid>
        {numbers.incomplete && <p className="text-meta text-ink-faint">Os números com — dependem do que ainda falta escolher.</p>}
      </SheetSummary>
      {hp && (
        <div className="grid gap-2">
          <p className="text-small text-ink-muted">Pontos de vida depois do 1º nível</p>
          <SegmentedControl label="Pontos de vida depois do 1º nível" options={HP_METHODS} value={hp.method} onValueChange={pickMethod} />
          {hp.method === 'roll' && (
            <Button className="justify-self-start" onClick={hp.rolled ? () => setAsked({ question: REROLL, apply: rollAll }) : rollAll}>
              {hp.rolled ? 'Rolar de novo' : 'Rolar os dados de vida'}
            </Button>
          )}
          {hp.rolls && <p className="text-small text-ink-muted">{hp.rolls}</p>}
          {hp.otherClasses && <Note>{hp.otherClasses}</Note>}
        </div>
      )}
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
