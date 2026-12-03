import { useEffect, useState, type Ref } from 'react'
import { usePlayStore } from '../stores/playStore'
import type { DamageInput, PlayNotice, PlayNoticeKind } from '@rpg/rules/systems/dnd5e/types/playState'
import { applyDamage, applyDamageDroppingToOneHp, endConcentration, standUp, type DropToOneHpBy } from '@rpg/rules/systems/dnd5e/utils/playState'
import { describeRollGuide, getConcentrationGuide, getZeroHpSaveGuide, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import {
  NoticeActions,
  NoticeButton,
  NoticeItem,
  NoticeRow,
  NoticeStack,
  type NoticeStackHandle,
} from '../../../core/ui/layers/NoticeStack'
import type { PlayView } from './usePlayView'

/** O começo em negrito de quem diz o tipo: a recusa e a regra em aberto; o resto é o próprio texto. */
const LEAD: Partial<Record<PlayNoticeKind, string>> = {
  refused: 'Não foi feito:',
  unresolvedRule: 'Regra em aberto:',
}

const NO_NOTICES: PlayNotice[] = []

/**
 * Avisos que pedem uma escolha agora vêm primeiro, e a escolha de cada um (os botões)
 * fica presa ao pé da lista quando ela rola (`NoticeActions`): com dois deles, o segundo passava da
 * altura da lista, e o botão ficava escondido.
 */
const ACTION_KINDS: PlayNoticeKind[] = ['dropToOneHp', 'dropToOneHpSave', 'concentrationCheck']
const sortByAction = (notices: PlayNotice[]) => [
  ...notices.filter(n => ACTION_KINDS.includes(n.kind)),
  ...notices.filter(n => !ACTION_KINDS.includes(n.kind)),
]

/**
 * Os avisos da última ação do modo de jogo (ou da abertura, se a ficha mudou), no `NoticeStack`
 * do núcleo, com o "Desfazer" quando a ação mudou algo; a correção da ficha fica entre eles até o
 * "Fechar". O aviso de concentração traz a CD e a receita do TR de Constituição
 * (`getConcentrationGuide`), com atalho para a folha e para encerrar; o da Fúria Implacável, a CD e a
 * receita do teste (`getZeroHpSaveGuide`), com o "Passei", que reaplica o dano terminando em 1 PV, e
 * o "Falhei", que o reaplica contando o uso.
 */
export function NoticeToast({ view, onOpenRecipe, onHeightChange, onFocusAway, ref }: {
  view: PlayView
  onOpenRecipe: (entry: RollGuideEntry) => void
  /** A altura ocupada no pé da tela: o teste contra a morte rola o d20 para cima dela. */
  onHeightChange?: (height: number) => void
  /** O aviso fechou pelo botão que tinha o foco: a tela diz para onde ele vai (a aba aberta). */
  onFocusAway?: () => void
  /** A folha da receita que fecha sem quem a abriu passa o foco ao aviso. */
  ref?: Ref<NoticeStackHandle>
}) {
  const storeNotices = usePlayStore(s => s.notices)
  const storeCorrection = usePlayStore(s => s.sheetCorrection?.notice ?? null)
  const canUndo = usePlayStore(s => s.lastActionChanged && s.undoStack.length > 0)
  const undo = usePlayStore(s => s.undo)
  const dismiss = usePlayStore(s => s.dismissNotices)
  // Os avisos da abertura (a correção da ficha, a reconciliação) já estão na fila quando a tela
  // monta: eles esperam o quadro seguinte, para a região viva existir vazia antes do texto. O que
  // chega depois (qualquer ação) aparece na hora.
  const [heldAtMount] = useState(() => {
    const s = usePlayStore.getState()
    return { notices: s.notices, correction: s.sheetCorrection?.notice ?? null }
  })
  const [released, setReleased] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReleased(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  const held = !released && storeNotices === heldAtMount.notices && storeCorrection === heldAtMount.correction
  const actionNotices = held ? NO_NOTICES : storeNotices
  // A correção da ficha fica até o "Fechar", junto dos avisos de cada ação; o "Desfazer" é só da ação.
  const correction = held ? null : storeCorrection
  const notices = correction ? [correction, ...actionNotices] : actionNotices

  return (
    <NoticeStack
      ref={ref}
      open={notices.length > 0}
      onUndo={canUndo && actionNotices.length > 0 ? undo : undefined}
      onDismiss={dismiss}
      onHeightChange={onHeightChange}
      onFocusAway={onFocusAway}
    >
      {sortByAction(notices).map((n, i) => (
        <NoticeLine key={i} notice={n} view={view} onOpenRecipe={onOpenRecipe} canUndo={canUndo} />
      ))}
    </NoticeStack>
  )
}

function NoticeLine({ notice, view, onOpenRecipe, canUndo }: {
  notice: PlayNotice
  view: PlayView
  onOpenRecipe: (entry: RollGuideEntry) => void
  /** A última ação (o dano que derrubou) ainda pode ser desfeita. */
  canUndo: boolean
}) {
  const undo = usePlayStore(s => s.undo)
  // Resistência Implacável: desfaz o dano que derrubou e o reaplica terminando em 1 PV.
  const dropDamage = notice.kind === 'dropToOneHp' && canUndo ? notice.damage : undefined
  function dropToOneHp(damage: DamageInput, by: DropToOneHpBy = 'trait') {
    undo()
    view.run((st, sh) => applyDamageDroppingToOneHp(st, sh, damage, by))
  }
  // A falha no teste também é uso (decisão de 2026-10-30): desfaz e reaplica o mesmo dano com a
  // falha, que soma o uso sem mudar o PV, num passo só do desfazer, como o "Passei".
  function failZeroHpSave(damage: DamageInput) {
    undo()
    view.run((st, sh) => applyDamage(st, sh, { ...damage, zeroHpSaveFailed: true }))
  }
  // Fúria Implacável: a receita do TR com a CD do aviso; quem passou, desfaz e reaplica em 1 PV,
  // ainda em fúria; quem falhou, conta o uso. A ficha diz o atributo e quem dá o teste. A receita sai
  // do estado de antes do dano (o topo do desfazer, de onde o "Passei" reaplica), e não do
  // `view.guide`: a queda já encerrou a fúria e, com o Frenesi, subiu a exaustão, e o teste é feito
  // antes dela.
  const before = usePlayStore(s => s.undoStack.at(-1))
  const zeroHpSave = view.sheet.toggles.find(t => t.zeroHpSave)?.zeroHpSave
  const saveOffer = notice.kind === 'dropToOneHpSave' && canUndo && before && notice.damage && notice.dc !== undefined && zeroHpSave
    ? { damage: notice.damage, entry: getZeroHpSaveGuide(view.draft, before, zeroHpSave, notice.dc) }
    : null
  // A CD vem do aviso (o dano já com resistência, contando o absorvido); o guia dá o resto da receita.
  const concentration = notice.kind === 'concentrationCheck' && notice.dc !== undefined && view.state.concentration
    ? { ...getConcentrationGuide(view.draft, view.state, 0), dc: notice.dc }
    : null
  // Acordou e continua Caído: o "Levantar" fica no próprio aviso (o da aba Estado está longe).
  const canStandUp = notice.kind === 'regainedConsciousness' && view.state.lifeState === 'conscious'
    && view.state.conditions.includes('prone')

  return (
    <NoticeItem lead={LEAD[notice.kind]}>
      {notice.text}
      {canStandUp && (
        <NoticeRow>
          <NoticeButton vanishes onClick={() => view.run((st, sh) => standUp(st, sh))}>Levantar</NoticeButton>
        </NoticeRow>
      )}
      {dropDamage && (
        <NoticeActions>
          <NoticeRow>
            <NoticeButton vanishes onClick={() => dropToOneHp(dropDamage)}>
              Usar {view.sheet.dropToOneHp?.source ?? 'Resistência Implacável'} (fica com 1 PV)
            </NoticeButton>
          </NoticeRow>
        </NoticeActions>
      )}
      {saveOffer && (
        <>
          {/* A receita e o "Ver o que rolar" vêm antes da escolha, com o texto do aviso: presa, ela
              fica só com os dois resultados, numa linha. Com as duas ofertas do meio-orc, a 360 × 640
              sobra pouco dela abaixo do topo deste aviso (presa, ela não sobe acima dele), e com a
              receita e o "Ver o que rolar" dentro o "Passei" e o "Falhei" ficavam escondidos também a
              375 × 667. Escondido fica o que tem outro caminho: a receita se lê rolando a lista. */}
          <p className="pt-1.5">
            Role {describeRollGuide(saveOffer.entry)}: precisa de {saveOffer.entry.dc} ou mais.
          </p>
          <NoticeRow>
            <NoticeButton onClick={() => onOpenRecipe(saveOffer.entry)}>Ver o que rolar</NoticeButton>
          </NoticeRow>
          <NoticeActions>
            <NoticeRow>
              <NoticeButton vanishes onClick={() => dropToOneHp(saveOffer.damage, 'save')}>
                Passei: fico com <span className="whitespace-nowrap">1 PV</span>
              </NoticeButton>
              <NoticeButton vanishes onClick={() => failZeroHpSave(saveOffer.damage)}>Falhei</NoticeButton>
            </NoticeRow>
          </NoticeActions>
        </>
      )}
      {concentration && (
        <NoticeActions>
          <p className="pt-1.5">
            Role {describeRollGuide(concentration)}: precisa de {concentration.dc} ou mais.
          </p>
          <NoticeRow>
            <NoticeButton onClick={() => onOpenRecipe(concentration)}>Ver o que rolar</NoticeButton>
            <NoticeButton vanishes onClick={() => view.run((st, sh) => endConcentration(st, sh))}>
              Falhei: encerrar
            </NoticeButton>
          </NoticeRow>
        </NoticeActions>
      )}
    </NoticeItem>
  )
}
