import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { useCharacterStore } from '../../stores/characterStore'
import { axeViolations } from '../../../../test/axe'
import { PrintableSheet } from '../PrintableSheet'
import { KRUSK, KRUSK_ARCANO, LYRA, ZARIEL } from './printDrafts'

/**
 * O conteúdo da ficha impressa do D&D: os mesmos dados, os mesmos textos e a mesma ordem das seções,
 * presos antes da troca para as peças do Grimório (C7), que mudou só o visual. O teste lê a ficha
 * como sai no papel (`printed`), pelo texto e pelo papel (o título, a seção, a tabela, o bloco de
 * cada magia), e não pela marcação.
 */

afterEach(() => cleanup())

function open(draft: CharacterDraft) {
  useCharacterStore.setState({ draft: structuredClone(draft) })
  return render(<PrintableSheet />)
}

/**
 * O texto de um trecho da ficha como sai no papel, com um espaço entre os elementos. As bolinhas para
 * marcar a lápis saem como "○": em texto, como na ficha de antes, ou na imagem sem texto do
 * `PrintTrack`, que diz a conta no nome ("Fúria: 2"). O que não é texto fica de fora: os brancos para
 * o lápis (os "___" de antes, a linha do `PrintBlank`), o "⚠" de antes e o enfeite escondido do leitor
 * de tela.
 */
function printed(node: Node): string {
  return read(node).replace(/_{2,}|⚠/g, ' ').replace(/\s+/g, ' ').trim()
}

function read(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
  if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true') return ''
  // A marca da linha (○ ● ◉) agora é desenhada: o texto dela é o da ficha de antes.
  const mark = node.getAttribute('data-mark')
  if (node.getAttribute('role') === 'img' && mark) return ` ${{ empty: '○', filled: '●', double: '◉' }[mark] ?? ''} `
  if (node.getAttribute('role') === 'img' && !node.textContent) {
    const count = Number(/: (\d+)$/.exec(node.getAttribute('aria-label') ?? '')?.[1] ?? 0)
    return ` ${Array.from({ length: count }, () => '○').join(' ')} `
  }
  return ` ${[...node.childNodes].map(read).join('')} `
}

const sectionTitles = () => screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent)
const sectionOf = (title: string) => screen.getByRole('heading', { level: 2, name: title }).closest('section')!

/**
 * O número em caixa (um atributo, a CA, os PV): o que a caixa diz além do rótulo. Os números vêm antes
 * de toda seção, então o rótulo que aparece primeiro é o da caixa (a Força das resistências vem depois).
 */
function stat(label: string): string {
  const box = screen.getAllByText(label)[0].parentElement!
  return printed(box).replace(label, '').replace(/\s+/g, ' ').trim()
}

/** Os trechos aparecem no texto, nesta ordem. */
function expectInOrder(text: string, fragments: readonly string[]) {
  let from = 0
  for (const fragment of fragments) {
    const at = text.indexOf(fragment, from)
    expect(at, `falta "${fragment}" depois de "…${text.slice(Math.max(0, from - 60), from)}"`).toBeGreaterThanOrEqual(0)
    from = at + fragment.length
  }
}

interface SheetSpec {
  draft: CharacterDraft
  /** O nome, as linhas de baixo e o bônus de proficiência, no cabeçalho. */
  header: string
  /** Os seis atributos: o valor final e o modificador. */
  abilities: Record<string, string>
  /** Os números em caixa. */
  stats: Record<string, string>
  /** As linhas entre os números e a primeira seção: a conta da CA, o deslocamento, as defesas. */
  top: readonly string[]
  /** As seções, na ordem da ficha, e o que cada uma diz, na ordem. */
  sections: Record<string, readonly string[]>
}

const ROLEPLAY = ['Tendência', 'Traços de Personalidade', 'Ideal', 'Vínculo', 'Defeito']
const SAVE_RULE = '● proficiente · ◉ bônus de proficiência dobrado'

