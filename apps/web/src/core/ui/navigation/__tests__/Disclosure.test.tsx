import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { Disclosure } from '../Disclosure'
import { HelpButton } from '../HelpButton'
import { useDisclosure } from '../useDisclosure'

afterEach(() => {
  cleanup()
})

const NEXT_LEVELS = 'Ver as características dos próximos níveis'

/** O "?" de um cartão de ação: o botão no canto, o texto embaixo, na largura toda. */
function ActionCard() {
  const help = useDisclosure()
  return (
    <article>
      <div className="flex">
        <h3 className="font-sans">Esquivar</h3>
        <HelpButton label="O que é: Esquivar" {...help.button} />
      </div>
      <p {...help.panel}>Até o começo do seu próximo turno, toda jogada de ataque contra você tem desvantagem se você puder ver o atacante.</p>
    </article>
  )
}

describe('Disclosure (o "ver mais")', () => {
  it('abre e fecha o texto embaixo pelo aria-expanded, e o rótulo fica o mesmo', async () => {
    render(
      <Disclosure label={NEXT_LEVELS}>
        <p>2º nível: Ataque Descuidado e Sentido de Perigo.</p>
      </Disclosure>,
    )
    const button = screen.getByRole('button', { name: NEXT_LEVELS })
    const text = screen.getByText('2º nível: Ataque Descuidado e Sentido de Perigo.')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveAttribute('aria-controls', text.parentElement!.id)
    expect(text).not.toBeVisible()

    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName(NEXT_LEVELS)
    expect(text).toBeVisible()

    await userEvent.click(button)
    expect(text).not.toBeVisible()
  })

  it('pode começar aberto', () => {
    render(
      <Disclosure label={NEXT_LEVELS} defaultOpen>
        <p>2º nível: Ataque Descuidado e Sentido de Perigo.</p>
      </Disclosure>,
    )
    expect(screen.getByRole('button', { name: NEXT_LEVELS })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('2º nível: Ataque Descuidado e Sentido de Perigo.')).toBeVisible()
  })
})

describe('HelpButton com useDisclosure (o "?")', () => {
  it('o "?" no canto mostra a explicação embaixo, com o nome do que ela explica', async () => {
    render(<ActionCard />)
    const help = screen.getByRole('button', { name: 'O que é: Esquivar' })
    const text = screen.getByText(/toda jogada de ataque contra você tem desvantagem/)
    expect(help).toHaveAttribute('aria-expanded', 'false')
    expect(help).toHaveAttribute('aria-controls', text.id)
    expect(text).not.toBeVisible()
    await userEvent.click(help)
    expect(help).toHaveAttribute('aria-expanded', 'true')
    expect(text).toBeVisible()
  })
})

describe('Disclosure e HelpButton, no axe', () => {
  it('não têm violação, fechados e abertos', async () => {
    const { container } = render(
      <main>
        <Disclosure label={NEXT_LEVELS}>
          <p>2º nível: Ataque Descuidado e Sentido de Perigo.</p>
        </Disclosure>
        <ActionCard />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: NEXT_LEVELS }))
    await userEvent.click(screen.getByRole('button', { name: 'O que é: Esquivar' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
