import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft, expansionDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { axeViolations } from '../../../../test/axe'
import { useOrdemStore } from '../../stores/characterStore'
import { PrintableSheet } from '../PrintableSheet'

/**
 * A ficha impressa do Ordem, a Ficha de Agente em duas páginas (F23, em docs/playtest-feedback.md):
 * o que cada seção mostra, pelo texto e pelo papel. O teste prende o conteúdo e o arranjo, não o
 * visual: ele passou na ficha de antes do Grimório (as barras pretas) e passa na de agora.
 */

/** O ocultista Graduado no NEX 55%: os rituais, os concedidos pela trilha e os bônus condicionais. */
const OCCULTIST = { ...completeDraft({ class: 'occultist', nex: 55, trilha: 'scholar' }), name: 'Agente Ocultista' }

/**
 * O combatente com equipamento amaldiçoado e modificado, com acessórios e kits: o `loadouts()` das
 * fichas de teste do motor (ordemFixtures.ts), o mesmo do roteiro das fotos da impressão.
 */
const COMBATANT = {
  ...completeDraft({
    class: 'combatant', nex: 35, patente: 'oficial-operacoes', attributes: { agility: 2, strength: 3, intellect: 1, presence: 1, vigor: 2 },
    equipmentChoices: ['faca', 'faca#2', 'utensilio', 'vestimenta', 'kit-pericia', 'amarras-elemento'],
    equipmentCurses: { faca: ['lancinante'], 'faca#2': ['antielemento'] },
    equipmentCurseChoices: { 'faca#2:antielemento': 'blood' },
    equipmentModifications: { vestimenta: ['funcao-adicional'], utensilio: ['instrumental'] },
    accessorySkillChoices: { utensilio: ['stealth'], vestimenta: ['diplomacy', 'intimidation'] },
    kitSkillChoices: { 'kit-pericia': 'medicine', utensilio: 'crime' },
    equipmentElementChoices: { 'amarras-elemento': 'energy' },
  }),
  name: 'Agente Combatente',
}

/**
 * O especialista Infiltrador sobrecarregado: a proteção pesada sem proficiência (a resistência a dano
 * e a penalidade nos dados), as granadas, a arma automática (a nota), o Ataque Furtivo, o Perito e a
 * faca Ritualística sem ritual armazenado.
 */
const SPECIALIST = {
  ...completeDraft({
    class: 'specialist', nex: 50, trilha: 'infiltrator',
    equipmentChoices: ['protecao-pesada', 'granada-fragmentacao', 'granada-fragmentacao#2', 'revolver', 'fuzil-assalto', 'faca'],
    equipmentCurses: { faca: ['ritualistica'] },
  }),
  name: 'Agente Especialista',
}

/** O ocultista que transcendeu na Versatilidade: o poder paranormal, a afinidade, o Ritual Potente e o predileto. */
const AFFINITY = {
  ...completeDraft(
    { class: 'occultist', nex: 60, favoriteRitual: 'alterar-memoria' },
    { powers: ['potent-ritual'], versatility: { kind: 'power', powerId: 'transcend' } },
  ),
  name: 'Agente Afim',
}

/** Dois Transcender: a Expansão de Conhecimento, com o poder de outra classe que ela ensina. */
const TRANSCENDED = { ...expansionDraft(), name: 'Agente Transcendido' }

afterEach(cleanup)

function renderSheet(draft: OrdemCharacterDraft) {
  useOrdemStore.setState({ draft })
  return render(<PrintableSheet />)
}

/** A seção pelo título. */
const section = (title: string) => screen.getByRole('heading', { level: 2, name: title }).closest('section')!

/** A caixa de um número ou de um campo (o atributo, os PV, a Origem): a que leva o rótulo. */
const box = (label: string) => screen.getByText(label).parentElement!

/** As células de cada linha da tabela, sem o cabeçalho, em texto. */
function rowsOf(table: HTMLElement): string[][] {
  return within(table).getAllByRole('row').slice(1).map(row => within(row).queryAllByRole('cell').map(cell => cell.textContent?.trim() ?? ''))
}

/** A linha da tabela pelo nome, a primeira palavra da primeira célula (a marca e o grau vêm depois). */
function rowNamed(table: HTMLElement, name: string): string[] {
  const row = rowsOf(table).find(cells => cells[0] === name || cells[0].match(/^[\p{L}]+/u)?.[0] === name)
  if (!row) throw new Error(`sem a linha ${name}`)
  return row
}

