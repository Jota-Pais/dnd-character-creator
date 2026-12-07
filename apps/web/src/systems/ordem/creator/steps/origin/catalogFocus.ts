import { useState } from 'react'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'

/** A troca que espera a resposta do diálogo: a pergunta e o que fazer no "Trocar por". */
export interface AskedChange {
  question: ChangeQuestion
  apply: () => void
}

export interface CatalogFocus {
  /** A lista aberta pelo "Trocar", com o escolhido marcado. */
  browsing: boolean
  /** Um toque já trocou a tela: o que monta depois (o título do escolhido, o marcado na lista) leva o foco. */
  moved: boolean
  /** A troca que pergunta antes, com o diálogo aberto. */
  asked: AskedChange | null
  ask: (change: AskedChange) => void
  /** Volta ao escolhido (depois da escolha, ou do mesmo de antes). */
  showChosen: () => void
  /** O "Trocar": volta à lista. */
  browse: () => void
  /** O "Trocar por" do diálogo. */
  confirm: () => void
  /** O "Manter" do diálogo. */
  cancel: () => void
}

/**
 * O vaivém da lista e do escolhido (DESIGN.md, Escolha: escolheu, vê só o escolhido), o mesmo nas
 * etapas Origem e Classe, como no Antecedente e na Classe do D&D. Ao abrir, a etapa não toma o foco;
 * depois de um toque que troca a tela, o que entra no lugar o leva.
 */
export function useCatalogFocus(): CatalogFocus {
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  const [asked, setAsked] = useState<AskedChange | null>(null)

  function showChosen() {
    setBrowsing(false)
    setMoved(true)
  }

  return {
    browsing,
    moved,
    asked,
    ask: setAsked,
    showChosen,
    browse: () => {
      setBrowsing(true)
      setMoved(true)
    },
    confirm: () => {
      asked?.apply()
      setAsked(null)
    },
    cancel: () => setAsked(null),
  }
}
