import { useState } from 'react'

/** O vaivém da lista e do escolhido, com quem leva o foco depois de cada toque. */
export interface CatalogFocus {
  /** A lista aberta pelo "Trocar", com o escolhido marcado. */
  browsing: boolean
  /**
   * Um toque já trocou a tela: o que monta depois (o título do escolhido, o marcado na lista) leva o
   * foco. Ao abrir, ninguém o toma.
   */
  moved: boolean
  /** O "Trocar": a lista, com o foco no marcado. */
  browse: () => void
  /** O escolhido, depois da escolha (ou do mesmo de antes), com o foco no nome dele. */
  showChosen: () => void
  /** O escolhido sem mover o foco: quem trocou a tela fica com ele (o seletor do que a Versatilidade dá). */
  reset: () => void
}

/**
 * Escolheu, vê só o escolhido (DESIGN.md, Escolha): a lista, ou o escolhido com o "Trocar"
 * (`ChoiceFocus`), nas etapas de catálogo dos dois sistemas e nas escolhas dentro delas (o talento de
 * um incremento, o poder de um espaço). Ao abrir, a etapa não toma o foco; depois de um toque que troca
 * a tela, o que entra no lugar o leva (`autoFocus={moved}` no `ChoiceFocus` e na lista).
 */
export function useCatalogFocus(): CatalogFocus {
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  return {
    browsing,
    moved,
    browse: () => {
      setBrowsing(true)
      setMoved(true)
    },
    showChosen: () => {
      setBrowsing(false)
      setMoved(true)
    },
    reset: () => {
      setBrowsing(false)
      setMoved(false)
    },
  }
}
