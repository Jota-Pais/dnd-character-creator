import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { roll, sequenceRoller } from '@rpg/rules/core/dice'
import { axeViolations } from '../../../../test/axe'
import { BreakdownList } from '../BreakdownList'
import { Card } from '../Card'
import { DiceResult, type DiceRoll } from '../DiceResult'
import { Meter } from '../Meter'
import { RollLine } from '../RollLine'
import { Stat } from '../Stat'
import { StatGrid } from '../StatGrid'
import { UsesTrack } from '../UsesTrack'
import { VitalMeter } from '../VitalMeter'

afterEach(() => {
  cleanup()
  // O clipboard de mentira de cada teste: o jsdom não tem um.
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('StatGrid e Stat', () => {
  it('é uma lista de termos em que o rótulo vem antes do número', () => {
    render(
      <StatGrid>
        <Stat label="CA" value={16} />
        <Stat label="Iniciativa" value="+2" />
      </StatGrid>,
    )
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['CA', 'Iniciativa'])
    expect(screen.getAllByRole('term')[0].parentElement).toHaveTextContent('CA16')
    expect(screen.getAllByRole('definition').map(value => value.textContent)).toEqual(['16', '+2'])
  })

  it('o número que ainda não dá para calcular: o traço à vista, escondido do leitor de tela, que ouve "sem valor ainda"', () => {
    render(
      <StatGrid>
        <Stat label="PV" value={null} />
        <Stat label="CA" value={0} />
      </StatGrid>,
    )
    const [missing, zero] = screen.getAllByRole('definition')
    expect(missing).toHaveTextContent('—sem valor ainda')
    expect(missing.querySelector('[aria-hidden="true"]')).toHaveTextContent('—')
    expect(missing.querySelector('.sr-only')).toHaveTextContent('sem valor ainda')
    // O zero é número, não falta.
    expect(zero.textContent).toBe('0')
  })

  it('tocável, o bloco é um botão com o nome do número e do que abre; a linha de baixo fica no número', async () => {
    const open = vi.fn()
    const { container } = render(
      <StatGrid>
        <Stat label="CA" value={18} sub="era 16" onOpen={open} openLabel="Classe de Armadura 18, era 16: de onde vem" />
        <Stat label="Desloc." value="9 m" />
      </StatGrid>,
    )
    const button = screen.getByRole('button', { name: 'Classe de Armadura 18, era 16: de onde vem' })
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await userEvent.click(button)
    expect(open).toHaveBeenCalledTimes(1)
    // Um botão só: o bloco sem `onOpen` continua só número.
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['CA', 'Desloc.'])
    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('18era 16')
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('Meter', () => {
  it('é um medidor com o valor, os limites, o texto e a faixa; o valor fora fica no limite', () => {
    const { rerender } = render(<Meter label="Pontos de vida" value={9} max={20} band="mid" valueText="9 de 20 PV" />)
    const meter = screen.getByRole('meter', { name: 'Pontos de vida' })
    expect(meter).toHaveAttribute('aria-valuenow', '9')
    expect(meter).toHaveAttribute('aria-valuemin', '0')
    expect(meter).toHaveAttribute('aria-valuemax', '20')
    expect(meter).toHaveAttribute('aria-valuetext', '9 de 20 PV')
    expect(meter).toHaveAttribute('data-band', 'mid')

    rerender(<Meter label="Pontos de vida" value={-3} max={20} />)
    expect(meter).toHaveAttribute('aria-valuenow', '0')
    expect(meter).toHaveAttribute('data-band', 'ok')
  })
})

describe('VitalMeter', () => {
  it('o número com o máximo e a unidade, a barra com o valor por extenso e os botões ao lado', async () => {
    const { container } = render(
      <main>
        <VitalMeter
          label="Pontos de vida"
          value={9}
          max={14}
          unit="PV"
          band="mid"
          valueText="9 de 14 PV"
          aside={<span> +4 temp.</span>}
          actions={<button type="button">Registrar dano</button>}
          data-testid="vital"
        >
          <span>Exaustão 4: máximo 28 → 14</span>
        </VitalMeter>
      </main>,
    )
    expect(screen.getByTestId('vital-value')).toHaveTextContent('9')
    expect(screen.getByTestId('vital')).toHaveTextContent('9 / 14 PV +4 temp.')
    const meter = screen.getByRole('meter', { name: 'Pontos de vida' })
    expect(meter).toHaveAttribute('aria-valuetext', '9 de 14 PV')
    expect(meter).toHaveAttribute('data-band', 'mid')
    expect(screen.getByRole('button', { name: 'Registrar dano' })).toBeInTheDocument()
    expect(screen.getByText('Exaustão 4: máximo 28 → 14')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('a mudança acende o número no tom dela, e a chave nova o remonta (o pulso recomeça)', () => {
    const { rerender } = render(<VitalMeter label="PV" value={9} max={14} unit="PV" band="mid" valueText="9" data-testid="vital" />)
    const idle = screen.getByTestId('vital-value')
    expect(idle).not.toHaveAttribute('data-flash')
    rerender(<VitalMeter label="PV" value={6} max={14} unit="PV" band="mid" valueText="6" flash={{ tone: 'danger', key: 1 }} data-testid="vital" />)
    const hit = screen.getByTestId('vital-value')
    expect(hit).toHaveAttribute('data-flash', 'danger')
    expect(hit).not.toBe(idle)
    rerender(<VitalMeter label="PV" value={8} max={14} unit="PV" band="mid" valueText="8" flash={{ tone: 'success', key: 2 }} compact data-testid="vital" />)
    expect(screen.getByTestId('vital-value')).toHaveAttribute('data-flash', 'success')
    expect(screen.getByTestId('vital')).toHaveAttribute('data-compact')
  })
})

describe('UsesTrack', () => {
  function Rage() {
    const [available, setAvailable] = useState(2)
    return <UsesTrack label="Fúria" total={3} available={available} onSpend={() => setAvailable(n => n - 1)} onRecover={() => setAvailable(n => n + 1)} />
  }

  it('cada bolinha é um botão: a cheia gasta e a vazia recupera; o saldo vai no grupo e é anunciado', async () => {
    const { container } = render(<Rage />)
    expect(screen.getByRole('group', { name: 'Fúria: 2 de 3' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Gastar: Fúria' })).toHaveLength(2)
    const region = container.querySelector('[aria-live="polite"]')
    expect(region).toBeEmptyDOMElement()

    await userEvent.click(screen.getAllByRole('button', { name: 'Gastar: Fúria' })[0])
    expect(screen.getByRole('group', { name: 'Fúria: 1 de 3' })).toBeInTheDocument()
    expect(region).toHaveTextContent('Fúria: 1 de 3')

    await userEvent.click(screen.getAllByRole('button', { name: 'Recuperar: Fúria' })[0])
    expect(screen.getAllByRole('button', { name: 'Gastar: Fúria' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Recuperar: Fúria' })[0]).toHaveAttribute('data-state', 'empty')
  })
})

describe('BreakdownList', () => {
  it('uma linha por parcela e o total por último', () => {
    render(<BreakdownList items={[{ label: 'Força', value: '+3' }, { label: 'Proficiência', value: '+2' }]} total={{ label: 'Ataque', value: '+5' }} />)
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['Força', 'Proficiência', 'Ataque'])
    expect(screen.getAllByRole('definition').map(value => value.textContent)).toEqual(['+3', '+2', '+5'])
  })
})

const d20 = (face: number, notation = '1d20+5'): DiceRoll => ({
  record: roll(notation, { roller: sequenceRoller([face]), at: 1, id: `r${face}` }),
  natural: face,
  copyText: `Atletismo: ${face + 5}`,
})

/** As classes de animação do nó e dos filhos: todas precisam vir com `motion-safe:`. */
function animationClasses(root: Element): string[] {
  return [root, ...root.querySelectorAll('*')].flatMap(el => [...el.classList].filter(c => c.includes('animate-')))
}

describe('DiceResult', () => {
  it('a região viva existe antes da primeira rolagem; o resultado entra nela, com o total e os dados', () => {
    const { container, rerender } = render(<DiceResult roll={null} />)
    const region = container.querySelector('[aria-live="polite"]')
    expect(region).toBeEmptyDOMElement()

    rerender(<DiceResult roll={d20(12)} />)
    expect(region).toHaveTextContent('Total 17')
    expect(region).toHaveTextContent('Dados: 12 (+5)')
    expect(screen.getByText(/Dados:/)).toHaveClass('tabular-nums', 'lining-nums')
    expect(screen.queryByText(/natural/)).toBeNull()
  })

  it('cada rolagem entra no lugar da anterior, num nó novo: o pulo curto e o "Copiado." recomeçam', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const { container, rerender } = render(<DiceResult roll={d20(12)} />)
    const region = container.querySelector('[aria-live="polite"]')!
    const first = region.firstElementChild
    expect(first).toHaveClass('motion-safe:animate-roll-in')
    fireEvent.click(screen.getByRole('button', { name: 'Copiar resultado' }))
    expect(await screen.findByText('Copiado.')).toBeInTheDocument()

    rerender(<DiceResult roll={d20(13)} />)
    expect(region.firstElementChild).not.toBe(first)
    expect(region.firstElementChild).toHaveClass('motion-safe:animate-roll-in')
    expect(region).toHaveTextContent('Total 18')
    expect(screen.queryByText('Copiado.')).toBeNull()
  })

  it('com data-testid, a região o leva, e o total o leva com -total no fim', () => {
    render(<DiceResult roll={d20(12)} data-testid="roll" />)
    expect(screen.getByTestId('roll')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByTestId('roll-total')).toHaveTextContent('17')
  })

  it('o 20 natural brilha, e o 1 diz a frase da jogada; as linhas da jogada vêm embaixo', () => {
    const { rerender } = render(
      <DiceResult roll={d20(20)}>
        <p>Passou na CD 13.</p>
      </DiceResult>,
    )
    expect(screen.getByText('25')).toHaveAttribute('data-natural', '20')
    expect(screen.getByText('20 natural!')).toBeInTheDocument()
    expect(screen.getByText('Passou na CD 13.')).toBeInTheDocument()

    rerender(<DiceResult roll={{ ...d20(1), naturalOneText: '1 natural: erra automaticamente (pág. 196).' }} />)
    expect(screen.getByText('6')).toHaveAttribute('data-natural', '1')
    expect(screen.getByText('1 natural: erra automaticamente (pág. 196).')).toBeInTheDocument()
  })

  it('o 20 e o 1 só se mexem com movimento, e as estrelas do 20 o leitor de tela não lê', () => {
    const { container, rerender } = render(<DiceResult roll={d20(20)} />)
    const sparks = screen.getByText('20 natural!').parentElement!.querySelectorAll('svg[aria-hidden="true"]')
    expect(sparks).toHaveLength(2)
    // Com prefers-reduced-motion, nada se mexe: toda animação é `motion-safe:`.
    expect(animationClasses(container)).toContain('motion-safe:animate-nat20-spark')
    expect(animationClasses(container).every(c => c.startsWith('motion-safe:'))).toBe(true)

    rerender(<DiceResult roll={d20(1)} />)
    expect(screen.getByText('1 natural.')).toBeInTheDocument()
    expect(animationClasses(container)).toContain('motion-safe:data-[natural=1]:animate-nat1')
    expect(animationClasses(container).every(c => c.startsWith('motion-safe:'))).toBe(true)
  })

  it('sem d20 (o dano), nenhum destaque de natural', () => {
    render(<DiceResult roll={{ record: roll('2d6+3', { roller: sequenceRoller([6, 1]), at: 1 }), natural: null, copyText: 'x' }} />)
    expect(screen.getByText('10')).not.toHaveAttribute('data-natural')
    expect(screen.queryByText(/natural/)).toBeNull()
  })

  it('o crítico vem antes do total', () => {
    render(<DiceResult roll={{ record: roll('2d8+3', { roller: sequenceRoller([5, 7]), at: 1 }), natural: null, copyText: 'x', prefix: 'Crítico: ' }} />)
    expect(screen.getByText(/Total/)).toHaveTextContent('Crítico: Total 15')
  })

  it('o dado descartado da vantagem fica, riscado; o mantido não', () => {
    render(<DiceResult roll={{ record: roll('2d20kh1+5', { roller: sequenceRoller([4, 18]), at: 1 }), natural: 18, copyText: 'x' }} />)
    expect(screen.getByText('4')).not.toHaveAttribute('data-kept')
    expect(screen.getByText('18')).toHaveAttribute('data-kept')
    expect(screen.getByText('23')).not.toHaveAttribute('data-natural')
  })

  it('o negativo sai com o menos tipográfico', () => {
    render(<DiceResult roll={{ record: roll('1d20-2', { roller: sequenceRoller([9]), at: 1 }), natural: 9, copyText: 'x' }} />)
    expect(screen.getByText(/Dados:/)).toHaveTextContent('Dados: 9 (−2)')
  })

  it('copia o texto da rolagem e avisa; sem clipboard, o botão não aparece', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
    const { rerender } = render(<DiceResult roll={d20(12)} />)
    expect(screen.queryByRole('button', { name: 'Copiar resultado' })).toBeNull()

    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    rerender(<DiceResult roll={d20(13)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copiar resultado' }))
    expect(writeText).toHaveBeenCalledWith('Atletismo: 18')
    expect(await screen.findByText('Copiado.')).toBeInTheDocument()
  })

  it('se o navegador recusar a cópia, diz que não deu', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('negado'))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<DiceResult roll={d20(12)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copiar resultado' }))
    expect(await screen.findByText('Não deu para copiar.')).toBeInTheDocument()
  })
})

describe('RollLine', () => {
  it('tocável, é um botão com a jogada e a fórmula no nome, e a sublinha na descrição', async () => {
    const open = vi.fn()
    render(
      <Card list>
        <RollLine strong name="Espada longa" formula="+5 · 1d8 +3" sub="Toque para ver o que rolar" onOpen={open} end={<button type="button">Favorito</button>} />
        <RollLine name="Sabedoria" formula="1d20 +1" />
      </Card>,
    )
    const line = screen.getByRole('button', { name: 'Espada longa +5 · 1d8 +3' })
    expect(line).toHaveAccessibleDescription('Toque para ver o que rolar')
    expect(line).toHaveAttribute('aria-haspopup', 'dialog')
    expect(line).not.toContainElement(screen.getByRole('button', { name: 'Favorito' }))
    await userEvent.click(line)
    expect(open).toHaveBeenCalledTimes(1)
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.getByText('Sabedoria')).toBeInTheDocument()
  })
})

describe('os números no axe', () => {
  it('não têm violação', async () => {
    const { container } = render(
      <main>
        <StatGrid>
          <Stat label="CA" value={16} />
        </StatGrid>
        <Meter label="Pontos de vida" value={4} max={20} band="low" />
        <UsesTrack label="Fúria" total={3} available={1} onSpend={() => {}} onRecover={() => {}} />
        <BreakdownList items={[{ label: 'Força', value: '+3' }]} total={{ label: 'Ataque', value: '+3' }} />
        <DiceResult roll={d20(20)} data-testid="roll">
          <p>Passou na CD 13.</p>
        </DiceResult>
        <Card list>
          <RollLine name="Espada longa" formula="+5" sub="Toque para ver" onOpen={() => {}} />
          <RollLine name="Sabedoria" formula="1d20 +1" />
        </Card>
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
