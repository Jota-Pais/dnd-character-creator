import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChoiceGroup } from '../ChoiceGroup'

afterEach(() => {
  cleanup()
})

const ALLOWED = ['Atletismo', 'Intimidação', 'Percepção']

/**
 * As perícias da classe com uma marcada que não vale (Religião, fora da lista): desmarcada, ela sai
 * da lista. O "Outra etapa" leva o foco embora antes de tirar a opção, como faz quem a tira de fora.
 */
function Skills({ layout }: { layout: 'picks' | 'list' }) {
  const [chosen, setChosen] = useState<string[]>(['Religião'])
  const values = [...ALLOWED.slice(0, 1), ...chosen.filter(value => !ALLOWED.includes(value)), ...ALLOWED.slice(1)]
  const toggle = (value: string) => setChosen(previous => (previous.includes(value) ? previous.filter(item => item !== value) : [...previous, value]))
  return (
    <>
      <ChoiceGroup
        label="Perícias da classe"
        kind="checkbox"
        layout={layout}
        items={values.map(value => ({
          value,
          name: value,
          checked: chosen.includes(value),
          reason: ALLOWED.includes(value) ? undefined : 'Religião não está na lista da classe: desmarque.',
        }))}
        onToggle={toggle}
      />
      <button
        onClick={event => {
          event.currentTarget.focus()
          setChosen([])
        }}
      >
        Outra etapa
      </button>
    </>
  )
}

describe('o foco quando a opção focada sai do grupo', () => {
  it('nas pílulas, a desmarcada que sai passa o foco à que entrou no lugar', async () => {
    render(<Skills layout="picks" />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Religião' }))
    expect(screen.queryByRole('checkbox', { name: 'Religião' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Intimidação' })).toHaveFocus()
  })

  it('na lista, também', async () => {
    render(<Skills layout="list" />)
    await userEvent.click(screen.getByRole('checkbox', { name: /^Religião/ }))
    expect(screen.queryByRole('checkbox', { name: /^Religião/ })).toBeNull()
    expect(screen.getByRole('checkbox', { name: /^Intimidação/ })).toHaveFocus()
  })

  it('a opção que sai sem o foco não o puxa para o grupo', async () => {
    render(<Skills layout="picks" />)
    await userEvent.click(screen.getByRole('button', { name: 'Outra etapa' }))
    expect(screen.queryByRole('checkbox', { name: 'Religião' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Outra etapa' })).toHaveFocus()
  })
})
