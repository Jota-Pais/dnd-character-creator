import { describe, it, expect, afterEach } from 'vitest'
import { createRef } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { LinkButton } from '../../actions/LinkButton'
import { Section } from '../Section'
import { Sheet } from '../../layers/Sheet'

afterEach(() => {
  cleanup()
})

describe('Section', () => {
  it('tem o título como cabeçalho, o controle ao lado e o conteúdo embaixo', async () => {
    const { container } = render(
      <Section title="Neste turno" action={<LinkButton>Novo turno</LinkButton>}>
        <p>Ação, Bônus, Movimento e Reação</p>
      </Section>,
    )
    const heading = screen.getByRole('heading', { level: 2, name: 'Neste turno' })
    expect(heading).not.toHaveAttribute('tabindex')
    expect(screen.getByRole('button', { name: 'Novo turno' })).toBeInTheDocument()
    expect(screen.getByText('Ação, Bônus, Movimento e Reação')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('com id, é destino de atalho: o título recebe o foco, fora do Tab', () => {
    const { container } = render(
      <Section title="Condições" id="play-conditions">
        <p>Caído</p>
      </Section>,
    )
    expect(container.querySelector('section')).toHaveAttribute('id', 'play-conditions')
    const heading = screen.getByRole('heading', { name: 'Condições' })
    expect(heading).toHaveAttribute('tabindex', '-1')
    heading.focus()
    expect(heading).toHaveFocus()
  })

  it('o headingRef chega ao título, que fica focável pelo código', () => {
    const ref = createRef<HTMLHeadingElement>()
    render(
      <Section title="Concentração" headingRef={ref} level={3}>
        <p>Bênção</p>
      </Section>,
    )
    expect(ref.current).toBe(screen.getByRole('heading', { level: 3, name: 'Concentração' }))
    expect(ref.current).toHaveAttribute('tabindex', '-1')
  })

  it('dentro de outro Section é uma subseção, com o título menor; a folha recomeça a contagem', () => {
    render(
      <Section title="Mago">
        <Section title="Truques" level={3}>
          <p>Luz</p>
        </Section>
        <Sheet title="Conjurar" onClose={() => {}}>
          <Section title="O que rolar" level={3}>
            <p>1d20 + 5</p>
          </Section>
        </Sheet>
      </Section>,
    )
    expect(screen.getByRole('heading', { name: 'Mago' })).not.toHaveAttribute('data-nested')
    expect(screen.getByRole('heading', { name: 'Truques' })).toHaveAttribute('data-nested')
    expect(screen.getByRole('heading', { name: 'O que rolar' })).not.toHaveAttribute('data-nested')
  })
})
