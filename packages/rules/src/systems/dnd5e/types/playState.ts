import type { RollRecord } from '../../../core/dice'
import type { SheetAction } from './actions'
import type { ArmorSetup, CarriedArmor, SheetToggle, WornArmor } from './session'
import type { CastingTimeKind, SpellbookList } from './spellbook'
import type { SheetResource } from '../utils/classResourceUtils'
import type { SheetDamageDefense } from '../utils/sheetEffects'
import type { ConditionId, ExhaustionLevel } from './condition'
import type { DamageTypeId } from './damage'
import type { AbilityScore } from './race'

/**
 * Estado de jogo do D&D 5e: a ficha viva de UM personagem. Guarda só o GASTO e o estado de sessão;
 * tudo que é máximo vem do `PlaySheet`, derivado da ficha na hora. A ficha (`CharacterDraft`) nunca
 * é reescrita em jogo — as funções de `utils/playState.ts` recebem (estado, PlaySheet) e nunca o
 * draft. Regras em `docs/regras-descanso.md`, `docs/regras-dano-e-morte.md`,
 * `docs/regras-condicoes.md` e `docs/regras-rolagens-e-concentracao.md` (Notas de implementação).
 *
 * JSON puro: sem funções nem classes, para ir direto ao localStorage e ao export.
 */

/** Versão do formato do `PlayState`. Subir quando o formato mudar de um jeito incompatível. */
export const PLAY_STATE_VERSION = 1

/**
 * Teto do histórico de rolagens guardado no estado: as 100 mais recentes. Uma sessão longa de
 * combate passa de 50 rolagens, e 100 registros (cada um com poucos dados) ficam na casa das
 * dezenas de KB — longe do limite do localStorage mesmo com várias fichas.
 */
export const ROLL_HISTORY_LIMIT = 100

/** Teto da nota de duração de uma condição: uma linha curta, não um diário. */
export const CONDITION_NOTE_MAX_LENGTH = 120

/** Tipos de Dado de Vida das classes do PHB 2014 (d6 feiticeiro/mago … d12 bárbaro). */
export const HIT_DIE_SIZES = [6, 8, 10, 12] as const

/** `dying` = 0 PV fazendo testes contra a morte; `stable` = 0 PV sem testar (págs. 199-200). */
export type LifeState = 'conscious' | 'dying' | 'stable' | 'dead'

export type DeathSaveCount = 0 | 1 | 2 | 3

export type DeathSaves = { successes: DeathSaveCount; failures: DeathSaveCount }

/**
 * Um efeito ligado (`ToggleDeclaration.id`: 'rage'). O que ele faz vem da ficha
 * (`resolveActiveEffects`); aqui fica só que está ligado, desde quando e a escolha feita ao ligar.
 */
export type ActiveToggle = {
  id: string
  /** Momento em que ligou, em ms desde a época (mesma unidade de `RollRecord.at`). */
  startedAt: number
  /** A opção escolhida ao ligar (`ToggleOption.id`: o Frenesi). */
  option?: string
  /**
   * A magia que você mesmo conjurou e sustenta (a Bênção em você): acaba junto com a sua
   * concentração, por qualquer motivo. A recebida de um aliado não tem: só sai à mão.
   */
  sustainedByConcentration?: true
}

/** As quatro casas do checklist do turno: a ação, a ação bônus, o movimento e a reação (págs. 191-192). */
export type TurnSlot = 'action' | 'bonusAction' | 'movement' | 'reaction'

/**
 * O turno em curso, para o checklist leve (decisão 10.2.10): o que já se usou, marcado pelo "Usar"
 * das ações (`performAction`) ou à mão, e o que o fim prematuro da Fúria pergunta. Lembra, nunca
 * impede: momento já usado só avisa. O Novo turno (`newTurn`) o zera, levando adiante só o
 * `afterTurn` (como `beforeTurn`), e a Nova sessão o zera inteiro.
 */
