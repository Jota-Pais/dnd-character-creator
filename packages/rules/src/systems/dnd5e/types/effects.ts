import type { ActionDeclaration } from './actions'
import type { ArmorProficiency } from './class'
import type { AgainstYouEffect, ConditionId, NoticeEffect, RollCategory, RollModeEffect, StateEffect } from './condition'
import type { DamageTypeId } from './damage'
import type { AbilityScore } from './race'
import type { SpellClass, SpellSchool } from './spell'

/**
 * Efeitos mecânicos estruturados de uma característica — talentos, features de classe e (por ora só
 * `resources` e `hpPerLevel`) traços raciais. Espelha `src/systems/ordem/types/effects.ts`.
 *
 * Entra aqui o que a ficha aplica sozinha e também o que o jogador liga em jogo (Fase 2): o efeito
 * ligado (`toggle`: em fúria) e as ações que o ligam e desligam (`actions`). A condição desses é
 * satisfeita pelo ESTADO de jogo: ligado, o efeito entra no número; a Revisão e o PDF, que não têm
 * estado, continuam com a nota. Os `resources` a ficha não gasta, mas conta quantos usos há e
 * quando voltam.
 *
 * Regra de ouro, a mesma do Ordem: efeito INCONDICIONAL entra no número da ficha; efeito
 * CONDICIONAL vira linha própria com a condição — somar o +1 do Ambidestro na CA seria mentir,
 * já que ele só vale empunhando duas armas.
 */

/**
 * Metade do bônus de proficiência nos testes de habilidade sem proficiência. Duas fontes não se
 * somam — é o mesmo bônus de proficiência, que entra uma vez só (p. 175): em cada teste vale a
 * maior, e quem decide é `getHalfProficiencyBonus` (sheetEffects).
 */
export type HalfProficiencyOnChecks = {
  rounding: 'down' | 'up'
  /** Só testes destes atributos; ausente, todo teste de habilidade. */
  abilities?: AbilityScore[]
}

/**
 * Linha condicional numa jogada d20 — a vantagem que depende da situação (Resiliência Anã "contra
 * veneno", Sentido de Perigo "contra efeitos que possa ver") ou o que não cabe num número
 * (Sortudo: rolar de novo o 1 natural). Nunca entra no número nem no modo: vira nota na receita
 * das jogadas que alcança, com o nome de quem a dá.
 */
export type ConditionalRollNote = {
  rolls: RollCategory[]
  /** Só jogadas destes atributos; ausente, de todos. */
  abilities?: AbilityScore[]
  /**
   * Vale também no teste contra a morte, que é um "teste de resistência especial" sem atributo
   * (p. 199). Só quando a característica alcança todo teste de resistência (Sortudo).
   */
  deathSave?: boolean
  /**
   * A característica deixa jogar de novo o 1 natural (Sortudo, p. 28): quando os dados do app tiram
   * 1, a tela oferece a nova rolagem (hoje, no teste contra a morte).
   */
  rerollNaturalOne?: boolean
  /**
   * Condições que tiram o benefício (Sentido de Perigo: cego, surdo ou incapacitado, p. 48). Com
   * uma delas em vigor no modo de jogo, gravada ou derivada, a linha some das receitas.
   */
  unlessConditions?: ConditionId[]
  /** A regra, em português, com a página — exibida depois do nome de quem a dá. */
  text: string
}

/**
 * O que uma característica proíbe na conjuração numa situação — a Fúria (p. 48): "Se você for
 * capaz de conjurar magias, você não poderá conjurá-las ou se concentrar nelas enquanto estiver em
 * fúria" — e entrar em fúria encerra a concentração (decisão de 2026-10-29, que o `text` diz). Sem
 * o estado de jogo (Revisão, PDF, o efeito desligado), é nota onde se conjura (a CD e o ataque de
 * magia, a concentração, as magias da aba Regras), inclusive nas magias inatas da raça. Com o
 * efeito `toggle` ligado, ela está em vigor: `blocks` diz o que o estado proíbe.
 */
export type CastingRestriction = {
  /** A situação, em português, que abre a nota ("em fúria"). */
  when: string
  /** A regra, em português, com a página — exibida depois da situação. */
  text: string
  /** O efeito ligado que É a situação ('rage'): ligado, a restrição está em vigor. */
  toggle?: string
  /**
   * O que ela proíbe em vigor: conjurar (`cast`) e se concentrar (`concentrate`) — ligar o efeito
   * encerra a concentração, e o `startConcentration` recusa.
   */
  blocks?: ('cast' | 'concentrate')[]
}

/** Bônus de CA que só vale numa situação (ex.: Ambidestro, "empunhando duas armas"). */
export type ConditionalAcBonus = {
  value: number
  /** Condição do livro, em português, exibida junto do número. */
  condition: string
}

/**
 * Ataques por ação que só valem numa situação. `byLevel` segue o nível NA classe dona (é assim que
 * o pré-requisito "5° nível" da Lâmina Sedenta entra na conta: antes dele, nada).
 */
export type ConditionalAttacks = {
  byLevel: LevelStep[]
  /** Condição do livro, em português, exibida junto do número. */
  condition: string
}

/**
 * Bônus em todos os testes de resistência que só vale numa situação — a Aura de Proteção do
 * paladino 6 (p. 111): mod. de Carisma, mínimo +1, para você e criaturas amigáveis a até 3 m,
 * enquanto você estiver consciente. Fica FORA do número das resistências da ficha (a Revisão e o
 * PDF não sabem se você está consciente nem quem está perto) e vira linha própria com a condição.
 */
export type ConditionalSaveBonus = {
  /** O bônus, com os atributos finais e o nível NA classe dona (`{ ability: 'CHA', min: 1 }`). */
  value: ResourceQuantity
  /**
   * Condição do livro, em português, em degraus pelo nível NA classe dona — o alcance da aura
   * passa de 3 m a 9 m no 18º nível de paladino.
   */
  condition: LevelStep<string>[]
  /**
   * Para você, a condição é só estar consciente ("Você deve estar consciente para garantir esse
   * bônus", p. 111): no jogo, consciente — o mesmo critério das Auras de Coragem e de Devoção —, o
   * bônus entra no número dos seus TR, com a parcela nomeada (decisão de 2026-10-30).
   */
  whileConscious?: true
}

