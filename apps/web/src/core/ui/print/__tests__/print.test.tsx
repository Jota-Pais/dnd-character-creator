import { describe, it, expect, afterEach, vi } from 'vitest'
import { lazy } from 'react'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import { axeViolations } from '../../../../test/axe'
import { PrintEntry, PrintGrid, PrintNote, PrintSection } from '../PrintBlocks'
import { PrintFeature, PrintRuleEntry, PrintRuleParagraph } from '../PrintEntries'
import { PrintHeader, PrintLayout } from '../PrintLayout'
import { PrintRow, PrintTable } from '../PrintLists'
import { PrintBlank, PrintField, PrintStat, PrintTrack } from '../PrintNumbers'
import { PrintScreen } from '../PrintScreen'

const printPage = vi.hoisted(() => vi.fn())
vi.mock('../../../utils/print', () => ({ printPage }))

afterEach(() => {
  cleanup()
  printPage.mockClear()
})

/** Uma ficha pequena com cada peça, como os sistemas a montam. */
function Sample() {
  return (
    <PrintLayout header={<PrintHeader name="Krusk" lines={['Meio-Orc · Bárbaro 1 · Marinheiro']} emblem="d20" system="D&D 5e" />}>
      <PrintGrid cols={2}>
        <PrintStat label="Força" value="17" note="+3" />
        <PrintStat label="Pontos de vida" value="14" fill="Atuais" />
      </PrintGrid>
      <PrintSection title="Perícias">
        <PrintRow mark="filled" markLabel="proficiente" label="Atletismo (FOR)" value="+5" />
        <PrintRow mark="empty" markLabel="sem proficiência" label="Acrobacia (DES)" value="+2" note="(veterano)" />
      </PrintSection>
      <PrintSection title="Ataques" aside="CD 13">
        <PrintTable columns={[{ label: 'Ataque' }, { label: 'Bônus', align: 'right' }]} rows={[['Machado Grande', '+5']]} />
      </PrintSection>
      <PrintSection title="Recursos" flow>
        <PrintEntry term="Fúria" meta="(nv 1).">No seu turno, como ação bônus.</PrintEntry>
        <p>
          Usos: <PrintTrack count={2} label="Fúria" />
        </p>
        <PrintField label="Tendência" lines={2} />
        <p>
          PV temporários: <PrintBlank />
        </p>
        <PrintNote>● proficiente · ◉ bônus dobrado</PrintNote>
      </PrintSection>
      <PrintSection title="Verbetes" flow columns>
        <PrintRuleEntry
          title="Mãos Flamejantes"
          subtitle="1º nível de evocação"
          facts={[{ label: 'Tempo de Conjuração', value: '1 ação' }, { label: 'Alcance', value: 'Pessoal (cone de 4,5 metros)' }]}
        >
          <PrintRuleParagraph>Uma camada de chamas sai das pontas dos seus dedos.</PrintRuleParagraph>
          <PrintRuleParagraph label="Em níveis superiores.">O dano aumenta em 1d6.</PrintRuleParagraph>
        </PrintRuleEntry>
        <PrintFeature name="Defesa sem Armadura" meta="nível 1">
          <p>Sem armadura, sua CA é 10 + DES + CON.</p>
        </PrintFeature>
        <PrintFeature name="Ataque Extra" meta="nível 5" level={4} />
      </PrintSection>
    </PrintLayout>
  )
}