export type TurnState = {
  action: boolean
  bonusAction: boolean
  movement: boolean
  reaction: boolean
  /** Ações a mais ainda por usar neste turno (o Surto de Ação, p. 85). */
  extraActions: number
  /**
   * A ação a mais de cada turno que um efeito ligado dá (a Velocidade, p. 289:
   * `ExtraTurnActionEffect`) já foi usada neste turno.
   */
  extraTurnActionUsed: boolean
  /** Disparadas neste turno: cada uma soma o deslocamento já modificado (p. 194). */
  dashes: number
  /**
   * Deslocamento já gasto no turno pelo que o app vê, em pés: levantar-se, metade dele (p. 192). O
   * andar, não: é a casa `movement`, que o jogador marca.
   */
  movementSpent: number
  /** Você atacou no seu turno: Atacar e o ataque com a outra mão. */
  attacked: boolean
  /**
   * Desde o Novo turno, você sofreu dano (`applyDamage`) ou atacou com a reação (o ataque de
   * oportunidade). O fim prematuro da Fúria conta "desde o seu último turno" até o fim deste (pág.
   * 48), e o app não vê o fim do turno: conta isso como vindo DEPOIS do seu turno, porque o dano e a
   * reação chegam quase sempre nos turnos dos outros. O Novo turno seguinte o passa a `beforeTurn`.
   */
  afterTurn: boolean
  /** O `afterTurn` do turno anterior: o que veio entre o fim do seu turno anterior e o começo deste. */
  beforeTurn: boolean
  /**
   * As ações usadas pelo "Usar" neste turno, pelo id, uma vez cada: a de uma vez por turno avisa
   * na segunda (`ActionDeclaration.oncePerTurn`), e a que vem depois de outra pergunta por ela
   * (`afterAction`: a outra mão, depois de Atacar). A magia de 1 ação conjurada pelo grimório entra
   * como Conjurar uma Magia.
   */
  used: string[]
  /**
   * As magias conjuradas desde o Novo turno (`castSpell`), na ordem: a regra da magia de ação bônus
   * (pág. 204) olha o turno inteiro, antes e depois dela.
   */
  spellsCast: SpellCastRecord[]
}

/** Uma magia conjurada no turno: qual, em que nível (0 no truque) e com que tempo de conjuração. */
export type SpellCastRecord = { spellId: string; level: number; timing: CastingTimeKind }

/**
 * As cinco moedas (pág. 145): cobre, prata, electro, ouro e platina — no código, as siglas do
 * original (cp, sp, ep, gp, pp); na tela, as do livro (pc, pp, pe, po, pl), de `COINS`.
 */
export type CoinId = 'cp' | 'sp' | 'ep' | 'gp' | 'pp'

/** Teto do nome de um item de texto livre da bolsa: um nome, não uma descrição. */
export const CUSTOM_ITEM_NAME_MAX_LENGTH = 60

/** Um item de texto livre da bolsa (o saque, a compra que não está no catálogo): só o nome e quantos, sem mecânica. */
export type CustomItem = { name: string; quantity: number }

/**
 * A bolsa da sessão (Fase 2, onda `inventario`): o que mudou no jogo sobre o inventário da ficha,
 * nunca a ficha. Deltas, não a lista inteira: a ficha mudada no criador continua valendo por baixo
 * (as rações a mais compradas lá chegam à bolsa), e o gasto do jogo continua por cima. O que saiu da
 * ficha sai do delta, com aviso (`reconcilePlayState`).
 */
export type SessionInventory = {
  /**
   * Peças a mais ou a menos de cada item, pelo id do catálogo (−3 rações, +2 Poções de Cura): na
   * munição, flechas, não pacotes de 20. O item novo do catálogo entra aqui, com o delta positivo.
   */
  itemDelta: Record<string, number>
  /** Moedas a mais ou a menos de cada tipo: o gasto vira delta sobre o dinheiro da ficha. */
  coinDelta: Partial<Record<CoinId, number>>
  /**
   * A munição gasta desde a última recuperação, pelo id: no fim da batalha, a metade volta (pág. 149).
   * Zero não entra.
   */
  ammoSpentSinceRecovery: Record<string, number>
  /** Os itens de texto livre, na ordem em que entraram. */
  customItems: CustomItem[]
}

/** Um item do inventário da ficha, em peças (`getSheetInventory`): 1 pacote de flechas são 20. */
export type SheetInventoryItem = { id: string; quantity: number }

/**
 * A capacidade de carga da ficha (pág. 178: 7,5 × o valor de Força, em kg) e o que a multiplica (o
 * Aspecto da Besta do Urso, pág. 50).
 */
export type CarryingCapacity = { kg: number; strength: number; multiplier: { value: number; source: string } | null }

/** Magia (ou efeito) em que o personagem se concentra. `spellId` quando vem de `spells.json`. */
export type Concentration = {
  spellId?: string
  label: string
  /** Momento em que começou, em ms desde a época (mesma unidade de `RollRecord.at`). */
  startedAt: number
}

