import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SPELLS } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { axeViolations } from '../../../../../../test/axe'
import { describeSpellLine } from '../spellLine'
import { SHOWN_SPELLS, SpellPicker } from '../SpellPicker'

/** As magias de até o 5º nível, como nos Segredos Mágicos do bardo 10. */
const UP_TO_FIFTH = SPELLS.filter(spell => spell.level <= 5)

/** O seletor com as marcadas no estado, como a etapa: o toque marca e desmarca, até 2. */
function Picker({ initial = [] as string[] }) {
  const [picked, setPicked] = useState(initial)
  return (
    <SpellPicker
      title="Segredos Mágicos"
      kind="checkbox"
      counter={{ chosen: picked.length, total: 2 }}
      limitReason="Já são 2: desmarque uma para trocar."
      options={UP_TO_FIFTH.map(spell => ({
        value: spell.id,
        name: spell.name,
        line: describeSpellLine(spell),
        checked: picked.includes(spell.id),
      }))}
      onToggle={value => setPicked(current => (current.includes(value) ? current.filter(id => id !== value) : [...current, value]))}
    />
  )
}

const boxes = () => screen.getAllByRole('checkbox')
/** O nome da opção, que o botão tira do `aria-labelledby`. */
const nameOf = (box: HTMLElement) => document.getElementById(box.getAttribute('aria-labelledby') ?? '')?.textContent ?? ''
const names = () => boxes().map(nameOf)
/** A região viva da busca, só para o leitor de tela. */
const announced = (container: HTMLElement) => container.querySelector('.sr-only[aria-live]')?.textContent ?? null

afterEach(() => cleanup())

describe('o seletor de magias', () => {
  it('sem busca: as primeiras, e quantas faltam; a região viva nasce vazia', () => {
    const { container } = render(<Picker />)
    expect(boxes()).toHaveLength(SHOWN_SPELLS)
    expect(screen.getByText(`Mais ${UP_TO_FIFTH.length - SHOWN_SPELLS} magias: busque pelo nome, pelo nível ou pela classe.`)).toBeInTheDocument()
    expect(announced(container)).toBe('')
    expect(screen.getByRole('searchbox', { name: 'Buscar magia' })).toHaveAccessibleDescription('Pelo nome, pelo nível ("2º nível") ou pela classe ("Bardo").')
  })

  it('a busca acha pelo nome, pelo nível e pela classe, e diz quantas achou', async () => {
    const user = userEvent.setup()
    const { container } = render(<Picker />)
    const search = screen.getByRole('searchbox', { name: 'Buscar magia' })

    await user.type(search, 'bola')
    expect(boxes()).toHaveLength(1)
    expect(screen.getByRole('checkbox', { name: /Bola de Fogo/ })).toBeInTheDocument()
    expect(announced(container)).toBe('1 magia encontrada.')

    await user.clear(search)
    await user.type(search, '5o nivel bruxo')
    const warlockFifth = UP_TO_FIFTH.filter(spell => spell.level === 5 && spell.classes.includes('warlock'))
    expect(boxes()).toHaveLength(warlockFifth.length)
    expect(announced(container)).toBe(`${warlockFifth.length} magias encontradas.`)

    await user.clear(search)
    await user.type(search, 'xyz')
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByText('Nenhuma magia encontrada.', { selector: 'p:not(.sr-only)' })).toBeInTheDocument()
    expect(announced(container)).toBe('Nenhuma magia encontrada.')
  })

  it('marcar não muda a ordem e o foco fica na tocada; a busca seguinte a põe no topo', async () => {
    const user = userEvent.setup()
    render(<Picker />)
    const search = screen.getByRole('searchbox', { name: 'Buscar magia' })
    await user.type(search, 'fogo')
    const before = names()
    expect(before).toEqual(['Bola de Fogo', 'Escudo de Fogo', 'Fogo das Fadas', 'Muralha de Fogo', 'Raio de Fogo'])
    const last = boxes().at(-1)!
    await user.click(last)
    expect(last).toHaveAttribute('aria-checked', 'true')
    expect(last).toHaveFocus()
    expect(names()).toEqual(before)

    await user.clear(search)
    await user.type(search, 'luz')
    // A marcada fica no topo, mesmo sem casar com a busca.
    expect(names()).toEqual(['Raio de Fogo', 'Globos de Luz', 'Luz', 'Luz do Dia'])
    expect(boxes()[0]).toHaveAttribute('aria-checked', 'true')

    // Sem nada achado, a marcada continua no topo, e a lista diz que a busca não achou nada.
    await user.clear(search)
    await user.type(search, 'xyz')
    expect(names()).toEqual(['Raio de Fogo'])
    expect(screen.getByText('Nenhuma magia encontrada.', { selector: 'p:not(.sr-only)' })).toBeInTheDocument()
  })

  it('não tem violação do axe: sem busca, com busca e marcadas, e sem nada achado', async () => {
    const user = userEvent.setup()
    const { container } = render(<Picker initial={['fireball', 'counterspell']} />)
    expect(await axeViolations(container)).toEqual([])
    const search = screen.getByRole('searchbox', { name: 'Buscar magia' })
    await user.type(search, 'cura')
    expect(await axeViolations(container)).toEqual([])
    await user.clear(search)
    await user.type(search, 'xyz')
    expect(await axeViolations(container)).toEqual([])
  }, 30_000)
})
