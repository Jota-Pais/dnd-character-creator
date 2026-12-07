import { describe, it, expect } from 'vitest'
import { buildReviewSection, stepAnswers } from '../reviewSectionView'

const long = ['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4']

describe('a seção de uma etapa na Revisão', () => {
  it('as respostas deixam de fora a linha que não se aplica e a vazia, e os avisos começam vazios', () => {
    expect(stepAnswers(['Guerreiro', false, null, undefined, '', 'Nível 3'])).toEqual({ lines: ['Guerreiro', 'Nível 3'], notes: [] })
    expect(stepAnswers(['a'], { brief: 'curta', moreLabel: 'Ver tudo', notes: ['aviso'] })).toEqual({
      lines: ['a'],
      brief: 'curta',
      moreLabel: 'Ver tudo',
      notes: ['aviso'],
    })
  })

  it('a seção curta mostra tudo e não tem "ver mais"', () => {
    const section = buildReviewSection('class', 'Classe', stepAnswers(['Guerreiro', 'Estilo: Defesa'], { notes: ['aviso'] }), [])
    expect(section).toEqual({
      step: 'class',
      title: 'Classe',
      summary: ['Guerreiro', 'Estilo: Defesa'],
      more: [],
      moreLabel: '',
      missing: null,
      notes: ['aviso'],
    })
  })

  it('a seção longa, por linhas: a linha curta à vista e todas no "ver mais"; sem ela, a primeira à vista e o resto guardado', () => {
    const withBrief = buildReviewSection('skills', 'Perícias', stepAnswers(long, { brief: '4 perícias', moreLabel: 'Ver as perícias' }), [])
    expect(withBrief).toMatchObject({ summary: ['4 perícias'], more: long, moreLabel: 'Ver as perícias' })
    const withoutBrief = buildReviewSection('skills', 'Perícias', stepAnswers(long), [])
    expect(withoutBrief).toMatchObject({ summary: ['Linha 1'], more: ['Linha 2', 'Linha 3', 'Linha 4'] })
  })

  it('a seção longa, pelo tamanho: duas linhas que passam de 160 letras também fecham', () => {
    const lines = ['a'.repeat(100), 'b'.repeat(61)]
    expect(buildReviewSection('spells', 'Magias', stepAnswers(lines), [])).toMatchObject({ summary: [lines[0]], more: [lines[1]] })
    expect(buildReviewSection('spells', 'Magias', stepAnswers(['a'.repeat(100), 'b'.repeat(60)]), []).more).toEqual([])
  })

  it('o que falta vem com a minúscula, junto numa frase; sem nada escolhido nem pendente, a seção diz isso', () => {
    const pending = buildReviewSection('class', 'Classe', stepAnswers([]), ['Escolher a classe', 'Escolher o Estilo de Luta'])
    expect(pending).toMatchObject({ summary: [], missing: 'Falta: escolher a classe; escolher o Estilo de Luta.' })
    expect(buildReviewSection('class', 'Classe', stepAnswers([]), []).summary).toEqual(['Nada escolhido ainda.'])
  })
})