/**
 * Condição de equipamento que a ficha confere sozinha, pelo que está equipado — o mesmo critério
 * da CA (`getSessionArmor`: o equipado no criador, ou o vestido no jogo):
 * - `noHeavyArmor`: sem armadura pesada (Movimento Rápido, p. 49);
 * - `noArmorNoShield`: sem armadura nenhuma e sem escudo (Movimento sem Armadura, p. 104);
 * - `noArmor`: sem armadura vestida; o escudo não conta, porque não é o que se veste (Armadura
 *   Arcana, p. 220 — decisão de 2026-10-30: o escudo soma +2 e não encerra a magia);
 * - `heavyArmor`: vestindo armadura pesada (Maestria em Armadura Pesada, p. 170).
 */
export type EquipmentRequirement = 'noHeavyArmor' | 'noArmorNoShield' | 'noArmor' | 'heavyArmor'

/** Os tipos que uma defesa alcança: uma lista, todo dano ou todo dano menos alguns. */
export type DamageTypeSet = DamageTypeId[] | 'all' | { allExcept: DamageTypeId[] }

/**
 * Resistência, imunidade e vulnerabilidade a dano, e imunidade a condição (p. 199). A regra de
 * ouro decide o caminho no painel de PV: a defesa INCONDICIONAL se aplica sozinha ao dano do tipo
 * informado; a de `condition` vira caixa desligada que o jogador marca quando o dano é daquela
 * situação; a de `exceptWhen` vale sempre, e a caixa desligada a cancela. Quem lê é
 * `getDamageDefenses` (sheetEffects), a fonte única das defesas da ficha.
 */
export type DamageDefenses = {
  resistances?: DamageTypeSet
  immunities?: DamageTypeId[]
  vulnerabilities?: DamageTypeId[]
  /** "Imune a venenos" vale também para a condição Envenenado (Pureza Corporal; `regras-condicoes.md`, item 5). */
  conditionImmunities?: ConditionId[]
  /**
   * Redução fixa, aplicada antes da resistência (p. 199): a Maestria em Armadura Pesada tira 3 do
   * dano de concussão, cortante e perfurante (p. 170).
   */
  reduction?: { amount: number; types: DamageTypeId[] }
  /**
   * Só vale nesta situação, que vem depois de "dano" na linha e na caixa: "de magia" (Aura de
   * Vigilância), "de ataque não mágico" (Maestria em Armadura Pesada e Avatar da Batalha, que segue
   * o pt-BR, decisão de 2026-10-30). A mesma situação de duas fontes é uma caixa só.
   */
  condition?: string
  /**
   * Vale sempre, salvo nesta situação: "arma mágica ou de prata" (Resistência Demoníaca, p. 60).
   * A caixa que a cancela começa desligada.
   */
  exceptWhen?: string
  requires?: EquipmentRequirement
  /**
   * Só vale "enquanto você estiver consciente" (Aura de Coragem, p. 111; Aura de Devoção, p. 112): no
   * jogo, não vale Inconsciente (a 0 PV ou com a condição gravada) nem morto, e a linha diz a
   * situação. Só na imunidade a condição: o painel de PV não pergunta se você está consciente (o
   * teste dos dados cobra).
   */
  whileConscious?: true
  /** A resistência é ao tipo do ancestral dracônico da sub-raça (Resistência a Dano, p. 34). */
  fromAncestor?: true
  /**
   * A resistência é ao tipo escolhido na sessão, pelo id da escolha (Resistência Demoníaca: ao
   * terminar um descanso). Sem a escolha, a ficha mostra só a linha que a pede.
   */
  fromSessionPick?: string
}

/**
 * Bônus de deslocamento que vale só com o equipamento certo. Diferente da CA condicional, a ficha
 * SABE o que está equipado: entra no número quando a condição é cumprida, e a condição vira linha
 * própria — somada ou não — pra quem troca de equipamento na mesa.
 */
export type EquipmentSpeedBonus = {
  /**
   * Bônus em PÉS (a unidade da raça), em degraus pelo nível NA classe dona da característica: o
   * monge ganha +10 pés no 2º, +15 no 6º, +20 no 10º, +25 no 14º e +30 no 18º (tabela O Monge,
   * p. 103). Antes do primeiro degrau, nada.
   */
  byLevel: LevelStep[]
  requires: EquipmentRequirement
  /** Condição do livro, em português, exibida junto do número. */
  condition: string
}

/**
 * A que ataques um efeito de ataque se aplica:
 * - `ranged`: arma de ataque à distância (Arquearia, p. 85). Adaga e azagaia arremessadas
 *   continuam armas corpo a corpo e não entram;
 * - `melee-one-handed`: arma corpo a corpo sem a propriedade duas mãos — a versátil entra, pelo
 *   uso numa mão (Duelismo);
 * - `melee-two-handed`: arma corpo a corpo com duas mãos ou versátil (Combate com Armas Grandes);
 * - `melee-light`: arma corpo a corpo leve, a do combate com duas armas (p. 197);
 * - `melee-strength`: ataque com arma corpo a corpo usando Força (Fúria, p. 48). Toda arma corpo a
 *   corpo entra, e o golpe desarmado também: não é arma, mas é ataque corpo a corpo com arma
 *   (p. 197 pelo inglês, "melee weapon attack" — decisão do dono de 2026-10-29). A nota diz o que
 *   a linha não cumpre: a de acuidade ou de Artes Marciais (arma de monge, golpe desarmado) cuja
 *   linha usa Destreza vale atacando com Força; a de arremesso, só sem arremessar — arremessar é
 *   ataque à distância (p. 149 e 197);
 * - `unarmed`: só o golpe desarmado (Golpes de Chi). Ele não é arma (p. 197): os escopos de arma
 *   acima não o alcançam, salvo `melee-strength`, que fala do ataque e não da arma;
 * - `weapon-attack`: todo ataque com arma, "seus ataques com armas" do Crítico Aprimorado e do
 *   Crítico Superior (p. 85-86) — toda arma, corpo a corpo ou à distância, e o golpe desarmado, que
 *   é ataque com arma sem ser arma (decisão 20 de `regras-dano-e-morte.md`, revista em 2026-10-29);
 * - `melee-weapon-attack`: todo ataque corpo a corpo com arma, o crítico do Crítico Brutal e dos
 *   Ataques Selvagens (p. 41 e 49) — toda arma corpo a corpo e o golpe desarmado (decisão 21,
 *   revista em 2026-10-29);
 * - `melee-weapon`: toda ARMA corpo a corpo, sem o golpe desarmado — a Destruição Divina
 *   Aprimorada, "com uma arma corpo-a-corpo" pelo inglês (p. 111; decisão c, de 2026-10-29). A de
 *   arremesso só sem arremessar: arremessada, o ataque é à distância (p. 149 e 197).
 */
