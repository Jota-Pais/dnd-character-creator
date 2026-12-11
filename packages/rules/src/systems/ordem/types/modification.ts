/** A que tipo de item uma modificação pode ser aplicada (Tabelas 3.5/3.7/3.9). */
export type ModTarget =
  | 'weapon-any'            // qualquer arma (ex.: Tática)
  | 'weapon-melee-ranged'   // armas corpo a corpo / arremesso / disparo
  | 'weapon-firearm'        // armas de fogo
  | 'ammunition'            // munições
  | 'protection-any'        // qualquer proteção
  | 'protection-heavy'      // só proteção pesada
  | 'protection-light'      // só proteção leve
  | 'accessory'             // acessórios (kit, utensílio, vestimenta)
  | 'accessory-skill-bonus' // os acessórios que dão bônus em perícia (utensílio e vestimenta): o kit não dá

export type OrdemModification = {
  id: string
  name: string
  /** Texto do efeito (livro). */
  effect: string
  target: ModTarget
  /** Variação de espaços ocupados (ex.: Discreta −1, Reforçada +1). */
  spaceDelta?: number
  /** Bônus de Defesa (ex.: Reforçada +2), aplicado a proteções. */
  defenseBonus?: number
  /** Substitui (não soma) a resistência a dano da proteção por este valor (Blindada → 5). */
  damageResistanceOverride?: number
  /** Bônus no teste de ataque da arma (Certeira/Alongada +2). */
  attackBonus?: number
  /** Bônus fixo na rolagem de dano (Cruel +2). */
  damageBonus?: number
  /** Dados de dano adicionais do mesmo tipo (Calibre Grosso +1). */
  damageDice?: number
  /** Amplia a margem de ameaça: reduz o início da faixa de crítico em N (Perigosa/Mira Laser +2). */
  threatMargin?: number
  /** Bônus no multiplicador de crítico (munição Dum dum +2). */
  critMultiplierBonus?: number
  /** Dano extra com dado próprio, somado à direita do dano da arma (munição Explosiva "+2d6"). */
  extraDamage?: string
  /** Modificações que não podem coexistir na mesma peça (ex.: Reforçada × Discreta). */
  excludes?: string[]
  /**
   * Exceção à regra "cada modificação só pode ser aplicada ao mesmo acessório uma vez": esta pode
   * ser aplicada uma SEGUNDA vez quando a peça também tiver a modificação indicada. Só o
   * Aprimorado usa isso — "se o item tiver função adicional, esta modificação poderá ser escolhida
   * uma segunda vez para esta função" (p. 64). Cada aplicação conta como uma modificação para a
   * categoria do item.
   */
  repeatableWith?: string
  /**
   * Não se aplica a armas que já são automáticas (Ferrolho Automático numa submetralhadora seria
   * redundante — ela já dispara rajada, p. 59).
   */
  excludesAutomatic?: boolean
}
