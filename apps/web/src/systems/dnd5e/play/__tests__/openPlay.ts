import { fireEvent, screen, within } from '@testing-library/react'
import { useAppStore } from '../../../../core/stores/appStore'
import { useCharacterStore } from '../../stores/characterStore'
import { usePlayStore } from '../../stores/playStore'
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'

/** Limpa o armazenamento e fecha o modo de jogo (o `beforeEach` dos testes da tela). */
export function resetPlay(): void {
  localStorage.clear()
  usePlayStore.getState().close()
}

/** Salva uma ficha na biblioteca e abre no modo de jogo. Devolve o id. */
export function openDraft(draft: CharacterDraft): string {
  useCharacterStore.getState().importDraft(structuredClone(draft))
  const id = useCharacterStore.getState().currentId!
  useCharacterStore.getState().playCharacter(id)
  useAppStore.getState().setActiveSystem('dnd5e')
  return id
}

/**
 * As regiões vivas (aria-live) na tela agora. Para conferir que um aviso aparece dentro de uma
 * região que já existia antes dele: inserida já com o texto, o leitor de tela pode não anunciar.
 */
export function liveRegions(): Element[] {
  return [...document.querySelectorAll('[aria-live]')]
}

/** O PV atual, o número grande do topo do jogo. */
export function hpValue(): HTMLElement {
  return screen.getByTestId('vitals-hp-value')
}

/**
 * Abre a folha de PV pelo "−" (já no Dano) ou pelo "+" (já na Cura) do topo, com o foco no botão
 * antes do toque, como pelo teclado (no toque do Safari, quem abriu vem do `trackPressedControls`).
 * Devolve a folha.
 */
export function openHpSheet(action: 'damage' | 'heal' = 'damage'): HTMLElement {
  const opener = screen.getByRole('button', { name: action === 'damage' ? 'Registrar dano' : 'Registrar cura' })
  opener.focus()
  fireEvent.click(opener)
  return screen.getByRole('dialog', { name: 'Pontos de vida' })
}

/** Abre uma aba do jogo pela barra de baixo. */
export function openPlayTab(name: 'Ações' | 'Testes' | 'Magia' | 'Estado' | 'Regras'): void {
  fireEvent.click(screen.getByRole('tab', { name }))
}

/** Abre uma das folhas do "⋯" do topo: as notas da sessão ou as configurações do jogo. Devolve a folha. */
export function openMore(item: 'Notas da sessão' | 'Configurações do jogo'): HTMLElement {
  const more = screen.getByRole('button', { name: 'Mais: notas e configurações' })
  more.focus()
  fireEvent.click(more)
  fireEvent.click(screen.getByRole('menuitem', { name: item }))
  return screen.getByRole('dialog', { name: item })
}

/** Salva a ficha completa (Krusk, meio-orc bárbaro 1, 14 PV) e abre no modo de jogo. */
export function openKrusk(): string {
  return openDraft(COMPLETE_DRAFT)
}

/**
 * O elemento à vista com o `data-testid`: a folha guarda os passos de baixo montados e escondidos (o
 * ataque embaixo do dano, a receita embaixo do "de onde vem"), e o `getByTestId` acharia os dois.
 */
export function getShownByTestId(id: string, container: HTMLElement = document.body): HTMLElement {
  const shown = within(container).getAllByTestId(id).filter(el => !el.closest('[hidden]'))
  if (shown.length !== 1) throw new Error(`Esperava 1 "${id}" à vista; achei ${shown.length}.`)
  return shown[0]
}