export type AttackScope =
  | 'ranged' | 'melee-one-handed' | 'melee-two-handed' | 'melee-light' | 'melee-strength' | 'unarmed'
  | 'weapon-attack' | 'melee-weapon-attack' | 'melee-weapon'

/**
 * Bônus nas jogadas de dano que só vale numa situação, com o valor de um recurso calculado da
 * MESMA característica — o Dano de Fúria (p. 48): +2, +3 no 9º e +4 no 16º nível de bárbaro, em
 * fúria e sem armadura pesada. A ficha sozinha (Revisão, PDF) não sabe se você está em fúria: é
 * nota na linha de ataque. No jogo, com o efeito `toggle` ligado, a condição é satisfeita pelo
 * estado e o bônus entra no número da linha que cumpre o escopo. Um valor só, nos dados: o da
 * caixa de Recursos é o mesmo da nota e do número.
 */
export type ConditionalDamageBonus = {
  /** Id do recurso, declarado na mesma característica, cujo `amount` é o bônus (no nível NA classe dona). */
  resource: string
  /** Condição do livro, em português, exibida depois do bônus ("em fúria, sem armadura pesada"). */
  condition: string
  /** Parte da condição que a ficha confere pelo equipamento: descumprida, a nota diz o que a impede. */
  requires?: EquipmentRequirement
  /** O efeito ligado que cumpre o resto da condição ('rage'). */
  toggle?: string
}

/**
 * Efeito de uma característica nas linhas de ataque. A regra de ouro decide o campo:
 * - `attackBonus` vale SEMPRE que se ataca com aquela arma — entra no número (Arquearia +2);
 * - `note` depende da situação (Duelismo: "sem outra arma"; Armas Grandes: "com as duas mãos")
 *   ou não cabe num número (rerrolar) — vira nota na linha da arma, com a condição;
 * - `offHandAddsModifier`: o ataque da outra mão soma o modificador no dano (Combate com Duas
 *   Armas, p. 85), trocando a regra-base da p. 197, que o deixa de fora;
 * - `conditionalDamage`: bônus de dano condicional cujo valor é um recurso (Dano de Fúria) — nota
 *   com o valor do nível, calculado por `getWeaponAttackEffects`;
 * - `extraDamage`: dano extra de outro tipo, INCONDICIONAL na linha do escopo — entra na fórmula
 *   como parcela própria ("1d8+3 cortante + 1d4 radiante"), e o crítico o dobra (p. 198). Ligado no
 *   jogo, o Auxílio Divino (`weaponDamage`, que `getWeaponAttackEffects` traz da sessão nesta forma).
 */
export type WeaponAttackEffect = {
  weapons: AttackScope
  attackBonus?: number
  note?: string
  offHandAddsModifier?: boolean
  conditionalDamage?: ConditionalDamageBonus
  extraDamage?: { dice: DiceCount; damageType: DamageTypeId }
}

/**
 * Armas cuja propriedade recarga a característica ignora (Especialista em Besta: "você ignora a
 * qualidade de recarga de bestas nas quais você é proficiente", p. 169). Sem a recarga, a arma
 * volta a fazer todos os ataques da ação de Atacar (p. 149). `weapons` são ids de weapons.json.
 */
export type LoadingOverride = {
  weapons: string[]
  /** Só vale nas armas com que o personagem é proficiente. */
  requiresProficiency: boolean
}

/**
 * Artes Marciais (monge, p. 104): com golpe desarmado ou arma de monge, e sem armadura nem escudo,
 * pode usar Destreza em vez de Força e rolar o dado de Artes Marciais no lugar do dano normal.
 * Como o Movimento sem Armadura, a ficha confere o equipamento (`requires`) e aplica no número
 * quando a condição é cumprida.
 */
export type MartialArtsEffect = {
  /**
   * Id do recurso, declarado na MESMA característica, que carrega o dado (d4 → d10 pelo nível de
   * monge). Um dado só, nos dados: o da caixa de Recursos é o mesmo da linha de ataque.
   */
  dieResource: string
  requires: EquipmentRequirement
  /** Condição do livro, em português, exibida quando o equipamento a impede. */
  condition: string
}

/**
 * Fórmula alternativa de CA para quem não veste armadura: `base` + os modificadores de `abilities`.
 * Não se soma às outras — "se você tem vários recursos que o concedem diferentes formas de
 * calcular a CA, você escolhe qual usar" (p. 14); a ficha mostra a maior.
 *
 * O escudo segue a regra geral ("empunhar um escudo aumenta sua CA em 2", p. 146) e soma por cima,
 * a menos que a característica o proíba (`noShield`, a Defesa sem Armadura do monge, p. 104).
 */
export type UnarmoredAcFormula = {
  /**
   * Identifica a característica. Duas classes que dão a MESMA (mesmo id) não a dão duas vezes:
   * "se você já tiver a característica Defesa sem Armadura, você não pode ganhá-la de outra
   * classe" (p. 166) — fica a da classe que a deu primeiro.
   */
  id: string
  base: number
  abilities: AbilityScore[]
  /** A característica só vale sem escudo (monge). */
  noShield?: boolean
}

/**
 * Escolhas que o talento ABRE e que o jogador ainda precisa fazer. Viram slot na etapa dona do
 * talento (Raça, no Humano Variante; Aprimoramentos, nos espaços de ASI) — nunca um catálogo
 * aninhado dentro do card, que já é uma escolha.
 */
