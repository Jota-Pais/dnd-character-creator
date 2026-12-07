import { describe, it, expect, afterEach, vi } from 'vitest'
import { useRef, useState } from 'react'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { handleBack } from '../../../navigation/back'
import { Sheet, type SheetHandle } from '../Sheet'

afterEach(() => {
  cleanup()
})

function Opener({ onFocusAway, keepOpener = true }: { onFocusAway?: () => void; keepOpener?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {(keepOpener || !open) && <button onClick={() => setOpen(true)}>Abrir a Fúria</button>}
      <button>Outro</button>
      {open && (
        <Sheet title="Fúria" onClose={() => setOpen(false)} onFocusAway={onFocusAway}>
          <p>Em batalha, você luta com ferocidade.</p>
          <button>Entrar em fúria</button>
        </Sheet>
      )}
    </>
  )
}

describe('Sheet', () => {
  it('abre com o foco no "Fechar", tem o título no nome e devolve o foco a quem abriu', async () => {
    render(<Opener />)
    const opener = screen.getByRole('button', { name: 'Abrir a Fúria' })
    await userEvent.click(opener)
    const sheet = screen.getByRole('dialog', { name: 'Fúria' })
    expect(sheet).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('fecha na cortina, não no toque dentro dela', async () => {
    render(<Opener />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir a Fúria' }))
    const sheet = screen.getByRole('dialog')
    fireEvent.click(screen.getByText('Em batalha, você luta com ferocidade.'))
    expect(sheet).toBeInTheDocument()
    fireEvent.click(sheet.parentElement!)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('o Tab circula dentro da folha, nos dois sentidos', async () => {
    render(<Opener />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir a Fúria' }))
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Entrar em fúria' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Entrar em fúria' })).toHaveFocus()
  })

  it('com initialFocus, o foco entra no campo, e volta a quem abriu ao fechar', async () => {
    function Damage() {
      const [open, setOpen] = useState(false)
      const fieldRef = useRef<HTMLInputElement>(null)
      return (
        <>
          <button onClick={() => setOpen(true)}>Registrar dano</button>
          {open && (
            <Sheet title="Pontos de vida" onClose={() => setOpen(false)} initialFocus={fieldRef}>
              <input ref={fieldRef} aria-label="Quanto de dano" />
            </Sheet>
          )}
        </>
      )
    }
    render(<Damage />)
    const opener = screen.getByRole('button', { name: 'Registrar dano' })
    await userEvent.click(opener)
    expect(screen.getByRole('textbox', { name: 'Quanto de dano' })).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('quem abriu sumiu: o foco vai à onFocusAway, nunca ao body', async () => {
    const onFocusAway = vi.fn()
    render(<Opener keepOpener={false} onFocusAway={onFocusAway} />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir a Fúria' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(onFocusAway).toHaveBeenCalledTimes(1)
  })

  it('o Esc fecha só a de cima; o voltar do Android também', async () => {
    function Two() {
      const [top, setTop] = useState(true)
      const [bottom, setBottom] = useState(true)
      return (
        <>
          {bottom && (
            <Sheet title="Bênção" onClose={() => setBottom(false)}>
              <p>Até três criaturas.</p>
            </Sheet>
          )}
          {top && (
            <Sheet title="O que rolar" onClose={() => setTop(false)}>
              <p>1d4.</p>
            </Sheet>
          )}
        </>
      )
    }
    render(<Two />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'O que rolar' })).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Bênção' })).toBeInTheDocument()

    act(() => {
      expect(handleBack()).toBe(true)
    })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Sheet — o passo seguinte dentro da mesma folha', () => {
  function Received({ onClose = () => {} }: { onClose?: () => void }) {
    const [spell, setSpell] = useState<string | null>(null)
    return (
      <Sheet
        title={spell ?? 'Recebeu uma magia?'}
        onClose={onClose}
        onBack={spell ? () => setSpell(null) : undefined}
        backLabel="Voltar à lista de magias"
      >
        {spell ? <p>Até três criaturas somam 1d4.</p> : <button onClick={() => setSpell('Bênção')}>Bênção</button>}
      </Sheet>
    )
  }

  it('o "←" do cabeçalho volta um passo; no primeiro, ele some e o foco vai ao título', async () => {
    render(<Received />)
    expect(screen.queryByRole('button', { name: 'Voltar à lista de magias' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Bênção' }))
    expect(screen.getByRole('dialog', { name: 'Bênção' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Voltar à lista de magias' }))
    expect(screen.getByRole('dialog', { name: 'Recebeu uma magia?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Voltar à lista de magias' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Recebeu uma magia?' })).toHaveFocus()
  })

  it('o voltar do Android volta um passo antes de fechar; o Esc fecha a folha', async () => {
    const onClose = vi.fn()
    render(<Received onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Bênção' }))
    act(() => {
      handleBack()
    })
    expect(screen.getByRole('dialog', { name: 'Recebeu uma magia?' })).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    act(() => {
      handleBack()
    })
    expect(onClose).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Bênção' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('quem usa leva o foco ao título do passo novo', async () => {
    function Detail() {
      const sheet = useRef<SheetHandle>(null)
      return (
        <Sheet ref={sheet} title="Bênção" onClose={() => {}}>
          <button onClick={() => sheet.current?.focusTitle()}>Ver o detalhe</button>
        </Sheet>
      )
    }
    render(<Detail />)
    await userEvent.click(screen.getByRole('button', { name: 'Ver o detalhe' }))
    expect(screen.getByRole('heading', { name: 'Bênção' })).toHaveFocus()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <main>
        <Sheet title="Bênção" onClose={() => {}} onBack={() => {}}>
          <p>Até três criaturas somam 1d4.</p>
        </Sheet>
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
