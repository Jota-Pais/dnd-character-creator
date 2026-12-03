import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HeartPulse, Sparkles, Swords } from 'lucide-react'
import { axeViolations } from '../../../../test/axe'
import { Tabs, TabPanel, type TabItem, type TabsPlacement } from '../Tabs'
import { adjacentTab } from '../tabNav'
import { useTabSwipe } from '../tabSwipe'

afterEach(() => {
  cleanup()
})

type Id = 'actions' | 'checks' | 'magic' | 'status'

const ITEMS: TabItem<Id>[] = [
  { id: 'actions', label: 'Ações', icon: <Swords size={22} strokeWidth={1.75} /> },
  { id: 'checks', label: 'Testes' },
  { id: 'magic', label: 'Magia', icon: <Sparkles size={22} strokeWidth={1.75} /> },
  { id: 'status', label: 'Estado', icon: <HeartPulse size={22} strokeWidth={1.75} /> },
]
const IDS = ITEMS.map(item => item.id)

/** A tela que usa as abas: o painel, a barra e a área do deslizar em volta dos dois. */
function Harness({ placement }: { placement?: TabsPlacement }) {
  const [tab, setTab] = useState<Id>('actions')
  const swipe = useTabSwipe(direction => {
    const next = adjacentTab(IDS, tab, direction)
    if (next) setTab(next)
  })
  return (
    <main>
      <div {...swipe} data-testid="area">
        <TabPanel idPrefix="demo" selected={tab}>
          <p>Conteúdo de {tab}</p>
        </TabPanel>
        <Tabs label="Seções da ficha" items={ITEMS} selected={tab} onSelect={setTab} placement={placement} idPrefix="demo" />
      </div>
    </main>
  )
}

const tab = (name: string) => screen.getByRole('tab', { name })
const selected = () => screen.getByRole('tab', { selected: true })

/** Um dedo arrastado de lado sobre `el`: toque, um movimento no meio do caminho e soltar. */
function swipe(el: Element, dx: number) {
  fireEvent.touchStart(el, { touches: [{ clientX: 200, clientY: 400 }] })
  fireEvent.touchMove(el, { touches: [{ clientX: 200 + dx / 2, clientY: 400 }] })
  fireEvent.touchEnd(el, { touches: [], changedTouches: [{ clientX: 200 + dx, clientY: 400 }] })
}

describe('Tabs', () => {
  it('a barra tem nome, a aba aberta nomeia o painel, e só ela entra no Tab', () => {
    render(<Harness />)
    const list = screen.getByRole('tablist', { name: 'Seções da ficha' })
    expect(list).toHaveAttribute('aria-orientation', 'horizontal')
    expect(list).toHaveAttribute('data-placement', 'bottom')
    const panel = screen.getByRole('tabpanel', { name: 'Ações' })
    expect(panel).toHaveTextContent('Conteúdo de actions')
    for (const item of ITEMS) {
      expect(tab(item.label)).toHaveAttribute('aria-controls', panel.id)
      expect(tab(item.label)).toHaveAttribute('tabindex', item.id === 'actions' ? '0' : '-1')
    }
    expect(selected()).toHaveTextContent('Ações')
  })

  it('o toque abre a aba, e o painel passa a ser dela', async () => {
    render(<Harness />)
    await userEvent.click(tab('Magia'))
    expect(selected()).toHaveTextContent('Magia')
    expect(tab('Magia')).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tabpanel', { name: 'Magia' })).toHaveTextContent('Conteúdo de magic')
  })

  it('as setas de lado abrem a vizinha com o foco nela, dando a volta; Home e End vão às pontas', async () => {
    render(<Harness />)
    await userEvent.tab()
    expect(tab('Ações')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(selected()).toHaveTextContent('Testes')
    expect(tab('Testes')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(selected()).toHaveTextContent('Estado')
    expect(tab('Estado')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(tab('Ações')).toHaveFocus()
    await userEvent.keyboard('{End}')
    expect(selected()).toHaveTextContent('Estado')
    // Para cima e para baixo ficam com a rolagem da página.
    await userEvent.keyboard('{ArrowUp}{ArrowDown}')
    expect(selected()).toHaveTextContent('Estado')
    // O Tab sai da barra para o que vem depois dela, sem passar pelas outras abas.
    await userEvent.tab()
    expect(document.body).toHaveFocus()
  })

  it('na lateral, a barra é vertical: andam as setas para cima e para baixo, e as de lado não', async () => {
    render(<Harness placement="side" />)
    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical')
    tab('Ações').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(selected()).toHaveTextContent('Testes')
    expect(tab('Testes')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
    expect(selected()).toHaveTextContent('Testes')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(selected()).toHaveTextContent('Estado')
  })

  it('deslizar o dedo na área vai à aba vizinha, sem dar a volta nas pontas', () => {
    render(<Harness />)
    const area = screen.getByTestId('area')
    swipe(area, -120)
    expect(selected()).toHaveTextContent('Testes')
    swipe(area, 120)
    swipe(area, 120)
    expect(selected()).toHaveTextContent('Ações')
    // Curto demais não troca.
    swipe(area, -40)
    expect(selected()).toHaveTextContent('Ações')
  })

  it('não tem violação do axe, embaixo, em cima e na lateral', async () => {
    for (const placement of ['bottom', 'top', 'side'] as const) {
      const { container, unmount } = render(<Harness placement={placement} />)
      expect(await axeViolations(container), placement).toEqual([])
      unmount()
    }
  })
})