export type FeatureChoices = {
  /** Perito: "qualquer combinação de três perícias ou ferramentas" — os dois tipos no mesmo bolo. */
  skillOrToolChoice?: { count: number }
  /** Poliglota: três idiomas. */
  languageChoice?: { count: number }
  /** Mestre de Armas: quatro armas simples ou marciais. */
  weaponChoice?: { count: number }
  /**
   * Adepto Marcial: duas manobras da lista do Mestre de Batalha (p. 167). Não oferece a que o
   * personagem já conhece pelo arquétipo — aprender a mesma de novo não daria nada.
   */
  maneuverChoice?: { count: number }
  /**
   * Iniciado em Magia (p. 170): escolhe uma das `classes`, aprende `cantrips` truques e `spells`
   * magias de `spellLevel`º nível da lista dela, e conjura com o atributo de conjuração dela. Três
   * passos no mesmo slot — classe → truques → magia —, gravados em `featSelections` (`spellClass`,
   * `cantrips`, `spells`).
   */
  spellChoice?: { classes: string[]; cantrips: number; spells: number; spellLevel: number }
  /**
   * Adepto Elemental (p. 167): um tipo de dano entre os de `from` ("ácido, elétrico, fogo, frio ou
   * trovão"), gravado em `featSelections.damageType`. O livro deixa pegar o talento de novo com outro
   * tipo (`Feat.repeatable`); o app guarda um talento uma vez só (`getOwnedFeats`), então a escolha é
   * uma, e o talento em dois espaços trava a etapa Aprimoramentos (`getRepeatedFeatSlots`).
   */
  damageTypeChoice?: { from: DamageTypeId[] }
  /**
   * Resiliente: proficiência no teste de resistência do atributo escolhido. Não é escolha nova —
   * reaproveita o atributo que já recebe o +1 do talento (`abilityIncrease`).
   */
  savingThrowFromAbilityChoice?: boolean
}

// ── Efeitos ligados (Fase 2) ───────────────────────────────────────────────────

/** Defesas que valem enquanto o efeito está ligado (Fúria: concussão, cortante e perfurante). */
export type ToggleDamageDefenses = { kind: 'damageDefenses'; defenses: DamageDefenses; scope: 'sheet' }

/**
 * "Não pode ser enfeitiçado ou amedrontado" enquanto ligado (Fúria Inconsciente, p. 49): aplicar
 * a condição é recusado, e a que já estava gravada fica suspensa até o efeito acabar.
 */
export type ConditionImmunityEffect = { kind: 'conditionImmunity'; conditions: ConditionId[]; scope: 'gameState' }

/** Deslocamento de voo igual ao de caminhada (Sintonia Totêmica da Águia, p. 50). */
export type FlySpeedEffect = { kind: 'flySpeed'; feet: 'walking'; scope: 'sheet' }

/** Um grupo de dados: `{ count: 1, sides: 4 }` é 1d4. */
export type DiceCount = { count: number; sides: number }

/**
 * Um dado somado (ou subtraído) às jogadas d20 enquanto ligado: a Bênção, +1d4 nas jogadas de
 * ataque e nos testes de resistência (p. 223); a Perdição, −1d4 (p. 269). Entra na fórmula ("1d20 +
 * 5 + 1d4"), com o d20 primeiro. `deathSave`: vale também no teste contra a morte, o "teste de
 * resistência especial" (p. 199), pelo mesmo raciocínio do Sortudo (decisão 22).
 */
export type RollDiceEffect = {
  kind: 'rollDice'
  rolls: RollCategory[]
  dice: DiceCount
  sign: 1 | -1
  deathSave?: true
  scope: 'sheet'
}

/** Bônus na CA enquanto ligado, como parcela própria: Escudo Arcano +5, Escudo da Fé +2, Velocidade +2. */
export type AcBonusEffect = { kind: 'acBonus'; value: number; scope: 'sheet' }

/**
 * Outra forma de calcular a CA sem armadura (a Armadura Arcana: 13 + DES, p. 220): entra na mesma
 * disputa das fórmulas das características, e fica a maior (p. 14).
 */
export type AcFormulaEffect = { kind: 'acFormula'; formula: UnarmoredAcFormula; scope: 'sheet' }

/**
 * Piso da CA final: "a CA do alvo não pode ser inferior a 16, independentemente do tipo de armadura"
 * (Pele de Árvore, p. 268). É max(CA com tudo, piso): os bônus não somam por cima dele.
 */
export type AcMinimumEffect = { kind: 'acMinimum'; value: number; scope: 'sheet' }

/** Bônus no deslocamento, em PÉS, a unidade da raça (Passos Longos: +3 m = +10 pés, p. 267). */
export type SpeedBonusEffect = { kind: 'speedBonus'; feet: number; scope: 'sheet' }

/** O deslocamento dobrado (Velocidade, p. 289). */
export type SpeedMultiplierEffect = { kind: 'speedMultiplier'; factor: 2; scope: 'sheet' }

/**
 * Uma ação a mais em cada um dos seus turnos, só para estas ações (`ActionDeclaration.id`): a
 * Velocidade (p. 289), para Atacar, Disparada, Desengajar, Esconder ou Usar um Objeto. Com Atacar,
 * `weaponAttacks` é quantos ataques com arma ela dá, também com o Ataque Extra ("um ataque com arma,
 * apenas": 1). O "Usar" da segunda ação do turno a gasta sem aviso (`TurnState.extraTurnActionUsed`),
 * e o checklist mostra o "+1" com o que ela aceita (`describeTurnExtraAction`). O texto da seção
 * Efeitos ativos e dos Lembretes é o `notice` ao lado, preso em teste ao livro e a estes campos.
 */
export type ExtraTurnActionEffect = { kind: 'extraTurnAction'; actions: string[]; weaponAttacks?: number; scope: 'gameState' }

/**
 * Dano extra nos ataques do escopo enquanto ligado (Auxílio Divino: 1d4 radiante "nos seus ataques
 * com arma", p. 222). Entra no dano da linha como parcela de outro tipo, e o crítico o dobra (p. 198).
 */
export type WeaponDamageEffect = {
  kind: 'weaponDamage'
  weapons: AttackScope
  dice: DiceCount
  damageType: DamageTypeId
  scope: 'sheet'
}

/**
 * O que um efeito LIGADO faz, no vocabulário das condições (`types/condition.ts`): `sheet` muda o
 * número ou o modo, `gameState` mexe no estado, `notice` é linha que nunca muda número (o
 * `againstYou` é a jogada de outra criatura contra você: o Esquivar). Os de estado `cannotCast` e
 * `endsConcentration` não se declaram aqui: vêm da restrição de conjuração da característica
 * (`CastingRestriction.blocks`), a fonte única dela.
 */
