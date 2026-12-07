import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BookOpen } from 'lucide-react'
import { axeViolations } from '../../../../test/axe'
import { IconButton } from '../../actions/IconButton'
import { ChoiceFocus } from '../ChoiceFocus'
import { ChoiceGroup, type ChoiceItem } from '../ChoiceGroup'
import { Option } from '../Option'
import { Pick } from '../Pick'
import { Stepper } from '../Stepper'

afterEach(() => {
  cleanup()
})

describe('Option', () => {
  it('o nome é só o nome; a linha, o extra e o motivo descrevem', () => {
    render(
      <Option kind="radio" checked={false} onToggle={() => {}} name="Defesa" line="+1 na CA com armadura." extra="Ajuda: CA 16 → 17." reason="Escolha de novo no 10º nível." />,
    )
    const radio = screen.getByRole('radio', { name: 'Defesa' })
    expect(radio).toHaveAttribute('aria-checked', 'false')
    expect(radio).toHaveAccessibleDescription('+1 na CA com armadura. Ajuda: CA 16 → 17. Escolha de novo no 10º nível.')
  })

  it('o toque avisa quem usa e acende o marcador só ao marcar; o fim da animação apaga a marca', async () => {
    const toggle = vi.fn()
    const { rerender } = render(<Option kind="checkbox" checked={false} onToggle={toggle} name="Atletismo" />)
    const box = screen.getByRole('checkbox', { name: 'Atletismo' })
    await userEvent.click(box)
    expect(toggle).toHaveBeenCalledTimes(1)
    expect(box).toHaveAttribute('data-lit')
    fireEvent.animationEnd(box)
    expect(box).not.toHaveAttribute('data-lit')

    rerender(<Option kind="checkbox" checked onToggle={toggle} name="Atletismo" />)
    await userEvent.click(box)
    expect(toggle).toHaveBeenCalledTimes(2)
    expect(box).not.toHaveAttribute('data-lit')
  })

  it('bloqueada continua focável, não muda e mostra o motivo fora do botão', async () => {
    const toggle = vi.fn()
    render(<Option kind="radio" checked={false} onToggle={toggle} name="Proteção" disabled reason="O Campeão já te deu este estilo." />)
    const radio = screen.getByRole('radio', { name: 'Proteção' })
    expect(radio).toHaveAttribute('aria-disabled', 'true')
    await userEvent.tab()
    expect(radio).toHaveFocus()
    await userEvent.click(radio)
    expect(toggle).not.toHaveBeenCalled()
    const reason = screen.getByText('O Campeão já te deu este estilo.')
    expect(radio).not.toContainElement(reason)
    expect(radio).toHaveAccessibleDescription('O Campeão já te deu este estilo.')
  })

  it('a sugerida pela Ajuda sai em data-suggested', () => {
    render(<Option kind="radio" checked={false} onToggle={() => {}} name="Guerreiro" suggested />)
    expect(screen.getByRole('radio', { name: 'Guerreiro' })).toHaveAttribute('data-suggested')
  })

  it('o que fica ao lado sai fora do botão: não entra no nome nem na descrição, e o toque nele não marca', async () => {
    const toggle = vi.fn()
    const read = vi.fn()
    render(
      <Option
        kind="checkbox"
        checked={false}
        onToggle={toggle}
        name="Sono"
        line="1º nível · encantamento"
        end={<IconButton label="Ler Sono" onClick={read}><BookOpen size={22} /></IconButton>}
      />,
    )
    const box = screen.getByRole('checkbox', { name: 'Sono' })
    const end = screen.getByRole('button', { name: 'Ler Sono' })
    expect(box).not.toContainElement(end)
    expect(box).toHaveAccessibleDescription('1º nível · encantamento')
    await userEvent.click(end)
    expect(read).toHaveBeenCalledTimes(1)
    expect(toggle).not.toHaveBeenCalled()
    await userEvent.click(box)
    expect(toggle).toHaveBeenCalledTimes(1)
  })
})

describe('Pick', () => {
  it('é a pílula com o papel e o estado, e o bloqueio não deixa mudar', async () => {
    const toggle = vi.fn()
    const { rerender } = render(<Pick kind="checkbox" checked onToggle={toggle}>Atletismo</Pick>)
    const pick = screen.getByRole('checkbox', { name: 'Atletismo', checked: true })
    await userEvent.click(pick)
    expect(toggle).toHaveBeenCalledTimes(1)
    rerender(<Pick kind="checkbox" checked={false} onToggle={toggle} disabled>Atletismo</Pick>)
    await userEvent.click(pick)
    expect(toggle).toHaveBeenCalledTimes(1)
    expect(pick).toHaveAttribute('aria-disabled', 'true')
  })
})

