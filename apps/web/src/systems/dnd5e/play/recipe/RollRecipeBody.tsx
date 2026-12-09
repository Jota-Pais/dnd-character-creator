import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { RollMode } from '@rpg/rules/systems/dnd5e/types/condition'
import { endConcentration, setInspiration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getCritRecipe, withInspirationSpent, withTableMode, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { usePlayStore } from '../../stores/playStore'
import { Button } from '../../../../core/ui/actions/Button'
import { useSheetSteps } from '../../../../core/ui/layers/sheetSteps'
import { AppDiceRoll, type SheetRoll } from './AppDiceRoll'
import { AttackTurn } from './AttackTurn'
import { CritBox } from './CritBox'
import { DamageLinks } from './DamageLinks'
import { canRollEntry, describeRolledFormula, rollGuideEntry } from './playDice'
import { RecipeSource } from './RecipeSource'
import { hasSource, sourceButtonLabel, type RecipeLink } from './recipeFormat'
import { TableCircumstance } from './TableCircumstance'
import { WhatToRoll } from './WhatToRoll'

export type RollRecipeBodyProps = {
  entry: RollGuideEntry
  appDice: boolean
  /** Abrir já no modo crítico (só jogada de dano, que tem `entry.crit`). */
  crit?: boolean
  links?: readonly RecipeLink[]
  /** A partir de que d20 natural o ataque é crítico. */
  critThreshold?: number
  onOpenLink?: (entry: RollGuideEntry, options: { crit: boolean }) => void
  /**
   * Os ataques da ação Atacar na linha da arma (o "2×" do Ataque Extra). Só a receita do ataque com
   * arma e do golpe desarmado o tem, e só ela mostra o "Atacar".
   */
  attacksPerAction?: number
}

/**
 * O corpo da folha da receita, sem o `Sheet` que o embrulha (`RollRecipeSheet`; a folha de conjurar e
 * a da magia na aba Regras o abrem como passo delas). Guarda o que vale só com a folha aberta — a
 * circunstância da mesa, a Inspiração gasta aqui, o crítico, os dados a mais tirados do dobro e a
 * última rolagem. O "de onde vem" do número e o dano do ataque abrem como passo da folha em volta
 * (`useSheetSteps`): o "←" volta aqui, com tudo isso no lugar e o foco no botão que os abriu.
 *
 * O jogador rola os próprios dados; com os dados do app ligados, um "Rolar" rola pelo motor com o modo
 * que resultou e grava no histórico. O 20 e o 1 naturais só ganham destaque: num teste comum eles não
 * decidem nada (pág. 174). No ataque, a folha leva ao dano (`links`); com os dados do app, um natural
 * a partir de `critThreshold` oferece o dano já como crítico. A folha de dano aberta com `crit`
 * mostra e rola os dados dobrados (pág. 198), com o "Não foi crítico" para voltar ao normal.
 */
export function RollRecipeBody({
  entry: baseEntry, appDice, crit = false, links = [], critThreshold = 20, onOpenLink, attacksPerAction,
  onDone,
}: RollRecipeBodyProps & {
  /** A folha acabou (o "Falhei: encerrar" encerrou a concentração). Sem ela, fecha a folha em volta. */
  onDone?: () => void
}) {
  const logRoll = usePlayStore(s => s.logRoll)
  const run = usePlayStore(s => s.run)
  const undo = usePlayStore(s => s.undo)
  const undoTop = usePlayStore(s => s.undoStack.at(-1))
  const concentrating = usePlayStore(s => s.state?.concentration != null)
  const inspired = usePlayStore(s => s.state?.inspiration === true)
  const [result, setResult] = useState<SheetRoll | null>(null)
  const [critMode, setCritMode] = useState(crit && baseEntry.crit !== undefined)
  // Inspiração gasta nesta folha (11.5): guarda o topo do desfazer logo depois do gasto, para o
  // "devolver" desfazer só ele. Se ela voltou por outro caminho (o desfazer geral), a folha volta
  // ao modo normal.
  const [inspirationSpent, setInspirationSpent] = useState<{ undoTop: unknown } | null>(null)
  const usingInspiration = inspirationSpent !== null && !inspired
  // A circunstância da mesa: só desta folha aberta, nunca gravada.
  const [tableMode, setTableMode] = useState<RollMode>('normal')
  const atTable = withTableMode(baseEntry, tableMode)
  const played = usingInspiration ? withInspirationSpent(atTable) : atTable
  // Os grupos de dados a mais que o jogador tirou do dobro do crítico (o "desmarcar" do item 6 de
  // regras-dano-e-morte.md; o livro dobra todos, pág. 198): só desta folha, como a mesa.
  const [undoubled, setUndoubled] = useState<string[]>([])
  const critRecipe = getCritRecipe(played, undoubled)
  const entry = critRecipe && critRecipe !== played.crit ? { ...played, crit: critRecipe } : played

  // O resultado sai abaixo do "Rolar", e num ataque o dano vem depois dele: no celular, os dois
  // podiam ficar abaixo da borda da folha, e o toque parecia não dar em nada. A cada rolagem, a
  // folha rola até o fim dela (o mínimo, se já está à vista).
  const sheetEndRef = useRef<HTMLDivElement>(null)
  const rolledId = result?.record.id
  useEffect(() => {
    if (rolledId === undefined) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    sheetEndRef.current?.scrollIntoView?.({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [rolledId])

  const steps = useSheetSteps()

  // Os botões abaixo somem com a própria ação. Síncrono (flushSync), o foco vai ao que entra no
  // lugar (o "Usar" e o "Devolver" da inspiração trocam de lugar) ou à fórmula, o título do conteúdo.
  const formulaRef = useRef<HTMLParagraphElement>(null)
  const inspireRef = useRef<HTMLButtonElement>(null)
  const returnRef = useRef<HTMLButtonElement>(null)

  function rollIt(asCrit: boolean) {
    const rolled = rollGuideEntry(entry, { crit: asCrit })
    // Só o histórico: rolar não é um passo do desfazer nem apaga o aviso da última ação.
    logRoll(rolled.record)
    setResult({ ...rolled, crit: asCrit, formula: describeRolledFormula(entry, asCrit) })
  }

  // A folha fecha, e quem a abriu (o "Ver o que rolar" do aviso) some junto: o foco vai aonde a
  // tela disser (o `onFocusAway` do embrulho).
  function endFailedConcentration() {
    run((st, sh) => endConcentration(st, sh))
    if (onDone) onDone()
    else steps?.close()
  }

  function leaveCrit() {
    flushSync(() => {
      setCritMode(false)
      setResult(null)
    })
    formulaRef.current?.focus()
  }

  /** Gasta a Inspiração nesta jogada: um passo do desfazer, e o modo mostrado e rolado muda. */
  function spendInspiration() {
    flushSync(() => {
      const r = run(st => setInspiration(st, false))
      if (!r || r.state.inspiration) return
      setInspirationSpent({ undoTop: usePlayStore.getState().undoStack.at(-1) })
      setResult(null)
    })
    // Recusado, o "Usar" fica, e o foco também.
    returnRef.current?.focus()
  }

  /** Devolve a Inspiração gasta aqui, desfazendo o gasto (só se ele ainda é o último passo). */
  function returnInspiration() {
    flushSync(() => {
      if (inspirationSpent && undoTop === inspirationSpent.undoTop) undo()
      setInspirationSpent(null)
      setResult(null)
    })
    ;(inspireRef.current ?? formulaRef.current)?.focus()
  }

  /** Outra circunstância da mesa: o resultado anterior saiu com o modo de antes e some. */
  function chooseTableMode(mode: RollMode) {
    setTableMode(mode)
    if (mode !== tableMode) setResult(null)
  }

  /** Dobra ou não um grupo de dados a mais no crítico: o resultado anterior saiu com a conta de antes. */
  function toggleDoubled(label: string, doubled: boolean) {
    setUndoubled(list => (doubled ? list.filter(l => l !== label) : [...list, label]))
    setResult(null)
  }

  const isD20 = entry.kind === 'd20'
  const shown = critMode && entry.crit ? entry.crit : { formula: entry.formula, dice: entry.dice }
  // O ataque rolado pelo app deu crítico: o dano abre com os dados dobrados.
  const critHit = isD20 && result !== null && result.natural !== null && result.natural >= critThreshold
  // 1 natural num ataque: erra, qualquer que seja o total (pág. 196). Sem oferta de dano.
  const autoMiss = isD20 && entry.attackRoll === true && result !== null && result.natural === 1
  // O TR de concentração rolado pelo app não passou: o "encerrar" fica na própria folha.
  const failedConcentration = entry.id === 'concentration' && concentrating && result !== null
    && entry.dc !== undefined && (entry.autoFail.length > 0 || result.record.total < entry.dc)

  // O "de onde vem" do número, com a conta do que a folha mostra agora (a mesa, o crítico).
  function openSource() {
    steps?.push({
      title: 'De onde vem',
      backLabel: 'Voltar ao que rolar',
      content: <RecipeSource entry={entry} shown={shown} critMode={critMode} undoubled={undoubled} />,
    })
  }
  // O dano do ataque: a receita dele, no passo seguinte (quem embrulha pode decidir outra coisa).
  const openLink = onOpenLink ?? ((link: RollGuideEntry, options: { crit: boolean }) => {
    steps?.push({
      title: link.label,
      backLabel: 'Voltar ao ataque',
      content: <RollRecipeBody entry={link} appDice={appDice} crit={options.crit} />,
    })
  })

  const recipe = (
    <>
      <WhatToRoll entry={entry} shown={shown} critMode={critMode} links={links} formulaRef={formulaRef}>
        {critMode && (
          <CritBox
            notes={entry.crit?.notes ?? []}
            extraDice={entry.extraDice ?? []}
            undoubled={undoubled}
            onToggleDoubled={toggleDoubled}
            onLeave={leaveCrit}
          />
        )}
      </WhatToRoll>
      {isD20 && (
        <TableCircumstance
          entry={entry}
          tableMode={tableMode}
          onTableMode={chooseTableMode}
          canUseInspiration={inspired && !usingInspiration}
          canReturnInspiration={usingInspiration && inspirationSpent !== null && undoTop === inspirationSpent.undoTop}
          onUseInspiration={spendInspiration}
          onReturnInspiration={returnInspiration}
          inspireRef={inspireRef}
          returnRef={returnRef}
        />
      )}
      {attacksPerAction !== undefined && <AttackTurn attacksPerAction={attacksPerAction} />}
      {/* A Rede com o Auxílio Divino não tem parcela de modificador, só o dado a mais: o "de onde vem" diz de quem ele é. */}
      {hasSource(entry) && (
        <Button block onClick={openSource}>
          {sourceButtonLabel(entry)}
        </Button>
      )}
      {appDice && canRollEntry(entry) && (
        <AppDiceRoll
          entry={entry}
          result={result}
          isD20={isD20}
          autoMiss={autoMiss}
          critMode={critMode}
          failedConcentration={failedConcentration}
          onRoll={rollIt}
          onEndConcentration={endFailedConcentration}
        />
      )}
      {links.length > 0 && !autoMiss && <DamageLinks links={links} critHit={critHit} onOpenLink={openLink} />}
    </>
  )

  return (
    <div className="font-sans">
      <div className="grid gap-5">
        {recipe}
      </div>
      {/* A margem é o recuo de baixo da folha: rola até o fim de verdade, e o que crescer depois
          (a fonte do total que termina de carregar) ainda cabe. */}
      <div ref={sheetEndRef} className="scroll-mb-6" />
    </div>
  )
}