const SHEETS: SheetSpec[] = [
  {
    draft: KRUSK,
    header: 'Krusk Meio-Orc · Bárbaro 1º · Marinheiro Bônus de Proficiência +2',
    abilities: { Força: '17 +3', Destreza: '14 +2', Constituição: '14 +2', Inteligência: '12 +1', Sabedoria: '10 +0', Carisma: '8 -1' },
    stats: {
      'Classe de Armadura': '14', Iniciativa: '+2', 'Pontos de Vida': '14', 'Dados de Vida': '1d12',
      Deslocamento: '9 m', 'Percepção Passiva': '12', 'Visão no Escuro': '18 m', Nível: '1',
    },
    top: ['CA 14 = 10 (Defesa sem Armadura) + 2 (DES) + 2 (CON)'],
    sections: {
      'Controle de Sessão (preencha a lápis)': [
        'PV Atual: / 14', 'PV Temporário:', 'Testes contra a Morte — Sucessos: ○ ○ ○ · Falhas: ○ ○ ○',
        'XP: (nível 1 a partir de 0 XP · próximo nível em 300 XP)', 'Inspiração: ○',
      ],
      'Testes de Resistência': ['● Força +5 ○ Destreza +2 ● Constituição +4 ○ Inteligência +1 ○ Sabedoria +0 ○ Carisma -1'],
      'Perícias': [
        '○ Acrobacia (DES) +2 ● Adestrar Animais (SAB) +2 ○ Arcanismo (INT) +1 ● Atletismo (FOR) +5 ○ Enganação (CAR) -1 '
        + '○ História (INT) +1 ○ Intuição (SAB) +0 ● Intimidação (CAR) +1 ○ Investigação (INT) +1 ○ Medicina (SAB) +0 '
        + '○ Natureza (INT) +1 ● Percepção (SAB) +2 ○ Atuação (CAR) -1 ○ Persuasão (CAR) -1 ○ Religião (INT) +1 '
        + '○ Prestidigitação (DES) +2 ○ Furtividade (DES) +2 ● Sobrevivência (SAB) +2',
        SAVE_RULE,
      ],
      'Ataques & Conjuração': ['Golpe desarmado +5 4 concussão Força —', '+2 de dano em fúria, sem armadura pesada (Dano de Fúria)'],
      'Recursos': [
        'Bárbaro', 'Fúria — 2 usos ○ ○ (recupera em descanso longo)', 'Dano de Fúria — +2',
        'Meio-Orc (raça)', 'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
      ],
      'Proficiências & Idiomas': [
        'Armaduras: Armaduras Leves, Armaduras Médias, Escudos', 'Armas: Armas Simples, Armas Marciais',
        'Ferramentas: Ferramentas de Navegação, Veículos Aquáticos', 'Idiomas: Comum, Orc',
      ],
      'Traços Raciais': ['Resistência Implacável. Quando reduzido a 0 PV mas não morto', 'Ataques Selvagens. Em um acerto crítico'],
      'Característica de Antecedente': ['Passagem de Navio. Quando precisar'],
      'Personagem (preencha a lápis)': ROLEPLAY,
      'Habilidades de Classe': ['Fúria (nv 1). No seu turno, como ação bônus', 'Defesa sem Armadura (nv 1). Sem armadura, sua CA é 10'],
      'Equipamento & Inventário': [
        'Dinheiro: 60 po (riqueza 50 po + 10 po do antecedente)',
        'Pino de Amarração · Corda de Seda (15m) · Amuleto de Sorte · Roupas Comuns',
      ],
    },
  },
  {
    draft: KRUSK_ARCANO,
    header: 'Krusk Arcano Meio-Orc · Bárbaro 2º / Mago 1º — nível 3 · Marinheiro Bônus de Proficiência +2',
    abilities: { Força: '17 +3', Destreza: '12 +1', Constituição: '15 +2', Inteligência: '13 +1', Sabedoria: '10 +0', Carisma: '8 -1' },
    stats: {
      'Classe de Armadura': '13', Iniciativa: '+1', 'Pontos de Vida': '29', 'Dados de Vida': '2d12 + 1d6',
      Deslocamento: '9 m', 'Percepção Passiva': '12', 'Visão no Escuro': '18 m', Nível: '3',
    },
    top: ['CA 13 = 10 (Defesa sem Armadura) + 1 (DES) + 2 (CON)'],
    sections: {
      'Controle de Sessão (preencha a lápis)': ['PV Atual: / 29', 'XP: (nível 3 a partir de 900 XP · próximo nível em 2.700 XP)'],
      'Testes de Resistência': ['● Força +5 ○ Destreza +1 ● Constituição +4'],
      'Perícias': ['● Atletismo (FOR) +5', SAVE_RULE],
      'Ataques & Conjuração': [
        'Golpe desarmado +5 4 concussão Força —', '+2 de dano em fúria, sem armadura pesada (Dano de Fúria)',
        'Mago — Magia · CD: 11 · Ataque: +3 · Atributo: INT',
        'Foco de conjuração: foco arcano — substitui componentes materiais sem custo indicado.',
        'Rituais: conjura como ritual qualquer magia com o descritor ritual que esteja no grimório',
      ],
      'Magias': [
        'Espaços (marque os gastos, recuperam em descanso longo): 1º: ○ ○',
        'Mago', 'Grimório fixo; prepara 2 magias dele a cada descanso longo (INT +1 + nível 1).',
        'Truques (3), sempre disponíveis: Raio de Fogo, Luz, Mãos Mágicas',
        'Conhecidas (6):', '1º nível: Escudo Arcano, Mísseis Mágicos, Armadura Arcana, Mãos Flamejantes, Queda Suave, Sono',
      ],
      'Recursos': [
        'Bárbaro', 'Fúria — 2 usos ○ ○ (recupera em descanso longo)', 'Dano de Fúria — +2',
        'Mago', 'Recuperação Arcana — até 1 nível de espaço · 1 uso ○ (uma vez por dia; ao terminar um descanso curto; nenhum espaço de 6º nível ou superior)',
        'Meio-Orc (raça)', 'Resistência Implacável — 1 uso ○ (recupera em descanso longo)',
      ],
      'Proficiências & Idiomas': ['Idiomas: Comum, Orc'],
      'Traços Raciais': ['Resistência Implacável.', 'Ataques Selvagens.'],
      'Característica de Antecedente': ['Passagem de Navio.'],
      'Personagem (preencha a lápis)': ROLEPLAY,
      'Habilidades de Classe': [
        'Bárbaro 2°', 'Fúria (nv 1).', 'Defesa sem Armadura (nv 1).', 'Ataque Descuidado (nv 2).', 'Sentido de Perigo (nv 2).',
        'Mago 1°', 'Conjuração (nv 1).', 'Recuperação Arcana (nv 1).',
      ],
      'Equipamento & Inventário': ['Dinheiro: 60 po (riqueza 50 po + 10 po do antecedente)'],
      'Magias — descrições (9)': [
        'Luz — truque de evocação', '1 ação · toque · V, M (um vaga-lume ou musgo fosforescente) · 1 hora', 'Descrição Você toca um objeto',
        'Mãos Mágicas — truque de conjuração', 'Raio de Fogo — truque de evocação', 'Armadura Arcana — 1º nível de abjuração',
        'Escudo Arcano — 1º nível de abjuração', 'Mãos Flamejantes — 1º nível de evocação', 'Em níveis superiores Se você conjurar essa magia',
        'Mísseis Mágicos — 1º nível de evocação', 'Queda Suave — 1º nível de transmutação', 'Sono — 1º nível de encantamento',
      ],
    },
  },
  {
    draft: LYRA,
    header: 'Lyra Alto Elfo · Bardo 6º (Colégio do Conhecimento) · Artista Bônus de Proficiência +3',
    abilities: { Força: '8 -1', Destreza: '16 +3', Constituição: '13 +1', Inteligência: '13 +1', Sabedoria: '10 +0', Carisma: '17 +3' },
    stats: {
      'Classe de Armadura': '16', Iniciativa: '+4', 'Pontos de Vida': '39', 'Dados de Vida': '6d8',
      Deslocamento: '6 m', 'Percepção Passiva': '13', 'Visão no Escuro': '18 m', Nível: '6',
    },
    top: [
      'CA 16 = 16 (Cota de Malha) · armadura impõe desvantagem em Furtividade',
      'Deslocamento reduzido em 3 m: Cota de Malha pede Força 13 e você tem 8.',
    ],
    sections: {
      'Controle de Sessão (preencha a lápis)': ['PV Atual: / 39', 'XP: (nível 6 a partir de 14.000 XP · próximo nível em 23.000 XP)'],
      'Testes de Resistência': ['○ Força -1 ● Destreza +6 ○ Constituição +1 ○ Inteligência +1 ○ Sabedoria +0 ● Carisma +6'],
      'Perícias': [
        '● Acrobacia (DES) +6', '● Arcanismo (INT) +4', '○ Intimidação (CAR) +4', '◉ Atuação (CAR) +9 ◉ Persuasão (CAR) +9',
        '● Prestidigitação (DES) +6', SAVE_RULE,
        'Versatilidade: +1 já somado nas perícias sem proficiência e na iniciativa; vale também em testes de atributo e de ferramenta sem proficiência.',
      ],
      'Ataques & Conjuração': [
        'Rapieira +6 1d8+3 perfurante Destreza acuidade', 'Golpe desarmado +2 0 concussão Força —',
        'Magia · CD: 14 · Ataque: +6 · Atributo: CAR', 'Foco de conjuração: instrumento musical',
        'Rituais: conjura como ritual as magias com o descritor ritual que você conhece',
      ],
      'Magias': [
        'Espaços (marque os gastos, recuperam em descanso longo): 1º: ○ ○ ○ ○ · 2º: ○ ○ ○ · 3º: ○ ○ ○',
        'Mãos Mágicas aparece em Bardo e Alto Elfo (raça).',
        'Bardo: Magias conhecidas fixas — não se troca em descanso (só ao subir de nível).',
        'Truques (3), sempre disponíveis: Mãos Mágicas, Zombaria Viciosa, Ilusão Menor', 'Conhecidas (9):',
        '1º nível: Palavra Curativa, Sussurros Dissonantes, Fogo das Fadas, Heroísmo', '2º nível: Despedaçar, Invisibilidade, Sugestão',
        '3º nível: Padrão Hipnótico, Falar com os Mortos',
        'Segredos Mágicos Adicionais (por cima das conhecidas): Bola de Fogo (3º), Contramágica (3º)',
      ],
      'Recursos': ['Inspiração de Bardo d8 — 3 usos ○ ○ ○ (recupera em descanso curto ou longo)', 'Canção de Descanso d6'],
      'Proficiências & Idiomas': [
        'Armaduras: Armaduras Leves', 'Armas: Armas Simples, Espada Longa, Espada Curta, Arco Longo, Besta de Mão, Rapieira',
        'Ferramentas: Alaúde, Flauta, Tambor, Kit de Disfarce, Lira', 'Idiomas: Comum, Élfico, Anão',
        'Sem proficiência: Cota de Malha. Desvantagem em testes, resistências e ataques de Força ou Destreza; não conjura magias.',
      ],
      'Magias Raciais': ['Mãos Mágicas (truque)'],
      'Traços Raciais': ['Ancestral Feérico.', 'Transe.', 'Truque. Você conhece um truque', 'Escolha: Mãos Mágicas', 'Idioma Adicional.', 'Escolha: Anão'],
      'Característica de Antecedente': ['Por Demanda Popular.'],
      'Personagem (preencha a lápis)': [...ROLEPLAY, 'Rotinas de artista', '(escolha de uma a três ou role 1d10) 1. Acrobata · 2. Ator'],
      'Habilidades de Classe': [
        'Conjuração (nv 1).', 'Inspiração de Bardo (nv 1).', 'Versatilidade (nv 2).', 'Incremento no Valor de Habilidade (nv 4).',
        'Escolha: +2 CAR', 'Segredos Mágicos Adicionais (nv 6).',
      ],
      'Equipamento & Inventário': [
        'Dinheiro: 40 po (riqueza 125 po − 100 po em compras + 15 po do antecedente)',
        'Cota de Malha · Rapieira · Lira · Favor de um Admirador · Roupas de Entretenimento',
      ],
      'Magias — descrições (14)': [
        'Ilusão Menor — truque de ilusão', 'Fogo das Fadas — 1º nível de evocação · concentração', '1 ação · 18 metros · V · até 1 minuto',
        'Bola de Fogo — 3º nível de evocação', 'Padrão Hipnótico — 3º nível de ilusão · concentração',
      ],
    },
  },
  {
    draft: ZARIEL,
    header: 'Zariel Tiefling · Guerreiro 5º (Mestre de Batalha) / Bruxo 2º (O Corruptor) — nível 7 · Sábio Bônus de Proficiência +3',
    abilities: { Força: '15 +2', Destreza: '12 +1', Constituição: '14 +2', Inteligência: '9 -1', Sabedoria: '10 +0', Carisma: '15 +2' },
    stats: {
      'Classe de Armadura': '19', Iniciativa: '+1', 'Pontos de Vida': '58', 'Dados de Vida': '5d10 + 2d8',
      Deslocamento: '9 m', 'Percepção Passiva': '10', 'Visão no Escuro': '18 m', Nível: '7',
    },
    top: [
      'CA 19 = 16 (Cota de Malha) + 1 (Estilo Defesa) + 2 (Escudo) · armadura impõe desvantagem em Furtividade',
      'Defesas: Resistência a fogo (Resistência Infernal)',
    ],
    sections: {
      'Controle de Sessão (preencha a lápis)': ['PV Atual: / 58'],
      'Testes de Resistência': ['● Força +5 ○ Destreza +1 ● Constituição +5'],
      'Perícias': ['● Atletismo (FOR) +5', '● Intimidação (CAR) +5', SAVE_RULE],
      'Ataques & Conjuração': [
        '2× Espada Longa +5 1d8+2 cortante (1d10+2 a duas mãos) Força versátil (1d10)', '2× Golpe desarmado +5 3 concussão Força —',
        'Ataque Extra: você faz 2 ataques ao usar a ação de Atacar.',
        'Bruxo — Magia · CD: 13 · Ataque: +5 · Atributo: CAR', 'Foco de conjuração: foco arcano',
      ],
      'Magias': [
        'Magia de Pacto: 1º: ○ ○ (recupera em descanso curto)',
        'Bruxo', 'Magias conhecidas fixas — não se troca em descanso (só ao subir de nível).',
        'Truques (2), sempre disponíveis: Rajada Mística, Ilusão Menor', 'Conhecidas (3):', '1º nível: Bruxaria, Armadura de Agathys, Raio de Bruxa',
        'Iniciado em Magia (Clérigo)', 'CD: 11 · Ataque: +3 · Atributo: SAB', 'Truques, sempre disponíveis: Chama Sagrada, Orientação',
        '1º nível — 1×/descanso longo, no menor nível possível: Curar Ferimentos',
      ],
      'Recursos': [
        'Guerreiro', 'Retomar o Fôlego 1d10+5 — 1 uso ○ (recupera em descanso curto ou longo)',
        'Surto de Ação — 1 uso ○ (recupera em descanso curto ou longo; no máximo uma vez por turno)',
        'Dados de Superioridade d8 — 4 dados ○ ○ ○ ○ (recupera em descanso curto ou longo)',
        'Iniciado em Magia (talento)', 'Curar Ferimentos — 1 uso ○ (recupera em descanso longo; conjurada pelo talento, no menor nível possível)',
      ],
      'Proficiências & Idiomas': [
        'Armaduras: Armaduras Leves, Armaduras Médias, Armaduras Pesadas, Escudos', 'Armas: Armas Simples, Armas Marciais',
        'Ferramentas: Ferramentas de Ferreiro', 'Idiomas: Comum, Infernal, Dracônico*, Abissal*',
        '* idioma exótico: requer permissão do Mestre (p. 125)',
      ],
      'Magias Raciais': [
        'Taumaturgia — truque, à vontade (CAR)', 'Repreensão Infernal — 1 uso por descanso longo, como magia de 2º nível ○ (CAR)',
        'Escuridão — 1 uso por descanso longo ○ (CAR)',
      ],
      'Traços Raciais': ['Resistência Infernal. Você possui resistência a dano de fogo.', 'Legado Infernal.'],
      'Característica de Antecedente': ['Pesquisador.'],
      'Personagem (preencha a lápis)': [...ROLEPLAY, 'Especialidade', '(escolha ou role 1d8) 1. Acadêmico desacreditado · 2. Alquimista'],
      'Estilo de Luta': ['Guerreiro: Defesa. Enquanto vestindo armadura, ganhe +1 na CA.'],
      'Escolhas de Progressão': [
        'Guerreiro', 'Manobras (nv 3)', 'CD das manobras: 13 (Força) ou 12 (Destreza), à sua escolha',
        'Aparar. Quando outra criatura', 'Ataque de Precisão.', 'Ataque Ameaçador.',
        'Bruxo', 'Invocações Místicas (nv 2)', 'Explosão Agonizante. Quando você conjura rajada mística', 'Armadura de Sombras.',
      ],
      'Habilidades de Classe': [
        'Guerreiro 5°', 'Estilo de Luta (nv 1).', 'Incremento no Valor de Habilidade (nv 4).', 'Escolha: Talento: Iniciado em Magia',
        'Ataque Extra (nv 5).', 'Bruxo 2°', 'Magia de Pacto (nv 1).', 'Invocações Místicas (nv 2).',
      ],
      'Talentos': ['Iniciado em Magia. Incremento nv 4 (Guerreiro)', 'Escolha uma classe: bardo, bruxo, clérigo'],
      'Equipamento & Inventário': [
        'Dinheiro: 85 po (riqueza 175 po − 100 po em compras + 10 po do antecedente)',
        'Cota de Malha · Escudo · Espada Longa · Tinta (Frasco de 30ml)',
      ],
      'Magias — descrições (11)': [
        'Chama Sagrada — truque de evocação', 'Orientação — truque de adivinhação · concentração', 'Taumaturgia — truque de transmutação',
        'Curar Ferimentos — 1º nível de evocação', 'Repreensão Infernal — 1º nível de evocação', 'Escuridão — 2º nível de evocação · concentração',
      ],
    },
  },
  {
    draft: EMPTY_DRAFT,
    header: 'Personagem sem nome Nível 1 Bônus de Proficiência +2',
    abilities: { Força: '10 +0', Destreza: '10 +0', Constituição: '10 +0', Inteligência: '10 +0', Sabedoria: '10 +0', Carisma: '10 +0' },
    stats: {
      'Classe de Armadura': '10', Iniciativa: '+0', 'Pontos de Vida': '—', 'Dados de Vida': '—',
      Deslocamento: '—', 'Percepção Passiva': '10', 'Visão no Escuro': '—', Nível: '1',
    },
    top: ['CA 10 = 10 + 0 (DES)'],
    sections: {
      'Controle de Sessão (preencha a lápis)': ['PV Atual: PV Temporário:'],
      'Testes de Resistência': ['○ Força +0'],
      'Perícias': ['○ Acrobacia (DES) +0'],
      'Ataques & Conjuração': ['Golpe desarmado +2 1 concussão Força —'],
      'Proficiências & Idiomas': ['Idiomas: —'],
      'Traços Raciais': [],
      'Personagem (preencha a lápis)': ROLEPLAY,
      'Equipamento & Inventário': ['Dinheiro: 0 po —'],
    },
  },
]