/** As linhas em branco, para o lápis. */
const blankRows = (table: HTMLElement) => rowsOf(table).filter(cells => cells.every(cell => cell === '')).length

const tableIn = (title: string) => within(section(title)).getByRole('table')
const headers = (table: HTMLElement) => within(table).getAllByRole('columnheader').map(h => h.textContent)

describe('a ficha impressa do Ordem (a Ficha de Agente)', () => {
  it('o cabeçalho tem o agente, o sistema, a Ficha de Agente e a linha do jogador', () => {
    renderSheet(OCCULTIST)
    expect(screen.getByText('Agente Ocultista')).toBeInTheDocument()
    expect(screen.getByText(/^ordem paranormal( rpg)?$/i)).toBeInTheDocument()
    expect(screen.getByText('Ficha de Agente')).toBeInTheDocument()
    expect(screen.getByText('Jogador')).toBeInTheDocument()
  })

  it('sem classe, não há ficha para imprimir', () => {
    const { container } = renderSheet(ordemDraft({ name: 'Sem classe' }))
    expect(container).toBeEmptyDOMElement()
  })

  it('a página 1 reserva uma folha: o cabeçalho, os atributos, as perícias e os ataques ficam nela; as habilidades começam na seguinte', () => {
    renderSheet(SPECIALIST)
    expect(screen.getByRole('heading', { level: 1 }).closest('[data-first-page]')).not.toBeNull()
    for (const title of ['Atributos', 'Perícias', 'Ataques', 'Explosivos']) {
      expect(section(title).closest('[data-first-page]'), title).not.toBeNull()
    }
    for (const title of ['Habilidades / Poderes', 'Resistências', 'Inventário']) {
      expect(section(title).closest('[data-first-page]'), title).toBeNull()
    }
  })

  it('os atributos no pentágono, na ordem da Ficha de Agente: Agilidade em cima, Força e Intelecto, Presença e Vigor', () => {
    renderSheet(OCCULTIST)
    const labels = within(section('Atributos')).getAllByText(/^(Agilidade|Força|Intelecto|Presença|Vigor)$/)
    expect(labels.map(label => label.textContent)).toEqual(['Agilidade', 'Força', 'Intelecto', 'Presença', 'Vigor'])
    for (const [label, abbrev, value] of [['Agilidade', 'AGI', '3'], ['Força', 'FOR', '2'], ['Intelecto', 'INT', '2'], ['Presença', 'PRE', '2'], ['Vigor', 'VIG', '2']]) {
      expect(within(box(label)).getByText(abbrev), label).toBeInTheDocument()
      expect(within(box(label)).getByText(value), label).toBeInTheDocument()
    }
  })

  it('a origem, a classe com a trilha, o NEX, os PV, PE e Sanidade com a linha "Atuais" e a Defesa com a conta', () => {
    renderSheet(OCCULTIST)
    expect(within(box('Origem')).getByText('Acadêmico')).toBeInTheDocument()
    expect(within(box('Classe')).getByText('Ocultista (Graduado)')).toBeInTheDocument()
    expect(within(box('NEX')).getByText('55%')).toBeInTheDocument()
    expect(within(box('PE / Rodada')).getByText('11')).toBeInTheDocument()
    expect(within(box('Desl.')).getByText('9m')).toBeInTheDocument()
    for (const [label, value] of [['PV · Pontos de Vida', '58'], ['PE · Pontos de Esforço', '72'], ['SAN · Sanidade', '75']]) {
      expect(within(box(label)).getByText(value), label).toBeInTheDocument()
      expect(within(box(label)).getByText(/^Atuais:/), label).toBeInTheDocument()
    }
    expect(within(box('Defesa')).getByText('13')).toBeInTheDocument()
    expect(within(box('Defesa')).getByText('= 10 + AGI + Equip. + Outros')).toBeInTheDocument()
    expect(box('1 reação:')).toHaveTextContent(/^1 reação: —$/)
    // Sem resistência, a linha fica para o lápis.
    expect(box('Resistências:')).toHaveTextContent(/^Resistências:$/)
  })

  it('a reação de bloqueio, as resistências resumidas e a sobrecarga já descontada na Defesa e no deslocamento', () => {
    renderSheet(SPECIALIST)
    expect(within(box('Classe')).getByText('Especialista (Infiltrador)')).toBeInTheDocument()
    expect(within(box('Desl.')).getByText('6m')).toBeInTheDocument()
    expect(within(box('Defesa')).getByText('18')).toBeInTheDocument()
    expect(within(box('Defesa')).getByText(/^Sobrecarregado: −5 já aplicado\.$/)).toBeInTheDocument()
    expect(box('1 reação:')).toHaveTextContent(/^1 reação: bloqueio: 5 RD$/)
    expect(box('Resistências:')).toHaveTextContent(/^Resistências: balístico, corte, impacto e perfuração 2$/)
  })

  it('as perícias: as 28, com os dados do atributo, o treino, o que soma fora dele e a legenda', () => {
    renderSheet(OCCULTIST)
    const table = tableIn('Perícias')
    expect(headers(table)).toEqual(['Perícia', 'Dados (d20)', 'Treino', 'Outros'])
    expect(rowsOf(table)).toHaveLength(28)
    expect(rowNamed(table, 'Ocultismo')).toEqual(['Ocultismo* (veterano)', '2 INT', '+10', ''])
    expect(rowNamed(table, 'Acrobacia')).toEqual(['Acrobacia+ (veterano)', '3 AGI', '+10', ''])
    expect(rowNamed(table, 'Atletismo')).toEqual(['Atletismo', '2 FOR', '+5', ''])
    expect(rowNamed(table, 'Luta')).toEqual(['Luta', '2 FOR', '0', ''])
    expect(rowNamed(table, 'Crime')[0]).toMatch(/^Crime\*\+/)
    const skills = section('Perícias')
    expect(skills).toHaveTextContent('+ Penalidade de carga. * Somente treinada.')
    expect(skills).toHaveTextContent('Exige kit (✓ você tem). Role os d20 indicados e use o melhor + bônus.')
    expect(skills).toHaveTextContent('Bônus condicionais (não somados na coluna Outros):')
    expect(skills).toHaveTextContent('Enganação e Intimidação +5 — Envolto em Mistério, contra quem não é treinado em Ocultismo.')
  })

  it('nas perícias, o bônus dos acessórios em Outros, o kit que o agente tem e a lista dos kits', () => {
    renderSheet(COMBATANT)
    const table = tableIn('Perícias')
    expect(rowNamed(table, 'Diplomacia')).toEqual(['Diplomacia', '1 PRE', '0', '+2'])
    expect(rowNamed(table, 'Furtividade')).toEqual(['Furtividade+', '2 AGI', '0', '+2'])
    expect(rowNamed(table, 'Luta')).toEqual(['Luta', '4 FOR', '+5', ''])
    expect(rowNamed(table, 'Crime')[0]).toMatch(/^Crime\*\+.*✓$/)
    expect(rowNamed(table, 'Medicina')[0]).toMatch(/^Medicina.*✓$/)
    expect(rowNamed(table, 'Tecnologia')[0]).not.toMatch(/✓/)
    expect(section('Perícias')).toHaveTextContent('Kits: Kit de ladrão (Utensílio) · Kit de medicina (Kit de Perícia).')
  })

  it('o pior resultado quando a penalidade zera os dados, e o bônus da trilha em Outros', () => {
    renderSheet(SPECIALIST)
    // A proteção pesada sem proficiência tira dois dados da Força 2: rola 4 e fica com o pior
    // (getDicePool, no motor). O +5 é o Gatuno, do Infiltrador.
    expect(rowNamed(tableIn('Perícias'), 'Atletismo')).toEqual(['Atletismo (veterano)', '4 pior FOR', '+10', '+5'])
  })

  it('os ataques: uma linha por arma e pelo arremesso, com o teste, o dano, o crítico e o alcance', () => {
    renderSheet(COMBATANT)
    const table = tableIn('Ataques')
    expect(headers(table)).toEqual(['Arma', 'Teste', 'Dano', 'Crítico', 'Alcance'])
    expect(rowNamed(table, 'Faca #1')).toEqual(['Faca #1', 'Luta (FOR) 4d20 +5', '1d4+4 corte +1d8 Sangue', '19', 'Curto'])
    expect(rowNamed(table, 'Faca #1 (arremesso)')).toEqual(['Faca #1 (arremesso)', 'Pontaria (AGI) 2d20 +0', '1d4+4 corte +1d8 Sangue', '19', 'Curto'])
    expect(rowNamed(table, 'Faca #2')).toEqual(['Faca #2', 'Luta (FOR) 4d20 +5', '1d4+4 corte', '19', 'Curto'])
    expect(rowNamed(table, 'Desarmado')).toEqual(['Desarmado', 'Luta (FOR) 4d20 +5', '1d8+4 impacto', 'x2', '-'])
    // Com três ataques ou mais, nenhuma linha em branco.
    expect(blankRows(table)).toBe(0)
  })

  it('com menos de três ataques, as linhas em branco completam a tabela para o lápis', () => {
    renderSheet(OCCULTIST)
    const table = tableIn('Ataques')
    expect(rowNamed(table, 'Desarmado')).toEqual(['Desarmado', 'Luta (FOR) 2d20 +0', '1d3+2 I (não letal)', 'x2', '-'])
    expect(blankRows(table)).toBe(2)
  })

  it('o dado de dano extra, a penalidade de proficiência no teste e a nota da arma', () => {
    renderSheet(SPECIALIST)
    const attacks = section('Ataques')
    expect(attacks).toHaveTextContent('Ataque Furtivo: +2d6 de dano no seu NEX (condições em Habilidades).')
    expect(rowNamed(tableIn('Ataques'), 'Fuzil')).toEqual([
      'Fuzil de Assalto', 'Pontaria (AGI) 1d20 +0 (proteção sem proficiência −2d20)', '2d10+2 balístico', '19/x3', 'Médio',
    ])
    expect(rowNamed(tableIn('Ataques'), 'Coronhada')).toEqual(['Coronhada', 'Luta (FOR) 4d20 pior +0 (proteção sem proficiência −2d20)', '1d6+2 impacto', 'x2', '-'])
    expect(attacks).toHaveTextContent('Automática: pode disparar rajada (−Ø no ataque para +1 dado de dano).')
  })

  it('os explosivos, um por tipo com a contagem e a DT do teste de resistência', () => {
    renderSheet(SPECIALIST)
    const table = tableIn('Explosivos')
    expect(headers(table)).toEqual(['Item', 'Alcance / Área', 'Dano', 'Resistência'])
    expect(rowsOf(table)).toEqual([['Granada de Fragmentação ×2', 'Médio · raio de 6m', '8d6 perfuração', 'Reflexos DT 23 — reduz o dano à metade']])
    expect(section('Explosivos')).toHaveTextContent('Ação padrão para arremessar num ponto do alcance; afeta a área toda (sem teste de ataque).')
  })

  it('sem explosivo nem resistência, as duas seções não aparecem', () => {
    renderSheet(OCCULTIST)
    expect(screen.queryByRole('heading', { name: 'Explosivos' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Resistências' })).toBeNull()
  })

  it('as habilidades e os poderes, com o texto e o valor que a ficha já resolveu', () => {
    renderSheet(OCCULTIST)
    const abilities = section('Habilidades / Poderes')
    expect(within(abilities).getByRole('heading', { level: 3, name: 'Saber é Poder' })).toBeInTheDocument()
    expect(abilities).toHaveTextContent('Saber é Poder · origem Quando faz um teste usando Intelecto, você pode gastar 2 PE para receber +5 nesse teste.')
    expect(abilities).toHaveTextContent('Escolhido pelo Outro Lado · Ocultista Começa com 3 rituais de 1º círculo conhecidos;')
    expect(abilities).toHaveTextContent('Saber Ampliado · trilha Graduado, NEX 10% Você aprende um ritual de 1º círculo.')
    expect(abilities).toHaveTextContent('Grimório Ritualístico · trilha Graduado, NEX 40% Cria um grimório especial que armazena rituais:')
    expect(abilities).toHaveTextContent('Camuflar Ocultismo · poder Gaste uma ação livre para esconder símbolos')
    expect(abilities).toHaveTextContent('igual à sua Presença. — pode manter até 2 selos criados (Presença).')
    expect(abilities).toHaveTextContent('Envolto em Mistério · poder Você recebe +5 em Enganação e Intimidação contra pessoas não treinadas em Ocultismo.')
  })

  it('as maldições com o elemento e o preço de cada item, e o aviso de que os bônus não se acumulam', () => {
    renderSheet(COMBATANT)
    const abilities = section('Habilidades / Poderes')
    expect(abilities).toHaveTextContent('A Favorita · trilha Aniquilador, NEX 10%')
    expect(abilities).toHaveTextContent('Lancinante — Faca #1 · Sangue A arma inflige ferimentos terríveis, causando +1d8 de dano de Sangue.')
    expect(abilities).toHaveTextContent('Antielemento — Faca #2 · Conhecimento — elemento-alvo: Sangue A arma é letal contra criaturas de um elemento')
    expect(abilities).toHaveTextContent('Preço da maldição — Faca #1: −2 SAN a cada falha em teste de Força ou Vigor.')
    expect(abilities).toHaveTextContent('Preço da maldição — Faca #2: −2 SAN a cada falha em teste de Intelecto.')
    expect(abilities).toHaveTextContent('Bônus de maldições iguais em itens diferentes não se acumulam.')
    expect(abilities).toHaveTextContent('O preço, ao contrário, é cumulativo: conta cada maldição.')
  })

  it('o Perito com o dado do NEX, a trilha e a arma Ritualística com a linha do ritual para o lápis', () => {
    renderSheet(SPECIALIST)
    const abilities = section('Habilidades / Poderes')
    expect(abilities).toHaveTextContent('Perito em Ciências e Investigação Gaste 3 PE para somar +1d8 no teste dessas perícias (no seu NEX).')
    expect(abilities).toHaveTextContent('Ataque Furtivo · trilha Infiltrador, NEX 10% Uma vez por rodada')
    expect(abilities).toHaveTextContent('Ritualística — Faca · Conhecimento Você pode armazenar na arma um ritual')
    expect(abilities).toHaveTextContent('Arma Ritualística — Faca Ritual armazenado (a lápis):')
    expect(abilities).toHaveTextContent('Ao acertar um ataque com a arma, descarregue o ritual armazenado como ação livre')
    expect(abilities).toHaveTextContent('Preço da maldição — Faca: −2 SAN a cada falha em teste de Intelecto.')
  })

  it('o poder paranormal com a fonte, a afinidade com o elemento opressor e a Sanidade já descontada', () => {
    renderSheet(AFFINITY)
    const abilities = section('Habilidades / Poderes')
    expect(abilities).toHaveTextContent('Percepção Paranormal · poder paranormal — Conhecimento; Transcender — Versatilidade (NEX 50%) O Conhecimento sussurra em sua mente.')
    expect(abilities).toHaveTextContent('Afinidade Elemental — Sangue Conjura rituais de Sangue sem componentes ritualísticos; +2d20 em testes contra efeitos de Sangue e −2d20 contra efeitos de Morte (elemento opressor);')
    expect(abilities).toHaveTextContent('Sanidade já descontada: −5 (Transcender ×1 — sem o ganho de SAN desses NEX).')
  })

  it('a Expansão de Conhecimento com o poder que ela ensina', () => {
    renderSheet(TRANSCENDED)
    const abilities = section('Habilidades / Poderes')
    expect(abilities).toHaveTextContent('Expansão de Conhecimento · poder paranormal — Conhecimento; Transcender — poder de NEX 30%')
    expect(abilities).toHaveTextContent('Poder aprendido: Balística Avançada. Você recebe proficiência com armas táticas de fogo')
    expect(abilities).toHaveTextContent('Sanidade já descontada: −6 (Transcender ×2 — sem o ganho de SAN desses NEX).')
  })

  it('as resistências da página 2, cada uma com a fonte', () => {
    renderSheet(SPECIALIST)
    expect(section('Resistências')).toHaveTextContent('Resistência a dano balístico, corte, impacto e perfuração: 2 (Proteção Pesada).')
  })

  it('os rituais, com a DT base no título e o custo, a DT e o texto de cada um, os concedidos com a fonte', () => {
    renderSheet(OCCULTIST)
    const rituals = section('Rituais')
    expect(within(rituals).getByText(/DT Base: 23/)).toBeInTheDocument()
    expect(within(rituals).getByText('Alterar Memória')).toBeInTheDocument()
    expect(rituals).toHaveTextContent('Alterar Memória Conhecimento, 3º círculo Execução: padrão Alcance: toque Alvo ou área: 1 pessoa Duração: instantânea Resistência: Vontade anula Custo: 6 PE DT: 23')
    expect(rituals).toHaveTextContent('Você invade a mente do alvo e altera ou apaga suas memórias de até uma hora atrás.')
    expect(rituals).toHaveTextContent('Arma Atroz Sangue, 1º círculo')
    expect(rituals).toHaveTextContent('Execução: padrão Alcance: toque Alvo ou área: 1 arma corpo a corpo Duração: sustentada')
    expect(rituals).toHaveTextContent('(concedido pela Saber Ampliado (Trilha Graduado))')
    expect(rituals).toHaveTextContent('(concedido pela Grimório Ritualístico (Trilha Graduado))')
    // O Discente e o Verdadeiro em parágrafos próprios, com o rótulo em negrito.
    const versions = within(rituals).getAllByText(/^(?:Discente|Verdadeiro) ?\(\+ ?\d+ PE\):$/u)
    expect(versions.length).toBeGreaterThan(0)
    for (const label of versions) {
      expect(label.tagName).toBe('STRONG')
      expect(label.parentElement!.firstChild).toBe(label)
    }
  })

  it('o Ritual Potente com o Intelecto, e a estrela no ritual predileto', () => {
    renderSheet(AFFINITY)
    const rituals = section('Rituais')
    expect(within(rituals).getByText(/DT Base: 24/)).toBeInTheDocument()
    expect(rituals).toHaveTextContent('Ritual Potente: some +2 (Intelecto) nas rolagens de dano ou nos efeitos de cura dos seus rituais.')
    expect(within(rituals).getByText('Alterar Memória ★')).toBeInTheDocument()
  })

  it('o inventário: os pontos, a patente, os limites, a carga e cada item com o que ele tem', () => {
    renderSheet(COMBATANT)
    const inventory = section('Inventário')
    for (const fact of [/Pontos de Prestígio:?\s*100/, /Patente:?\s*Oficial de Operações/, /Limite de Itens:?\s*I: 3 · II: 3 · III: 2 · IV: 1/, /Limite de Crédito:?\s*Alto/, /Carga:?\s*6\/20/]) {
      expect(inventory).toHaveTextContent(fact)
    }
    const table = within(inventory).getByRole('table')
    expect(headers(table)).toEqual(['Item', 'Categoria', 'Espaços'])
    const rows = rowsOf(table)
    expect(rows.map(([, category, spaces]) => [category, spaces])).toEqual([['II', '1'], ['II', '1'], ['II', '1'], ['II', '1'], ['0', '1'], ['II', '1']])
    const items = rows.map(([item]) => item)
    expect(items[0]).toContain('Faca #1 · Maldições: Lancinante')
    expect(items[0]).toContain('Faca de combate — arma branca leve e perfurante.')
    expect(items[2]).toContain('Utensílio · +2 Furtividade · kit de ladrão · Mods: Instrumental')
    expect(items[3]).toContain('Vestimenta · +2 Diplomacia, +2 Intimidação · Mods: Função Adicional')
    expect(items[4]).toContain('Kit de Perícia · kit de medicina')
    expect(items[5]).toContain('Amarras de Energia')
    // A DT da descrição sai resolvida pela ficha.
    expect(items[5]).toContain('Reflexos (DT 18 — Int)')
    expect(blankRows(table)).toBe(0)
  })

  it('o inventário vazio, com a patente de Recruta e as linhas em branco', () => {
    renderSheet(OCCULTIST)
    const inventory = section('Inventário')
    for (const fact of [/Pontos de Prestígio:?\s*0/, /Patente:?\s*Recruta/, /Limite de Itens:?\s*I: 2 · II: — · III: — · IV: —/, /Limite de Crédito:?\s*Baixo/, /Carga:?\s*0\/10/]) {
      expect(inventory).toHaveTextContent(fact)
    }
    expect(blankRows(within(inventory).getByRole('table'))).toBe(3)
  })

  it('a carga acima da capacidade avisa no inventário', () => {
    renderSheet(SPECIALIST)
    expect(section('Inventário')).toHaveTextContent(/Carga:?\s*11\/10 · SOBRECARREGADO/)
  })

  it('não tem violação do axe', async () => {
    for (const draft of [COMBATANT, SPECIALIST]) {
      const { container, unmount } = renderSheet(draft)
      expect(await axeViolations(container), draft.name).toEqual([])
      unmount()
    }
  }, 30_000)
})
