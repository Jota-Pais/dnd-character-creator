import axe from 'axe-core'

/**
 * As violações que o axe-core acha num pedaço da tela montada (DESIGN.md, Acessibilidade): o papel,
 * o nome, o rótulo, o ARIA. Pega cerca de metade dos problemas; o teclado e o leitor de tela
 * continuam conferidos à mão. Fica de fora o que o jsdom não sabe medir ou que não cabe num
 * componente sozinho:
 * - o contraste, porque o jsdom não pinta (as cores são do contrast.test.ts);
 * - as regiões e o título da página, porque o componente não é a página inteira.
 *
 * Uso: `expect(await axeViolations(container)).toEqual([])`.
 */
export async function axeViolations(node: Element): Promise<string[]> {
  const results = await axe.run(node, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
      'page-has-heading-one': { enabled: false },
      'landmark-one-main': { enabled: false },
    },
  })
  return results.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).join(', ')})`)
}
