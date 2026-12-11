/**
 * A leitura do `@theme` do index.css que os testes do tema fazem: o de cores (`themeColors.test.ts`),
 * o de contraste (`contrast.test.ts`) e o das travas do Grimório (`uiLocks.test.ts`).
 */

/** O texto do primeiro bloco `@theme` de um CSS, sem as chaves de fora. */
export function themeBlock(css: string): string {
  const open = css.indexOf('{', css.indexOf('@theme'))
  let depth = 0
  let end = open
  for (; end < css.length; end++) {
    if (css[end] === '{') depth++
    else if (css[end] === '}' && --depth === 0) break
  }
  return css.slice(open + 1, end)
}

/** Os nomes de cor (`--color-<nome>`) de um pedaço de CSS. */
export function colorNames(css: string): string[] {
  return [...css.matchAll(/--color-([a-z0-9-]+):/g)].map(m => m[1])
}

/**
 * As famílias de cor de antes do Grimório, que saíram na limpeza do redesenho (C8). A classe delas não
 * gera CSS e não dá erro (o texto herda a cor do pai, e o fundo some): os testes do tema as contam como
 * família conhecida, para recusar a que sobrar ou voltar por engano.
 */
export const RETIRED_FAMILIES = ['gold', 'parchment']

/** Utilitário de cor (com variantes e opacidade): `hover:text-accent-hover`, `bg-red-950/30`. O valor é o grupo 1. */
export const COLOR_UTILITY = /^(?:[\w-]+:)*(?:text|bg|border(?:-[xytrblse])?|divide|ring|outline|accent|caret|fill|stroke|decoration|from|via|to|shadow)-([a-z][\w-]*?)(?:\/\d+)?$/

/** As palavras de um código-fonte que podem ser uma classe: o que fica entre aspas, chaves e espaços. */
export function classTokens(source: string): string[] {
  return source.split(/[\s'"`{}()$,]+/)
}
