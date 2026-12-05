import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { PendingSummary, type PendingSummaryItem } from '../PendingSummary'

afterEach(() => {
  cleanup()
})

type StepId = 'classe' | 'pericias'

const TWO: PendingSummaryItem<StepId>[] = [
  { step: 'classe', stepName: 'Classe', text: 'escolher o Estilo de Luta' },
  { step: 'pericias', stepName: 'Perícias e idiomas', text: 'escolher mais 1 perícia' },
]

describe('PendingSummary', () => {
  it('sem nada faltando, não aparece', () => {
    const { container } = render(<PendingSummary items={[]} onResolve={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('conta o que falta, no singular e no plural', () => {
    const { rerender } = render(<PendingSummary items={TWO.slice(0, 1)} onResolve={() => {}} />)
    expect(screen.getByText('Falta 1 coisa')).toBeInTheDocument()
    rerender(<PendingSummary items={TWO} onResolve={() => {}} />)
    expect(screen.getByText('Faltam 2 coisas')).toBeInTheDocument()
  })

  it('cada "Resolver" diz o que resolve e leva à etapa', async () => {
    const onResolve = vi.fn()
    render(<PendingSummary items={TWO} onResolve={onResolve} />)
    expect(screen.getByText('Classe: escolher o Estilo de Luta')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Resolver: Perícias e idiomas, escolher mais 1 perícia' }))
    expect(onResolve).toHaveBeenCalledWith('pericias')
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<PendingSummary items={TWO} onResolve={() => {}} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
