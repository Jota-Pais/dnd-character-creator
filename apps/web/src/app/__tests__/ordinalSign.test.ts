import { describe, it, expect } from 'vitest'

/**
 * O texto que o código monta escreve o ordinal com "º" ("Bárbaro 2º", "Magia de 1º nível", o
 * cabeçalho do criador), nunca com o sinal de grau "°", que o bloco de classe da Revisão e da ficha
 * imprimível, o seletor de nível e a etapa Magias usavam. O texto do livro nos dados fica como o
 * livro o escreve ("7° nível de necromancia"); o código é o site e o motor, sem os testes, e o
 * comentário não conta (o "45°" de um ângulo).
 */
const sources = import.meta.glob<string>(
  [
    '../../**/*.{ts,tsx}', '!../../**/__tests__/**', '!../../**/*.test.{ts,tsx}', '!../../test/**',
    '../../../../../packages/rules/src/**/*.ts', '!../../../../../packages/rules/src/**/__tests__/**',
    '!../../../../../packages/rules/src/test/**',
  ],
  { query: '?raw', import: 'default', eager: true },
)

/** O código sem os comentários de bloco e de linha (o "//" de um endereço "https://" fica). */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

describe('ordinal no texto montado pelo código', () => {
  it('lê o código do site e do motor', () => {
    const files = Object.keys(sources)
    expect(files).toContain('../../systems/dnd5e/creator/steps/review/ReviewStep.tsx')
    expect(files).toContain('../../systems/dnd5e/print/PrintableSheet.tsx')
    expect(files.some(f => f.includes('/packages/rules/src/systems/dnd5e/utils/'))).toBe(true)
  })

  it('o comentário fica de fora', () => {
    expect(withoutComments('const a = 1 // 45°\n/** até ~27° */\nconst b = `${n}º`')).not.toContain('°')
    expect(withoutComments("const url = 'https://x' + '2°'")).toContain('2°')
  })

  it('nenhum texto do código usa o sinal de grau como ordinal', () => {
    const found = Object.entries(sources).flatMap(([file, source]) =>
      withoutComments(source).split('\n')
        .filter(line => line.includes('°'))
        .map(line => `${file}: ${line.trim()}`),
    )
    expect(found).toEqual([])
  })
})
