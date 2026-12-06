import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { SearchPicker, type SearchTexts } from '../SearchPicker'
import type { StepOption } from '../stepOption'
import { toChoiceItems } from '../choiceItems'
import { toMarkedItems } from '../markedItems'

const TEXTS: SearchTexts = {
  label: 'Buscar item',
  hint: 'Pelo nome ou pela linha.',
  found: count => (count === 0 ? 'Nenhum item encontrado.' : `${count} itens encontrados.`),
  more: count => `Mais ${count} itens: busque pelo nome.`,
}

const NAMES = ['Alfa', 'Beta', 'Gama', 'Delta', 'Épsilon', 'Zeta', 'Eta', 'Teta']

/** Uma lista de oito, com até três além das marcadas, e a escolha de dois. */
function Picker({ initial = [] as string[] }) {
  const [chosen, setChosen] = useState<string[]>(initial)
  const options: StepOption[] = NAMES.map((name, i) => ({
    value: name.toLowerCase(),
    name,
    line: i % 2 === 0 ? 'par' : 'ímpar',
    checked: chosen.includes(name.toLowerCase()),
  }))
  return (
    <SearchPicker
      title="Itens"
      kind="checkbox"
      counter={{ chosen: chosen.length, total: 2 }}
      options={options}
      onToggle={value =>
        setChosen(current => (current.includes(value) ? current.filter(v => v !== value) : current.length < 2 ? [...current, value] : current))
      }
      texts={TEXTS}
      limit={3}
    />
  )
}

afterEach(() => {
  cleanup()
})

describe('SearchPicker', () => {
  it('mostra até o limite e diz quantas faltam, por extenso', () => {
    render(<Picker />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(screen.getByText('Mais 5 itens: busque pelo nome.')).toBeInTheDocument()
  })

  it('a marcada fica no topo, e marcar não muda a ordem da lista', async () => {
    render(<Picker initial={['zeta']} />)
    const options = screen.getAllByRole('checkbox')
    expect(options[0]).toHaveAccessibleName(/Zeta/)
    expect(options).toHaveLength(4)
    await userEvent.click(screen.getByRole('checkbox', { name: /Beta/ }))
    expect(screen.getAllByRole('checkbox')[0]).toHaveAccessibleName(/Zeta/)
    expect(screen.getByRole('checkbox', { name: /Beta/ })).toHaveAttribute('aria-checked', 'true')
  })

  it('a busca acha no nome e na linha, e a região viva diz quantas achou', async () => {
    const { container } = render(<Picker />)
    const said = () => [...container.querySelectorAll('[aria-live]')].map(region => region.textContent)
    // A região da contagem existe antes da busca, sem dizer nada.
    expect(said().some(text => text?.includes('encontrad'))).toBe(false)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar item' }), 'ímpar')
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(said()).toContain('4 itens encontrados.')
  })

  it('a busca que não acha nada diz isso à vista, e as marcadas continuam no topo', async () => {
    render(<Picker initial={['alfa']} />)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar item' }), 'ômega')
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: /Alfa/ })).toHaveAttribute('aria-checked', 'true')
    // À vista, fora da região viva, que diz a mesma coisa ao leitor de tela.
    expect(screen.getAllByText('Nenhum item encontrado.').filter(text => !text.closest('[aria-live]'))).toHaveLength(1)
  })

  it('não tem violação do axe', async () => {
    const { container } = render(<Picker initial={['gama']} />)
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('as opções da etapa para o grupo de escolha', () => {
  it('a nota vem embaixo da linha, e o bloqueio leva o motivo', () => {
    const [item] = toChoiceItems([{ value: 'a', name: 'A', line: 'linha', note: 'nota', checked: false, disabled: true, reason: 'Já está na origem.' }])
    expect(item).toMatchObject({ value: 'a', name: 'A', line: 'linha', checked: false, disabled: true, reason: 'Já está na origem.' })
    expect(item?.extra).toBeTruthy()
    expect(toChoiceItems([{ value: 'b', name: 'B', checked: true }])[0]?.extra).toBeUndefined()
  })

  it('a opção marcada pela Ajuda leva a conta e o selo; sem nada a acrescentar, nada embaixo', () => {
    const [marked] = toMarkedItems([{ value: 'a', name: 'A', checked: false, suggested: true, badge: 'Sugestão do livro', fit: '+2 em Força.' }])
    expect(marked).toMatchObject({ value: 'a', suggested: true })
    expect(marked?.extra).toBeTruthy()
    expect(toMarkedItems([{ value: 'b', name: 'B', checked: false, suggested: false, badge: null, fit: null }])[0]?.extra).toBeUndefined()
  })
})