export type PlayState = {
  version: number
  /** Id da ficha na biblioteca (`SavedCharacter.id`). */
  characterId: string
  /** Última gravação, em ms desde a época. Carimbado por `playStorage`. */
  updatedAt: number

  /**
   * PV perdidos, medidos contra o máximo BASE (o da ficha + `maxHpAdjustment`, antes da exaustão):
   * PV atual = max(0, máx. base − damageTaken).
   */
  damageTaken: number
  /**
   * Ajuste temporário do PV máximo, positivo ou negativo: a magia Ajuda (+5 no máximo e no atual,
   * pág. 215). Soma ao máximo da ficha antes do corte da Exaustão 4; zera no descanso longo.
   */
  maxHpAdjustment: number
  /** Reserva à parte; pode passar do máximo e não some ao cair a 0 PV. */
  tempHp: number
  lifeState: LifeState
  deathSaves: DeathSaves

  /** Dados de Vida gastos POR TIPO de dado: `{ 10: 2, 8: 1 }`. */
  hitDiceSpent: Record<number, number>
  /** Espaços do pool combinado gastos por nível (9 posições, índice 0 = 1º nível). */
  spellSlotsSpent: number[]
  /** Espaços de Magia de Pacto gastos (separados do pool; voltam no descanso curto). */
  pactSlotsSpent: number
  /** Usos gastos de cada recurso, pelo `id` estável do `SheetResource`. Ilimitado não entra. */
  resourcesSpent: Record<string, number>

  /**
   * Condições gravadas (manuais, mais o Caído deixado pela queda a 0 PV). O Inconsciente dos 0 PV
   * NÃO entra aqui: é derivado do `lifeState` (`regras-condicoes.md`, 6.4).
   */
  conditions: ConditionId[]
  /**
   * Nota de duração de cada condição gravada, em texto livre ("até o fim do próximo turno do
   * mago"): o app não conta tempo. Só de condição em `conditions`; sai junto com ela.
   */
  conditionNotes?: Partial<Record<ConditionId, string>>
  exhaustionLevel: ExhaustionLevel

  concentration: Concentration | null
  /**
   * Os efeitos ligados (em fúria). Um id liga uma vez só: a mesma magia não acumula (pág. 207).
   * A Nova sessão não os desliga — tempo de jogo não é tempo de relógio.
   */
  activeEffects: ActiveToggle[]
  /** O turno em curso (o checklist): vazio no começo, no Novo turno e na Nova sessão. */
  turn: TurnState
  /**
   * A armadura e o escudo vestidos pela tela do jogo, quando diferem dos do criador, com a base (o
   * equipado no criador quando a troca foi feita). Ausente, vale o do criador. O draft nunca muda: o
   * criador e o PDF mostram a ficha.
   */
  wornArmor?: WornArmor
  /** A bolsa da sessão: moedas, munição e itens, como deltas sobre o inventário da ficha. */
  inventory: SessionInventory
  /**
   * Usos desde o último descanso do que fica mais difícil a cada uso, pelo id do contador (a Fúria
   * Implacável: a CD sobe 5 a cada uso e volta a 10 no descanso curto ou longo, pág. 49). Zero não
   * entra.
   */
  restCounters: Record<string, number>
  /** Inspiração do PHB 2014: tem ou não tem (pág. 127). */
  inspiration: boolean
  /** Anotação livre do jogador. */
  note: string
  /**
   * As linhas fixadas nos Favoritos (a ★), na ordem em que foram fixadas: os ids de
   * `utils/favorites.ts` ('roll:skill:stealth', 'action:rage', 'spell:class:wizard/fire-bolt').
   * Preferência do jogador, fora do desfazer como o histórico de rolagens.
   */
  favorites: string[]
  /** Rolagens, da mais antiga para a mais recente, no máximo `ROLL_HISTORY_LIMIT`. */
  rolls: RollRecord[]
  /** Data real do último descanso longo, só para histórico (o app não conta o tempo do jogo). */
  lastLongRestAt?: number
  /**
   * Os números da ficha na última abertura do jogo (`syncSheetSnapshot`): é por ele que o app
   * percebe quando uma correção dele mudou a ficha salva, e avisa (decisão 10.2.23).
   */
  sheetSnapshot?: SheetSnapshot
}

/**
 * Retrato dos números da ficha que mais pesam na mesa (`utils/sheetSnapshot.ts`), com o que diz
 * se a ficha mudou desde então: a data da gravação e a impressão digital do draft.
 */
export type SheetSnapshot = {
  /** `SavedCharacter.updatedAt` da ficha no momento do retrato. */
  sheetUpdatedAt: number
  /** `jsonFingerprint` do draft no momento do retrato. */
  draftFingerprint: string
  maxHp: number
  armorClass: number
  /** A CD e o ataque de cada conjuração, pela chave do guia (`class:<id>`, `feat:<id>`). */
  spellcasting: SheetSnapshotSpellcasting[]
  /** Espaços do pool combinado por nível (9 posições). */
  spellSlots: number[]
  pactSlots: { slots: number; slotLevel: number } | null
  /**
   * O dano de cada linha de ataque, como a Revisão o escreve. Ausente no retrato tirado antes de os
   * ataques entrarem nele (2026-10-30): aí o app ainda não somava dano extra a arma nenhuma.
   */
  attacks?: SheetSnapshotAttack[]
}