describe('as peças da ficha impressa', () => {
  it('o cabeçalho tem o nome no título e o sistema com o emblema na tinta da página', () => {
    render(<Sample />)
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' })).toBeInTheDocument()
    expect(screen.getByText('Meio-Orc · Bárbaro 1 · Marinheiro')).toBeInTheDocument()
    expect(screen.getByText('D&D 5e')).toBeInTheDocument()
  })

  it('a seção curta não se parte; a de texto corrido continua na folha seguinte', () => {
    render(<Sample />)
    const section = (name: string) => screen.getByRole('heading', { level: 2, name }).closest('section')!
    expect(section('Perícias')).not.toHaveAttribute('data-flow')
    expect(section('Recursos')).toHaveAttribute('data-flow')
    expect(within(section('Ataques')).getByText('CD 13')).toBeInTheDocument()
  })

  it('os números, as marcas e as bolinhas dizem o que são', () => {
    render(<Sample />)
    expect(screen.getByText('Força').closest('div')).toHaveTextContent('Força17+3')
    expect(screen.getByText(/^Atuais:/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'proficiente' })).toHaveAttribute('data-mark', 'filled')
    expect(screen.getByRole('img', { name: 'sem proficiência' })).toHaveAttribute('data-mark', 'empty')
    expect(screen.getByRole('img', { name: 'Fúria: 2' }).children).toHaveLength(2)
  })

  it('o verbete mostra o 0 com o espaço antes, como qualquer texto', () => {
    render(<PrintEntry term="Pontos de prestígio:">{0}</PrintEntry>)
    expect(screen.getByText(/^Pontos de prestígio:/).closest('p')).toHaveTextContent('Pontos de prestígio: 0', { normalizeWhitespace: false })
  })

  it('o verbete de regra: o nome é o título, a linha em itálico, os fatos com o rótulo e o texto em parágrafos', () => {
    render(<Sample />)
    const entry = screen.getByRole('heading', { level: 3, name: 'Mãos Flamejantes' }).closest('article')!
    expect(within(entry).getByText('1º nível de evocação')).toBeInTheDocument()
    expect(within(entry).getAllByRole('term').map(term => term.textContent)).toEqual(['Tempo de Conjuração:', 'Alcance:'])
    expect(within(entry).getAllByRole('definition').map(value => value.textContent)).toEqual(['1 ação', 'Pessoal (cone de 4,5 metros)'])
    // O rótulo do parágrafo em negrito, com o espaço antes do texto.
    expect(within(entry).getByText('Em níveis superiores.').tagName).toBe('STRONG')
    expect(within(entry).getByText('Em níveis superiores.').parentElement).toHaveTextContent('Em níveis superiores. O dano aumenta em 1d6.', { normalizeWhitespace: false })
  })

  it('o verbete curto: o nome é o título, a origem ao lado e o texto embaixo; sob um subtítulo, h4', () => {
    render(<Sample />)
    const feature = screen.getByRole('heading', { level: 3, name: 'Defesa sem Armadura' }).closest('article')!
    expect(within(feature).getByText('· nível 1')).toBeInTheDocument()
    expect(within(feature).getByText('Sem armadura, sua CA é 10 + DES + CON.').tagName).toBe('P')
    expect(screen.getByRole('heading', { level: 4, name: 'Ataque Extra' })).toBeInTheDocument()
  })

  it('o texto longo corre em duas colunas só na seção que pede', () => {
    render(<Sample />)
    const section = (name: string) => screen.getByRole('heading', { level: 2, name }).closest('section')!
    expect(section('Verbetes').querySelector('[data-columns]')).not.toBeNull()
    expect(section('Recursos').querySelector('[data-columns]')).toBeNull()
  })

  it('a tabela tem o cabeçalho de colunas e uma linha por item', () => {
    render(<Sample />)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['Ataque', 'Bônus'])
    expect(within(table).getAllByRole('cell').map(c => c.textContent)).toEqual(['Machado Grande', '+5'])
  })

  it('não tem violação do axe', async () => {
    const { container } = render(
      <main>
        <Sample />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('PrintScreen', () => {
  it('o "Imprimir" entra com a ficha e chama a impressão; o "←" volta', () => {
    const onBack = vi.fn()
    render(<PrintScreen Sheet={Sample} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir / Salvar PDF' }))
    expect(printPage).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à ficha' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('antes de a ficha descer, só o "←" e o "Carregando…": sem "Imprimir"', () => {
    const Pending = lazy(() => new Promise<{ default: typeof Sample }>(() => {}))
    render(<PrintScreen Sheet={Pending} onBack={() => {}} />)
    expect(screen.getByRole('button', { name: 'Voltar à ficha' })).toBeInTheDocument()
    expect(screen.getByText('Carregando…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Imprimir / Salvar PDF' })).toBeNull()
  })
})
