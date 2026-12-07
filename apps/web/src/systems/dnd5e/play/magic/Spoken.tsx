import type { ReactNode } from 'react'

/**
 * O texto à vista e o que o leitor de tela diz no lugar dele, quando a linha abrevia: "Ataque" e "+3"
 * à vista, "Raio de Fogo — ataque:" e "1d20 + 3" no nome da linha (`RollLine`, que junta o nome e a
 * fórmula). Fora da magia, o botão "Ataque" de cada linha seria igual ao de todas as outras.
 *
 * O trecho falado começa por palavra ou número, nunca por pontuação: o navegador o separa com
 * espaços do que vem antes (DESIGN.md, Acessibilidade).
 */
export function Spoken({ shown, spoken }: { shown: ReactNode; spoken: string }) {
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{spoken}</span>
    </>
  )
}