const STYLES = ['Arquearia', 'Defesa', 'Duelismo', 'Proteção'] as const

/** Um grupo de rádio de verdade, com o toque do criador (a marcada sai; a nova troca). */
function Styles({ start = [] as string[], blocked = [] as string[], autoFocus = false, activation = 'auto' as 'auto' | 'manual' }) {
  const [chosen, setChosen] = useState<string[]>(start)
  const items: ChoiceItem<string>[] = STYLES.map(style => ({
    value: style,
    name: style,
    checked: chosen.includes(style),
    disabled: blocked.includes(style),
    reason: blocked.includes(style) ? `${style} já vem do Campeão.` : undefined,
  }))
  return (
    <ChoiceGroup
      title="Estilo de Luta"
      counter={{ chosen: chosen.length, total: 1 }}
      kind="radio"
      items={items}
      autoFocus={autoFocus}
      activation={activation}
      onToggle={value => setChosen(current => (current.includes(value) ? [] : [value]))}
    />
  )
}

describe('ChoiceGroup de rádio', () => {
  it('o grupo tem o nome do título e a descrição do contador, que vira "feito"', async () => {
    render(<Styles />)
    const group = screen.getByRole('radiogroup', { name: 'Estilo de Luta' })
    expect(group).toHaveAccessibleDescription('escolha 1')
    expect(screen.getByText('escolha 1')).toHaveAttribute('data-state', 'pending')
    await userEvent.click(screen.getByRole('radio', { name: 'Defesa' }))
    expect(group).toHaveAccessibleDescription('feito')
    expect(screen.getByText('feito')).toHaveAttribute('data-state', 'done')
  })

  it('o Tab entra na marcada; sem marcada, na primeira livre', () => {
    const { unmount } = render(<Styles start={['Duelismo']} />)
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([-1, -1, 0, -1])
    unmount()
    render(<Styles blocked={['Arquearia']} />)
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([-1, 0, -1, -1])
  })

  it('as setas marcam a vizinha livre, pulando a bloqueada e dando a volta', async () => {
    render(<Styles start={['Defesa']} blocked={['Duelismo']} />)
    const [archery, defense, , protection] = screen.getAllByRole('radio')
    await userEvent.tab()
    expect(defense).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(protection).toHaveFocus()
    expect(protection).toHaveAttribute('aria-checked', 'true')
    expect(defense).toHaveAttribute('aria-checked', 'false')
    await userEvent.keyboard('{ArrowRight}')
    expect(archery).toHaveFocus()
    expect(archery).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{ArrowUp}')
    expect(protection).toHaveFocus()
    expect(screen.getAllByRole('radio').filter(radio => radio.getAttribute('aria-checked') === 'true')).toEqual([protection])
  })

  it('com autoFocus, o foco vai à marcada ao montar', () => {
    render(<Styles start={['Duelismo']} autoFocus />)
    expect(screen.getByRole('radio', { name: 'Duelismo' })).toHaveFocus()
  })

  it('o contador diz o excesso de uma ficha antiga', () => {
    render(<ChoiceGroup title="Idiomas" counter={{ chosen: 3, total: 2 }} kind="checkbox" items={[]} onToggle={() => {}} />)
    expect(screen.getByText('desmarque 1')).toHaveAttribute('data-state', 'over')
  })

  it('com activation manual, as setas só levam o foco: quem marca é o Espaço, o Enter ou o toque', async () => {
    render(<Styles blocked={['Duelismo']} activation="manual" />)
    const [archery, defense, , protection] = screen.getAllByRole('radio')
    await userEvent.tab()
    expect(archery).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(defense).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(protection).toHaveFocus()
    expect(screen.getAllByRole('radio').some(radio => radio.getAttribute('aria-checked') === 'true')).toBe(false)
    await userEvent.keyboard(' ')
    expect(protection).toHaveAttribute('aria-checked', 'true')
    await userEvent.keyboard('{ArrowUp}{Enter}')
    expect(defense).toHaveAttribute('aria-checked', 'true')
    expect(protection).toHaveAttribute('aria-checked', 'false')
  })

  it('sem título à vista, o grupo leva o nome de label', () => {
    render(<ChoiceGroup label="Classes" kind="radio" items={[{ value: 'fighter', name: 'Guerreiro', checked: false }]} onToggle={() => {}} />)
    expect(screen.getByRole('radiogroup', { name: 'Classes' })).toBeInTheDocument()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('sem título à vista, o contador não aparece e serve só ao limite', () => {
    render(
      <ChoiceGroup
        label="Manobras"
        kind="checkbox"
        counter={{ chosen: 1, total: 1 }}
        limitReason="Já é 1: desmarque para trocar."
        items={[
          { value: 'parry', name: 'Aparar', checked: true },
          { value: 'feint', name: 'Finta', checked: false },
        ]}
        onToggle={() => {}}
      />,
    )
    const group = screen.getByRole('group', { name: 'Manobras' })
    expect(group).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByText(/feito/i)).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Finta' })).toHaveAccessibleDescription('Já é 1: desmarque para trocar.')
  })
})

describe('ChoiceGroup com o motivo do limite', () => {
  const MANEUVERS = ['Aparar', 'Ataque Ameaçador', 'Riposte', 'Finta']

  function Maneuvers() {
    const [chosen, setChosen] = useState<string[]>(['Aparar', 'Riposte'])
    return (
      <ChoiceGroup
        title="Manobras"
        counter={{ chosen: chosen.length, total: 2 }}
        kind="checkbox"
        limitReason="Já são 2: desmarque uma para trocar."
        items={MANEUVERS.map(name => ({ value: name, name, checked: chosen.includes(name) }))}
        onToggle={value => setChosen(current => (current.includes(value) ? current.filter(x => x !== value) : [...current, value]))}
      />
    )
  }

  it('cheia a escolha, as livres se bloqueiam com o motivo numa linha só; desmarcar libera', async () => {
    render(<Maneuvers />)
    expect(screen.getAllByText('Já são 2: desmarque uma para trocar.')).toHaveLength(1)
    const feint = screen.getByRole('checkbox', { name: 'Finta' })
    expect(feint).toHaveAttribute('aria-disabled', 'true')
    expect(feint).toHaveAccessibleDescription('Já são 2: desmarque uma para trocar.')
    expect(screen.getByRole('checkbox', { name: 'Aparar' })).not.toHaveAttribute('aria-disabled')
    await userEvent.click(feint)
    expect(feint).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Aparar' }))
    expect(screen.queryByText('Já são 2: desmarque uma para trocar.')).toBeNull()
    expect(feint).not.toHaveAttribute('aria-disabled')
    await userEvent.click(feint)
    expect(feint).toHaveAttribute('aria-checked', 'true')
  })
})

describe('ChoiceGroup de caixa em pílulas', () => {
  const SKILLS = ['Acrobacia', 'Atletismo', 'Intimidação', 'Percepção']

  function Skills() {
    const [chosen, setChosen] = useState<string[]>(['Atletismo', 'Percepção'])
    return (
      <ChoiceGroup
        title="Perícias"
        counter={{ chosen: chosen.length, total: 2 }}
        kind="checkbox"
        layout="picks"
        items={SKILLS.map(skill => {
          const checked = chosen.includes(skill)
          const full = chosen.length >= 2 && !checked
          return { value: skill, name: skill, checked, disabled: full, reason: full ? 'Já são 2: desmarque uma.' : undefined }
        })}
        onToggle={value => setChosen(current => (current.includes(value) ? current.filter(x => x !== value) : [...current, value]))}
      />
    )
  }

  it('é um grupo em que toda caixa recebe o Tab; o motivo repetido vem numa linha só, ligada às bloqueadas', async () => {
    render(<Skills />)
    const group = screen.getByRole('group', { name: 'Perícias' })
    const boxes = within(group).getAllByRole('checkbox')
    expect(boxes.every(box => box.tabIndex === 0)).toBe(true)
    expect(screen.getAllByText('Já são 2: desmarque uma.')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: 'Acrobacia' })).toHaveAccessibleDescription('Já são 2: desmarque uma.')
    expect(screen.getByRole('checkbox', { name: 'Intimidação' })).toHaveAccessibleDescription('Já são 2: desmarque uma.')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Atletismo' }))
    expect(screen.queryByText('Já são 2: desmarque uma.')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Intimidação' }))
    expect(screen.getByRole('checkbox', { name: 'Intimidação', checked: true })).toBeInTheDocument()
  })
})

