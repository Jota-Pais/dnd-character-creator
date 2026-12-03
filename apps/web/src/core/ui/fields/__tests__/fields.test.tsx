import { describe, it, expect, vi, afterEach } from 'vitest'
import { useRef, useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { FilePicker, type FilePickerHandle } from '../FilePicker'
import { NumberField } from '../NumberField'
import { SearchField } from '../SearchField'
import { SegmentedControl } from '../SegmentedControl'
import { Switch } from '../Switch'
import { TextAreaField } from '../TextAreaField'
import { TextField } from '../TextField'

afterEach(() => {
  cleanup()
})

/** Um campo de texto com o estado dele, como a tela o usa. */
function Controlled({ onValue }: { onValue?: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <TextField
      label="Nome"
      hint="Pode ficar para depois."
      value={value}
      onValueChange={next => {
        setValue(next)
        onValue?.(next)
      }}
    />
  )
}

describe('TextField', () => {
  it('o rótulo à vista dá o nome, a dica descreve, e o texto digitado chega a quem usa', async () => {
    const onValue = vi.fn()
    render(<Controlled onValue={onValue} />)
    const input = screen.getByRole('textbox', { name: 'Nome' })
    expect(input).toHaveAccessibleDescription('Pode ficar para depois.')
    expect(input).not.toHaveAttribute('aria-invalid')
    await userEvent.type(input, 'Borin')
    expect(input).toHaveValue('Borin')
    expect(onValue).toHaveBeenLastCalledWith('Borin')
  })

  it('a região do erro existe antes do erro; com ele, a caixa fica inválida e descrita pelo erro', () => {
    const { rerender } = render(<TextField label="E-mail" value="" onValueChange={() => {}} />)
    const input = screen.getByRole('textbox', { name: 'E-mail' })
    const region = document.getElementById(`${input.id}-erro`)
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toBeEmptyDOMElement()

    rerender(<TextField label="E-mail" value="" onValueChange={() => {}} error="Escreva o e-mail." />)
    expect(document.getElementById(`${input.id}-erro`)).toBe(region)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Escreva o e-mail.')
  })

  it('o mesmo erro numa tentativa nova entra num parágrafo novo, para ser dito de novo', () => {
    const { rerender } = render(<TextField label="E-mail" value="" onValueChange={() => {}} error="Escreva o e-mail." errorKey={1} />)
    const first = screen.getByText('Escreva o e-mail.')
    rerender(<TextField label="E-mail" value="" onValueChange={() => {}} error="Escreva o e-mail." errorKey={1} />)
    expect(screen.getByText('Escreva o e-mail.')).toBe(first)
    rerender(<TextField label="E-mail" value="" onValueChange={() => {}} error="Escreva o e-mail." errorKey={2} />)
    expect(screen.getByText('Escreva o e-mail.')).not.toBe(first)
  })

  it('a descrição de quem usa se soma à dica, e o que vem ao lado fica fora do nome', () => {
    render(
      <>
        <p id="aviso">O nome aparece na lista de personagens.</p>
        <TextField
          label="Senha"
          type="password"
          value=""
          onValueChange={() => {}}
          hint="Pelo menos 8 caracteres."
          aria-describedby="aviso"
          end={<button type="button">Mostrar</button>}
        />
      </>,
    )
    const input = screen.getByLabelText('Senha')
    expect(input).toHaveAccessibleDescription('Pelo menos 8 caracteres. O nome aparece na lista de personagens.')
    expect(screen.getByRole('button', { name: 'Mostrar' })).toBeInTheDocument()
  })
})

describe('NumberField', () => {
  it('abre o teclado numérico e entrega o menos do celular como o do teclado', () => {
    const onValue = vi.fn()
    render(<NumberField label="Quanto?" value="" onValueChange={onValue} />)
    const input = screen.getByRole('textbox', { name: 'Quanto?' })
    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveAttribute('autocomplete', 'off')
    fireEvent.change(input, { target: { value: '−7' } })
    expect(onValue).toHaveBeenLastCalledWith('-7')
    fireEvent.change(input, { target: { value: '–3' } })
    expect(onValue).toHaveBeenLastCalledWith('-3')
    fireEvent.change(input, { target: { value: '+5' } })
    expect(onValue).toHaveBeenLastCalledWith('+5')
  })
})

describe('SearchField', () => {
  function Search() {
    const [query, setQuery] = useState('')
    return <SearchField label="Buscar regra" value={query} onValueChange={setQuery} />
  }

  it('é uma caixa de busca; com texto, o ✕ limpa e devolve o foco à caixa', async () => {
    render(<Search />)
    const box = screen.getByRole('searchbox', { name: 'Buscar regra' })
    expect(screen.queryByRole('button', { name: 'Limpar a busca' })).not.toBeInTheDocument()
    await userEvent.type(box, 'caído')
    await userEvent.click(screen.getByRole('button', { name: 'Limpar a busca' }))
    expect(box).toHaveValue('')
    expect(box).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Limpar a busca' })).not.toBeInTheDocument()
  })
})

describe('TextAreaField', () => {
  it('é a caixa de várias linhas, com o rótulo', async () => {
    const onValue = vi.fn()
    render(<TextAreaField label="Anotações" value="" onValueChange={onValue} />)
    const box = screen.getByRole('textbox', { name: 'Anotações' })
    expect(box.tagName).toBe('TEXTAREA')
    await userEvent.type(box, 'a')
    expect(onValue).toHaveBeenLastCalledWith('a')
  })
})

describe('Switch', () => {
  it('é uma chave com o nome do rótulo; o toque na chave ou no rótulo pede o contrário', async () => {
    const change = vi.fn()
    render(<Switch label="Caído" description="Metade do deslocamento para levantar." checked={false} onCheckedChange={change} />)
    const toggle = screen.getByRole('switch', { name: 'Caído' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(toggle).toHaveAccessibleDescription('Metade do deslocamento para levantar.')
    await userEvent.click(toggle)
    expect(change).toHaveBeenLastCalledWith(true)
    await userEvent.click(screen.getByText('Caído'))
    expect(change).toHaveBeenCalledTimes(2)
  })

  it('ligada diz aria-checked, e o toque pede para desligar', async () => {
    const change = vi.fn()
    render(<Switch label="Caído" checked onCheckedChange={change} />)
    const toggle = screen.getByRole('switch', { name: 'Caído', checked: true })
    await userEvent.click(toggle)
    expect(change).toHaveBeenLastCalledWith(false)
  })

  it('apagada continua focável e não muda, nem pelo rótulo', async () => {
    const change = vi.fn()
    render(<Switch label="Enfeitiçado" description="Você está imune." checked={false} onCheckedChange={change} disabled />)
    const toggle = screen.getByRole('switch', { name: 'Enfeitiçado' })
    expect(toggle).toHaveAttribute('aria-disabled', 'true')
    await userEvent.tab()
    expect(toggle).toHaveFocus()
    await userEvent.keyboard(' ')
    await userEvent.click(toggle)
    await userEvent.click(screen.getByText('Enfeitiçado'))
    expect(change).not.toHaveBeenCalled()
  })
})

describe('SegmentedControl', () => {
  const OPTIONS = [
    { value: 'damage', label: 'Dano' },
    { value: 'heal', label: 'Cura' },
    { value: 'temp', label: 'PV temporários' },
  ] as const

  function Mode({ start = 'damage' }: { start?: string }) {
    const [value, setValue] = useState<string>(start)
    return <SegmentedControl label="O que aplicar" options={OPTIONS} value={value} onValueChange={setValue} />
  }

  it('é um grupo de rádio: só o marcado recebe o Tab, e o toque marca', async () => {
    render(<Mode />)
    expect(screen.getByRole('radiogroup', { name: 'O que aplicar' })).toBeInTheDocument()
    const [damage, heal, temp] = screen.getAllByRole('radio')
    expect(damage).toHaveAttribute('aria-checked', 'true')
    expect([damage, heal, temp].map(radio => radio.tabIndex)).toEqual([0, -1, -1])
    await userEvent.click(heal)
    expect(heal).toHaveAttribute('aria-checked', 'true')
    expect(damage).toHaveAttribute('aria-checked', 'false')
    expect([damage, heal, temp].map(radio => radio.tabIndex)).toEqual([-1, 0, -1])
  })

  it('as setas marcam o vizinho e levam o foco, dando a volta', async () => {
    render(<Mode />)
    const [damage, heal, temp] = screen.getAllByRole('radio')
    await userEvent.tab()
    expect(damage).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(heal).toHaveFocus()
    expect(heal).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(damage).toHaveFocus()
    expect(damage).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{ArrowLeft}')
    expect(temp).toHaveFocus()
    expect(temp).toHaveAttribute('aria-checked', 'true')
  })

  it('sem nenhum marcado, o primeiro recebe o Tab', () => {
    render(<Mode start="none" />)
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([0, -1, -1])
  })
})

describe('os campos no axe', () => {
  it('não têm violação, em nenhum estado', async () => {
    const { container } = render(
      <main>
        <TextField label="Nome" value="" onValueChange={() => {}} hint="Pode ficar para depois." />
        <TextField label="E-mail" value="borin@" onValueChange={() => {}} error="Escreva o e-mail inteiro." />
        <TextField label="Conta" value="borin@exemplo.com" onValueChange={() => {}} readOnly />
        <NumberField label="Quanto?" value="-7" onValueChange={() => {}} />
        <SearchField label="Buscar regra" value="caído" onValueChange={() => {}} />
        <TextAreaField label="Anotações" value="" onValueChange={() => {}} />
        <Switch label="Caído" checked onCheckedChange={() => {}} />
        <Switch label="Enfeitiçado" description="Você está imune." checked={false} onCheckedChange={() => {}} disabled />
        <SegmentedControl label="Entrar ou criar conta" options={[{ value: 'a', label: 'Entrar' }, { value: 'b', label: 'Criar conta' }]} value="a" onValueChange={() => {}} />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('FilePicker', () => {
  it('fica escondido; o botão de quem usa o abre, e o arquivo escolhido chega, com o campo vazio de novo', async () => {
    const onFile = vi.fn()
    function Import() {
      const picker = useRef<FilePickerHandle>(null)
      return (
        <>
          <button onClick={() => picker.current?.open()}>Importar ficha</button>
          <FilePicker ref={picker} accept="application/json,.json" onFile={onFile} />
        </>
      )
    }
    const { container } = render(<Import />)
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    expect(input).not.toBeVisible()
    expect(input).toHaveAttribute('accept', 'application/json,.json')
    const click = vi.spyOn(input, 'click')
    await userEvent.click(screen.getByRole('button', { name: 'Importar ficha' }))
    expect(click).toHaveBeenCalledTimes(1)

    const file = new File(['{}'], 'borin.json', { type: 'application/json' })
    fireEvent.change(input, { target: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
    expect(input.value).toBe('')
  })

  it('sem arquivo (o seletor cancelado), nada chega', () => {
    const onFile = vi.fn()
    const { container } = render(<FilePicker accept=".json" onFile={onFile} />)
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [] } })
    expect(onFile).not.toHaveBeenCalled()
  })
})