export type ActiveEffect =
  | RollModeEffect
  | RollDiceEffect
  | AcBonusEffect
  | AcFormulaEffect
  | AcMinimumEffect
  | SpeedBonusEffect
  | SpeedMultiplierEffect
  | ExtraTurnActionEffect
  | WeaponDamageEffect
  | ToggleDamageDefenses
  | ConditionImmunityEffect
  | FlySpeedEffect
  | StateEffect
  | AgainstYouEffect
  | NoticeEffect

/**
 * O que encerra sozinho um efeito ligado:
 * - `unconscious`: cair inconsciente (a Fúria, p. 48);
 * - `incapacitated` e `speedZero`: ficar incapacitado ou com o deslocamento em 0 (o Esquivar, p. 194);
 * - `shortRest` e `longRest`: o descanso que dura mais que ele — o curto tem pelo menos 1 hora, e o
 *   longo, 8 (p. 188); a Fúria dura 1 minuto. O app não conta o tempo de jogo, mas o descanso é
 *   tempo de jogo declarado: o efeito acaba nele, antes do que o descanso devolve;
 * - `startOfYourTurn`: o início do seu próximo turno (o Escudo Arcano, o Esquivar). O app não conta
 *   turnos: até o Novo turno (onda `turno`), a seção Efeitos ativos o lembra, e o jogador marca o fim;
 * - `donArmor`: vestir a armadura de corpo no jogo (a Armadura Arcana, p. 220: `donArmor`, e o
 *   `resetWornArmor` que põe a da ficha); o escudo não (decisão de 2026-10-30). Vestida no criador,
 *   os benefícios ficam bloqueados (`noArmor`).
 */
export type ToggleEnd = 'unconscious' | 'incapacitated' | 'speedZero' | 'shortRest' | 'longRest' | 'startOfYourTurn' | 'donArmor'

/** Efeitos que só valem com o equipamento certo (a Fúria: "se você não estiver vestindo uma armadura pesada"). */
export type ToggleBenefits = { requires: EquipmentRequirement; effects: ActiveEffect[] }

/**
 * Uma escolha feita ao ligar o efeito (o Frenesi, p. 49: "você pode entrar num frenesi"), com o que
 * ela faz enquanto ligado (`effects`) e o que custa quando o efeito acaba (`onEnd`: um nível de
 * exaustão).
 */
export type ToggleOption = { id: string; label: string; effects?: ActiveEffect[]; onEnd?: { exhaustion: 1 } }

/**
 * Um efeito que o jogador liga em jogo, declarado onde mora: a Fúria na característica dona, e as
 * magias e ações recebidas no catálogo (`data/active-effects.json`: Bênção, Escudo Arcano, Esquivar).
 * Não repete o que mora em outro lugar: o texto e a duração são os da característica
 * (`description`) ou da magia (`spells.json`, pelo `spellId`, com a concentração), e o custo de
 * ligar é o da ação que liga (`effects.actions`). O "ligado" mora no estado de jogo
 * (`PlayState.activeEffects`), nunca na ficha.
 */
export type ToggleDeclaration = {
  id: string
  /** Só o rótulo do estado ("Em fúria", "Sob a Bênção"): o chip dos vitais e a seção da aba Estado. */
  label: string
  page: number
  /** A magia do efeito (catálogo): o nome, o texto, a duração, o alcance e a concentração vêm dela. */
  spellId?: string
  /** O nome do efeito que não é magia (a ação "Esquivar"); a característica e a magia já o têm. */
  name?: string
  /** As linhas do extrato do livro (catálogo), para conferir a declaração com o texto. */
  bookLines?: [number, number]
  /** Valem sempre que ligado. */
  effects?: ActiveEffect[]
  /** Valem ligado e com o equipamento: sem ele, o efeito liga mas fica sem eles (p. 48). */
  benefits?: ToggleBenefits
  endsOn?: ToggleEnd[]
  /**
   * O lembrete de quando o efeito acaba antes (a Fúria: o turno acabou sem ataque nem dano, pelo
   * inglês), para o jogador desligar na mesa; o app não conta turnos.
   */
  earlyEndReminder?: string
  /**
   * O que vem quando o efeito acaba, por qualquer motivo, e o app não aplica (a letargia da
   * Velocidade, p. 289, depois de "ao acabar:"): o aviso do fim o diz, e a seção o mostra enquanto
   * ligado.
   */
  onEnd?: { notice: string }
}

/**
 * Um teste de resistência que, com o efeito ligado, deixa ficar com 1 PV em vez de cair a 0 sem
 * morrer (a Fúria Implacável, p. 49: Constituição CD 10). A CD sobe `dcStep` a cada uso depois do
 * primeiro, contado em `PlayState.restCounters[counter]`, e volta à de partida no descanso
 * (`resetsOn`: 'short' é o curto ou o longo, como a recarga dos recursos).
 */
export type ZeroHpSave = {
  counter: string
  ability: AbilityScore
  dc: number
  dcStep: number
  resetsOn: 'short' | 'long'
  page: number
}

/**
 * O que outra característica acrescenta a um efeito ligado (`toggle`), sem repetir a declaração
 * dele: os totens do Guerreiro Totêmico, a Fúria Inconsciente, o Frenesi (`options`), a Fúria
 * Persistente, que tira o fim prematuro (`suppressEarlyEnd`), e a Fúria Implacável, o teste para
 * ficar com 1 PV (`zeroHpSave`).
 */
export type ToggleModifier = {
  toggle: string
  effects?: ActiveEffect[]
  benefits?: ToggleBenefits
  options?: ToggleOption[]
  suppressEarlyEnd?: true
  zeroHpSave?: ZeroHpSave
}

