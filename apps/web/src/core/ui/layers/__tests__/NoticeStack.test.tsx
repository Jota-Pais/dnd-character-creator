import { describe, it, expect, afterEach, vi } from 'vitest'
import { useRef, useState } from 'react'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { NoticeActions, NoticeButton, NoticeItem, NoticeRow, NoticeStack, type NoticeStackHandle } from '../NoticeStack'

afterEach(() => {
  cleanup()
})

type Notice = { text: string; lead?: string; standUp?: boolean }

function Harness({ onFocusAway }: { onFocusAway?: () => void }) {
  const [notices, setNotices] = useState<Notice[]>([])
  const [undoable, setUndoable] = useState(false)
  const stack = useRef<NoticeStackHandle>(null)
  const [focused, setFocused] = useState<boolean | null>(null)
  function show(next: Notice[], canUndo: boolean) {
    setNotices(next)
    setUndoable(canUndo)
  }
  return (
    <>
      <button onClick={() => show([{ text: 'Fúria: 2 de 3.' }], true)}>Entrar em fúria</button>
      <button onClick={() => show([{ text: 'Você acordou e continua Caído.', standUp: true }], false)}>Acordar</button>
      <button onClick={() => show([{ lead: 'Não foi feito:', text: 'sem usos de Fúria.' }], false)}>Sem usos</button>
      <button onClick={() => setFocused(stack.current?.focus() ?? null)}>Ir ao aviso</button>
      <p>{String(focused)}</p>
      <NoticeStack
        ref={stack}
        open={notices.length > 0}
        onUndo={undoable ? () => show([{ text: 'Desfeito.' }], false) : undefined}
        onDismiss={() => show([], false)}
        onFocusAway={onFocusAway}
      >
        {notices.map(n => (
          <NoticeItem key={n.text} lead={n.lead}>
            {n.text}
            {n.standUp && (
              <NoticeRow>
                <NoticeButton vanishes onClick={() => show([{ text: 'Levantou.' }], true)}>Levantar</NoticeButton>
              </NoticeRow>
            )}
          </NoticeItem>
        ))}
      </NoticeStack>
    </>
  )
}

describe('NoticeStack', () => {
  it('a região viva existe vazia antes do aviso; o aviso entra nela sem tomar o foco', async () => {
    render(<Harness />)
    const region = screen.getByRole('status')
    expect(region).toBeEmptyDOMElement()

    const rage = screen.getByRole('button', { name: 'Entrar em fúria' })
    await userEvent.click(rage)
    expect(region).toHaveTextContent('Fúria: 2 de 3.')
    expect(within(region).getByRole('button', { name: 'Desfazer' })).toBeInTheDocument()
    expect(within(region).getByRole('button', { name: 'Fechar aviso' })).toHaveTextContent('Fechar')
    expect(rage).toHaveFocus()
  })

  it('o começo que diz o tipo vem em negrito; sem o que desfazer, só o "Fechar"', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Sem usos' }))
    const region = screen.getByRole('status')
    expect(within(region).getByText('Não foi feito:').tagName).toBe('STRONG')
    expect(within(region).getByRole('listitem')).toHaveTextContent('Não foi feito: sem usos de Fúria.')
    expect(within(region).queryByRole('button', { name: 'Desfazer' })).toBeNull()
  })

  it('o "Desfazer" passa o foco ao "Fechar" do aviso que ficou; o "Fechar", à onFocusAway', async () => {
    const onFocusAway = vi.fn()
    render(<Harness onFocusAway={onFocusAway} />)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar em fúria' }))
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getByRole('status')).toHaveTextContent('Desfeito.')
    expect(screen.getByRole('button', { name: 'Fechar aviso' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(onFocusAway).toHaveBeenCalledTimes(1)
  })

  it('o botão do aviso que some com a própria ação passa o foco ao "Desfazer" do aviso novo', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Acordar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Levantar' }))
    expect(screen.getByRole('status')).toHaveTextContent('Levantou.')
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveFocus()
  })

  it('a tela leva o foco ao aviso quando ele existe; sem aviso, diz que não', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Ir ao aviso' }))
    expect(screen.getByText('false')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Entrar em fúria' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ir ao aviso' }))
    expect(screen.getByRole('button', { name: 'Desfazer' })).toHaveFocus()
    expect(screen.getByText('true')).toBeInTheDocument()
  })

  it('informa a altura ocupada no pé da tela, e 0 ao sair', () => {
    const onHeightChange = vi.fn()
    const { unmount } = render(<NoticeStack open={false} onDismiss={() => {}} onHeightChange={onHeightChange} />)
    expect(onHeightChange).toHaveBeenCalled()
    onHeightChange.mockClear()
    unmount()
    expect(onHeightChange).toHaveBeenLastCalledWith(0)
  })

  it('a escolha presa ao pé fica dentro do aviso dela, com os botões numa linha', () => {
    render(
      <NoticeStack open onDismiss={() => {}}>
        <NoticeItem>
          Você caiu a 0 PV em fúria.
          <NoticeActions>
            <NoticeRow>
              <NoticeButton onClick={() => {}}>Passei: fico com 1 PV</NoticeButton>
              <NoticeButton onClick={() => {}}>Falhei</NoticeButton>
            </NoticeRow>
          </NoticeActions>
        </NoticeItem>
      </NoticeStack>,
    )
    const pass = screen.getByRole('button', { name: 'Passei: fico com 1 PV' })
    const bar = pass.closest('[data-notice-actions]')
    expect(bar?.parentElement?.tagName).toBe('LI')
    expect(pass.parentElement).toHaveAttribute('data-notice-row')
    expect(within(pass.parentElement!).getAllByRole('button')).toHaveLength(2)
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <main>
        <NoticeStack open onUndo={() => {}} onDismiss={() => {}}>
          <NoticeItem lead="Regra em aberto:">o Mestre decide.</NoticeItem>
          <NoticeItem>
            Teste de concentração: CD 10.
            <NoticeActions>
              <NoticeRow>
                <NoticeButton onClick={() => {}}>Ver o que rolar</NoticeButton>
                <NoticeButton vanishes onClick={() => {}}>Falhei: encerrar</NoticeButton>
              </NoticeRow>
            </NoticeActions>
          </NoticeItem>
        </NoticeStack>
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