describe.each(SHEETS)('a ficha impressa de $draft.name', ({ draft, header, abilities, stats, top, sections }) => {
  it('o cabeçalho tem o nome no título, a raça, a classe, o antecedente e o bônus de proficiência', () => {
    open(draft)
    const title = screen.getByRole('heading', { level: 1 })
    expect(printed(title.closest('header')!)).toContain(header)
  })

  it('os atributos e os números em caixa', () => {
    open(draft)
    for (const [label, value] of Object.entries({ ...abilities, ...stats })) {
      expect(stat(label), label).toBe(value)
    }
  })

  it('a conta da CA e as linhas de antes das seções', () => {
    const { container } = open(draft)
    const sheet = printed(container)
    expectInOrder(sheet.slice(0, sheet.indexOf('Controle de Sessão (preencha a lápis)')), top)
  })

  it('as seções na ordem da ficha, cada uma com o que diz', () => {
    open(draft)
    expect(sectionTitles()).toEqual(Object.keys(sections))
    for (const [title, fragments] of Object.entries(sections)) {
      expectInOrder(printed(sectionOf(title)), [title, ...fragments])
    }
  })
})

describe('a ficha impressa: as tabelas e os blocos', () => {
  it('os ataques numa tabela: as colunas, uma linha por ataque e a nota embaixo do ataque', () => {
    open(KRUSK)
    const table = within(sectionOf('Ataques & Conjuração')).getByRole('table')
    expect(within(table).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['Ataque', 'Bônus', 'Dano', 'Atributo', 'Propriedades'])
    expect(within(table).getAllByRole('row').map(row => printed(row))).toEqual([
      'Ataque Bônus Dano Atributo Propriedades',
      'Golpe desarmado +5 4 concussão Força —',
      '+2 de dano em fúria, sem armadura pesada (Dano de Fúria)',
    ])
  })

  it('o Ataque Extra marca cada linha de ataque com "2×"', () => {
    open(ZARIEL)
    const rows = within(within(sectionOf('Ataques & Conjuração')).getByRole('table')).getAllByRole('row').slice(1)
    expect(rows.map(row => within(row).getAllByRole('cell').map(cell => printed(cell)))).toEqual([
      ['2× Espada Longa', '+5', '1d8+2 cortante (1d10+2 a duas mãos)', 'Força', 'versátil (1d10)'],
      ['2× Golpe desarmado', '+5', '3 concussão', 'Força', '—'],
    ])
  })

  it('cada magia conhecida tem o texto do livro num bloco próprio, os truques primeiro', () => {
    open(KRUSK_ARCANO)
    const spells = within(sectionOf('Magias — descrições (9)')).getAllByRole('article')
    expect(spells.map(spell => printed(spell).split(' — ')[0])).toEqual([
      'Luz', 'Mãos Mágicas', 'Raio de Fogo', 'Armadura Arcana', 'Escudo Arcano', 'Mãos Flamejantes', 'Mísseis Mágicos', 'Queda Suave', 'Sono',
    ])
  })
})

