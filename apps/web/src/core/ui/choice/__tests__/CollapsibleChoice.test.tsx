import { describe, it, expect, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { focusPendingTarget } from '../../creator/pendingTarget'
import { ChoiceGroup } from '../ChoiceGroup'
import { CollapsibleChoice } from '../CollapsibleChoice'

afterEach(() => {
  cleanup()
})

const SUBCLASSES = [
  { value: 'champion', name: 'Campeão' },
  { value: 'battle-master', name: 'Mestre de Batalha' },
  { value: 'eldritch-knight', name: 'Cavaleiro Arcano' },
]
const INVOCATIONS = [
  { value: 'agonizing-blast', name: 'Explosão Agonizante' },
  { value: 'devils-sight', name: 'Visão do Diabo' },
  { value: 'mask-of-many-faces', name: 'Máscara das Muitas Faces' },
]

/** As escolhas como o criador as trata: o rádio marcado não se desmarca; a caixa para no limite. */
function Levels({ subclass = [], invocations = [], broken = false }: { subclass?: string[]; invocations?: string[]; broken?: boolean }) {
  const [picked, setPicked] = useState(subclass)
  const [chosen, setChosen] = useState(invocations)
  const names = (list: typeof SUBCLASSES, ids: string[]) => list.filter(item => ids.includes(item.value)).map(item => item.name).join(', ')
  return (
    <>
      <CollapsibleChoice title="Arquétipo Marcial" meta="3º nível" counter={{ chosen: picked.length, total: 1 }} summary={names(SUBCLASSES, picked) || undefined} pendingTarget={picked.length === 0}>
        <ChoiceGroup
          label="Arquétipo Marcial"
          kind="radio"
          activation="manual"
          items={SUBCLASSES.map(item => ({ ...item, checked: picked.includes(item.value) }))}
          onToggle={value => setPicked([value])}
        />
      </CollapsibleChoice>
      <CollapsibleChoice
        title="Invocações Místicas"
        meta="2º nível"
        counter={{ chosen: chosen.length, total: 2 }}
        needsChange={broken}
        summary={names(INVOCATIONS, chosen) || undefined}
        pendingTarget={chosen.length < 2 || broken}
      >
        <ChoiceGroup
          label="Invocações Místicas"
          kind="checkbox"
          limitReason="Já são 2: desmarque uma para trocar."
          counter={{ chosen: chosen.length, total: 2 }}
          items={INVOCATIONS.map(item => ({ ...item, checked: chosen.includes(item.value) }))}
          onToggle={value =>
            setChosen(current => (current.includes(value) ? current.filter(id => id !== value) : current.length < 2 ? [...current, value] : current))
          }
        />
      </CollapsibleChoice>
    </>
  )
}

const section = (name: RegExp) => screen.getByRole('button', { name })

describe('CollapsibleChoice', () => {
  it('a que falta começa aberta, com o estado; a feita, fechada, com o escolhido no botão', () => {
    render(<Levels invocations={['agonizing-blast', 'devils-sight']} />)
    const archetype = section(/Arquétipo Marcial/)
    expect(archetype).toHaveAttribute('aria-expanded', 'true')
    expect(archetype).toHaveTextContent('3º nível')
    expect(archetype).toHaveTextContent('escolha 1')
    expect(screen.getByRole('radiogroup', { name: 'Arquétipo Marcial' })).toBeVisible()

    const invocations = section(/Invocações Místicas/)
    expect(invocations).toHaveAttribute('aria-expanded', 'false')
    expect(invocations).toHaveAccessibleName('2º nível Invocações Místicas Explosão Agonizante, Visão do Diabo feito')
    expect(screen.queryByRole('group', { name: 'Invocações Místicas' })).toBeNull()
  })

  it('completar a escolha fecha a seção e leva o foco ao botão dela; o toque no botão a abre de novo', async () => {
    render(<Levels />)
    await userEvent.click(screen.getByRole('radio', { name: 'Mestre de Batalha' }))
    const archetype = section(/Arquétipo Marcial/)
    expect(archetype).toHaveAttribute('aria-expanded', 'false')
    expect(archetype).toHaveTextContent('Mestre de Batalha')
    expect(archetype).toHaveTextContent('feito')
    expect(archetype).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    expect(archetype).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('radio', { name: 'Mestre de Batalha' })).toHaveAttribute('aria-checked', 'true')
  })

  it('trocar a marcada de uma escolha feita fecha a seção de novo; o rádio só marca com o toque, o Enter ou o Espaço', async () => {
    render(<Levels subclass={['champion']} />)
    const archetype = section(/Arquétipo Marcial/)
    await userEvent.click(archetype)
    const champion = screen.getByRole('radio', { name: 'Campeão' })
    champion.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('radio', { name: 'Mestre de Batalha' })).toHaveFocus()
    expect(archetype).toHaveAttribute('aria-expanded', 'true')

    await userEvent.keyboard(' ')
    expect(archetype).toHaveAttribute('aria-expanded', 'false')
    expect(archetype).toHaveTextContent('Mestre de Batalha')
    expect(archetype).toHaveFocus()
  })

  it('na de caixa, a seção fecha só com a escolha cheia; desmarcar uma a mantém aberta', async () => {
    render(<Levels subclass={['champion']} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Explosão Agonizante' }))
    const invocations = section(/Invocações Místicas/)
    expect(invocations).toHaveAttribute('aria-expanded', 'true')
    expect(invocations).toHaveTextContent('escolha 1')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Visão do Diabo' }))
    expect(invocations).toHaveAttribute('aria-expanded', 'false')
    expect(invocations).toHaveFocus()

    await userEvent.click(invocations)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Visão do Diabo' }))
    expect(invocations).toHaveAttribute('aria-expanded', 'true')
    expect(invocations).toHaveTextContent('escolha 1')
  })

  it('a escolha que muda com o foco perdido (o diálogo que a confirmou fechou) leva o foco ao botão da seção', () => {
    function Confirmed({ subclass }: { subclass: string }) {
      return (
        <CollapsibleChoice title="Arquétipo Marcial" meta="3º nível" counter={{ chosen: 1, total: 1 }} summary={subclass}>
          <ChoiceGroup
            label="Arquétipo Marcial"
            kind="radio"
            items={SUBCLASSES.map(item => ({ ...item, checked: item.name === subclass }))}
            onToggle={() => {}}
          />
        </CollapsibleChoice>
      )
    }
    const { rerender } = render(<Confirmed subclass="Campeão" />)
    expect(document.body).toHaveFocus()
    rerender(<Confirmed subclass="Mestre de Batalha" />)
    expect(section(/Arquétipo Marcial/)).toHaveFocus()
  })

  it('a escolha que muda com o foco em outro lugar da tela não o tira de lá', async () => {
    function Elsewhere({ subclass }: { subclass: string }) {
      return (
        <>
          <input aria-label="Nome" />
          <CollapsibleChoice title="Arquétipo Marcial" meta="3º nível" counter={{ chosen: 1, total: 1 }} summary={subclass}>
            <ChoiceGroup
              label="Arquétipo Marcial"
              kind="radio"
              items={SUBCLASSES.map(item => ({ ...item, checked: item.name === subclass }))}
              onToggle={() => {}}
            />
          </CollapsibleChoice>
        </>
      )
    }
    const { rerender } = render(<Elsewhere subclass="Campeão" />)
    const name = screen.getByRole('textbox', { name: 'Nome' })
    await userEvent.click(name)
    rerender(<Elsewhere subclass="Mestre de Batalha" />)
    expect(name).toHaveFocus()
  })

  it('cheia com o que trocar, diz "trocar" e fica aberta', () => {
    render(<Levels invocations={['agonizing-blast', 'devils-sight']} broken />)
    const invocations = section(/Invocações Místicas/)
    expect(invocations).toHaveAttribute('aria-expanded', 'true')
    expect(invocations).toHaveTextContent('trocar')
  })

  it('o "Resolver agora" leva o foco à primeira opção livre da aberta, ou ao botão da fechada', async () => {
    const { unmount } = render(<Levels invocations={['agonizing-blast']} />)
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('radio', { name: 'Campeão' })).toHaveFocus()
    unmount()

    render(<Levels subclass={['champion']} invocations={['agonizing-blast']} />)
    const invocations = section(/Invocações Místicas/)
    await userEvent.click(invocations)
    expect(invocations).toHaveAttribute('aria-expanded', 'false')
    expect(focusPendingTarget()).toBe(true)
    expect(invocations).toHaveFocus()
  })

  it('com pendingInside, aberta, o conteúdo marca o item exato; fechada, a seção marca o botão', async () => {
    render(
      <CollapsibleChoice title="Incremento no Valor de Habilidade" meta="4º nível" counter={{ chosen: 0, total: 1 }} pendingTarget pendingInside>
        <ChoiceGroup label="O que o incremento dá" kind="radio" items={[{ value: 'plus2', name: '+2 em um', checked: true }]} onToggle={() => {}} />
        <div data-pending-target="">
          <ChoiceGroup label="Atributo que ganha +2" kind="radio" items={[{ value: 'STR', name: 'Força', checked: false }]} onToggle={() => {}} />
        </div>
      </CollapsibleChoice>,
    )
    expect(focusPendingTarget()).toBe(true)
    expect(screen.getByRole('radio', { name: 'Força' })).toHaveFocus()

    const button = section(/Incremento no Valor de Habilidade/)
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    button.blur()
    expect(focusPendingTarget()).toBe(true)
    expect(button).toHaveFocus()
  })

  it('a que espera a vez começa fechada, com o estado, e se abre quando a de cima se completa', async () => {
    const RITUALS = [
      { value: 'arma-atroz', name: 'Arma Atroz' },
      { value: 'cicatrizacao', name: 'Cicatrização' },
    ]
    /** Dois espaços da mesma lista, como os rituais do Ocultista: o segundo espera o primeiro. */
    function Slots() {
      const [first, setFirst] = useState<string | null>(null)
      const [second, setSecond] = useState<string | null>(null)
      const slot = (title: string, chosen: string | null, onPick: (value: string) => void, queued: boolean) => (
        <CollapsibleChoice
          title={title}
          counter={{ chosen: chosen ? 1 : 0, total: 1 }}
          summary={RITUALS.find(item => item.value === chosen)?.name}
          queued={queued}
        >
          <ChoiceGroup
            label={title}
            kind="radio"
            activation="manual"
            items={RITUALS.map(item => ({ ...item, checked: item.value === chosen }))}
            onToggle={onPick}
          />
        </CollapsibleChoice>
      )
      return (
        <>
          {slot('Ritual 1', first, setFirst, false)}
          {slot('Ritual 2', second, setSecond, first === null)}
        </>
      )
    }
    render(<Slots />)
    const second = section(/Ritual 2/)
    expect(section(/Ritual 1/)).toHaveAttribute('aria-expanded', 'true')
    expect(second).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveTextContent('escolha 1')
    expect(screen.queryByRole('radiogroup', { name: 'Ritual 2' })).toBeNull()

    await userEvent.click(screen.getByRole('radio', { name: 'Arma Atroz' }))
    expect(section(/Ritual 1/)).toHaveAttribute('aria-expanded', 'false')
    expect(section(/Ritual 1/)).toHaveFocus()
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('radiogroup', { name: 'Ritual 2' })).toBeVisible()
  })

  it('a que espera a vez abre com o toque no botão, antes da vez', async () => {
    render(
      <CollapsibleChoice title="Ritual 2" counter={{ chosen: 0, total: 1 }} queued>
        <ChoiceGroup label="Ritual 2" kind="radio" items={[{ value: 'luz', name: 'Luz', checked: false }]} onToggle={() => {}} />
      </CollapsibleChoice>,
    )
    const button = section(/Ritual 2/)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('radio', { name: 'Luz' })).toBeVisible()
  })

  it('não tem violação do axe, aberta e fechada', async () => {
    const { container } = render(<Levels invocations={['agonizing-blast', 'devils-sight']} />)
    expect(await axeViolations(container)).toEqual([])
  })
})
