import { useRef, type Ref } from 'react'
import { Minus, Plus, Undo2 } from 'lucide-react'
import { formatMeters, formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { formatHpAdjustment, getBaseMaxHp, getCurrentHp, getEffectiveMaxHp, getPlaySpeed } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { getConditionalAcBonuses } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Button } from '../../../../core/ui/actions/Button'
import { IconButton } from '../../../../core/ui/actions/IconButton'
import type { MeterBand } from '../../../../core/ui/content/Meter'
import { Stat } from '../../../../core/ui/content/Stat'
import { StatGrid } from '../../../../core/ui/content/StatGrid'
import { VitalMeter } from '../../../../core/ui/content/VitalMeter'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import { Menu } from '../../../../core/ui/layers/Menu'
import { TopBar } from '../../../../core/ui/navigation/TopBar'
import { SIDE_TABS_FRAME } from '../../../../core/ui/shell/pageWidth'
import { useCharacterStore } from '../../stores/characterStore'
import { usePlayStore } from '../../stores/playStore'
import type { HpAction } from '../hp/hpEntry'
import { armorClassSource, passiveSource, type NumberSource } from '../recipe/numberSources'
import { ModeMark } from '../lines/RollMarks'
import type { PlayView } from '../usePlayView'
import { describeHpForAnnouncement, getHpBand, type HpBand } from './hpVitals'
import { useCompactHeader } from './useCompactHeader'
import { useHpFlash } from './useHpFlash'
import { VitalChips } from './VitalChips'

const LIFE_LABEL = { dying: 'Morrendo', stable: 'Estável', dead: 'Morto' } as const

/** A faixa do PV na cor da barra: a 0 PV, a barra vazia fica vermelha. */
const METER_BAND: Record<HpBand, MeterBand> = { healthy: 'ok', wounded: 'mid', low: 'low', zero: 'low' }

const ICON = { size: 20, strokeWidth: 1.75 } as const

export interface PlayHeaderProps {
  view: PlayView
  /** Abre a folha de PV já no Dano ("−") ou na Cura ("+"). */
  onOpenHp: (action: Extract<HpAction, 'damage' | 'heal'>) => void
  onOpenRecipe: (entry: RollGuideEntry) => void
  onOpenSource: (source: NumberSource) => void
  /** Abre a folha dos descansos. */
  onOpenRests: () => void
  /** Abre as condições numa folha, para pôr ou tirar sem sair da aba. */
  onOpenConditions: () => void
  onOpenSection: (sectionId: string) => void
  onOpenNotes: () => void
  onOpenSettings: () => void
  /** O "−" do PV: os testes contra a morte que saem da tela passam o foco a ele. */
  damageRef?: Ref<HTMLButtonElement>
}

/**
 * O topo do jogo (DESIGN.md, Jogo), preso: a barra com o "←", o nome, o "Desfazer" e o "⋯" (as notas
 * da sessão e as configurações); o PV em número grande, com a barra por faixa e o "−" e o "+", que
 * abrem a folha de PV já no modo; os números (CA, deslocamento, iniciativa e Percepção passiva, os
 * tocáveis com o "de onde vem" ou a receita); e os chips. Ao rolar, encolhe: os números somem, a CA
 * vai aos chips, e o PV diminui. Morto, o "−" e o "+" saem (só o "Fui revivido" vale). No computador,
 * o conteúdo do topo tem a largura das abas na lateral e da página juntas (`SIDE_TABS_FRAME`).
 */
