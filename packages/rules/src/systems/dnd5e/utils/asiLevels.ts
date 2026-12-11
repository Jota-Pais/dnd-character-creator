/**
 * Níveis em que cada classe ganha um Incremento no Valor de Habilidade (ASI),
 * conforme o PHB 2014. Todas ganham nos níveis 4/8/12/16/19; guerreiro ganha
 * dois extras (6 e 14) e ladino um extra (10).
 *
 * Mora num módulo sem dependências para o `multiclassUtils` (que o `asiUtils` importa) cortar as
 * escolhas de cada classe nos espaços que o nível alcançou (`getReachedAsiChoices`). O `asiUtils`
 * reexporta as três funções.
 */
const BASE_ASI_LEVELS = [4, 8, 12, 16, 19]
const EXTRA_ASI_LEVELS: Record<string, number[]> = {
  fighter: [6, 14],
  rogue: [10],
}

export function getAsiLevels(classId: string | null | undefined): number[] {
  if (!classId) return []
  const extra = EXTRA_ASI_LEVELS[classId] ?? []
  return [...BASE_ASI_LEVELS, ...extra].sort((a, b) => a - b)
}

/** Quantos espaços de ASI o personagem já ganhou no nível informado. */
export function getAsiSlotCount(classId: string | null | undefined, level: number): number {
  return getAsiLevels(classId).filter(l => l <= level).length
}

/** Os níveis de ASI que o personagem já alcançou (para rotular cada espaço). */
export function getReachedAsiLevels(classId: string | null | undefined, level: number): number[] {
  return getAsiLevels(classId).filter(l => l <= level)
}
