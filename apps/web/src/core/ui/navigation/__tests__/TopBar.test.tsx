import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Undo2 } from 'lucide-react'
import { axeViolations } from '../../../../test/axe'
import { IconButton } from '../../actions/IconButton'
import { TopBar } from '../TopBar'

afterEach(() => {
  cleanup()
})

describe('TopBar', () => {
  it('no início, a marca e o título, que é o h1 da tela, sem "←"', () => {
    render(<TopBar title="Personagens" />)
    expect(screen.getByRole('banner')).toContainElement(screen.getByRole('heading', { level: 1, name: 'Personagens' }))
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('o "←" volta, com o nome do destino; as ações ficam à direita', async () => {
    const onBack = vi.fn()
    const undo = vi.fn()
    render(
      <TopBar
        title="Borin"
        onBack={onBack}
        backLabel="Voltar aos personagens"
        actions={
          <IconButton label="Desfazer" onClick={undo}>
            <Undo2 size={22} strokeWidth={1.75} />
          </IconButton>
        }
      />,
    )
    const [back, ...actions] = screen.getAllByRole('button')
    expect(back).toHaveAccessibleName('Voltar aos personagens')
    expect(actions.map(button => button.getAttribute('aria-label'))).toEqual(['Desfazer'])
    await userEvent.click(back)
    expect(onBack).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(undo).toHaveBeenCalledTimes(1)
  })

  it('o que vem embaixo fica na mesma faixa presa, depois da barra', () => {
    render(<TopBar title="Borin" onBack={() => {}} below={<p>14 / 14 PV</p>} />)
    const banner = screen.getByRole('banner')
    expect(banner).toContainElement(screen.getByText('14 / 14 PV'))
    expect(banner.lastElementChild).toHaveTextContent('14 / 14 PV')
  })

  it('sem o destino, o "←" se chama "Voltar"', () => {
    render(<TopBar title="Conta" onBack={() => {}} />)
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <>
        <TopBar title="Thorgrim Escudo-de-Ferro, o Inabalável" onBack={() => {}} />
        <main>
          <p>Conteúdo</p>
        </main>
      </>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
