import { describe, it, expect } from 'vitest'
import { RITUALS, getRitualById } from '../ritualUtils'

function ritual(id: string) {
  const found = getRitualById(id)
  if (!found) throw new Error(`sem o ritual ${id}`)
  return found
}

/**
 * A digitalização dos rituais (`scripts/extract-rituais-ordem.mjs`) não emendava a 2ª linha da duração
 * e da resistência do bloco de estatísticas: o pedaço caía no começo da descrição (M28 da sexta
 * auditoria e os casos achados depois, de 2026-12-10). Rodar o script de novo traria os pedaços de volta.
 */
describe('a digitalização dos rituais', () => {
  it('nenhuma descrição começa com o fim de um campo da ficha técnica', () => {
    for (const { id, description } of RITUALS) {
      expect(description, id).toMatch(/^[A-ZÀ-Ú“"]/)
      expect(description, id).not.toMatch(/^(à metade|\(veja texto\)|descarregada|cena, o que vier primeiro|anula|ou 1 dia)/)
    }
  })

  it('a descrição começa no texto do ritual; o campo dono do pedaço fica inteiro (ritualUtils.test.ts)', () => {
    // Na Luz, o campo estava cortado: "Resistência: Vontade anula (veja texto)" (p. 135).
    expect(ritual('luz').description).toMatch(/^O alvo emite luz de cores alternadas/)
    // Nos outros, o campo já estava inteiro: só saiu o pedaço repetido.
    expect(ritual('canalizar-o-medo').description).toMatch(/^Você transfere parte de seu poder/)
    expect(ritual('compreensao-paranormal').description).toMatch(/^O ritual confere a você/)
    expect(ritual('decadencia').description).toMatch(/^Espirais de trevas/)
    expect(ritual('desacelerar-impacto').description).toMatch(/^O alvo cai lentamente/)
    expect(ritual('eco-espiral').description).toMatch(/^Você manifesta em suas mãos/)
    expect(ritual('hemofagia').description).toMatch(/^Você arranca o sangue/)
    expect(ritual('invadir-mente').description).toMatch(/^Quando conjura este ritual/)
    expect(ritual('mergulho-mental').description).toMatch(/^Você mergulha nos pensamentos/)
    expect(ritual('miasma-entropico').description).toMatch(/^Cria uma explosão/)
    expect(ritual('paradoxo').description).toMatch(/^O ritual cria uma poderosa implosão/)
    expect(ritual('vinculo-de-sangue').description).toMatch(/^Você manifesta um símbolo/)
    expect(ritual('vomitar-pestes').description).toMatch(/^Você vomita um enxame/)
  })

  it('a Âncora Temporal termina no texto dela, sem o título de seção do livro', () => {
    expect(ritual('ancora-temporal').description).toMatch(/Requer 4º círculo\.$/)
    for (const { id, description } of RITUALS) expect(description, id).not.toContain('DESCRIÇÃO DOS RITUAIS')
  })

  it('as formas do ritual se escrevem "Discente (+N PE): " e "Verdadeiro (+N PE): "', () => {
    for (const { id, description } of RITUALS) {
      for (const match of description.matchAll(/(Discente|Verdadeiro)\s*\(\s*\+?\s*\d+\s*PE\s*\)\s*:?\s*/g)) {
        expect(match[0], id).toMatch(/^(Discente|Verdadeiro) \(\+\d+ PE\): $/)
      }
    }
    expect(ritual('chamas-do-caos').description).toContain('Verdadeiro (+7 PE): como discente')
    expect(ritual('convocacao-instantanea').description).toContain('Verdadeiro (+9 PE): muda o alvo')
    expect(ritual('protecao-contra-rituais').description).toContain('Verdadeiro (+6 PE): muda o alvo')
    expect(ritual('rejeitar-nevoa').description).toContain('Verdadeiro (+5 PE): como discente')
    expect(ritual('tecer-ilusao').description).toContain('Verdadeiro (+5 PE): você cria a ilusão')
  })

  it('a grafia errada do livro sai do Invadir Mente: "se escolher" e "todos os seres" (p. 134)', () => {
    const { description } = ritual('invadir-mente')
    expect(description).toContain('Discente (+3 PE): se escolher rajada mental')
    expect(description).toContain('Verdadeiro (+7 PE): se escolher rajada mental, aumenta o dano para 10d6 e muda o alvo para todos os seres escolhidos')
    expect(description).not.toMatch(/escolhar|\bose\b/)
  })
})