export type FeatureEffects = {
  /** Escolhas pendentes que o talento cria. */
  choices?: FeatureChoices
  /** Bônus fixo em iniciativa (Alerta: +5). */
  initiativeBonus?: number
  /**
   * Vantagem nas jogadas de iniciativa, sem condição (Instinto Selvagem, bárbaro 7, p. 49).
   * Incondicional: entra no modo da iniciativa. Lido em features de classe e talentos.
   */
  initiativeAdvantage?: boolean
  /**
   * Linhas condicionais nas jogadas d20 (Sentido de Perigo, e nos traços raciais Resiliência Anã,
   * Bravura e Sortudo). Lidas de features de classe (no nível NA classe dona), talentos e traços.
   */
  conditionalRolls?: ConditionalRollNote[]
  /**
   * Restrição de conjuração numa situação (Fúria). Só lida em features de classe e subclasse, no
   * nível NA classe dona; vale para toda magia da ficha, de qualquer fonte.
   */
  castingRestriction?: CastingRestriction
  /**
   * A característica deixa conjurar magias sem ser fonte de magia da ficha (`getSpellSources`): o
   * Conselheiro Espiritual e o Andarilho Espiritual do Guerreiro Totêmico (p. 50), o Corpo Vazio
   * (p. 105), as Artes Sombrias e as disciplinas elementais que conjuram magia (p. 106) e o
   * Conjurador de Ritual (p. 169). Responde se o personagem "for capaz de conjurar magias" (a
   * Fúria, p. 48; `canCastSpells`). Lido em features de classe e subclasse (no nível NA classe
   * dona), nas opções escolhidas em slot de progressão e nos talentos.
   */
  castsSpells?: boolean
  /** Bônus de deslocamento, em PÉS, a unidade em que a raça guarda (Mobilidade: +10 pés = +3 m). */
  speedBonus?: number
  /**
   * Bônus de deslocamento que depende do equipamento (Movimento Rápido, Movimento sem Armadura).
   * Só lido em features de classe e subclasse, no nível NA classe dona. Características diferentes
   * se somam: o livro só barra o acúmulo da Defesa sem Armadura e do Ataque Extra (p. 166).
   */
  equipmentSpeedBonus?: EquipmentSpeedBonus
  /**
   * PV extras por nível de personagem (Robusto: +2; Tenacidade Anã: +1). O livro soma 2 × nível
   * ao adquirir e mais 2 a cada nível seguinte — o efeito acumulado é sempre 2 × nível, então
   * basta o valor por nível. A Tenacidade Anã (p. 20) segue o mesmo raciocínio: +1 já no 1º nível
   * e +1 a cada nível seguinte, ou seja, 1 × nível de personagem.
   */
  hpPerLevel?: number
  /**
   * PV extras por nível NA CLASSE dona da feature — só lido em features de classe e subclasse.
   * Resiliência Dracônica (p. 80): +1 no 1º nível e +1 "sempre que você ganhar um nível na
   * classe", ou seja, 1 × nível de feiticeiro (um guerreiro 3 / feiticeiro 2 ganha só +2).
   */
  hpPerClassLevel?: number
  /**
   * "Seu máximo de pontos de vida não pode ser reduzido" (Acostumado à Morte-Vida, mago da
   * Necromancia 10, p. 101): a metade da Exaustão 4 não corta o máximo. Só lido em features de
   * classe e subclasse, no nível NA classe dona.
   */
  hpMaxCannotBeReduced?: boolean
  /** Outra forma de calcular a CA sem armadura (Defesa sem Armadura, Resiliência Dracônica). */
  unarmoredAc?: UnarmoredAcFormula
  /** Bônus nos valores PASSIVOS destas perícias (Observador: +5 em Percepção e Investigação). */
  passiveScoreBonus?: { skills: string[]; value: number }
  /** Bônus de CA condicionais — nunca somados no total da ficha. */
  conditionalAcBonus?: ConditionalAcBonus[]
  /**
   * O teto da DES na CA de quem veste armadura média, no lugar do +2 da tabela (Maestria em
   * Armadura Média, p. 170: "você pode adicionar 3, ao invés de 2, à sua CA, se você tiver Destreza
   * 16 ou maior"). O teto 3 só muda a conta a partir do modificador +3, que é a Destreza 16: a
   * condição do livro já está na conta. Sempre benéfico, entra no número (`calculateArmorClass`).
   */
  mediumArmorMaxDex?: number
  /** A armadura média vestida não dá desvantagem em Furtividade (Maestria em Armadura Média, p. 170). */
  mediumArmorNoStealthDisadvantage?: true
  /**
   * A capacidade de carga multiplicada (Aspecto da Besta do Urso, Guerreiro Totêmico 6, p. 50: "Sua
   * capacidade de carga (incluindo carga máxima e capacidade de erguer) é dobrada"). Incondicional:
   * entra na conta da carga da bolsa do jogo (`getCarryingCapacity`). Lido em features de classe e
   * subclasse (no nível NA classe dona), nas opções escolhidas em slot de progressão e nos talentos
   * (`getCarryingCapacityMultiplier`).
   */
  carryingCapacityMultiplier?: number
  /** Proficiências de armadura concedidas (Proteção Leve / Moderada / Pesada). */
  grantedArmorProficiencies?: ArmorProficiency[]
  /**
   * Metade do bônus de proficiência em TESTE DE HABILIDADE que ainda não tenha o bônus — perícia
   * sem proficiência, iniciativa, teste de atributo puro ou de ferramenta. Não vale para
   * resistência nem ataque. Versatilidade (bardo 2, p. 54): todo teste, arredondada para baixo;
   * Atletismo Extraordinário (campeão 7, p. 85): só Força, Destreza e Constituição, para cima.
   */
  halfProficiencyOnChecks?: HalfProficiencyOnChecks
  /**
   * Bônus condicional em todos os testes de resistência (Aura de Proteção). Só lido em features
   * de classe e subclasse, no nível NA classe dona; nunca entra no número das resistências.
   */
  conditionalSaveBonus?: ConditionalSaveBonus
  /**
   * Proficiência em testes de resistência dada por característica de classe — Mente Escorregadia
   * (ladino 15, Sabedoria, p. 91) e Alma de Diamante (monge 14, `'all'`, p. 105). Incondicional:
   * entra no número da ficha. Só lido em features de classe e subclasse, e vale pelo nível NA
   * classe dona — a restrição da multiclasse (p. 166) é só sobre as proficiências INICIAIS.
   */
  savingThrowProficiencies?: AbilityScore[] | 'all'
  /**
   * Ataque Extra: TOTAL de ataques da ação de Atacar, em degraus por nível NA classe dona da
   * característica (guerreiro: 2 no 5º, 3 no 11º, 4 no 20º — p. 85). Só lido em features de
   * classe e subclasse. Não se soma entre fontes: "se você ganhar a característica Ataque Extra
   * de mais de uma classe, elas não se acumulam" (p. 166) — vale o maior.
   */
  attacksPerAction?: LevelStep[]
  /**
   * Ataques a mais que só valem numa situação (Lâmina Sedenta: dois ataques "com sua arma do
   * pacto", p. 61). Vira linha própria na ficha, nunca o número das armas — a ficha não sabe qual
   * arma é a do pacto. Some quando o personagem já tem Ataque Extra (p. 166).
   */
  conditionalAttacksPerAction?: ConditionalAttacks
  /**
   * Efeitos nas linhas de ataque: Estilos de Luta (Arquearia no número; Duelismo, Armas Grandes e
   * Duas Armas como nota), o Dano de Fúria (nota nas armas corpo a corpo e no golpe desarmado) e
   * notas do golpe desarmado (Golpes de Chi). Lidos de features de classe, talentos e do Estilo de
   * Luta escolhido (inclusive o Adicional do campeão).
   */
  weaponAttacks?: WeaponAttackEffect[]
  /**
   * Margem de acerto crítico dos ataques COM ARMA, em degraus pelo nível NA classe dona: Crítico
   * Aprimorado do campeão, 19 a partir do 3º (p. 85); Crítico Superior, 18 a partir do 15º (p. 86).
   * Só lido em features de classe e subclasse. Fontes não somam: vale a menor margem. O alcance é o
   * escopo `weapon-attack` (`getWeaponCritThreshold`): as armas e o golpe desarmado. Incondicional:
   * entra no `critThreshold` do guia.
   */
  weaponCritThreshold?: LevelStep[]
  /**
   * Dados de dano da arma a mais no acerto crítico com arma corpo a corpo: Crítico Brutal do
   * bárbaro, 1/2/3 no 9º/13º/17º pelo nível NA classe (p. 49); Ataques Selvagens do meio-orc, 1
   * (p. 41, nível de personagem). Por ora só NOTA na receita do dano crítico — a fórmula não muda.
   * O alcance é o escopo `melee-weapon-attack` (`getMeleeCritExtraWeaponDice`): as armas corpo a
   * corpo e o golpe desarmado, este só quando tem dado (Artes Marciais, Especialista em Briga) —
   * com o dano fixo não há dado a rolar a mais (decisão 21, revista em 2026-10-29).
   */
  meleeCritExtraWeaponDice?: LevelStep[]
  /** Artes Marciais do monge — só lido em features de classe, no nível NA classe dona. */
  martialArts?: MartialArtsEffect
  /**
   * Dado de dano do golpe desarmado no lugar do 1 fixo (Especialista em Briga: "seus ataques
   * desarmados causam 1d4 de dano", p. 169). Com Artes Marciais, fica o maior dado.
   */
  unarmedDamageDie?: number
  /** Ignora a recarga destas armas (Especialista em Besta, p. 169). Lido em talentos e features. */
  ignoresLoading?: LoadingOverride
  /**
   * As armas do combate com duas armas no lugar das leves corpo a corpo (Ambidestro: "Você pode usar
   * combater com duas armas mesmo que a arma de uma mão que você está empunhando não seja leve",
   * p. 167): `melee-one-handed`. Lido em talentos (`getTwoWeaponFightingScope`).
   */
  twoWeaponFighting?: { weapons: AttackScope }
  /**
   * Defesas contra dano e condição (Resistência Infernal, Pureza Corporal, Aura de Vigilância,
   * Maestria em Armadura Pesada). Lidas de features de classe e subclasse (no nível NA classe
   * dona), opções escolhidas em slot de progressão, talentos e traços raciais, por
   * `getDamageDefenses`.
   */
  damageDefenses?: DamageDefenses
  /**
   * O efeito que o jogador liga em jogo (a Fúria). Lido em features de classe e subclasse, no nível
   * NA classe dona (`getSheetToggles`).
   */
  toggle?: ToggleDeclaration
  /**
   * O que a característica acrescenta a um efeito ligado de outra (Frenesi, Fúria Inconsciente,
   * Fúria Persistente, totens). Lido em features de classe e subclasse e nas opções escolhidas em
   * slot de progressão.
   */
  toggleModifiers?: ToggleModifier[]
  /**
   * As ações da característica, com o custo e o que causam (entrar em fúria, encerrá-la). Lidas em
   * features de classe e subclasse, no nível NA classe dona, nos talentos, nos traços raciais e nas
   * opções escolhidas em slot de progressão (`getSheetActions`).
   */
  actions?: ActionDeclaration[]
  /**
   * Bônus no dano das magias (Explosão Agonizante, Conjuração Poderosa, Evocação Potencializada,
   * Afinidade Elemental). Lido em features de classe e subclasse (no nível NA classe dona), nas
   * opções escolhidas em slot de progressão e nos talentos (`getSpellDamageBonuses`). Até a onda
   * `magias-modificadores`, que o põe na fórmula com a parcela nomeada, o guia da magia o diz numa
   * nota: a receita nunca passa por completa sem ele.
   */
  spellDamageBonus?: SpellDamageBonus
  /**
   * Truque Potente (mago evocador 6, p. 99): a criatura que passa no TR de um truque seu sofre
   * metade do dano, em vez de nenhum. Lido em features de classe e subclasse, no nível NA classe
   * dona (`getCantripSaveHalfDamage`); o guia da magia o põe no texto do TR.
   */
  cantripSaveHalfDamage?: true
  /**
   * O que o talento faz no dano do tipo escolhido nele (`choices.damageTypeChoice`): o Adepto
   * Elemental (p. 167) — as magias que você conjura ignoram a resistência a esse tipo, e o 1 no dado
   * de dano dele pode contar como 2. É condicional (a resistência é do alvo; o 1 é o que sair), então
   * vira nota no dano das magias desse tipo, com o nome do talento e o tipo escolhido
   * (`getChosenDamageTypeSpellNotes`). Lido nos talentos.
   */
  chosenDamageTypeSpellNote?: string
  /**
   * Recursos que a característica dá: usos que se gastam e voltam no descanso (Fúria, Surto de
   * Ação), poços (Chi, Cura pelas Mãos) e dados que crescem com o nível (Ataque Furtivo). A ficha
   * não gasta nada — só mostra quanto se tem e quando volta, pra marcar a lápis na mesa.
   */
  resources?: ResourceEffect[]
}