export type SheetSnapshotSpellcasting = { key: string; label: string; saveDc: number; attackBonus: number }

/**
 * O dano de uma linha de ataque no retrato: o da arma ("1d8+3 cortante (1d10+3 a duas mãos)") e o
 * extra de outro tipo à parte (" + 1d8 radiante", ou vazio) — o retrato de antes não tem o extra.
 */
export type SheetSnapshotAttack = { key: string; label: string; damage: string; extraDamage: string }

/**
 * Os números da ficha que o jogo usa, derivados do `CharacterDraft` pelas funções que já existem
 * (`utils/playSheet.ts → buildPlaySheet`). Snapshot puro: o jogo lê daqui e nunca do draft.
 */
export type PlaySheet = {
  /** PV máximo da ficha (`getTotalHp`), sem exaustão. */
  maxHp: number
  abilityScores: Record<AbilityScore, number>
  abilityModifiers: Record<AbilityScore, number>
  conModifier: number
  proficiencyBonus: number
  /** Bônus de cada teste de resistência: modificador + proficiência quando houver. */
  savingThrows: Record<AbilityScore, { bonus: number; proficient: boolean }>
  /** Iniciativa: mod. de Destreza + bônus da ficha (Alerta, Versatilidade). */
  initiativeBonus: number
  /** Deslocamento da ficha em pés, já com os bônus (Mobilidade). */
  speed: number
  /** Poço de Dados de Vida por tipo, do maior pro menor (`getHitDicePool`). */
  hitDice: { die: number; count: number }[]
  /** Pool combinado (`getCombinedSpellSlots`), 9 posições. */
  spellSlots: number[]
  /** Magia de Pacto (`getPactSlots`), ou null sem bruxo. */
  pactSlots: { slots: number; slotLevel: number } | null
  /** Recursos de classe, raça e talento (`getSheetResources`). */
  resources: SheetResource[]
  /** Talentos possuídos, para os avisos do que ainda não está automatizado. */
  featIds: string[]
  /**
   * A característica que impede reduzir o PV máximo (Acostumado à Morte-Vida), pelo nome
   * (`getHpMaxReductionImmunity`). Presente, a Exaustão 4 não corta o máximo.
   */
  hpMaxReductionImmunity?: string
  /**
   * O traço que deixa ficar com 1 PV em vez de cair a 0 (Resistência Implacável do meio-orc,
   * pág. 41): o recurso que ele gasta e o nome (`getDropToOneHp`).
   */
  dropToOneHp?: { resourceId: string; source: string }
  /**
   * As defesas contra dano da ficha (`getDamageDefenses`): resistências, imunidades, redução fixa,
   * com a condição de equipamento já avaliada. O painel de PV as aplica ao dano do tipo informado.
   */
  defenses: SheetDamageDefense[]
  /**
   * Os efeitos que a ficha pode ligar (`getSheetToggles`: a Fúria, com o que a modifica), com o
   * bloqueio pelo equipamento já avaliado. As operações resolvem o `activeEffects` contra eles.
   */
  toggles: SheetToggle[]
  /** As ações da ficha (`getSheetActions`): o momento, o custo e o que causam. */
  actions: SheetAction[]
  /**
   * O grimório (`getPlaySpellbook`): as magias por conjuração, com o status, os espaços que servem,
   * o uso do talento e o ritual. A aba Magia lista daqui, e o `castSpell` confere por ele.
   */
  spellbook: SpellbookList[]
  /**
   * A armadura vestida sem proficiência, pelo nome (`getUnproficientArmor`, com a armadura vestida
   * no jogo): com ela não se conjura (pág. 144, `getCastingBlockers`).
   */
  unproficientArmor: string[]
  /** A armadura e o escudo equipados no criador: a base de toda troca feita no jogo. */
  equippedArmor: ArmorSetup
  /**
   * A armadura e o escudo com que este `PlaySheet` foi montado (`buildPlaySheet(draft, worn)`): o
   * deslocamento, as defesas, os benefícios dos efeitos e a proficiência acima são com eles. O
   * playStore remonta o sheet quando o vestido do estado (`getWornArmor`) deixa de ser este.
   */
  wornArmor: ArmorSetup
  /** As armaduras e escudos que o personagem carrega (`getCarriedArmor`): o que se veste no jogo. */
  carriedArmor: CarriedArmor[]
  /**
   * O inventário da ficha em peças, cada item uma vez, na ordem dela, com os pacotes abertos
   * (`getSheetInventory`): a base da bolsa do jogo, que guarda só os deltas.
   */
  inventory: SheetInventoryItem[]
  /** O dinheiro da ficha (`getStartingMoney`) em ouro, prata e cobre, como a ficha o escreve. */
  startingCoins: Record<CoinId, number>
  /** A capacidade de carga (`getCarryingCapacity`): o aviso da bolsa compara o peso com ela. */
  carryingCapacity: CarryingCapacity
}

