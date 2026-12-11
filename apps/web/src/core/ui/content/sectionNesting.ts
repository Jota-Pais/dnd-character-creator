import { createContext } from 'react'

/**
 * Se o bloco está dentro de outro `Section`: a subseção tem o título um pouco menor, para a
 * hierarquia aparecer (decisão do dono de 2026-12-10). A folha (`Sheet`) recomeça a contagem: os
 * blocos dela são as seções da folha, mesmo quando ela abre de dentro de uma seção da aba.
 */
export const SectionNestingContext = createContext(false)