/**
 * Um bônus no dano das magias (desenho da Fase 2, onda `magias-modificadores`). `match` diz em
 * quais magias, com as palavras do livro: `ids` (a rajada mística), `schools` e `spellClass` (as
 * "magias de evocação de mago": a escola e a lista da classe), `cantripsOnly` (os "truques de
 * clérigo") e `damageType` (`ancestor`: o tipo do ancestral dracônico que a característica mostra,
 * `showsPick`). `value` é o que se soma (o modificador de um atributo); `per`, se vale em cada
 * instância (cada feixe da Explosão Agonizante) ou numa jogada de dano da magia ("o bônus se aplica
 * a uma rolagem de dano da magia, não à múltiplas rolagens").
 */
export type SpellDamageBonus = {
  match: {
    ids?: string[]
    schools?: SpellSchool[]
    spellClass?: SpellClass
    cantripsOnly?: true
    damageType?: DamageTypeId | 'ancestor'
  }
  value: ResourceQuantity
  per: 'roll' | 'instance'
}

// ── Recursos (de classe, talento ou raça) ──────────────────────────────────────

/**
 * Degrau de uma tabela por nível: vale `value` a partir do nível `from`, até o próximo degrau. É o
 * jeito do livro ("duas vezes a partir do 17º nível"). O nível é o NA CLASSE dona da feature; para
 * traço racial e talento, que não pertencem a classe nenhuma, é o nível de personagem (a Arma de
 * Sopro cresce "no 6° nível", p. 34).
 */
