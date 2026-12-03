import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface ListDetailProps {
  /** À esquerda: o catálogo, ou a lista de etapas do criador. */
  list: ReactNode
  /** À direita: o detalhe da opção, ou a etapa aberta. */
  detail: ReactNode
  /**
   * O que o celular mostra, numa coluna só. `list`, nos catálogos: o detalhe abre numa folha, ou a
   * escolha vira foco. `detail`, no criador: a etapa, com a lista de etapas na folha do título.
   */
  mobile: 'list' | 'detail'
  /** Só de lugar. */
  className?: string
}

// A parte que o celular não mostra some dele e, no computador, fica presa à vista logo abaixo da
// barra do topo, enquanto a outra rola. As classes vão por extenso: o Tailwind lê o código, e classe
// montada em tempo de execução não seria gerada.
const LIST_PANE =
  'min-w-0 group-data-[mobile=detail]/split:max-md:hidden group-data-[mobile=detail]/split:md:sticky ' +
  'group-data-[mobile=detail]/split:md:top-[calc(var(--shell-top,0px)+1rem)] group-data-[mobile=detail]/split:md:self-start'
const DETAIL_PANE =
  'min-w-0 group-data-[mobile=list]/split:max-md:hidden group-data-[mobile=list]/split:md:sticky ' +
  'group-data-[mobile=list]/split:md:top-[calc(var(--shell-top,0px)+1rem)] group-data-[mobile=list]/split:md:self-start'

/**
 * A lista e o detalhe lado a lado no computador (DESIGN.md, Casca), a partir do `md`: a lista com
 * 18rem à esquerda e o detalhe no resto. No celular, só uma das duas (`mobile`): abaixo do `md`, nada
 * muda. A parte escondida no celular sai da tela e do leitor de tela.
 */
export function ListDetail({ list, detail, mobile, className }: ListDetailProps) {
  return (
    <div data-mobile={mobile} className={cx('group/split min-w-0 md:grid md:grid-cols-[18rem_minmax(0,1fr)] md:gap-6', className)}>
      <div data-pane="list" className={LIST_PANE}>
        {list}
      </div>
      <div data-pane="detail" className={DETAIL_PANE}>
        {detail}
      </div>
    </div>
  )
}
