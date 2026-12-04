/**
 * A apresentação do criador antigo: o emoji, a cor de destaque e os papéis de cada classe, raça,
 * antecedente e escola de magia, e a nota do selo de iniciante. Saiu do motor no redesenho (C4), que
 * só tem regra, e sai do app junto com o criador antigo, na troca: o criador novo não usa emoji nem
 * cor por opção (`docs/ux/arquitetura.md`). Quais classes e raças têm o selo está em `beginner.ts`.
 */

/** Papéis de combate, para o iniciante escolher pelo que quer fazer (não pelo jargão). */
export type RoleId = 'tank' | 'damage' | 'ranged' | 'caster' | 'support' | 'stealth'

export const ROLES: Record<RoleId, { label: string; emoji: string }> = {
  tank:    { label: 'Tanque',    emoji: '🛡️' },
  damage:  { label: 'Dano',      emoji: '⚔️' },
  ranged:  { label: 'Distância', emoji: '🏹' },
  caster:  { label: 'Mágico',    emoji: '✨' },
  support: { label: 'Suporte',   emoji: '🎭' },
  stealth: { label: 'Furtivo',   emoji: '🗡️' },
}

export type ClassPresentation = {
  emoji: string
  accent: string
  roles: RoleId[]
  beginnerNote?: string
}

export const CLASS_PRESENTATION: Record<string, ClassPresentation> = {
  barbarian: { emoji: '🪓', accent: '#c0392b', roles: ['tank', 'damage'], beginnerNote: 'Simples e durável: corre pra briga, aguenta dano e bate forte.' },
  bard:      { emoji: '🎶', accent: '#8e44ad', roles: ['support', 'caster'] },
  warlock:   { emoji: '🌑', accent: '#7d3c98', roles: ['caster'] },
  cleric:    { emoji: '⚜️', accent: '#b7770d', roles: ['support', 'caster'] },
  druid:     { emoji: '🌿', accent: '#1e8449', roles: ['caster', 'support'] },
  sorcerer:  { emoji: '✨', accent: '#2874a6', roles: ['caster'] },
  fighter:   { emoji: '🛡️', accent: '#2e86c1', roles: ['damage', 'tank'], beginnerNote: 'O mais direto: ataca bem e aguenta porrada, sem magias para gerenciar.' },
  rogue:     { emoji: '🗡️', accent: '#717d7e', roles: ['stealth', 'damage'], beginnerNote: 'Furtivo e certeiro; gira em torno de uma mecânica só (ataque furtivo).' },
  wizard:    { emoji: '📖', accent: '#1f618d', roles: ['caster'] },
  monk:      { emoji: '👊', accent: '#d35400', roles: ['damage'] },
  paladin:   { emoji: '🌟', accent: '#d4ac0d', roles: ['tank', 'support'], beginnerNote: 'Resistente e versátil; no nível 1 é puro combate, sem magias.' },
  ranger:    { emoji: '🏹', accent: '#196f3d', roles: ['ranged', 'damage'] },
}

export type RacePresentation = {
  emoji: string
  accent: string
  beginnerNote?: string
}

export const RACE_PRESENTATION: Record<string, RacePresentation> = {
  dwarf:      { emoji: '⛏️',  accent: '#d97706', beginnerNote: 'Resistente e perdoa erros — ótimo pra quem está começando.' },
  elf:        { emoji: '🌿',  accent: '#10b981' },
  halfling:   { emoji: '🍀',  accent: '#84cc16', beginnerNote: 'Sortudo e difícil de derrubar; seguro pra primeira ficha.' },
  human:      { emoji: '🛡️',  accent: '#60a5fa', beginnerNote: 'Equilibrado e flexível, combina com qualquer classe.' },
  dragonborn: { emoji: '🐉',  accent: '#f87171' },
  gnome:      { emoji: '⚙️',  accent: '#a78bfa' },
  'half-elf': { emoji: '🌙',  accent: '#2dd4bf' },
  'half-orc': { emoji: '⚔️',  accent: '#4ade80', beginnerNote: 'Forte e durável, perfeito pra partir pra briga sem medo.' },
  tiefling:   { emoji: '🔮',  accent: '#c084fc' },
}

export type BackgroundPresentation = {
  emoji: string
  accent: string
}

export const BACKGROUND_PRESENTATION: Record<string, BackgroundPresentation> = {
  acolyte:        { emoji: '🕊️', accent: '#93c5fd' },
  'guild-artisan': { emoji: '⚒️', accent: '#fb923c' },
  entertainer:    { emoji: '🎭', accent: '#e879f9' },
  charlatan:      { emoji: '🃏', accent: '#f43f5e' },
  criminal:       { emoji: '🗡️', accent: '#94a3b8' },
  hermit:         { emoji: '🌙', accent: '#6ee7b7' },
  outlander:      { emoji: '🌲', accent: '#86efac' },
  'folk-hero':    { emoji: '🛡️', accent: '#60a5fa' },
  sailor:         { emoji: '⚓', accent: '#38bdf8' },
  noble:          { emoji: '👑', accent: '#d4900a' },
  urchin:         { emoji: '🏚️', accent: '#a8a29e' },
  sage:           { emoji: '📚', accent: '#818cf8' },
  soldier:        { emoji: '⚔️', accent: '#ef4444' },
}

export const SCHOOL_COLORS: Record<string, string> = {
  abjuração:   '#2e86c1',
  adivinhação: '#8e44ad',
  conjuração:  '#1e8449',
  encantamento:'#c0392b',
  evocação:    '#d35400',
  ilusão:      '#7d3c98',
  necromancia: '#2c3e50',
  transmutação:'#b7770d',
}

export const SCHOOL_EMOJI: Record<string, string> = {
  abjuração:   '🛡️',
  adivinhação: '🔮',
  conjuração:  '🌀',
  encantamento:'💫',
  evocação:    '✨',
  ilusão:      '👁️',
  necromancia: '💀',
  transmutação:'⚗️',
}
