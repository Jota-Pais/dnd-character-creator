import { useState } from 'react'
import { flushSync } from 'react-dom'
import type { SheetToggle } from '@rpg/rules/systems/dnd5e/types/session'
import { activateToggle } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getReceivableToggles } from './effectToggles'
import type { PlayView } from '../usePlayView'

/** A recusa do último toque e a vez dele: a mesma frase num toque novo é anunciada de novo. */
export type Refusal = { text: string; turn: number }

/** O "Recebeu uma magia?" em dois passos: a lista e o detalhe da magia que pede escolha. */
export type ReceivedEffectFlow = {
  /** O título do passo: o da lista ou o nome da magia. */
  title: string
  /** Há um passo antes deste (o detalhe): o "←" do cabeçalho volta à lista. */
  back?: () => void
  /** A magia do detalhe; sem ela, a lista. */
  toggle?: SheetToggle
  query: string
  setQuery: (query: string) => void
  castBySelf: boolean
  chooseCaster: (self: boolean) => void
  refusal: Refusal | null
  /** A magia de onde se voltou à lista, que recebe o foco quando a lista aparece de novo. */
  returnTo: string | null
  choose: (toggle: SheetToggle) => void
  mark: (toggle: SheetToggle, self: boolean) => void
}

/**
 * Só a de concentração que a ficha conhece pergunta quem conjurou: quem não a conhece não a conjurou
 * em si, e a de alcance Pessoal (o Auxílio Divino) é sempre sua.
 */
const asksCaster = (toggle: SheetToggle) => Boolean(toggle.concentration && !toggle.selfOnly && toggle.known)

/**
 * O estado e os toques do "Recebeu uma magia?", fora da folha: a `ReceivedEffectSheet` o põe no
 * cabeçalho (o título e o "←") e o `ReceivedEffectBody` mostra o passo.
 *
 * O toque na magia já a marca: o aviso do aliado ("você está abençoado") vira o número em dois toques.
 * Só a que pede escolha abre o detalhe, com o foco no título (`focusTitle`): na de concentração que a
 * ficha conhece, quem conjurou mantém a concentração, e a pergunta decide se ela é sua
 * (`sustainedByConcentration`). Marcada, `onMarked` fecha; recusada (Atordoado não se concentra), a
 * recusa fica na folha, porque o aviso do pé fica atrás dela, e o foco fica no que foi tocado.
 */
export function useReceivedEffect(view: PlayView, { onMarked, focusTitle }: {
  onMarked: () => void
  focusTitle: () => void
}): ReceivedEffectFlow {
  const [query, setQueryState] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const [castBySelf, setCastBySelf] = useState(false)
  const [refusal, setRefusal] = useState<Refusal | null>(null)
  const toggle = selected ? getReceivableToggles(view.sheet).find(t => t.id === selected) : undefined

  function mark(marked: SheetToggle, self: boolean) {
    const result = flushSync(() => view.run((st, sh) => activateToggle(st, sh, marked.id, {
      now: Date.now(), ...(self && marked.concentration ? { sustainedByConcentration: true as const } : {}),
    })))
    if (result?.state.activeEffects.some(a => a.id === marked.id)) {
      onMarked()
      return
    }
    const text = result?.notices.find(n => n.kind === 'refused')?.text
    setRefusal(previous => (text ? { text, turn: (previous?.turn ?? 0) + 1 } : null))
  }

  function choose(chosen: SheetToggle) {
    if (!asksCaster(chosen)) {
      mark(chosen, false)
      return
    }
    flushSync(() => {
      setSelected(chosen.id)
      setCastBySelf(false)
      setRefusal(null)
    })
    focusTitle()
  }

  // A folha chama dentro do flushSync: a lista monta e devolve o foco à magia de antes (`returnTo`)
  // num efeito de layout, antes de a folha olhar para onde ele foi.
  function back() {
    setReturnTo(selected)
    setSelected(null)
    setRefusal(null)
  }

  return {
    title: toggle?.source ?? 'Recebeu uma magia?',
    back: toggle ? back : undefined,
    toggle,
    query,
    setQuery: next => {
      setQueryState(next)
      setRefusal(null)
    },
    castBySelf,
    chooseCaster: self => {
      setCastBySelf(self)
      setRefusal(null)
    },
    refusal,
    returnTo,
    choose,
    mark,
  }
}
