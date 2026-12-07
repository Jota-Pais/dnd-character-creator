import { useId, useRef, useState } from 'react'
import { castSpell, getSpellCastOptions, getSpellSelfToggle, type SpellCast } from '@rpg/rules/systems/dnd5e/utils/playState'
import { findSpellbookEntry } from '@rpg/rules/systems/dnd5e/utils/spellbook'
import { getSpellGuide, spellGuideRolls } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { getHigherLevelsText, getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { Button } from '../../../../core/ui/actions/Button'
import { ChoiceGroup } from '../../../../core/ui/choice/ChoiceGroup'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { describeSpellDuration, describeSpellKind } from '../rules/ruleReference'
import type { PlayTabProps, SpellCastTarget } from '../usePlayView'
import {
  defaultOption, optionKey, optionLabel, previewNotices, refusalOf, resolveSelfTarget,
  type AmountField, type TempHpChoice, type TypedAmounts,
} from './castOptions'
import { SelfTargetFields } from './SelfTargetFields'
import { SpellRecipe } from './SpellRecipe'

/**
 * O que o toque no Conjurar respondeu (a recusa), com um número novo a cada toque: o parágrafo
 * troca, e a região viva anuncia de novo o mesmo texto.
 */
type TapResponse = { text: string; turn: number }

/**
 * O corpo da folha de conjurar uma magia do grimório (Fase 2, onda `grimorio`), sem o `Sheet` que o
 * embrulha (`SpellCastSheet`): a folha única da C6.3 o monta como um passo. Mostra:
 * - os jeitos de pagar (`getSpellCastOptions`): o espaço de cada nível com o que resta, o de Pacto, o
 *   uso do talento e "Como ritual (+10 min)" — só para quem pode —, com o ganho do nível escolhido
 *   pelo guia da magia, ou, sem o dano estruturado dela ainda, pelo texto de "Em níveis superiores";
 * - a receita do nível escolhido (`SpellRecipe`);
 * - "Em você?" (`SelfTargetFields`), quando ela marca um efeito em quem a recebe (o catálogo) ou
 *   cura, dá PV temporários ou sobe o PV máximo: o que a mesa rolou se aplica no mesmo toque. A de
 *   alcance pessoal é sempre em você;
 * - os avisos que a conjuração daria (a magia de ação bônus, a ação já usada, a concentração que
 *   termina, a recusa): a prévia, em texto comum ligado ao "Conjurar" por `aria-describedby`. Ela já
 *   existe ao abrir (a Palavra Curativa conjurada antes, a fúria), e uma região viva inserida já com
 *   o texto pode não ser anunciada; o leitor a lê ao focar o botão.
 *
 * "Conjurar" passa por `castSpell`, num passo só do desfazer, e chama `onDone`: o foco volta ao
 * "Conjurar" de onde a folha abriu, e o aviso do pé diz o que foi gasto. Recusada, a recusa sai na
 * região viva do corpo (o aviso do pé fica atrás da folha), montada vazia e só com a resposta do
 * toque — a cada toque, de novo, mesmo igual à da prévia —, e o foco fica. Sem o número que a mesa
 * rolou, o "Conjurar" fica apagado, e o toque nele diz o que falta no campo.
 */
export function SpellCastBody({ view, target, onDone }: { view: PlayTabProps; target: SpellCastTarget; onDone: () => void }) {
  const { draft, state, sheet, guide: rollGuide, run, openRecipe } = view
  const found = findSpellbookEntry(sheet.spellbook, target.casterKey, target.spellId)
  const spell = getSpell(target.spellId)
  const options = getSpellCastOptions(state, sheet, target.casterKey, target.spellId)
  const [chosenKey, setChosenKey] = useState(() => {
    const o = defaultOption(options)
    return o ? optionKey(o) : ''
  })
  const toggle = getSpellSelfToggle(sheet, target.spellId)
  const [onSelf, setOnSelf] = useState(Boolean(toggle?.selfOnly))
  const [typed, setTyped] = useState<TypedAmounts>({ heal: '', tempHp: '', maxHp: '' })
  const [tempHpChoice, setTempHpChoice] = useState<TempHpChoice | null>(null)
  const [response, setResponse] = useState<TapResponse | null>(null)
  const [missingTurn, setMissingTurn] = useState<number | null>(null)
  const taps = useRef(0)
  const previewId = useId()

  const chosen = options.find(o => optionKey(o) === chosenKey) ?? defaultOption(options)
  if (!found || !spell || !chosen) return null
  const { list, entry } = found
  const castLevel = chosen.castLevel
  // O guia da magia no nível escolhido: a receita, o ganho do nível e o que pede um número da mesa.
  const guide = getSpellGuide(draft, state, { casterKey: list.key, spellId: spell.id, castLevel }, rollGuide)
  const self = resolveSelfTarget({ guide, hasToggle: Boolean(toggle), onSelf, typed, state, tempHpChoice })
  // O momento só conta ao conjurar (o começo da concentração): a prévia dos avisos não o usa.
  const input: SpellCast = { casterKey: list.key, spellId: spell.id, castLevel, pay: chosen.pay, now: 0, ...(self.self ? { self: self.self } : {}) }
  const preview = previewNotices(castSpell(state, sheet, input).notices)
  // A linha da prévia que o toque repetiu sai dela: fica só na região viva, sem o texto duas vezes.
  const previewLines = preview.lines.filter(line => line !== response?.text)
  const higher = getHigherLevelsText(spell)
  const upcast = chosen.pay !== 'ritual' && castLevel > spell.level
    ? guide ? guide.upcastGain ?? null : higher ? `Em níveis superiores: ${higher}` : null
    : null

  /** O que mudou na folha apaga a resposta do toque anterior. */
  function clearResponse() {
    setResponse(null)
    setMissingTurn(null)
  }

  function confirm() {
    taps.current += 1
    if (self.missing) {
      setResponse(null)
      setMissingTurn(taps.current)
      return
    }
    const result = run((st, sh) => castSpell(st, sh, { ...input, now: Date.now() }))
    const refused = result ? refusalOf(result.notices) : undefined
    if (!result || refused) {
      setMissingTurn(null)
      setResponse(refused ? { text: refused.text, turn: taps.current } : null)
      return
    }
    onDone()
  }

  return (
    <div className="grid gap-4 font-sans">
      <div className="grid gap-0.5">
        <p className="text-small text-ink-muted">
          {describeSpellKind(spell)} · {list.label}{entry.origin ? ` · ${entry.origin}` : ''}
        </p>
        <p className="text-meta text-ink-faint">{[spell.castingTime, spell.range, spell.components, describeSpellDuration(spell)].join(' · ')}</p>
      </div>

      {options.length > 1 ? (
        <ChoiceGroup
          title="Como conjurar"
          kind="radio"
          items={options.map(o => ({ value: optionKey(o), name: optionLabel(o, spell.level, list.label), checked: optionKey(o) === optionKey(chosen) }))}
          onToggle={key => {
            setChosenKey(key)
            clearResponse()
          }}
        />
      ) : (
        <p className="text-body text-ink">{optionLabel(chosen, spell.level, list.label)}</p>
      )}
      {upcast && <p className="text-small text-ink-muted">{upcast}</p>}

      {guide && spellGuideRolls(guide).length > 0 && (
        <Section title="O que rolar" level={3}>
          <SpellRecipe guide={guide} openRecipe={openRecipe} />
        </Section>
      )}

      {self.canTarget && (
        <SelfTargetFields
          toggle={toggle}
          concentration={spell.concentration}
          target={self}
          onSelf={onSelf}
          onSelfChange={value => {
            setOnSelf(value)
            clearResponse()
          }}
          typed={typed}
          onType={(field: AmountField, value: string) => {
            setTyped(t => ({ ...t, [field]: value }))
            clearResponse()
          }}
          currentTempHp={state.tempHp}
          onTempHpChoice={setTempHpChoice}
          missingTurn={missingTurn}
        />
      )}

      {list.note && <Note>{list.note}</Note>}
      {entry.note && <Note>{entry.note}</Note>}
      <div className="grid gap-2">
        {/* A prévia: texto comum, que o Conjurar descreve. Numa região viva, já viria com a folha. */}
        {previewLines.length > 0 && (
          <div id={previewId} className="grid gap-1.5">
            {previewLines.map(line =>
              preview.refused ? (
                <p key={line} className="border-l-2 border-danger py-0.5 pl-2.5 text-small text-danger">{line}</p>
              ) : (
                <Note key={line}>{line}</Note>
              ),
            )}
          </div>
        )}
        {/* Montada vazia, só com a resposta do toque: o que entra nela é anunciado. */}
        <LiveRegion as="div" turn={response?.turn}>
          {response && <p className="text-small text-danger">{response.text}</p>}
        </LiveRegion>
        <Button
          variant="primary"
          block
          onClick={confirm}
          aria-disabled={self.missing ? true : undefined}
          aria-describedby={previewLines.length > 0 ? previewId : undefined}
        >
          Conjurar
        </Button>
      </div>
    </div>
  )
}