describe('ChoiceFocus', () => {
  it('mostra o escolhido como título e o "Trocar"; com autoFocus, o foco vai ao título', async () => {
    const change = vi.fn()
    render(
      <ChoiceFocus name="Guerreiro" changeLabel="Trocar de classe" onChange={change} autoFocus>
        <p>Mestre das armas.</p>
      </ChoiceFocus>,
    )
    const title = screen.getByRole('heading', { level: 2, name: 'Guerreiro' })
    expect(title).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Trocar de classe' }))
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('sem autoFocus, não mexe no foco', () => {
    render(<ChoiceFocus name="Guerreiro" changeLabel="Trocar de classe" onChange={() => {}} />)
    expect(document.body).toHaveFocus()
  })

  it('dentro de uma seção, o título vem no nível e no tamanho pedidos', () => {
    render(<ChoiceFocus name="Sentinela" changeLabel="Trocar de talento" onChange={() => {}} headingLevel={5} size="heading" />)
    expect(screen.getByRole('heading', { level: 5, name: 'Sentinela' })).toHaveAttribute('data-size', 'heading')
  })
})

describe('Stepper', () => {
  function Level({ start = 1 }) {
    const [level, setLevel] = useState(start)
    return <Stepper label="Nível" value={level} min={1} max={20} onValueChange={setLevel} decreaseLabel="Diminuir o nível" increaseLabel="Aumentar o nível" />
  }

  it('o "+" e o "−" mudam o número, que a região viva diz com o nome', async () => {
    render(<Level />)
    expect(screen.getByRole('group', { name: 'Nível' })).toBeInTheDocument()
    const output = screen.getByRole('status')
    expect(output).toHaveTextContent('Nível 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar o nível' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar o nível' }))
    expect(output).toHaveTextContent('Nível 3')
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir o nível' }))
    expect(output).toHaveTextContent('Nível 2')
  })

  it('no limite, o botão se apaga e fica com o foco', async () => {
    render(<Level start={2} />)
    const minus = screen.getByRole('button', { name: 'Diminuir o nível' })
    await userEvent.click(minus)
    expect(minus).toHaveAttribute('aria-disabled', 'true')
    expect(minus).toHaveFocus()
    await userEvent.click(minus)
    expect(screen.getByRole('status')).toHaveTextContent('Nível 1')
  })

  it('o motivo à vista entra na descrição do botão apagado', () => {
    render(
      <>
        <Stepper
          label="Força"
          value={3}
          min={0}
          max={3}
          onValueChange={() => {}}
          decreaseLabel="Diminuir Força"
          increaseLabel="Aumentar Força"
          increaseDescribedBy="motivo"
        />
        <p id="motivo">3 é o máximo.</p>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Aumentar Força' })).toHaveAccessibleDescription('3 é o máximo.')
    expect(screen.getByRole('button', { name: 'Diminuir Força' })).not.toHaveAttribute('aria-describedby')
  })

  it('com o `format`, o valor é a posição nos degraus, e a tela mostra e diz o degrau', async () => {
    const STEPS = [0, 5, 10, 99]
    function Nex() {
      const [index, setIndex] = useState(1)
      return (
        <Stepper
          label="NEX"
          value={index}
          min={0}
          max={STEPS.length - 1}
          onValueChange={setIndex}
          decreaseLabel="Diminuir o NEX"
          increaseLabel="Aumentar o NEX"
          format={i => `${STEPS[i]}%`}
        />
      )
    }
    render(<Nex />)
    const output = screen.getByRole('status')
    expect(output).toHaveTextContent('NEX 5%')
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar o NEX' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar o NEX' }))
    expect(output).toHaveTextContent('NEX 99%')
    expect(screen.getByRole('button', { name: 'Aumentar o NEX' })).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('as escolhas no axe', () => {
  it('não têm violação, em nenhum estado', async () => {
    const { container } = render(
      <main>
        <Styles start={['Defesa']} blocked={['Proteção']} />
        <ChoiceGroup
          title="Perícias"
          counter={{ chosen: 2, total: 2 }}
          kind="checkbox"
          layout="picks"
          items={[
            { value: 'a', name: 'Atletismo', checked: true, suggested: true },
            { value: 'b', name: 'Acrobacia', checked: false, disabled: true, reason: 'Já são 2.' },
          ]}
          onToggle={() => {}}
        />
        <ChoiceGroup
          label="Magias"
          kind="checkbox"
          items={[
            {
              value: 'sleep',
              name: 'Sono',
              line: '1º nível · encantamento',
              checked: false,
              end: <IconButton label="Ler Sono" onClick={() => {}}><BookOpen size={22} /></IconButton>,
            },
          ]}
          onToggle={() => {}}
        />
        <ChoiceFocus name="Guerreiro" changeLabel="Trocar de classe" onChange={() => {}} />
        <Stepper label="Nível" value={1} min={1} max={20} onValueChange={() => {}} decreaseLabel="Diminuir o nível" increaseLabel="Aumentar o nível" />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