export type LevelStep<T = number> = { from: number; value: T }

/**
 * Quantidade derivada do nível na classe e dos atributos: a SOMA das parcelas presentes, depois
 * o mínimo. Cobre todas as contas do PHB:
 * - tabela da classe (Fúrias, Dados de Superioridade) → `byLevel`;
 * - múltiplo do nível (Chi = nível, Cura pelas Mãos = 5 × nível) → `perClassLevel`;
 * - metade do nível (Recuperação Arcana, arredondada pra cima) → `halfClassLevel`;
 * - modificador de atributo (Inspiração de Bardo, mínimo 1) → `ability` + `min`;
 * - constante (Sentido Divino = 1 + CAR, mínimo 1) → `plus` + `min`;
 * - bônus de proficiência (CD da Arma de Sopro = 8 + CON + proficiência) → `proficiency`.
 */
export type ResourceFormula = {
  byLevel?: LevelStep[]
  perClassLevel?: number
  halfClassLevel?: 'up' | 'down'
  ability?: AbilityScore
  plus?: number
  /** Soma o bônus de proficiência do personagem (que segue o nível de personagem). */
  proficiency?: boolean
  /**
   * Piso do total. Quando o livro diz ("no mínimo uma vez") ou por decisão registrada: o Sentido
   * Divino (p. 110) não traz mínimo, mas 0 usos numa característica de 1º nível não faz sentido na
   * mesa — fica 1 (decisão do usuário, 2026-10-25).
   */
  min?: number
}

/** Número fixo ou fórmula. */
export type ResourceQuantity = number | ResourceFormula

/**
 * Quando os usos voltam. `short` = ao terminar um descanso curto OU longo (o longo também
 * recupera); `long` = só no descanso longo; `day` = uma vez por dia (Recuperação Arcana).
 */
export type ResourceRecharge = 'short' | 'long' | 'day'

/** Unidade do que se gasta: usos (○ ○ ○), pontos (Chi), PV (Cura pelas Mãos) ou dados (Superioridade). */
export type ResourceUnit = 'uses' | 'points' | 'hp' | 'dice'

/**
 * Grandeza que NÃO se gasta, mas a ficha precisa mostrar: bônus de dano (Fúria), PV curados por
 * uso (Integridade Corporal), níveis de espaço recuperados (Recuperação Arcana), CD do teste de
 * resistência (Arma de Sopro). Deslocamento extra não é recurso: entra no número do Deslocamento
 * (`speedBonus`, `equipmentSpeedBonus`).
 */
export type ResourceAmountUnit = 'bonus' | 'hp' | 'slotLevels' | 'saveDc'

/** Espaços de magia recuperados num descanso curto: o nível mais alto e a página da regra. */
export type SlotRecovery = { maxSlotLevel: number; page: number }

export type ResourceEffect = {
  /**
   * Identificador estável. Duas classes que dão o MESMO recurso usam o mesmo id e a ficha não
   * soma os usos — vale o maior (Canalizar Divindade de clérigo e paladino, p. 166).
   */
  id: string
  name: string
  /** Dado do recurso: `count`d`size` + `bonus` (Ataque Furtivo 3d6; Retomar o Fôlego 1d10 + nível). */
  die?: { size: ResourceQuantity; count?: ResourceQuantity; bonus?: ResourceQuantity }
  /** Quantos usos (ou o tamanho do poço). Sem `uses`, o recurso é só o dado/grandeza. */
  uses?: ResourceQuantity
  /** Unidade dos usos; padrão `uses`. */
  unit?: ResourceUnit
  amount?: { value: ResourceQuantity; unit: ResourceAmountUnit }
  /** Recarga, fixa ou em degraus (Inspiração de Bardo: longo; curto ou longo a partir do 5º). */
  recharge?: ResourceRecharge | LevelStep<ResourceRecharge>[]
  /** A partir deste nível na classe os usos são ilimitados (Fúria no 20º, Arquidruida). */
  unlimitedFrom?: number
  /** Ressalva curta do livro que muda o uso na mesa (ex.: "nenhum espaço de 6º nível ou superior"). */
  note?: string
  /**
   * O recurso recupera espaços de magia gastos num descanso curto (Recuperação Arcana, Recuperação
   * Natural): `amount` em `slotLevels` é a soma dos níveis; nenhum espaço acima de `maxSlotLevel`.
   * O modo de jogo lembra disso no painel do descanso curto — a escolha dos espaços é do jogador.
   */
  slotRecovery?: SlotRecovery
  /**
   * Se o personagem já tem um recurso com este `id` vindo de outra fonte, os usos daqui SOMAM aos
   * dele (e o dado continua o dele); senão, este vale sozinho. É o Adepto Marcial (p. 167): "Se você
   * já tiver dados de superioridade, você ganha um adicional; do contrário, [...] um d6".
   */
  addsToExisting?: boolean
  /**
   * O recurso é o uso de uma magia escolhida no próprio talento (`choices.spellChoice`): com a
   * magia escolhida, o nome do recurso vira o dela (a Magia de 1º nível do Iniciado em Magia,
   * p. 170: "Sono — 1 uso"). Sem escolha, fica o `name` declarado.
   */
  nameFromChosenSpell?: boolean
}
