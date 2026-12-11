import type { ConditionalSkillBonus } from './effects'

/**
 * Efeitos mecânicos estruturados de um poder de origem que a ficha aplica automaticamente.
 * Só os efeitos PERMANENTES/flat entram aqui; poderes ativados em jogo (ex.: "gaste 2 PE para
 * +5") ficam só na `description`. Ver os getters em `characterUtils` (`getOrigin*Bonus`).
 */
export type OriginPowerEffects = {
  /** Bônus fixo em Defesa (ex.: Patrulha +2). */
  defenseBonus?: number
  /** Bônus fixo e INCONDICIONAL em perícias. */
  skillBonus?: Record<string, number>
  /** Bônus em perícias válido só numa situação (ex.: Acalentar +5 em Religião para acalmar). */
  conditionalSkillBonus?: ConditionalSkillBonus[]
  /** PV extra por degrau de NEX alcançado (ex.: Calejado +1 por 5% de NEX). */
  hpPerNexStep?: number
  /** Sanidade extra por degrau de NEX (ex.: Cicatrizes Psicológicas +1 por 5% de NEX). */
  sanityPerNexStep?: number
  /** PE extra fixo (ex.: Dedicação +1). */
  peFlat?: number
  /** PE extra por degrau ímpar de NEX {15,25,...,95} (ex.: Dedicação +1). */
  pePerOddNexStep?: number
  /** Aumento do limite de PE por turno (ex.: Dedicação +1). */
  peLimitBonus?: number
  /** Bônus em rolagens de dano corpo a corpo (ex.: Mão Pesada +2). */
  meleeDamageBonus?: number
  /** Bônus em rolagens de dano com armas de fogo (ex.: Para Bellum +2). */
  firearmDamageBonus?: number
  /** Resistência a dano mental igual ao Intelecto (ex.: Eu Já Sabia). */
  mentalDamageResistanceEqualsIntellect?: boolean
  /** Soma o Intelecto no total de PV curados (Técnica Medicinal, origem Agente de Saúde). */
  healingBonusEqualsIntellect?: boolean
  /** Sobe o limite de crédito em N degraus (Patrocinador da Ordem, origem Magnata: +1). */
  creditLimitSteps?: number
  /**
   * Bônus em testes de ataque, rolagens de dano e margem de ameaça com UMA arma simples ou
   * tática escolhida pelo jogador (`draft.workToolWeapon`), que também ganha proficiência
   * (ex.: Ferramenta de Trabalho +1).
   */
  workToolBonus?: number
  /**
   * Um item à escolha do jogador, exceto armas (`draft.favoriteEquipment`), conta como N categorias
   * abaixo (Ferramentas Favoritas, origem Engenheiro: 1).
   */
  favoriteEquipmentReduction?: number
  /** Concede um poder paranormal à escolha na criação (Cultista Arrependido, "Traços do Outro Lado"). */
  grantsParanormalPower?: boolean
  /**
   * Começa o jogo com metade da Sanidade da classe (Cultista Arrependido). Regra do projeto
   * (2026-07-17): metade APENAS da SAN inicial (NEX 0%, `cls.sanity.initialFlat`); os ganhos
   * por degrau de NEX entram integrais. Ocultista NEX 5%: 20+5 → 10+5 = 15.
   */
  halvesStartingSanity?: boolean
}

export type Origin = {
  id: string
  name: string
  description: string
  skillProficiencies: string[]
  power: {
    name: string
    description: string
    /** Efeitos aplicados automaticamente na ficha (ausente = poder só descritivo/ativado em jogo). */
    effects?: OriginPowerEffects
  }
  rollRange: [number, number]
}
