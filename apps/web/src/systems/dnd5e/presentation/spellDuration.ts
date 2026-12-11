import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'

/**
 * A duração como a mesa lê, com a concentração na frente: "Concentração, até 1 minuto". Seis magias
 * já trazem a concentração na duração (a Velocidade, o Voo, entre outras), e não a repetem. Uma
 * conta só para a etapa Magias, o jogo e a ficha impressa.
 */
export function formatSpellDuration(spell: Pick<Spell, 'concentration' | 'duration'>): string {
  if (!spell.concentration || /^concentração/iu.test(spell.duration)) return spell.duration
  return `Concentração, ${spell.duration}`
}
