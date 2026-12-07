import { describe, it, expect } from 'vitest'
import { REST_RULES } from '../../utils/restRules'

/**
 * As regras do descanso nos dados (`data/rest-rules.json`, pág. 188): o texto que a aba Regras do
 * jogo mostra. Como as ações em combate, cada uma diz a página e as linhas do extrato. A forma do
 * livro que os dados corrigem (o mínimo de 1 Dado de Vida do inglês, a crase) fica presa no
 * `bookText.test.ts`.
 */
describe('regras do descanso nos dados', () => {
  it('o curto e o longo, na ordem do livro, na pág. 188', () => {
    expect(REST_RULES.map(r => [r.id, r.name, r.page])).toEqual([
      ['short-rest', 'Descanso curto', 188],
      ['long-rest', 'Descanso longo', 188],
    ])
  })

  it('as linhas do extrato seguem uma à outra, do título do curto ao fim do longo', () => {
    expect(REST_RULES.map(r => r.bookLines)).toEqual([[16796, 16810], [16811, 16831]])
  })

  it('todo parágrafo tem texto, sem linha em branco nem marcação de título', () => {
    for (const rule of REST_RULES) {
      expect(rule.text.length, rule.id).toBeGreaterThan(0)
      for (const paragraph of rule.text) {
        expect(paragraph.trim(), rule.id).not.toBe('')
        expect(paragraph, rule.id).not.toMatch(/^(?:## |- )/)
      }
    }
  })

  // O tempo de cada um é o que as operações do jogo usam para encerrar os efeitos (o curto tem 1
  // hora: a Fúria acaba no começo dele; o longo, 8 horas).
  it('o curto dura pelo menos 1 hora, e o longo, pelo menos 8', () => {
    const [short, long] = REST_RULES
    expect(short.text[0]).toContain('com pelo menos 1 hora de duração')
    expect(long.text[0]).toContain('pelo menos 8 horas de duração')
  })
})
