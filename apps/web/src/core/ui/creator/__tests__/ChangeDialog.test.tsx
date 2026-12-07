import { describe, it, expect, afterEach, vi } from 'vitest'
import { useRef, useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { ChangeDialog } from '../ChangeDialog'
import { describeChoiceChange, useAskedChange } from '../changeQuestion'

afterEach(() => {
  cleanup()
})

/** A troca da classe, que pergunta antes porque apaga o Estilo de Luta. */
function Swap({ onApply }: { onApply: () => void }) {
  const asking = useAskedChange()
  return (
    <>
      <button onClick={() => asking.ask({ question: describeChoiceChange('Guerreiro', 'Mago', ['o Estilo de Luta']), apply: onApply })}>
        Mago
      </button>
      <ChangeDialog asking={asking} />
    </>
  )
}

/** A unidade que sai com o "Remover": o foco vai ao "Adicionar item", que fica. */
function Removal() {
  const asking = useAskedChange()
  const [kept, setKept] = useState(true)
  const add = useRef<HTMLButtonElement>(null)
  return (
    <>
      {kept && (
        <button
          onClick={() =>
            asking.ask({
              question: describeChoiceChange('Faca', 'nada', ['a maldição']),
              apply: () => setKept(false),
              focusAway: () => add.current?.focus(),
            })
          }
        >
          Remover
        </button>
      )}
      <button ref={add}>Adicionar item</button>
      <ChangeDialog asking={asking} />
    </>
  )
}

describe('a troca que pergunta antes', () => {
  it('sem pergunta, nada abre; perguntada, o diálogo diz o que se perde, com o foco no que mantém', async () => {
    render(<Swap onApply={() => {}} />)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Mago' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Trocar Guerreiro por Mago?' })
    expect(dialog).toHaveAccessibleDescription('A troca apaga o que dependia da escolha anterior: o Estilo de Luta.')
    expect(screen.getByRole('button', { name: 'Manter Guerreiro' })).toHaveFocus()
  })

  it('o "Manter" fecha sem trocar e devolve o foco; o verbo troca uma vez só e fecha', async () => {
    const onApply = vi.fn()
    render(<Swap onApply={onApply} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mago' }))
    await userEvent.click(screen.getByRole('button', { name: 'Manter Guerreiro' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(onApply).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Mago' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Mago' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por Mago' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(onApply).toHaveBeenCalledTimes(1)
  })

  it('a troca que leva quem abriu o diálogo manda o foco ao `focusAway`', async () => {
    render(<Removal />)
    await userEvent.click(screen.getByRole('button', { name: 'Remover' }))
    await userEvent.click(screen.getByRole('button', { name: 'Trocar por nada' }))
    expect(screen.queryByRole('button', { name: 'Remover' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Adicionar item' })).toHaveFocus()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<Swap onApply={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mago' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
