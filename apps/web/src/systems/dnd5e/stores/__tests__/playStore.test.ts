import { describe, it, expect, beforeEach, vi } from 'vitest'
import { registerPendingEdit, usePlayStore, UNDO_LIMIT } from '../playStore'
import {
  addCondition, applyDamage, applyHealing, castSpell, createPlayState, doffArmor, donArmor, emptyTurn, getCurrentHp, getPlaySpeed, markTurn,
  newTurn, performAction, setInspiration, setNote, standUp,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import type { PlayOperation } from '../playStore'
import { FAVORITES_LIMIT } from '@rpg/rules/systems/dnd5e/utils/favorites'
import type { WornArmor } from '@rpg/rules/systems/dnd5e/types/session'
import { loadPlayPreferences, loadPlayState, savePlayState } from '../../storage/playStorage'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { roll, sequenceRoller } from '@rpg/rules/core/dice'

const draft = () => structuredClone(COMPLETE_DRAFT)

beforeEach(() => {
  localStorage.clear()
  usePlayStore.getState().close()
})

describe('usePlayStore', () => {
  it('open monta a ficha e começa um estado novo, gravando só o retrato da ficha', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const s = usePlayStore.getState()
    expect(s.characterId).toBe('c1')
    expect(s.characterName).toBe('Krusk')
    expect(s.sheet?.maxHp).toBeGreaterThan(0)
    expect(s.state?.characterId).toBe('c1')
    expect(s.undoStack).toEqual([])
    expect(s.notices).toEqual([])
    // A primeira abertura grava o retrato: a próxima tem com o que comparar.
    expect(loadPlayState('c1')).toEqual({ ...createPlayState('c1', s.state!.updatedAt), sheetSnapshot: s.state!.sheetSnapshot })
    expect(s.state?.sheetSnapshot).toMatchObject({ sheetUpdatedAt: 1, maxHp: 14 })
  })

  it('open carrega o estado salvo da ficha', () => {
    savePlayState({ ...createPlayState('c1'), damageTaken: 3, inspiration: true })
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().state).toMatchObject({ damageTaken: 3, inspiration: true })
  })

  it('open grava o estado reconciliado com a ficha mudada: o aviso aparece uma vez só', () => {
    // O máximo da ficha (14) ficou abaixo do dano salvo: a reconciliação deixa com 1 PV.
    savePlayState({ ...createPlayState('c1'), damageTaken: 20 })
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().notices.map(n => n.kind)).toEqual(['info'])
    expect(getCurrentHp(usePlayStore.getState().state!, usePlayStore.getState().sheet!)).toBe(1)
    expect(loadPlayState('c1')?.damageTaken).toBe(13)
    expect(usePlayStore.getState().undoStack).toEqual([])

    usePlayStore.getState().close()
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().notices).toEqual([])
    expect(getCurrentHp(usePlayStore.getState().state!, usePlayStore.getState().sheet!)).toBe(1)
  })

  it('open sem mudança na ficha não regrava o estado salvo', () => {
    savePlayState({ ...createPlayState('c1'), damageTaken: 3 }, 123)
    usePlayStore.getState().open('c1', draft(), 1)
    const saved = loadPlayState('c1')!
    usePlayStore.getState().close()
    usePlayStore.getState().open('c1', draft(), 1)
    expect(loadPlayState('c1')).toEqual(saved)
  })

  it('a ficha igual com números novos (correção do app) avisa até o "Fechar", e só aí atualiza o retrato', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const snapshot = usePlayStore.getState().state!.sheetSnapshot!
    usePlayStore.getState().close()
    // O retrato da última sessão tinha os números de antes da correção.
    const old = { ...snapshot, maxHp: 12, armorClass: 13 }
    savePlayState({ ...loadPlayState('c1')!, damageTaken: 3, sheetSnapshot: old })
    usePlayStore.getState().open('c1', draft(), 1)
    const correction = { kind: 'sheetCorrected', text: 'O app corrigiu sua ficha: PV máximo 12 → 14; CA 13 → 14.' }
    expect(usePlayStore.getState().sheetCorrection?.notice).toEqual(correction)
    expect(usePlayStore.getState().notices).toEqual([])
    expect(usePlayStore.getState().lastActionChanged).toBe(false)
    // O gasto fica: o PV atual sobe junto com o máximo.
    expect(getCurrentHp(usePlayStore.getState().state!, usePlayStore.getState().sheet!)).toBe(11)

    // A primeira ação troca os avisos, mas não a correção; e o retrato de antes fica gravado.
    usePlayStore.getState().run(st => setInspiration(st, true))
    expect(usePlayStore.getState().sheetCorrection?.notice).toEqual(correction)
    expect(loadPlayState('c1')?.sheetSnapshot).toEqual(old)
    // Fechado o jogo sem o "Fechar" do aviso (ou recarregada a página), o aviso volta.
    usePlayStore.getState().close()
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().sheetCorrection?.notice).toEqual(correction)

    usePlayStore.getState().run(st => setInspiration(st, false))
    usePlayStore.getState().dismissNotices()
    expect(usePlayStore.getState().sheetCorrection).toBeNull()
    expect(loadPlayState('c1')?.sheetSnapshot).toEqual(snapshot)
    // O desfazer não traz de volta o retrato de antes da correção lida.
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state?.inspiration).toBe(true)
    expect(loadPlayState('c1')?.sheetSnapshot).toEqual(snapshot)

    usePlayStore.getState().close()
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().sheetCorrection).toBeNull()
    expect(usePlayStore.getState().notices).toEqual([])
  })

  it('a ficha mudada pelo criador só atualiza o retrato, sem aviso', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const snapshot = usePlayStore.getState().state!.sheetSnapshot!
    usePlayStore.getState().close()
    savePlayState({ ...loadPlayState('c1')!, sheetSnapshot: { ...snapshot, draftFingerprint: 'outra', maxHp: 12 } })
    usePlayStore.getState().open('c1', draft(), 2)
    expect(usePlayStore.getState().notices).toEqual([])
    expect(loadPlayState('c1')?.sheetSnapshot).toEqual({ ...snapshot, sheetUpdatedAt: 2 })
  })

  it('run aplica, grava pelo playStorage, empilha o anterior e guarda os avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const before = usePlayStore.getState().state!
    const result = usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 5 }))
    const s = usePlayStore.getState()
    expect(result?.state).toBe(s.state)
    expect(s.state?.damageTaken).toBe(5)
    expect(s.undoStack).toEqual([before])
    expect(loadPlayState('c1')?.damageTaken).toBe(5)
    expect(getCurrentHp(s.state!, s.sheet!)).toBe(s.sheet!.maxHp - 5)
  })

  it('operação recusada ou sem efeito não empilha nem grava, mas mostra os avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const opened = loadPlayState('c1')
    usePlayStore.getState().run((st, sh) => applyHealing(st, sh, Number.NaN))
    expect(usePlayStore.getState().undoStack).toEqual([])
    expect(usePlayStore.getState().notices.map(n => n.kind)).toEqual(['refused'])
    usePlayStore.getState().run(st => setNote(st, ''))
    expect(usePlayStore.getState().undoStack).toEqual([])
    expect(loadPlayState('c1')).toEqual(opened)
  })

  it('undo volta um passo e grava', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    usePlayStore.getState().run(st => setInspiration(st, true))
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state).toMatchObject({ damageTaken: 4, inspiration: false })
    expect(loadPlayState('c1')).toMatchObject({ damageTaken: 4, inspiration: false })
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state?.damageTaken).toBe(0)
    expect(loadPlayState('c1')?.damageTaken).toBe(0)
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state?.damageTaken).toBe(0)
  })

  it('a armadura vestida que muda remonta o sheet: o deslocamento, o desfazer e o levantar-se leem o de agora', () => {
    // Monge 6 humano de Couro no criador: sem o Movimento sem Armadura (+4,5 m) nem a Defesa sem Armadura.
    const monk = {
      ...draft(), race: 'human', class: 'monk', level: 6,
      equipment: { ...draft().equipment, purchasedItems: [{ itemId: 'leather', quantity: 1, source: 'purchased' as const }] },
    }
    const doff: PlayOperation = st => {
      const wornArmor: WornArmor = { bodyArmorId: null, shield: false, basis: { bodyArmorId: 'leather', shield: false } }
      return { state: { ...st, wornArmor }, notices: [] }
    }
    usePlayStore.getState().open('c1', monk, 1)
    const sheet = () => usePlayStore.getState().sheet!
    expect(sheet().speed).toBe(30)
    expect(sheet().wornArmor).toEqual({ bodyArmorId: 'leather', shield: false })

    usePlayStore.getState().run(doff)
    expect(sheet().speed).toBe(45)
    expect(sheet().wornArmor).toEqual({ bodyArmorId: null, shield: false })
    // A barra e as operações leem o mesmo número: levantar-se custa a metade do novo.
    usePlayStore.getState().run((st, sh) => addCondition(st, sh, 'prone'))
    expect(getPlaySpeed(usePlayStore.getState().state!, sheet())).toBe(45)
    usePlayStore.getState().run((st, sh) => standUp(st, sh))
    expect(usePlayStore.getState().state?.turn.movementSpent).toBe(20)

    // A troca gravada vale na próxima abertura; o desfazer dela volta o sheet do Couro.
    usePlayStore.getState().close()
    usePlayStore.getState().open('c1', monk, 1)
    expect(sheet().speed).toBe(45)
    usePlayStore.getState().run(st => ({ state: { ...st, wornArmor: undefined }, notices: [] }))
    expect(sheet().speed).toBe(30)
    usePlayStore.getState().undo()
    expect(sheet().speed).toBe(45)
  })

  it('vestir e tirar pelas operações: cada troca é um passo do desfazer, com o sheet junto', () => {
    // Guerreiro humano com Couro e Cota de Malha compradas: o criador equipa o Couro.
    const fighter = {
      ...draft(), race: 'human', class: 'fighter', level: 1,
      equipment: { ...draft().equipment, purchasedItems: ['leather', 'chain-mail'].map(itemId => ({ itemId, quantity: 1, source: 'purchased' as const })) },
    }
    usePlayStore.getState().open('c1', fighter, 1)
    const worn = () => usePlayStore.getState().sheet!.wornArmor
    usePlayStore.getState().run((st, sh) => donArmor(st, sh, 'chain-mail'))
    expect(worn()).toEqual({ bodyArmorId: 'chain-mail', shield: false })
    expect(loadPlayState('c1')?.wornArmor).toEqual({ bodyArmorId: 'chain-mail', shield: false, basis: { bodyArmorId: 'leather', shield: false } })
    usePlayStore.getState().run((st, sh) => doffArmor(st, sh))
    expect(worn()).toEqual({ bodyArmorId: null, shield: false })
    usePlayStore.getState().undo()
    expect(worn()).toEqual({ bodyArmorId: 'chain-mail', shield: false })
    usePlayStore.getState().undo()
    expect(worn()).toEqual({ bodyArmorId: 'leather', shield: false })
    expect(usePlayStore.getState().state?.wornArmor).toBeUndefined()
    expect(loadPlayState('c1')?.wornArmor).toBeUndefined()
  })

  it('o desfazer volta o turno: o Usar (uso, efeito e casa num passo só) e o Novo turno', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => performAction(st, sh, 'rage-enter', { now: 1 }))
    const raging = usePlayStore.getState().state
    expect(raging).toMatchObject({ resourcesSpent: { rage: 1 }, turn: { bonusAction: true } })
    usePlayStore.getState().run((st, sh) => newTurn(st, sh))
    expect(usePlayStore.getState().state?.turn).toEqual(emptyTurn())
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state?.turn).toEqual(raging?.turn)
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state).toMatchObject({ resourcesSpent: {}, activeEffects: [], turn: emptyTurn() })
  })

  it('o desfazer volta a conjuração inteira: o espaço, a concentração, o efeito em você e o PV', () => {
    const cleric = {
      ...draft(), class: 'cleric', level: 3, abilityScores: { STR: 10, DEX: 12, CON: 14, INT: 10, WIS: 16, CHA: 10 },
      spellChoices: { cantrips: ['sacred-flame'], spells: ['bless', 'cure-wounds'] },
    }
    usePlayStore.getState().open('c1', cleric, 1)
    const { run, undo } = usePlayStore.getState()
    run((st, sh) => applyDamage(st, sh, { amount: 8 }))
    const hurt = usePlayStore.getState().state!
    run((st, sh) => castSpell(st, sh, { casterKey: 'class:cleric', spellId: 'bless', castLevel: 1, pay: 'slot', now: 2, self: {} }))
    const blessed = usePlayStore.getState().state!
    expect(blessed).toMatchObject({ spellSlotsSpent: [1, 0, 0, 0, 0, 0, 0, 0, 0], concentration: { spellId: 'bless' }, activeEffects: [{ id: 'spell:bless' }] })
    run((st, sh) => castSpell(st, sh, { casterKey: 'class:cleric', spellId: 'cure-wounds', castLevel: 2, pay: 'slot', now: 3, self: { heal: 6 } }))
    expect(usePlayStore.getState().state!.damageTaken).toBe(2)
    // A hora da gravação muda a cada gravação; o resto volta igual.
    const now = () => ({ ...usePlayStore.getState().state!, updatedAt: 0 })
    undo()
    expect(now()).toEqual({ ...blessed, updatedAt: 0 })
    undo()
    expect(now()).toEqual({ ...hurt, updatedAt: 0 })
    expect(hurt).toMatchObject({ spellSlotsSpent: [0, 0, 0, 0, 0, 0, 0, 0, 0], concentration: null, activeEffects: [], damageTaken: 8 })
  })

  it(`a pilha do desfazer guarda no máximo ${UNDO_LIMIT} estados`, () => {
    usePlayStore.getState().open('c1', draft(), 1)
    for (let i = 1; i <= UNDO_LIMIT + 5; i++) usePlayStore.getState().run(st => setNote(st, `nota ${i}`))
    const s = usePlayStore.getState()
    expect(s.undoStack).toHaveLength(UNDO_LIMIT)
    expect(s.undoStack.at(-1)?.note).toBe(`nota ${UNDO_LIMIT + 4}`)
    expect(s.undoStack[0].note).toBe('nota 5')
  })

  it('lastActionChanged diz se a última ação mudou o estado (o que o undo desfaria)', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    expect(usePlayStore.getState().lastActionChanged).toBe(false)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    expect(usePlayStore.getState().lastActionChanged).toBe(true)
    usePlayStore.getState().run((st, sh) => applyHealing(st, sh, Number.NaN))
    expect(usePlayStore.getState().lastActionChanged).toBe(false)
    usePlayStore.getState().run(st => setInspiration(st, true))
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().lastActionChanged).toBe(false)
  })

  it('logRoll grava no histórico fora do desfazer, sem mexer nos avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    usePlayStore.getState().run((st, sh) => applyHealing(st, sh, Number.NaN))
    const { notices, undoStack } = usePlayStore.getState()
    usePlayStore.getState().logRoll(roll('1d20+2', { label: 'Iniciativa', roller: sequenceRoller([7]), at: 1 }))
    const s = usePlayStore.getState()
    expect(s.state?.rolls.map(r => r.total)).toEqual([9])
    expect(loadPlayState('c1')?.rolls).toHaveLength(1)
    expect(s.undoStack).toBe(undoStack)
    expect(s.notices).toBe(notices)
    expect(s.lastActionChanged).toBe(false)
  })

  it('logRoll não apaga o "Desfazer" da última ação, e o undo preserva o histórico', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    usePlayStore.getState().logRoll(roll('1d20', { roller: sequenceRoller([12]), at: 1 }))
    expect(usePlayStore.getState().lastActionChanged).toBe(true)
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state?.damageTaken).toBe(0)
    expect(usePlayStore.getState().state?.rolls.map(r => r.total)).toEqual([12])
    expect(loadPlayState('c1')?.rolls).toHaveLength(1)
  })

  it('toggleFavorite fixa e tira, grava e fica fora do desfazer, sem mexer nos avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    const { notices, undoStack } = usePlayStore.getState()
    usePlayStore.getState().toggleFavorite('roll:skill:stealth')
    usePlayStore.getState().toggleFavorite('action:rage')
    const s = usePlayStore.getState()
    expect(s.state?.favorites).toEqual(['roll:skill:stealth', 'action:rage'])
    expect(loadPlayState('c1')?.favorites).toEqual(['roll:skill:stealth', 'action:rage'])
    expect(s.undoStack).toBe(undoStack)
    expect(s.notices).toBe(notices)
    expect(s.lastActionChanged).toBe(true)
    // O desfazer do dano não tira os favoritos fixados depois dele.
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state).toMatchObject({ damageTaken: 0, favorites: ['roll:skill:stealth', 'action:rage'] })
    usePlayStore.getState().toggleFavorite('roll:skill:stealth')
    expect(loadPlayState('c1')?.favorites).toEqual(['action:rage'])
  })

  it('toggleFavorite com a lista cheia mostra a recusa, sem gravar nada', () => {
    const favorites = Array.from({ length: FAVORITES_LIMIT }, (_, i) => `action:a${i}`)
    savePlayState({ ...createPlayState('c1'), favorites })
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().toggleFavorite('action:mais-uma')
    const s = usePlayStore.getState()
    expect(s.state?.favorites).toEqual(favorites)
    expect(s.notices.map(n => n.kind)).toEqual(['refused'])
    expect(s.lastActionChanged).toBe(false)
  })

  it('clearRolls ("Nova sessão") esvazia o histórico e grava, fora do desfazer e sem mexer nos avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().logRoll(roll('1d20', { roller: sequenceRoller([12]), at: 1 }))
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    const { notices, undoStack } = usePlayStore.getState()
    usePlayStore.getState().clearRolls()
    const s = usePlayStore.getState()
    expect(s.state?.rolls).toEqual([])
    expect(s.state?.damageTaken).toBe(4)
    expect(loadPlayState('c1')?.rolls).toEqual([])
    expect(s.undoStack).toHaveLength(undoStack.length)
    expect(s.notices).toBe(notices)
    expect(s.lastActionChanged).toBe(true)
    // O desfazer do dano não traz as rolagens de volta: ele nunca toca o histórico.
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state).toMatchObject({ damageTaken: 0, rolls: [] })
  })

  it('o desfazer depois da Nova sessão não traz de volta o turno da sessão anterior', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().logRoll(roll('1d20', { roller: sequenceRoller([12]), at: 1 }))
    usePlayStore.getState().run(st => markTurn(st, 'action', true))
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    usePlayStore.getState().clearRolls()
    expect(usePlayStore.getState().state?.turn).toEqual(emptyTurn())
    // Desfaz o dano: o PV volta, e o turno e as rolagens continuam os da sessão nova.
    usePlayStore.getState().undo()
    expect(usePlayStore.getState().state).toMatchObject({ damageTaken: 0, rolls: [], turn: emptyTurn() })
    expect(loadPlayState('c1')?.turn).toEqual(emptyTurn())
  })

  it('run em segundo plano grava e entra no desfazer, mas mantém os avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyDamage(st, sh, { amount: 4 }))
    const notices = usePlayStore.getState().notices
    usePlayStore.getState().run(st => setNote(st, 'O ferreiro mentiu'), { background: true })
    const s = usePlayStore.getState()
    expect(s.state?.note).toBe('O ferreiro mentiu')
    expect(s.undoStack).toHaveLength(2)
    expect(s.notices).toBe(notices)
    // O "Desfazer" do aviso desfaria a nota, não o dano: some.
    expect(s.lastActionChanged).toBe(false)
    // Sem efeito, em segundo plano, também não toca nos avisos.
    usePlayStore.getState().run((st, sh) => applyHealing(st, sh, Number.NaN), { background: true })
    expect(usePlayStore.getState().notices).toBe(notices)
  })

  it('dismissNotices limpa os avisos', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().run((st, sh) => applyHealing(st, sh, Number.NaN))
    usePlayStore.getState().dismissNotices()
    expect(usePlayStore.getState().notices).toEqual([])
  })

  it('setAppDice grava a preferência (desligada por padrão)', () => {
    expect(usePlayStore.getState().prefs.appDice).toBe(false)
    usePlayStore.getState().setAppDice(true)
    expect(usePlayStore.getState().prefs.appDice).toBe(true)
    expect(loadPlayPreferences().appDice).toBe(true)
  })

  it('close grava antes as edições pendentes registradas; o desregistro tira da lista', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    const flushNote = () => { usePlayStore.getState().run(st => setNote(st, 'pendente'), { background: true }) }
    const flushOther = vi.fn()
    const unregisterNote = registerPendingEdit(flushNote)
    const unregister = registerPendingEdit(flushOther)
    unregister()
    usePlayStore.getState().close()
    unregisterNote()
    expect(loadPlayState('c1')?.note).toBe('pendente')
    expect(flushOther).not.toHaveBeenCalled()
  })

  it('close esvazia a tela e run vira no-op', () => {
    usePlayStore.getState().open('c1', draft(), 1)
    usePlayStore.getState().close()
    const s = usePlayStore.getState()
    expect(s.characterId).toBeNull()
    expect(s.state).toBeNull()
    expect(s.sheet).toBeNull()
    expect(usePlayStore.getState().run(st => setInspiration(st, true))).toBeNull()
  })
})
