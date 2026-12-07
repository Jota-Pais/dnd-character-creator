import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { usePlayStore, type RestPanel } from '../../stores/playStore'
import {
  describeHpMaxImmunity, endConcentration, getPlayDamageDefenses, setExhaustion, startConcentration,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { describeDamageDefenses, EXHAUSTION } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { ACTIVE_EFFECTS_SECTION_ID, ActiveEffectsSection } from './ActiveEffectsSection'
import { ConditionsSection } from './ConditionsSection'
import { WORN_EQUIPMENT_SECTION_ID, WornEquipmentSection } from './WornEquipmentSection'
import { BAG_SECTION_ID, BagSection } from './BagSection'
import { ResourcesSection } from './ResourcesSection'
import { LongRestPanel } from '../rest/LongRestPanel'
import { ShortRestPanel } from '../rest/ShortRestPanel'
import { useBackHandler } from '../../../../core/navigation/back'
import type { PlayTabProps } from '../usePlayView'

const EXHAUSTION_LEVELS = [0, 1, 2, 3, 4, 5, 6] as const

/**
 * As setas no grupo da exaustão (padrão de radiogroup da WAI-ARIA): direita e baixo sobem um nível,
 * esquerda e cima descem, marcando. Sem dar a volta: do 0, uma seta para a esquerda seria a morte.
 */
const EXHAUSTION_KEY_STEP: Partial<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** A seção dos descansos: o "Descanso" dos vitais rola até ela. */
export const REST_SECTION_ID = 'play-rests'

/** As seções a que os chips do topo levam: a condição, a exaustão e a concentração. */
export const CONDITIONS_SECTION_ID = 'play-conditions'
export const EXHAUSTION_SECTION_ID = 'play-exhaustion'
export const CONCENTRATION_SECTION_ID = 'play-concentration'

/**
 * `headingRef`: o título recebe o foco quando o controle da seção some. Com `id`, a seção é destino
 * (o chip do topo leva a ela), e o título também recebe o foco ao chegar. Nos dois, tabIndex -1, fora
 * do Tab.
 */
function Section({ title, id, headingRef, children }: {
  title: string
  id?: string
  headingRef?: RefObject<HTMLHeadingElement | null>
  children: ReactNode
}) {
  return (
    <section id={id}>
      <h2
        ref={headingRef}
        tabIndex={headingRef || id ? -1 : undefined}
        className="text-[11px] uppercase tracking-wider text-parchment-600 font-fantasy mb-1.5"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Exaustão de 0 a 6 (pág. 292): cada nível inclui os anteriores; o texto acompanha o nível. */
function ExhaustionSection({ state, sheet, run }: PlayTabProps) {
  const level = state.exhaustionLevel
  const rows = EXHAUSTION.levels.filter(l => l.level <= level)
  const hpMaxImmunity = describeHpMaxImmunity(state, sheet)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  // Cada seta é um passo do desfazer, como o toque. O foco vai ao nível que ficou valendo: se a
  // mudança foi recusada (o aviso diz por quê), fica onde estava. A tecla segurada não sobe: a
  // repetição do sistema levaria do 1 ao 6, a morte, em menos de um segundo.
  function handleKey(e: KeyboardEvent<HTMLButtonElement>, from: number) {
    const step = EXHAUSTION_KEY_STEP[e.key]
    if (!step) return
    e.preventDefault()
    if (e.repeat) return
    const target = from + step
    if (target < 0 || target > 6) return
    const result = run((st, sh) => setExhaustion(st, sh, target))
    if (result) buttons.current[result.state.exhaustionLevel]?.focus()
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Nível de exaustão" className="grid grid-cols-7 gap-1">
        {EXHAUSTION_LEVELS.map(n => (
          <button
            key={n}
            ref={el => { buttons.current[n] = el }}
            role="radio"
            aria-checked={level === n}
            aria-label={n === 6 ? 'Exaustão 6 (morte)' : `Exaustão ${n}`}
            tabIndex={level === n ? 0 : -1}
            onClick={() => run((st, sh) => setExhaustion(st, sh, n))}
            onKeyDown={e => handleKey(e, n)}
            className={[
              'min-h-10 rounded-lg border text-sm font-fantasy transition-colors',
              level === n
                ? n === 0 ? 'border-gold-500 bg-gold-900 text-gold-300' : 'border-amber-500 bg-amber-950 text-amber-200'
                : 'border-parchment-800 text-parchment-400 hover:border-parchment-600',
            ].join(' ')}
          >
            {n}
          </button>
        ))}
      </div>
      {level === 0 ? (
        <p className="mt-1.5 text-xs text-parchment-500">Sem exaustão.</p>
      ) : (
        <ul className="mt-1.5 space-y-0.5" data-testid="exhaustion-effects">
          {rows.map(r => (
            <li key={r.level} className="text-xs text-amber-200 leading-snug">
              <span className="text-parchment-500">{r.level}:</span> {r.text}
            </li>
          ))}
        </ul>
      )}
      {hpMaxImmunity && <p className="mt-1 text-xs text-emerald-300 leading-snug">{hpMaxImmunity}</p>}
      <p className="mt-1 text-[11px] text-parchment-600 leading-snug">
        Cada nível inclui os efeitos dos anteriores. O descanso longo tira 1 nível, se você comeu e bebeu.
      </p>
    </div>
  )
}

/**
 * As defesas contra dano em vigor, só leitura: as da ficha e as das condições (o Petrificado), com
 * o mesmo texto da Revisão e do PDF. O painel de PV as aplica quando o jogador toca o tipo do dano.
 */
function DefensesSection({ lines }: { lines: string[] }) {
  return (
    <ul className="space-y-0.5" data-testid="damage-defenses">
      {lines.map(line => (
        <li key={line} className="text-sm text-parchment-300 leading-snug">{line}</li>
      ))}
    </ul>
  )
}

/**
 * Concentração: iniciar com o nome da magia (texto livre) e encerrar. Uma por vez (pág. 205). A
 * restrição de conjuração (em fúria não se concentra, pág. 48) fica embaixo, nos dois estados — em
 * vigor (a fúria ligada), em vermelho, como a caixa da aba Magia.
 * Iniciar e encerrar trocam o formulário pelo botão (e vice-versa): o foco vai ao "Encerrar" que
 * aparece, ou ao título da seção (`titleRef`), e não cai no body. Ao encerrar, o título e não o
 * campo: o foco no campo abriria o teclado do celular a cada toque.
 */
function ConcentrationSection({ state, guide, run, titleRef }: PlayTabProps & {
  titleRef: RefObject<HTMLHeadingElement | null>
}) {
  const [label, setLabel] = useState('')
  const endRef = useRef<HTMLButtonElement>(null)
  const restrictions = [
    ...guide.activeCastingRestrictions.map(r => <p key={r} className="text-xs text-red-200 leading-snug">{r}</p>),
    ...guide.castingRestrictions.map(r => <p key={r} className="text-xs text-amber-200 leading-snug">{r}</p>),
  ]

  // Síncrono (flushSync): o controle que entra no lugar já existe para receber o foco. Recusado (o
  // aviso diz por quê), o foco fica onde estava.
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = flushSync(() => run((st, sh) => startConcentration(st, sh, { label }, Date.now())))
    if (result && result.state.concentration?.label === label.trim()) {
      setLabel('')
      endRef.current?.focus()
    }
  }

  function end() {
    const result = flushSync(() => run((st, sh) => endConcentration(st, sh)))
    if (result && !result.state.concentration) titleRef.current?.focus()
  }

  if (state.concentration) {
    return (
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-violet-200">Concentrado em <span className="font-bold">{state.concentration.label}</span></p>
          <button
            ref={endRef}
            onClick={end}
            className="min-h-10 rounded-lg border border-violet-800 px-3 text-sm text-violet-200 hover:border-violet-500"
          >
            Encerrar concentração
          </button>
        </div>
        {restrictions}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-1">
      <div className="flex gap-2">
        <input
          type="text"
          value={label}
          onChange={e => setLabel(e.target.value)}
          aria-label="Magia em que vai se concentrar"
          placeholder="Ex.: Bênção"
          className="min-h-10 w-full min-w-0 rounded-lg border border-parchment-800 bg-surface-base px-3 text-sm text-parchment-100 outline-none focus:border-gold-600"
        />
        <button
          type="submit"
          disabled={!label.trim()}
          className="min-h-10 shrink-0 rounded-lg border border-violet-800 px-3 text-sm text-violet-200 disabled:opacity-40 hover:border-violet-500"
        >
          Concentrar
        </button>
      </div>
      <p className="text-[11px] text-parchment-600 leading-snug">
        Ao sofrer dano, o app lembra do teste de Constituição para manter a concentração.
      </p>
      {restrictions}
    </form>
  )
}

/**
 * Os dois descansos; um painel aberto por vez, cada um com o seu "Concluir"/"Cancelar". O painel
 * fecha pelo próprio botão e some com ele: o foco volta ao botão do descanso, que fica.
 */
function RestSection(view: PlayTabProps) {
  // No playStore, não aqui: a aba desmonta ao trocar, e o descanso em curso não pode sumir.
  const open = usePlayStore(s => s.restPanel)
  const setOpen = usePlayStore(s => s.setRestPanel)
  const toggles = useRef<Partial<Record<RestPanel, HTMLButtonElement | null>>>({})
  function close() {
    flushSync(() => setOpen(null))
    if (open) toggles.current[open]?.focus()
  }
  // O voltar do Android (core/navigation/back.ts) fecha o painel aberto, como o "Cancelar", antes
  // de sair do jogo. Com a aba fechada o painel não está à vista, e o voltar é o da tela.
  useBackHandler(open ? close : null, 'overlay')
  const tabs = [
    { id: 'short' as const, label: 'Descanso curto' },
    { id: 'long' as const, label: 'Descanso longo' },
  ]
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        {tabs.map(t => (
          <button
            key={t.id}
            ref={el => { toggles.current[t.id] = el }}
            onClick={() => setOpen(open === t.id ? null : t.id)}
            aria-expanded={open === t.id}
            className={[
              'min-h-10 rounded-lg border px-2 text-sm transition-colors',
              open === t.id
                ? 'border-gold-500 bg-gold-900 text-gold-300'
                : 'border-parchment-800 text-parchment-300 hover:border-parchment-600',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>
      {open === 'short' && <ShortRestPanel view={view} onClose={close} />}
      {open === 'long' && <LongRestPanel view={view} onClose={close} />}
    </div>
  )
}

/**
 * Aba "Estado": os efeitos ativos (a Fúria de quem a tem, as magias recebidas e o "Recebeu uma
 * magia?", que toda ficha tem), as condições (liga/desliga, regra a um toque, nota de duração), o
 * equipamento vestido (só quem carrega armadura ou escudo), a bolsa, as defesas contra dano (só quem
 * tem), a exaustão, a concentração, os descansos e os recursos (só quem tem: a Fúria, o Chi).
 */
export function StatusTab(view: PlayTabProps) {
  const concentrationTitle = useRef<HTMLHeadingElement>(null)
  const effectsTitle = useRef<HTMLHeadingElement>(null)
  const wornTitle = useRef<HTMLHeadingElement>(null)
  const bagTitle = useRef<HTMLHeadingElement>(null)
  const defenseLines = describeDamageDefenses(getPlayDamageDefenses(view.state, view.sheet))
  return (
    <div className="space-y-6">
      <Section title="Efeitos ativos" id={ACTIVE_EFFECTS_SECTION_ID} headingRef={effectsTitle}>
        <ActiveEffectsSection {...view} titleRef={effectsTitle} />
      </Section>
      <Section title="Condições" id={CONDITIONS_SECTION_ID}>
        <ConditionsSection {...view} />
      </Section>
      {view.sheet.carriedArmor.length > 0 && (
        <Section title="Equipamento vestido" id={WORN_EQUIPMENT_SECTION_ID} headingRef={wornTitle}>
          <WornEquipmentSection {...view} titleRef={wornTitle} />
        </Section>
      )}
      <Section title="Bolsa" id={BAG_SECTION_ID} headingRef={bagTitle}>
        <BagSection {...view} titleRef={bagTitle} />
      </Section>
      {defenseLines.length > 0 && (
        <Section title="Defesas">
          <DefensesSection lines={defenseLines} />
        </Section>
      )}
      <Section title="Exaustão" id={EXHAUSTION_SECTION_ID}>
        <ExhaustionSection {...view} />
      </Section>
      <Section title="Concentração" id={CONCENTRATION_SECTION_ID} headingRef={concentrationTitle}>
        <ConcentrationSection {...view} titleRef={concentrationTitle} />
      </Section>
      <Section title="Descansos" id={REST_SECTION_ID}>
        <RestSection {...view} />
      </Section>
      {view.sheet.resources.length > 0 && (
        <Section title="Recursos">
          <ResourcesSection {...view} />
        </Section>
      )}
    </div>
  )
}
