import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { Button } from '../../actions/Button'
import { Avatar } from '../Avatar'
import { Badge } from '../Badge'
import { Callout } from '../Callout'
import { Card } from '../Card'
import { EmptyState } from '../EmptyState'
import { FeatureList } from '../FeatureList'
import { GainList } from '../GainList'
import { Note } from '../Note'
import { Ornament } from '../Ornament'
import { SystemEmblem } from '../SystemEmblem'
import { Term } from '../Term'

afterEach(() => {
  cleanup()
})

describe('Card', () => {
  it('é o elemento que quem usa pede, com os atributos dele', () => {
    render(
      <Card as="section" aria-labelledby="t">
        <h2 id="t" className="font-sans">
          Guerreiro
        </h2>
      </Card>,
    )
    expect(screen.getByRole('region', { name: 'Guerreiro' })).toBeInTheDocument()
  })
})

describe('GainList', () => {
  it('é uma lista de termos, com o rótulo e o valor de cada linha', () => {
    render(<GainList items={[{ label: 'Pontos de vida', value: '10 + Constituição' }, { label: 'Resistências', value: 'Força e Constituição' }]} />)
    expect(screen.getAllByRole('term').map(term => term.textContent)).toEqual(['Pontos de vida', 'Resistências'])
    expect(screen.getAllByRole('definition').map(value => value.textContent)).toEqual(['10 + Constituição', 'Força e Constituição'])
  })
})

describe('FeatureList', () => {
  it('põe o nome em negrito antes do texto; a dos próximos níveis é só a linha, e se marca', () => {
    const { rerender } = render(<FeatureList items={[{ name: 'Retomar o Fôlego', text: 'Recupere PV como ação bônus.' }]} />)
    const [item] = screen.getAllByRole('listitem')
    expect(item).toHaveTextContent('Retomar o Fôlego. Recupere PV como ação bônus.')
    expect(within(item).getByText('Retomar o Fôlego.').tagName).toBe('B')
    expect(screen.getByRole('list')).not.toHaveAttribute('data-later')

    rerender(<FeatureList later items={[{ name: '3º nível: Arquétipo Marcial' }]} />)
    expect(screen.getByRole('list')).toHaveAttribute('data-later')
    expect(screen.getByRole('listitem')).toHaveTextContent('3º nível: Arquétipo Marcial')
  })
})

describe('Callout', () => {
  it('tem o tom, o título em negrito com o texto na mesma linha e o que vem embaixo', () => {
    const { container, rerender } = render(
      <Callout title="Falta 1 coisa">
        <Button>Resolver</Button>
      </Callout>,
    )
    const callout = container.firstElementChild
    expect(callout).toHaveAttribute('data-tone', 'warning')
    expect(screen.getByText('Falta 1 coisa').tagName).toBe('STRONG')
    expect(screen.getByRole('button', { name: 'Resolver' })).toBeInTheDocument()

    rerender(<Callout tone="help" title="Ajuda ligada." text="Em destaque, as mais fáceis." />)
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'help')
    expect(screen.getByText(/Em destaque/).closest('p')).toHaveTextContent('Ajuda ligada. Em destaque, as mais fáceis.')
  })

  it('a lista embaixo do título, um item por linha; sem itens, nenhuma lista', () => {
    const { rerender } = render(<Callout tone="help" title="Ajuda ligada." items={['PV: 8 + 2 = 10.', 'CA: 10 + 3 = 13.']} />)
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['PV: 8 + 2 = 10.', 'CA: 10 + 3 = 13.'])
    rerender(<Callout tone="help" title="Ajuda ligada." items={[]} />)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})

describe('Badge, Note e Term', () => {
  it('o selo leva o tom; neutro sem dizer', () => {
    render(
      <>
        <Badge>proficiente</Badge>
        <Badge tone="suggested">Boa para começar</Badge>
      </>,
    )
    expect(screen.getByText('proficiente')).toHaveAttribute('data-tone', 'neutral')
    expect(screen.getByText('Boa para começar')).toHaveAttribute('data-tone', 'suggested')
  })

  it('a observação é um parágrafo; o termo é a definição com a explicação à vista', () => {
    render(
      <>
        <Note>O que a raça deixa escolher fica nas etapas seguintes.</Note>
        <p>
          <Term definition="quão difícil é te acertar">CA</Term>
        </p>
      </>,
    )
    expect(screen.getByText('O que a raça deixa escolher fica nas etapas seguintes.').tagName).toBe('P')
    expect(screen.getByText('CA').tagName).toBe('DFN')
    expect(screen.getByText('CA').parentElement).toHaveTextContent('CA — quão difícil é te acertar')
  })
})

describe('Avatar, SystemEmblem, Ornament e EmptyState', () => {
  it('o avatar e o ornamento são enfeite; o emblema com nome fala sozinho', () => {
    const { container } = render(
      <>
        <Avatar emblem="d20" />
        <Avatar>J</Avatar>
        <SystemEmblem emblem="sigil" label="Ordem Paranormal" />
        <Ornament />
      </>,
    )
    const hidden = container.querySelectorAll(':scope > [aria-hidden="true"]')
    expect(hidden).toHaveLength(3)
    expect(hidden[0]).toHaveAttribute('data-emblem', 'd20')
    expect(hidden[0].querySelector('svg')).toHaveAttribute('data-emblem', 'd20')
    expect(hidden[1]).toHaveTextContent('J')
    expect(screen.getByRole('img', { name: 'Ordem Paranormal' })).toHaveAttribute('data-emblem', 'sigil')
  })

  it('o vazio diz a frase e traz a ação', () => {
    render(<EmptyState action={<Button variant="primary">Criar meu primeiro personagem</Button>}>Nenhum personagem ainda.</EmptyState>)
    expect(screen.getByText('Nenhum personagem ainda.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar meu primeiro personagem' })).toBeInTheDocument()
  })
})

describe('o conteúdo no axe', () => {
  it('não tem violação', async () => {
    const { container } = render(
      <main>
        <Card>
          <GainList items={[{ label: 'Pontos de vida', value: '10' }]} />
          <FeatureList items={[{ name: 'Fúria', text: 'Em batalha, você luta com ferocidade.' }]} />
          <FeatureList later items={[{ name: '2º nível: Ataque Descuidado' }]} />
        </Card>
        <Callout title="Falta 1 coisa" text="Escolha o Estilo de Luta." />
        <Callout tone="help" title="Ajuda ligada." />
        <Note>Uma observação.</Note>
        <Badge tone="success">feita</Badge>
        <Badge tone="warning">faltam 2</Badge>
        <Term definition="quão difícil é te acertar">CA</Term>
        <Avatar emblem="sigil" />
        <SystemEmblem emblem="d20" label="D&D 5e" />
        <Ornament />
        <EmptyState>Nada encontrado.</EmptyState>
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