/** Uma parcela de um dano de vários tipos (o golpe com Auxílio Divino, a coluna de chamas). */
export type DamagePart = { amount: number; damageType?: DamageTypeId }

/** Um evento de dano, como a tela o informa (`applyDamage`). */
export type DamageInput = {
  /** Dano total do evento, já com os modificadores (com `parts`, a soma delas). */
  amount: number
  /** O jogador marcou resistência a este dano (metade, arredondada para baixo), em toda parcela. */
  resisted?: boolean
  /** Dano de acerto crítico: a 0 PV conta 2 fracassos. */
  critical?: boolean
  /** O atacante escolheu nocautear (só ataque corpo-a-corpo, pág. 200). */
  knockout?: boolean
  /**
   * O tipo do dano, quando a tela o pergunta: as defesas da ficha e das condições a ele se aplicam
   * sozinhas. Sem tipo, só a resistência a todo dano (Petrificado) e a marcada.
   */
  damageType?: DamageTypeId
  /** O dano separado por tipo. Com parcelas, o evento são elas, e `damageType` fica sem uso. */
  parts?: DamagePart[]
  /** As situações das defesas condicionais que o jogador confirmou ("de magia"): essas valem. */
  conditionalDefenses?: string[]
  /** As exceções que o jogador marcou ("arma mágica ou de prata"): as defesas delas não valem. */
  exceptions?: string[]
  /**
   * O jogador já fez o teste para ficar com 1 PV deste dano (a Fúria Implacável) e falhou: a queda
   * fica como estava, e a falha também conta como uso — a próxima CD sobe (decisão de 2026-10-30).
   * A tela o põe ao reaplicar o dano pelo "Falhei" do aviso `dropToOneHpSave`.
   */
  zeroHpSaveFailed?: true
}

export type PlayNoticeKind =
  /** A operação não foi feita; `text` diz por quê. O estado volta igual. */
  | 'refused'
  /** O livro não decide o caso: o app não chuta e avisa. */
  | 'unresolvedRule'
  | 'info'
  | 'warning'
  | 'resisted'
  | 'tempHpAbsorbed'
  | 'healed'
  | 'hitDie'
  | 'hpCut'
  | 'concentrationCheck'
  | 'concentrationEnded'
  | 'concentrationReplaced'
  | 'fellUnconscious'
  /**
   * Caiu a 0 PV, mas um traço deixa ficar com 1 PV (Resistência Implacável): o aviso traz o dano
   * (`damage`) para a tela desfazer e reaplicá-lo com `applyDamageDroppingToOneHp`.
   */
  | 'dropToOneHp'
  /**
   * Caiu a 0 PV com um efeito ligado que dá um teste para ficar com 1 PV (a Fúria Implacável): o
   * aviso traz a CD (`dc`) e o dano (`damage`); quem passa, a tela desfaz e reaplica com
   * `applyDamageDroppingToOneHp(…, 'save')`; quem falha, com `applyDamage` e `zeroHpSaveFailed`.
   */
  | 'dropToOneHpSave'
  | 'droppedItems'
  | 'deathSaveSuccess'
  | 'deathSaveFailure'
  | 'stabilized'
  | 'lostStability'
  | 'regainedConsciousness'
  | 'died'
  | 'recovered'
  /** Uma correção do app mudou números da ficha salva desde a última sessão (decisão 10.2.23). */
  | 'sheetCorrected'

/**
 * Aviso para a UI. `dc` acompanha o `concentrationCheck` e o `dropToOneHpSave`; `damage`, o
 * `dropToOneHp` e o `dropToOneHpSave` (o mesmo dano, para reaplicar terminando em 1 PV).
 */
export type PlayNotice = { kind: PlayNoticeKind; text: string; dc?: number; damage?: DamageInput }

/** O que toda operação de jogo devolve: o estado novo e os avisos. */
export type PlayResult = { state: PlayState; notices: PlayNotice[] }