describe('a ficha impressa do Grimório: as peças de impressão', () => {
  it('o cabeçalho diz o sistema ao lado do emblema', () => {
    open(KRUSK)
    expect(screen.getByRole('heading', { level: 1, name: 'Krusk' }).closest('header')).toHaveTextContent('D&D 5e')
  })

  it('as marcas das resistências e das perícias dizem o que são', () => {
    open(LYRA)
    expect(within(sectionOf('Testes de Resistência')).getAllByRole('img', { name: 'proficiente' })).toHaveLength(2)
    expect(within(sectionOf('Perícias')).getAllByRole('img', { name: 'bônus de proficiência dobrado' })).toHaveLength(2)
    expect(within(sectionOf('Perícias')).getAllByRole('img', { name: 'sem proficiência' })).toHaveLength(9)
  })

  it('as bolinhas para o lápis dizem a conta: os testes contra a morte, os espaços e os usos', () => {
    open(ZARIEL)
    expect(screen.getByRole('img', { name: 'Sucessos nos testes contra a morte: 3' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Espaços de Pacto de 1º nível: 2' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Dados de Superioridade: 4' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Uso de Repreensão Infernal: 1' })).toBeInTheDocument()
  })

  it('o texto corrido continua na folha seguinte; a seção curta não se parte', () => {
    open(ZARIEL)
    for (const title of ['Traços Raciais', 'Escolhas de Progressão', 'Habilidades de Classe', 'Talentos', 'Magias — descrições (11)']) {
      expect(sectionOf(title), title).toHaveAttribute('data-flow')
    }
    for (const title of ['Controle de Sessão (preencha a lápis)', 'Ataques & Conjuração', 'Recursos', 'Proficiências & Idiomas']) {
      expect(sectionOf(title), title).not.toHaveAttribute('data-flow')
    }
  })

  it('nenhum emoji: o aviso que não trava vai em texto, com o filete', () => {
    for (const draft of [KRUSK, KRUSK_ARCANO, LYRA, ZARIEL]) {
      const { container } = open(draft)
      expect(container.textContent, draft.name).not.toMatch(/\p{Extended_Pictographic}/u)
      cleanup()
    }
    open(LYRA)
    expect(screen.getByText(/^Mãos Mágicas aparece em Bardo e Alto Elfo \(raça\)\./)).toBeInTheDocument()
  })

  it('não tem violação do axe', async () => {
    useCharacterStore.setState({ draft: structuredClone(ZARIEL) })
    const { container } = render(
      <main>
        <PrintableSheet />
      </main>,
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