export function PlayHeader({
  view, onOpenHp, onOpenRecipe, onOpenSource, onOpenRests, onOpenConditions, onOpenSection, onOpenNotes, onOpenSettings, damageRef,
}: PlayHeaderProps) {
  const { draft, state, sheet, guide, armorClass, baseArmorClass, baseSpeed } = view
  const exitPlay = useCharacterStore(s => s.exitPlay)
  const undo = usePlayStore(s => s.undo)
  const undoCount = usePlayStore(s => s.undoStack.length)
  const statsRef = useRef<HTMLDivElement>(null)
  const compact = useCompactHeader(statsRef)
  const current = getCurrentHp(state, sheet)
  const effMax = getEffectiveMaxHp(state, sheet)
  // O máximo antes da exaustão: o da ficha com o ajuste temporário (Ajuda).
  const baseMax = getBaseMaxHp(state, sheet)
  const speed = getPlaySpeed(state, sheet)
  const band = getHpBand(current, effMax)
  const life = state.lifeState === 'conscious' ? null : LIFE_LABEL[state.lifeState]
  const flash = useHpFlash({ current, tempHp: state.tempHp, longRestAt: state.lastLongRestAt })
  const initiative = guide.initiative
  const passive = guide.passivePerception
  const changedAc = armorClass.value !== baseArmorClass.value

  const vitals = (
    <div className="grid gap-2.5 pt-1 pr-[max(1rem,env(safe-area-inset-right))] pb-2.5 pl-[max(1rem,env(safe-area-inset-left))]">
      {/* O dano e a cura só aparecem no número (o aviso da ação, quando há, fala do resto). Primeiro
          filho: no fim, o espaço da grade daria margem à faixa de chips. */}
      <ChangeAnnouncer text={describeHpForAnnouncement(current, effMax, state.tempHp)} />
      <VitalMeter
        label="Pontos de vida"
        value={current}
        max={effMax}
        unit="PV"
        band={METER_BAND[band]}
        valueText={`${current} de ${effMax} PV`}
        flash={flash}
        compact={compact}
        data-testid="vitals-hp"
        aside={
          <>
            {state.maxHpAdjustment !== 0 && <span className="ml-1.5 text-meta text-info">(máx. {formatHpAdjustment(state.maxHpAdjustment)})</span>}
            {state.tempHp > 0 && <span className="ml-1.5 text-small font-semibold text-info">+{state.tempHp} temp.</span>}
          </>
        }
        actions={
          state.lifeState !== 'dead' && (
            <>
              <Button ref={damageRef} aria-label="Registrar dano" aria-haspopup="dialog" icon={<Minus {...ICON} />} onClick={() => onOpenHp('damage')} />
              <Button aria-label="Registrar cura" aria-haspopup="dialog" icon={<Plus {...ICON} />} onClick={() => onOpenHp('heal')} />
            </>
          )
        }
      >
        {band === 'low' && <span className="font-semibold text-danger">PV baixo</span>}
        {life && <span className="font-semibold text-danger">{life}</span>}
        {!life && effMax < baseMax && <span className="text-warning">Exaustão {state.exhaustionLevel}: máximo {baseMax} → {effMax}</span>}
      </VitalMeter>
      {/* O "era N" é o número da ficha (o do criador e do PDF): a armadura vestida no jogo, um efeito
          ligado (o Escudo Arcano) ou uma condição o mudaram. */}
      {!compact && (
        <div ref={statsRef}>
          <StatGrid>
            <Stat
              label="CA"
              value={armorClass.value}
              sub={changedAc ? `era ${baseArmorClass.value}` : undefined}
              onOpen={() => onOpenSource(armorClassSource(armorClass, getConditionalAcBonuses(draft)))}
              openLabel={`Classe de Armadura ${armorClass.value}${changedAc ? `, era ${baseArmorClass.value}` : ''}: de onde vem`}
            />
            <Stat label="Desloc." value={formatMeters(speed)} sub={speed !== baseSpeed ? `era ${formatMeters(baseSpeed)}` : undefined} />
            <Stat
              label="Iniciativa"
              value={<>{formatModifier(initiative.modifier)} <ModeMark entry={initiative} /></>}
              onOpen={() => onOpenRecipe(initiative)}
              openLabel={`Iniciativa ${formatModifier(initiative.modifier)}: ver o que rolar`}
            />
            <Stat
              label="Percepção"
              value={passive.value}
              sub={passive.adjustment !== 0 ? `passiva ${passive.adjustment > 0 ? '+5' : '−5'}` : 'passiva'}
              onOpen={() => onOpenSource(passiveSource(passive))}
              openLabel={`Percepção passiva ${passive.value}: de onde vem`}
            />
          </StatGrid>
        </div>
      )}
      <VitalChips view={view} compact={compact} onOpenSource={onOpenSource} onOpenRests={onOpenRests} onOpenConditions={onOpenConditions} onOpenSection={onOpenSection} />
    </div>
  )

  return (
    <TopBar
      title={view.characterName || 'Personagem sem nome'}
      onBack={exitPlay}
      backLabel="Voltar aos personagens"
      frame={SIDE_TABS_FRAME}
      actions={
        <>
          {/* Apagado (aria-disabled) sem passo a desfazer: o desfazer que esvazia a pilha não larga o
              foco no body. */}
          <IconButton label="Desfazer a última mudança" disabled={undoCount === 0} onClick={undo}>
            <Undo2 size={22} strokeWidth={1.75} />
          </IconButton>
          <Menu
            label="Mais: notas e configurações"
            items={[
              { label: 'Notas da sessão', onSelect: onOpenNotes },
              { label: 'Configurações do jogo', onSelect: onOpenSettings },
            ]}
          />
        </>
      }
      below={vitals}
    />
  )
}
