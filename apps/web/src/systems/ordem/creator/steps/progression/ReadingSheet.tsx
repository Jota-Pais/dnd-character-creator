import { Sheet } from '../../../../../core/ui/layers/Sheet'
import { ElementLabel } from '../../common/ElementLabel'
import type { ReadingView } from './reading'

/** A folha do "Ler": o texto inteiro do poder ou da trilha, sem sair da etapa. */
export function ReadingSheet({ reading, onClose }: { reading: ReadingView; onClose: () => void }) {
  return (
    <Sheet title={reading.title} onClose={onClose}>
      <div className="grid gap-3 font-sans text-body text-ink">
        {reading.lines.map((line, index) => (
          <p key={`${index}-${line.label ?? ''}`}>
            {line.label && <b className="font-semibold">{line.label}</b>}
            {line.label && (line.element || line.text) && ' '}
            {line.element && <ElementLabel element={line.element} />}
            {line.element && line.text && ' '}
            {line.text}
          </p>
        ))}
      </div>
    </Sheet>
  )
}
