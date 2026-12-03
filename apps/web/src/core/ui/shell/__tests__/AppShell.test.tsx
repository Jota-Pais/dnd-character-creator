import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { WizardFooter } from '../../creator/WizardFooter'
import { Sheet } from '../../layers/Sheet'
import { TopBar } from '../../navigation/TopBar'
import { AppShell } from '../AppShell'
import { Page } from '../Page'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** Layout falso (o jsdom não tem): a faixa do topo mede 64 px e a de baixo, 72. */
function fakeBars() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const height = this.matches('.sticky.top-0') ? 64 : this.matches('.sticky.bottom-0') ? 72 : 0
    return { top: 0, bottom: height, height, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
  })
}

function Screen() {
  return (
    <AppShell
      header={<TopBar title="Personagens" />}
      footer={<WizardFooter primaryLabel="Continuar" onPrimary={() => {}} onBack={() => {}} />}
    >
      <Page>
        <p>Borin, guerreiro anão</p>
      </Page>
    </AppShell>
  )
}

describe('AppShell', () => {
  it('a barra do topo, o conteúdo no main e a barra de baixo, nos papéis da página', () => {
    render(<Screen />)
    expect(within(screen.getByRole('banner')).getByRole('heading', { level: 1, name: 'Personagens' })).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByText('Borin, guerreiro anão')).toBeInTheDocument()
    expect(within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Continuar' })).toBeInTheDocument()
  })

  it('o foco nunca fica atrás das barras: o scroll-padding da página é a altura delas, com a folga; ao sair, volta', () => {
    fakeBars()
    const { unmount } = render(<Screen />)
    const root = document.documentElement
    expect(root.style.scrollPaddingTop).toBe('72px')
    expect(root.style.scrollPaddingBottom).toBe('80px')
    expect(root.style.getPropertyValue('--shell-top')).toBe('64px')
    unmount()
    expect(root.style.scrollPaddingTop).toBe('')
    expect(root.style.scrollPaddingBottom).toBe('')
  })

  it('sem barra (ou com `false`), nem faixa nem scroll-padding', () => {
    fakeBars()
    render(
      <AppShell header={false}>
        <p>Só o conteúdo</p>
      </AppShell>,
    )
    expect(screen.queryByRole('banner')).toBeNull()
    expect(document.documentElement.style.scrollPaddingTop).toBe('')
    expect(document.documentElement.style.scrollPaddingBottom).toBe('')
  })

  // A área segura é da casca: o body não a soma com a casca na tela (o index.css lê o data-app-shell;
  // app/__tests__/indexCss.test.ts), e o conteúdo sem a barra do topo desce da barra de status.
  it('marca a casca na página e, sem a barra do topo, o conteúdo leva a margem da barra de status', () => {
    const { container, rerender } = render(<Screen />)
    expect(container.firstElementChild).toHaveAttribute('data-app-shell')
    expect(screen.getByRole('main')).not.toHaveAttribute('data-top-inset')
    rerender(
      <AppShell>
        <p>Entrar</p>
      </AppShell>,
    )
    expect(screen.getByRole('main')).toHaveAttribute('data-top-inset')
  })

  it('anota o controle tocado: a folha devolve o foco a ele mesmo quando o toque não o deu (Safari)', async () => {
    function Opener() {
      const [open, setOpen] = useState(false)
      return (
        <AppShell>
          <button onClick={() => setOpen(true)}>Novo personagem</button>
          {open && (
            <Sheet title="Novo personagem" onClose={() => setOpen(false)}>
              <p>Escolha o sistema.</p>
            </Sheet>
          )}
        </AppShell>
      )
    }
    render(<Opener />)
    const opener = screen.getByRole('button', { name: 'Novo personagem' })
    // O toque do Safari: o botão tocado não fica com o foco.
    fireEvent.pointerDown(opener)
    expect(document.body).toHaveFocus()
    fireEvent.click(opener)
    expect(screen.getByRole('button', { name: 'Fechar' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(opener).toHaveFocus()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<Screen />)
    expect(await axeViolations(container)).toEqual([])
  })
})
