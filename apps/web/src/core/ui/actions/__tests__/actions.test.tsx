import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Check, Undo2 } from 'lucide-react'
import { axeViolations } from '../../../../test/axe'
import { Button } from '../Button'
import { CardButton } from '../CardButton'
import { IconButton } from '../IconButton'
import { LinkButton } from '../LinkButton'
import { ToggleButton } from '../ToggleButton'

afterEach(() => {
  cleanup()
})

describe('Button', () => {
  it('é de tipo "button" por padrão: o toque age e não envia o formulário em volta', async () => {
    const click = vi.fn()
    const submit = vi.fn()
    render(
      <form onSubmit={e => { e.preventDefault(); submit() }}>
        <Button onClick={click}>Imprimir</Button>
      </form>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(click).toHaveBeenCalledTimes(1)
    expect(submit).not.toHaveBeenCalled()
  })

  it('o de envio envia', async () => {
    const submit = vi.fn()
    render(
      <form onSubmit={e => { e.preventDefault(); submit() }}>
        <Button type="submit" variant="primary">
          Entrar
        </Button>
      </form>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('apagado continua focável e anunciado, com o motivo, e não faz nada: nem o clique, nem o envio, nem o Enter no campo', async () => {
    const click = vi.fn()
    const submit = vi.fn()
    render(
      <form onSubmit={e => { e.preventDefault(); submit() }}>
        <label>
          Nome
          <input />
        </label>
        <Button type="submit" variant="primary" disabled aria-describedby="motivo" onClick={click}>
          Concluir
        </Button>
        <p id="motivo">Falta o nome.</p>
      </form>,
    )
    const button = screen.getByRole('button', { name: 'Concluir' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).not.toBeDisabled()
    expect(button).toHaveAccessibleDescription('Falta o nome.')

    await userEvent.tab()
    await userEvent.tab()
    expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.click(button)
    expect(click).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()

    await userEvent.type(screen.getByRole('textbox', { name: 'Nome' }), 'Borin{Enter}')
    expect(submit).not.toHaveBeenCalled()
  })

  it('aceso, não leva a marca de apagado', () => {
    render(<Button>Imprimir</Button>)
    expect(screen.getByRole('button', { name: 'Imprimir' })).not.toHaveAttribute('aria-disabled')
  })

  it('o ícone fica fora do nome, e a variante sai em data-variant (o secundário por padrão)', () => {
    render(
      <>
        <Button variant="primary" icon={<Check />}>
          Concluir
        </Button>
        <Button>Imprimir</Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Concluir' })).toHaveAttribute('data-variant', 'primary')
    expect(screen.getByRole('button', { name: 'Imprimir' })).toHaveAttribute('data-variant', 'secondary')
  })
})

describe('IconButton', () => {
  it('o nome é o rótulo, e o ícone não entra nele', async () => {
    const click = vi.fn()
    render(
      <IconButton label="Desfazer" onClick={click}>
        <Undo2 />
      </IconButton>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('apagado continua focável e não faz nada', async () => {
    const click = vi.fn()
    render(
      <IconButton label="Desfazer" disabled onClick={click}>
        <Undo2 />
      </IconButton>,
    )
    const button = screen.getByRole('button', { name: 'Desfazer' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    await userEvent.tab()
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(click).not.toHaveBeenCalled()
  })
})

describe('LinkButton', () => {
  it('age como botão e, apagado, não faz nada', async () => {
    const click = vi.fn()
    const { rerender } = render(<LinkButton onClick={click}>Trocar de classe</LinkButton>)
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    expect(click).toHaveBeenCalledTimes(1)

    rerender(
      <LinkButton disabled onClick={click}>
        Trocar de classe
      </LinkButton>,
    )
    const button = screen.getByRole('button', { name: 'Trocar de classe' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(button)
    expect(click).toHaveBeenCalledTimes(1)
  })
})

describe('ToggleButton', () => {
  it('diz o estado em aria-pressed e pede o contrário no toque, com o mesmo nome', async () => {
    const change = vi.fn()
    const { rerender } = render(
      <ToggleButton pressed={false} onPressedChange={change}>
        Ajuda
      </ToggleButton>,
    )
    const button = screen.getByRole('button', { name: 'Ajuda' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(change).toHaveBeenLastCalledWith(true)

    rerender(
      <ToggleButton pressed onPressedChange={change}>
        Ajuda
      </ToggleButton>,
    )
    expect(screen.getByRole('button', { name: 'Ajuda', pressed: true })).toBe(button)
    await userEvent.click(button)
    expect(change).toHaveBeenLastCalledWith(false)
  })
})

describe('os botões no axe', () => {
  it('não têm violação, em nenhum estado', async () => {
    const { container } = render(
      <main>
        <Button variant="primary">Continuar</Button>
        <Button variant="ghost" icon={<Check />}>
          Desmarcar
        </Button>
        <Button variant="danger" disabled aria-describedby="motivo">
          Excluir personagem
        </Button>
        <p id="motivo">A ficha está aberta no jogo.</p>
        <IconButton label="Voltar">
          <Undo2 />
        </IconButton>
        <IconButton label="Desfazer" disabled>
          <Undo2 />
        </IconButton>
        <LinkButton>Alterar</LinkButton>
        <ToggleButton pressed onPressedChange={() => {}}>
          Ajuda
        </ToggleButton>
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('CardButton', () => {
  it('o nome é o nome do botão, e a linha, a descrição; o toque age na hora, sem marcar nada', async () => {
    const onClick = vi.fn()
    render(<CardButton icon={<Check />} name="D&D 5e" line="Fantasia medieval." onClick={onClick} />)
    const card = screen.getByRole('button', { name: 'D&D 5e' })
    expect(card).toHaveAccessibleDescription('Fantasia medieval.')
    expect(card).toHaveAttribute('type', 'button')
    expect(card).not.toHaveAttribute('role')
    expect(card).not.toHaveAttribute('aria-checked')
    await userEvent.click(card)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <main>
        <CardButton name="D&D 5e" line="Fantasia medieval." />
        <CardButton name="Ordem Paranormal" />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
