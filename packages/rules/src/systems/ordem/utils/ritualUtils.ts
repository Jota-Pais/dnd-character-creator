import ritualsJson from '../data/rituals.json'
import type { OrdemElement, OrdemRitual, OrdemRitualCircle } from '../types/ritual'
import { getNexIndex, NEX_STEPS } from './progressionUtils'

export const RITUALS = ritualsJson as OrdemRitual[]

/** Custo de conjuração por círculo (Tabela 5.2): 1º = 1 PE, 2º = 3, 3º = 6, 4º = 10. */
export const RITUAL_COST: Record<OrdemRitualCircle, number> = { 1: 1, 2: 3, 3: 6, 4: 10 }

export const ELEMENT_NAMES: Record<OrdemElement, string> = {
  blood: 'Sangue',
  death: 'Morte',
  energy: 'Energia',
  knowledge: 'Conhecimento',
  fear: 'Medo',
}

export function formatElements(elements: OrdemElement[]): string {
  return elements.map(e => ELEMENT_NAMES[e]).join('/')
}

/**
 * Rótulo de elemento(s) de um ritual para exibição: se for multi-elemento (ex.: Amaldiçoar Arma)
 * e a instância já tiver um elemento escolhido, mostra só o escolhido; senão, lista todos.
 */
export function formatRitualElementLabel(ritual: OrdemRitual, chosenElement?: OrdemElement): string {
  if (ritual.elements.length > 1 && chosenElement) return ELEMENT_NAMES[chosenElement]
  return formatElements(ritual.elements)
}

/**
 * Elemento de uma instância de ritual escolhida num slot de `ritualChoices`. Rituais multi-
 * elemento (ex.: Amaldiçoar Arma) podem ser conhecidos mais de uma vez — uma por elemento
 * (FAQ oficial) —, por isso a escolha é guardada por slot, não por id do ritual.
 */
export function getSlotRitualElement(
  ritual: OrdemRitual,
  slotIndex: number,
  ritualElementChoices: Record<string, OrdemElement> = {}
): OrdemElement | undefined {
  return ritual.elements.length > 1 ? ritualElementChoices[slotIndex] : ritual.elements[0]
}

/** Chave de `ritualElementChoices` para um ritual multi-elemento concedido por trilha (fora de slot). */
export function grantedRitualElementKey(ritualId: string): string {
  return `granted:${ritualId}`
}

export function getGrantedRitualElement(
  ritual: OrdemRitual,
  ritualElementChoices: Record<string, OrdemElement> = {}
): OrdemElement | undefined {
  return ritual.elements.length > 1 ? ritualElementChoices[grantedRitualElementKey(ritual.id)] : ritual.elements[0]
}

export function getRitualById(id: string): OrdemRitual | undefined {
  return RITUALS.find(r => r.id === id)
}

export function getMaxRitualCircle(nex: number): OrdemRitualCircle {
  if (nex >= 85) return 4
  if (nex >= 55) return 3
  if (nex >= 25) return 2
  return 1
}

/**
 * NEX em que cada círculo é liberado (Escolhido pelo Outro Lado) — o inverso de
 * `getMaxRitualCircle`. Usado pelas features que concedem "um ritual a cada novo círculo"
 * (Saber Ampliado, Grimório Ritualístico) para saber quais círculos vieram DEPOIS da feature.
 */
export const RITUAL_CIRCLE_NEX: Record<OrdemRitualCircle, number> = { 1: 5, 2: 25, 3: 55, 4: 85 }

/** Chave de `ritualElementChoices` para um slot de ritual bônus de trilha (ver `getBonusRitualSlots`). */
export function bonusRitualElementKey(slotKey: string): string {
  return `bonus:${slotKey}`
}

export function getRitualSlotsCount(nex: number): number {
  // Escolhido pelo Outro Lado: 3 iniciais (NEX 5%) + 1 por NEX ganho acima de 5%.
  return 3 + Math.max(0, getNexIndex(nex) - 1)
}

/**
 * NEX em que o ritual de um slot foi ganho. Os 3 primeiros slots são iniciais (NEX 5%);
 * o slot i>=3 corresponde ao ritual ganho ao alcançar `NEX_STEPS[i-1]` — a lista começa no
 * NEX 0% (F29) — (i=3 → NEX 10%, ..., i=21 → NEX 99%). O teto de progressão é 99% (NEX 100% não
 * existe).
 */
export function getRitualSlotNex(slotIndex: number): number {
  if (slotIndex < 3) return 5
  return NEX_STEPS[slotIndex - 1]
}

/**
 * O círculo mais alto que o espaço `slotIndex` do Ocultista aceita: "Você começa com três rituais de
 * 1º círculo. Sempre que avança de NEX, aprende um ritual de qualquer círculo que possa lançar"
 * (p. 32). Os três iniciais são de 1º círculo; os outros, até o círculo do NEX em que o espaço veio.
 */
export function getRitualSlotMaxCircle(slotIndex: number): OrdemRitualCircle {
  return slotIndex < 3 ? 1 : getMaxRitualCircle(getRitualSlotNex(slotIndex))
}

export function getAvailableRituals(maxCircle: OrdemRitualCircle): OrdemRitual[] {
  return RITUALS.filter(r => r.circle <= maxCircle)
}

/** Rituais com mais de um elemento exigem que o jogador escolha um ao aprendê-los (ex.: Amaldiçoar Arma). */
export function ritualNeedsElementChoice(ritual: OrdemRitual): boolean {
  return ritual.elements.length > 1
}

export function isRitualStepComplete(
  nex: number,
  charClass: string | null,
  ritualChoices: (string | null)[],
  ritualElementChoices: Record<string, OrdemElement> = {}
): boolean {
  if (charClass !== 'occultist') return true

  const expectedCount = getRitualSlotsCount(nex)
  const active = ritualChoices.slice(0, expectedCount)
  // Todos os slots preenchidos...
  if (active.length !== expectedCount || active.some(id => !id)) return false
  // ...sem instâncias repetidas: rituais de elemento único não podem repetir; rituais multi-
  // elemento (ex.: Amaldiçoar Arma) podem ser conhecidos mais de uma vez, uma por elemento
  // (FAQ oficial) — o que não pode repetir é a combinação ritual+elemento.
  const seenInstances = new Set<string>()
  for (let i = 0; i < active.length; i++) {
    const id = active[i] as string
    const ritual = getRitualById(id)
    // O ritual que o livro não tem (M15) e o de círculo acima do que o espaço aceita (M14), que ficam
    // guardados até a troca.
    if (!ritual || ritual.circle > getRitualSlotMaxCircle(i)) return false
    if (ritualNeedsElementChoice(ritual)) {
      const element = ritualElementChoices[i]
      // O elemento sai da lista do ritual ("escolha um elemento entre Conhecimento, Energia, Morte e
      // Sangue", Amaldiçoar Arma, p. 124; M18).
      if (!element || !ritual.elements.includes(element)) return false
      const instanceKey = `${id}::${element}`
      if (seenInstances.has(instanceKey)) return false
      seenInstances.add(instanceKey)
    } else {
      if (seenInstances.has(id)) return false
      seenInstances.add(id)
    }
  }
  return true
}
