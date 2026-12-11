import { describe, it, expect } from 'vitest'
import {
  getMaxRitualCircle,
  getRitualSlotsCount,
  getRitualSlotNex,
  getRitualSlotMaxCircle,
  getAvailableRituals,
  isRitualStepComplete,
  ritualNeedsElementChoice,
  formatRitualElementLabel,
  getRitualById,
  RITUALS,
} from '../ritualUtils'
import { NEX_STEPS } from '../progressionUtils'

const VALID_ELEMENTS = ['blood', 'death', 'energy', 'knowledge', 'fear']

/** Rituais de 1º círculo de um elemento só, distintos, para encher os espaços do Ocultista. */
const [R1, R2, R3, R4, R5, R6, R7] = RITUALS.filter(r => r.circle === 1 && r.elements.length === 1).map(r => r.id)

describe('rituals.json — integridade dos dados extraídos do livro', () => {
  it('tem os 81 rituais do livro', () => {
    expect(RITUALS.length).toBe(81)
  })

  it('todo ritual tem campos válidos e não vazios', () => {
    for (const r of RITUALS) {
      expect(r.id, r.name).toBeTruthy()
      expect(r.name.trim(), r.id).toBe(r.name)
      expect(r.circle, r.name).toBeGreaterThanOrEqual(1)
      expect(r.circle, r.name).toBeLessThanOrEqual(4)
      expect(r.elements.length, r.name).toBeGreaterThan(0)
      expect(r.elements.every(e => VALID_ELEMENTS.includes(e)), r.name).toBe(true)
      expect(r.description.length, r.name).toBeGreaterThan(20)
      expect(r.execution, r.name).toBeTruthy()
    }
  })

  it('não tem ids duplicados', () => {
    const ids = RITUALS.map(r => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('Amaldiçoar Arma é multi-elemento (Conhecimento/Energia/Morte/Sangue)', () => {
    const r = RITUALS.find(x => x.id === 'amaldicoar-arma')
    expect(r?.elements.sort()).toEqual(['blood', 'death', 'energy', 'knowledge'])
  })

  // A digitalização cortava valores na quebra de linha do stat block do livro, deixando coisas
  // como "Fortitude reduz" (sem o "à metade") impressas na ficha. Estes três testes travam a
  // classe do erro, não só os casos que já foram corrigidos.

  it('nenhum campo do stat block termina em conector solto ou pontuação', () => {
    // "Fortitude reduz", "até chegar ao solo ou", "Vontade parcial," — todos truncados.
    const DANGLING = /(\s(?:ou|e|de|da|do|à|a|em|para|reduz|com)|[,;:])$/i
    for (const r of RITUALS) {
      for (const field of ['execution', 'range', 'target', 'duration', 'resistance'] as const) {
        const value = r[field]
        if (!value) continue
        expect(DANGLING.test(value), `${r.name} · ${field} = "${value}"`).toBe(false)
      }
    }
  })

  it('nenhum campo tem palavra quebrada pelo OCR do PDF', () => {
    // O extract do livro parte palavras no meio ("Forti tude", "instantâ nea", "ilimita do"):
    // quando isso vaza pro dado, sai partido na ficha.
    const BROKEN = /\b(Forti|Vonta|Refle|Resistên|Resis|Dura|Execu|Alcan|instantâ|ilimita|pes|sustenta)\s/i
    for (const r of RITUALS) {
      for (const field of ['execution', 'range', 'target', 'duration', 'resistance'] as const) {
        expect(BROKEN.test(r[field] ?? ''), `${r.name} · ${field} = "${r[field]}"`).toBe(false)
      }
    }
  })

  // Execução e alcance têm vocabulário FECHADO no livro — a allowlist é uma trava bem mais forte
  // que padrão de texto, e pega qualquer valor estranho de uma vez.
  it('execução usa só os valores do livro', () => {
    const VALID = ['livre', 'movimento', 'padrão', 'completa', 'reação']
    for (const r of RITUALS) {
      expect(VALID, `${r.name}: "${r.execution}"`).toContain(r.execution)
    }
  })

  it('alcance usa só os valores do livro', () => {
    const VALID = ['pessoal', 'toque', 'curto', 'médio', 'longo', 'extremo', 'ilimitado', '1,5m', 'médio ou toque']
    for (const r of RITUALS) {
      expect(VALID, `${r.name}: "${r.range}"`).toContain(r.range)
    }
  })

  it('todo termo de resistência diz o que o sucesso faz', () => {
    // O livro sempre qualifica: anula, parcial, reduz à metade, desacredita... Um campo com só o
    // nome da perícia ("Fortitude") não informa nada ao jogador.
    const BARE_SKILL = /^(Fortitude|Reflexos|Vontade)$/
    for (const r of RITUALS) {
      if (!r.resistance) continue
      expect(BARE_SKILL.test(r.resistance.trim()), `${r.name}: "${r.resistance}"`).toBe(false)
    }
  })

  it('os campos corrigidos contra o livro (p. 122-160) seguem completos', () => {
    const expected: Record<string, Partial<Record<'duration' | 'resistance', string>>> = {
      'canalizar-o-medo': { duration: 'permanente até ser descarregada' },
      'compreensao-paranormal': { resistance: 'Vontade anula (veja texto)' },
      'convocar-o-algoz': { resistance: 'Vontade parcial, Fortitude parcial' },
      decadencia: { resistance: 'Fortitude reduz à metade' },
      'desacelerar-impacto': { duration: 'até chegar ao solo ou cena, o que vier primeiro' },
      'eco-espiral': { resistance: 'Fortitude reduz à metade' },
      hemofagia: { resistance: 'Fortitude reduz à metade' },
      'invadir-mente': { duration: 'instantânea ou 1 dia', resistance: 'Vontade parcial ou nenhuma' },
      luz: { resistance: 'Vontade anula (veja texto)' },
      'mergulho-mental': { resistance: 'Vontade parcial (veja texto)' },
      'miasma-entropico': { resistance: 'Fortitude parcial (veja texto)' },
      paradoxo: { resistance: 'Fortitude reduz à metade' },
      'vinculo-de-sangue': { resistance: 'Fortitude anula' },
      'vomitar-pestes': { resistance: 'Reflexos reduz à metade' },
    }
    for (const [id, fields] of Object.entries(expected)) {
      const r = RITUALS.find(x => x.id === id)
      expect(r, id).toBeDefined()
      for (const [field, value] of Object.entries(fields)) {
        expect(r![field as 'duration' | 'resistance'], `${id}.${field}`).toBe(value)
      }
    }
  })
})

describe('ritualUtils', () => {
  it('getMaxRitualCircle correctly maps NEX to max circle', () => {
    expect(getMaxRitualCircle(5)).toBe(1)
    expect(getMaxRitualCircle(24)).toBe(1)
    expect(getMaxRitualCircle(25)).toBe(2)
    expect(getMaxRitualCircle(54)).toBe(2)
    expect(getMaxRitualCircle(55)).toBe(3)
    expect(getMaxRitualCircle(84)).toBe(3)
    expect(getMaxRitualCircle(85)).toBe(4)
    expect(getMaxRitualCircle(99)).toBe(4)
  })

  it('getRitualSlotsCount correctly calculates total slots based on NEX', () => {
    expect(getRitualSlotsCount(5)).toBe(3)
    expect(getRitualSlotsCount(10)).toBe(4)
    expect(getRitualSlotsCount(50)).toBe(12)
    expect(getRitualSlotsCount(99)).toBe(22)
  })

  it('getRitualSlotNex mapeia slot → NEX ganho (último slot é 99%, não 100%)', () => {
    // 3 slots iniciais são de NEX 5%
    expect(getRitualSlotNex(0)).toBe(5)
    expect(getRitualSlotNex(2)).toBe(5)
    // slots seguintes seguem os degraus de NEX
    expect(getRitualSlotNex(3)).toBe(10)
    expect(getRitualSlotNex(4)).toBe(15)
    // regressão: o último slot (i=21 em NEX 99%) era rotulado como 100% pela fórmula linear
    expect(getRitualSlotNex(getRitualSlotsCount(99) - 1)).toBe(99)
    // M30: o slot i>=3 é o NEX_STEPS[i-1], porque a lista começa no NEX 0% (F29).
    for (let i = 3; i < getRitualSlotsCount(99); i++) expect(getRitualSlotNex(i)).toBe(NEX_STEPS[i - 1])
  })

  it('getAvailableRituals returns only rituals up to max circle', () => {
    const all = getAvailableRituals(4)
    expect(all.length).toBeGreaterThan(0)
    
    const circle1 = getAvailableRituals(1)
    expect(circle1.every(r => r.circle <= 1)).toBe(true)
    
    const circle2 = getAvailableRituals(2)
    expect(circle2.every(r => r.circle <= 2)).toBe(true)
    expect(circle2.length).toBeGreaterThan(circle1.length)
  })

  it('isRitualStepComplete returns true for non-occultists', () => {
    expect(isRitualStepComplete(5, 'combatant', [])).toBe(true)
    expect(isRitualStepComplete(5, null, [])).toBe(true)
  })

  it('isRitualStepComplete checks slots for occultist', () => {
    // Rituais de 1º círculo distintos: os slots preenchidos e sem repetição.
    expect(isRitualStepComplete(5, 'occultist', [R1, R2, R3])).toBe(true)
    expect(isRitualStepComplete(5, 'occultist', [R1, R2, null])).toBe(false)

    expect(isRitualStepComplete(10, 'occultist', [R1, R2, R3, R4])).toBe(true)
    expect(isRitualStepComplete(10, 'occultist', [R1, R2, R3])).toBe(false)
  })

  it('isRitualStepComplete rejeita rituais repetidos (não se conhece o mesmo ritual 2×)', () => {
    expect(isRitualStepComplete(5, 'occultist', [R1, R1, R3])).toBe(false)
    expect(isRitualStepComplete(10, 'occultist', [R1, R2, R3, R1])).toBe(false)
    // slots além do necessário (ex.: NEX foi reduzido) são ignorados na validação
    expect(isRitualStepComplete(5, 'occultist', [R1, R2, R3, R3])).toBe(true)
  })

  // M14 e M15 da sexta auditoria: "Você começa com três rituais de 1º círculo. Sempre que avança de
  // NEX, aprende um ritual de qualquer círculo que possa lançar" (p. 32).
  it('cada espaço do Ocultista aceita até o círculo do NEX em que veio, e só ritual do livro', () => {
    // O espaço i ≥ 3 veio no NEX getRitualSlotNex(i): o 6 no NEX 25%, o 12 no 55%, o 18 no 85%.
    expect([0, 1, 2, 3, 5, 6, 11, 12, 17, 18, 21].map(getRitualSlotMaxCircle)).toEqual([1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4])
    const second = RITUALS.find(r => r.circle === 2)!
    // Os três iniciais são de 1º círculo, mesmo numa ficha de NEX 25%.
    expect(isRitualStepComplete(25, 'occultist', [second.id, R2, R3, R4, R5, R6, R7])).toBe(false)
    // O espaço do NEX 25% aceita o 2º círculo; o do NEX 20%, não.
    expect(isRitualStepComplete(25, 'occultist', [R1, R2, R3, R4, R5, R6, second.id])).toBe(true)
    expect(isRitualStepComplete(25, 'occultist', [R1, R2, R3, R4, R5, second.id, R7])).toBe(false)
    // O id que o livro não tem não conta como escolhido.
    expect(isRitualStepComplete(5, 'occultist', [R1, R2, 'alquimia'])).toBe(false)
  })
})

describe('escolha de elemento em rituais multi-elemento (F9 — Amaldiçoar Arma)', () => {
  const amaldicoar = getRitualById('amaldicoar-arma')!
  const singleElement = RITUALS.find(r => r.elements.length === 1)!

  it('ritualNeedsElementChoice: só rituais com mais de um elemento exigem escolha', () => {
    expect(ritualNeedsElementChoice(amaldicoar)).toBe(true)
    expect(ritualNeedsElementChoice(singleElement)).toBe(false)
  })

  it('isRitualStepComplete exige o elemento escolhido para Amaldiçoar Arma', () => {
    const choices = ['amaldicoar-arma', R2, R3] // 3 slots (NEX 5%), amaldicoar-arma no slot 0
    // sem elemento escolhido → incompleto
    expect(isRitualStepComplete(5, 'occultist', choices)).toBe(false)
    expect(isRitualStepComplete(5, 'occultist', choices, {})).toBe(false)
    // com elemento escolhido (chave = índice do slot, não o id do ritual) → completo
    expect(isRitualStepComplete(5, 'occultist', choices, { 0: 'blood' })).toBe(true)
  })

  it('formatRitualElementLabel: multi-elemento mostra só o escolhido; sem escolha, mostra todos', () => {
    // com escolha → só o elemento escolhido
    expect(formatRitualElementLabel(amaldicoar, 'blood')).toBe('Sangue')
    // sem escolha → todos os 4 elementos (independente da ordem no dado)
    const allLabel = formatRitualElementLabel(amaldicoar)
    expect(allLabel.split('/').sort()).toEqual(['Conhecimento', 'Energia', 'Morte', 'Sangue'])
    // ritual de elemento único → sempre o próprio elemento (a escolha não se aplica)
    const soloLabel = formatRitualElementLabel(singleElement)
    expect(soloLabel.includes('/')).toBe(false)
  })

  it('isRitualStepComplete permite Amaldiçoar Arma em 2 slots, uma por elemento (FAQ oficial)', () => {
    const choices = ['amaldicoar-arma', 'amaldicoar-arma', R3] // 2 instâncias + 1 ritual comum
    // elementos diferentes nas 2 instâncias → completo
    expect(isRitualStepComplete(5, 'occultist', choices, { 0: 'blood', 1: 'death' })).toBe(true)
    // mesmo elemento nas 2 instâncias → duplicata real, incompleto
    expect(isRitualStepComplete(5, 'occultist', choices, { 0: 'blood', 1: 'blood' })).toBe(false)
    // uma das instâncias sem elemento escolhido → incompleto
    expect(isRitualStepComplete(5, 'occultist', choices, { 0: 'blood' })).toBe(false)
  })

  // M18 da sexta auditoria: "escolha um elemento entre Conhecimento, Energia, Morte e Sangue" (p. 124).
  it('isRitualStepComplete recusa o elemento que o ritual não tem (M18)', () => {
    expect(isRitualStepComplete(5, 'occultist', ['amaldicoar-arma', R2, R3], { 0: 'fear' })).toBe(false)
    expect(isRitualStepComplete(5, 'occultist', ['amaldicoar-arma', R2, R3], { 0: 'knowledge' })).toBe(true)
  })

  it('isRitualStepComplete ainda rejeita repetição de ritual de elemento único', () => {
    // singleElement não é multi-elemento: repetir o mesmo id continua proibido.
    const choices = [singleElement.id, singleElement.id, R3]
    expect(isRitualStepComplete(5, 'occultist', choices)).toBe(false)
  })
})
