import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { PendingList } from '../PendingList'

afterEach(() => {
  cleanup()
})

/** A etapa com o grupo que falta marcado e o "Continuar", que abre a folha. */
function Step({ onSkip, items = ['Escolher mais 1 perícia'] }: { onSkip?: () => void; items?: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <main>
        <section data-pending-target>
          <h2>Perícias da classe</h2>
          <button role="checkbox" aria-checked="false" aria-disabled="true">
            Intimidação
          </button>
          <button role="checkbox" aria-checked="false">
            Acrobacia
          </button>
        </section>
        <button onClick={() => setOpen(true)}>Continuar</button>
      </main>
      {open && <PendingList items={items} onClose={() => setOpen(false)} onSkip={onSkip} />}
    </>
  )
}

describe('PendingList', () => {
  it('abre com o que falta, item a item', async () => {
    render(<Step items={['Escolher mais 1 perícia', 'Escolher a ferramenta da raça']} onSkip={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    const sheet = screen.getByRole('dialog', { name: 'Falta nesta etapa' })
    expect(within(sheet).getAllByRole('listitem').map(item => item.textContent)).toEqual([
      'Escolher mais 1 perícia',
      'Escolher a ferramenta da raça',
    ])
  })

  it('"Resolver agora" fecha a folha e leva o foco à primeira opção livre do item que falta', async () => {
    render(<Step onSkip={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Resolver agora' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Acrobacia' })).toHaveFocus()
  })

  it('"Deixar para depois" fecha a folha, avança e devolve o foco a quem a abriu', async () => {
    const onSkip = vi.fn()
    render(<Step onSkip={onSkip} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('O que ficar para depois aparece na lista de etapas e na Revisão.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Deixar para depois' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(onSkip).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Continuar' })).toHaveFocus()
  })

  it('na última etapa, sem "Deixar para depois"', async () => {
    render(<Step />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    const sheet = screen.getByRole('dialog', { name: 'Falta nesta etapa' })
    expect(within(sheet).getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual([
      'Fechar',
      'Resolver agora',
    ])
    expect(within(sheet).queryByText(/O que ficar para depois/)).toBeNull()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<Step onSkip={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
