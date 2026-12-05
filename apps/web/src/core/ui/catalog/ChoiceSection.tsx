import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import { IconButton } from '../actions/IconButton'
import { ChoiceFocus } from '../choice/ChoiceFocus'
import { ChoiceGroup } from '../choice/ChoiceGroup'
import { CollapsibleChoice } from '../choice/CollapsibleChoice'
import { Stepper } from '../choice/Stepper'
import { ToggleRow } from '../choice/ToggleRow'
import { Sheet } from '../layers/Sheet'
import { CatalogGroup } from './CatalogGroup'
import { toggleDemo as toggle } from './demoToggle'

const BOX = 'rounded-card border border-line bg-surface p-3'

const STYLES = [
  { value: 'archery', name: 'Arquearia', line: '+2 nas jogadas de ataque com armas de ataque à distância.' },
  { value: 'defense', name: 'Defesa', line: '+1 na CA enquanto usar armadura.' },
  { value: 'dueling', name: 'Duelismo', line: '+2 no dano com uma arma corpo a corpo numa só mão.' },
  { value: 'protection', name: 'Proteção', line: 'Com escudo, impõe desvantagem ao ataque contra um aliado perto.' },
] as const

const SKILLS = ['Acrobacia', 'Adestrar Animais', 'Atletismo', 'História', 'Intuição', 'Intimidação', 'Percepção', 'Sobrevivência'] as const
/** O que o antecedente Soldado já dá: a classe não repete (pág. 125). */
const FROM_BACKGROUND: readonly string[] = ['Atletismo', 'Intimidação']
const TOOLS = ['Ferramentas de Ferreiro', 'Suprimentos de Cervejeiro', 'Ferramentas de Pedreiro'] as const
const CLASSES = [
  { value: 'fighter', name: 'Guerreiro', line: 'Mestre das armas e das armaduras, aguenta a linha de frente.' },
  { value: 'rogue', name: 'Ladino', line: 'Furtivo e certeiro, resolve o que pede jeito.' },
  { value: 'wizard', name: 'Mago', line: 'Estuda magias num grimório e as prepara a cada dia.' },
] as const

function FightingStyle() {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <div className={BOX}>
      <ChoiceGroup
        title="Estilo de Luta"
        counter={{ chosen: chosen.length, total: 1 }}
        kind="radio"
        items={STYLES.map(style => ({
          ...style,
          checked: chosen.includes(style.value),
          disabled: style.value === 'protection',
          reason: style.value === 'protection' ? 'Bloqueado: o Campeão já te deu este estilo.' : undefined,
          suggested: style.value === 'defense',
          extra: style.value === 'defense' ? <span className="text-small font-medium text-accent">Ajuda: CA 16 → 17 com a cota de malha.</span> : undefined,
        }))}
        onToggle={value => setChosen(current => toggle(current, value, 1))}
      />
    </div>
  )
}

function Skills() {
  const [chosen, setChosen] = useState<string[]>(['Sobrevivência'])
  return (
    <div className={BOX}>
      <ChoiceGroup
        title="Perícias da classe (Guerreiro)"
        description="Como Guerreiro, escolha 2 da lista."
        counter={{ chosen: chosen.length, total: 2 }}
        kind="checkbox"
        layout="picks"
        limitReason="Já são 2: desmarque uma para trocar."
        items={SKILLS.map(skill => {
          const fromBackground = FROM_BACKGROUND.includes(skill)
          return {
            value: skill,
            name: skill,
            checked: chosen.includes(skill),
            disabled: fromBackground,
            reason: fromBackground ? 'Já vem do antecedente Soldado.' : undefined,
            suggested: skill === 'Percepção',
          }
        })}
        onToggle={value => setChosen(current => toggle(current, value, 2))}
      />
    </div>
  )
}

function Tool() {
  const [chosen, setChosen] = useState<string[]>([])
  return (
    <div className={BOX}>
      <ChoiceGroup
        title="Ferramenta da raça (Anão)"
        counter={{ chosen: chosen.length, total: 1 }}
        kind="radio"
        layout="picks"
        items={TOOLS.map(tool => ({ value: tool, name: tool, checked: chosen.includes(tool) }))}
        onToggle={value => setChosen(current => toggle(current, value, 1))}
      />
    </div>
  )
}

const SPELLS = [
  { value: 'magic-missile', name: 'Mísseis Mágicos', line: '1º nível · evocação', text: 'Você cria três dardos brilhantes de energia mística.' },
  { value: 'shield', name: 'Escudo Arcano', line: '1º nível · abjuração', text: 'Uma barreira de energia invisível aparece e protege você.' },
  { value: 'sleep', name: 'Sono', line: '1º nível · encantamento', text: 'Essa magia põe as criaturas num entorpecimento mágico.' },
] as const

/** A lista com o botão ao lado de cada opção (`end`): o "Ler" abre o texto numa folha, sem marcar nada. */
function Spells() {
  const [chosen, setChosen] = useState<string[]>([])
  const [reading, setReading] = useState<string | null>(null)
  const spell = SPELLS.find(item => item.value === reading)
  return (
    <div className={BOX}>
      <ChoiceGroup
        title="Magias conhecidas"
        counter={{ chosen: chosen.length, total: 2 }}
        kind="checkbox"
        limitReason="Já são 2: desmarque uma para trocar."
        items={SPELLS.map(item => ({
          value: item.value,
          name: item.name,
          line: item.line,
          checked: chosen.includes(item.value),
          end: (
            <IconButton label={`Ler ${item.name}`} aria-haspopup="dialog" onClick={() => setReading(item.value)}>
              <BookOpen size={22} strokeWidth={1.75} />
            </IconButton>
          ),
        }))}
        onToggle={value => setChosen(current => toggle(current, value, 2))}
      />
      {spell && (
        <Sheet title={spell.name} onClose={() => setReading(null)}>
          <p className="text-body text-ink">{spell.text}</p>
        </Sheet>
      )}
    </div>
  )
}

/** O escolhido com "Trocar", e a lista que o "Trocar" abre, com o foco indo e voltando. */
function ClassFocus() {
  const [classId, setClassId] = useState<string>('fighter')
  const [browsing, setBrowsing] = useState(false)
  const [moved, setMoved] = useState(false)
  const chosen = CLASSES.find(item => item.value === classId)
  return (
    <div className={BOX}>
      {browsing || !chosen ? (
        <ChoiceGroup
          title="Escolha a classe"
          headingLevel={4}
          kind="radio"
          // Marcar troca a lista pelo escolhido: a seta só leva o foco.
          activation="manual"
          autoFocus={moved}
          items={CLASSES.map(item => ({ ...item, checked: item.value === classId }))}
          onToggle={value => {
            setClassId(value)
            setBrowsing(false)
            setMoved(true)
          }}
        />
      ) : (
        <ChoiceFocus
          name={chosen.name}
          headingLevel={3}
          changeLabel="Trocar de classe"
          autoFocus={moved}
          onChange={() => {
            setBrowsing(true)
            setMoved(true)
          }}
        >
          <p className="text-small text-ink-muted">{chosen.line}</p>
        </ChoiceFocus>
      )}
    </div>
  )
}

const ARCHETYPES = [
  { value: 'champion', name: 'Campeão', line: 'No 3º nível: Crítico Aprimorado.' },
  { value: 'battle-master', name: 'Mestre de Batalha', line: 'No 3º nível: Superioridade em Combate e Estudioso da Guerra.' },
] as const
const MANEUVERS = ['Aparar', 'Ataque Ameaçador', 'Finta', 'Riposte'] as const

/** As escolhas por nível: a que falta aberta, a feita fechada; completar fecha e leva o foco ao botão. */
function LevelChoices() {
  const [archetype, setArchetype] = useState<string[]>(['battle-master'])
  const [maneuvers, setManeuvers] = useState<string[]>(['Aparar'])
  const archetypeName = ARCHETYPES.find(item => item.value === archetype[0])?.name
  return (
    <div className={`${BOX} grid gap-3`}>
      <CollapsibleChoice title="Arquétipo Marcial" meta="3º nível" headingLevel={4} counter={{ chosen: archetype.length, total: 1 }} summary={archetypeName}>
        <ChoiceGroup
          label="Arquétipo Marcial"
          kind="radio"
          activation="manual"
          items={ARCHETYPES.map(item => ({ ...item, checked: archetype.includes(item.value) }))}
          onToggle={value => setArchetype([value])}
        />
      </CollapsibleChoice>
      <CollapsibleChoice title="Manobras" meta="3º nível" headingLevel={4} counter={{ chosen: maneuvers.length, total: 3 }} summary={maneuvers.join(', ') || undefined}>
        <ChoiceGroup
          label="Manobras"
          kind="checkbox"
          layout="picks"
          counter={{ chosen: maneuvers.length, total: 3 }}
          limitReason="Já são 3: desmarque uma para trocar."
          items={MANEUVERS.map(name => ({ value: name, name, checked: maneuvers.includes(name) }))}
          onToggle={value => setManeuvers(current => toggle(current, value, 3))}
        />
      </CollapsibleChoice>
    </div>
  )
}

function Level() {
  const [level, setLevel] = useState(1)
  return (
    <div className={`${BOX} flex items-center gap-3`}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">Nível</p>
        <p className="text-meta text-ink-faint">Personagem novo começa no 1º, a menos que o Mestre diga outro.</p>
      </div>
      <Stepper label="Nível" value={level} min={1} max={20} onValueChange={setLevel} decreaseLabel="Diminuir o nível" increaseLabel="Aumentar o nível" />
    </div>
  )
}

/** Três atributos e três valores: cada toque dá o maior que sobrou, e o toque de novo o devolve. */
const DEMO_VALUES = [15, 14, 13] as const
const DEMO_ABILITIES = ['Força', 'Destreza', 'Constituição'] as const

function Distribution() {
  const [given, setGiven] = useState<Partial<Record<string, number>>>({ Força: 15 })
  const used = Object.values(given)
  const toggleAbility = (ability: string) =>
    setGiven(current => {
      if (current[ability] != null) return { ...current, [ability]: undefined }
      const next = DEMO_VALUES.find(value => !Object.values(current).includes(value))
      return next == null ? current : { ...current, [ability]: next }
    })
  return (
    <div className={`${BOX} grid gap-2`}>
      <p className="text-small text-ink-muted">Sobram {DEMO_VALUES.filter(value => !used.includes(value)).join(', ') || 'nenhum'}.</p>
      {DEMO_ABILITIES.map(ability => (
        <ToggleRow
          key={ability}
          name={ability}
          meta={given[ability] ?? 'tocar'}
          pressed={given[ability] != null}
          onPressedChange={() => toggleAbility(ability)}
        />
      ))}
    </div>
  )
}

/** As escolhas (DESIGN.md, Escolha), de verdade: o toque segue a regra do criador. */
export function ChoiceSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="ChoiceGroup em lista (Option), de rádio">
        <FightingStyle />
      </CatalogGroup>
      <CatalogGroup title="ChoiceGroup em lista, de caixa, com o botão ao lado (end)">
        <Spells />
      </CatalogGroup>
      <CatalogGroup title="ChoiceGroup em pílulas (Pick), de caixa e de rádio">
        <div className="space-y-3">
          <Skills />
          <Tool />
        </div>
      </CatalogGroup>
      <CatalogGroup title="ChoiceFocus">
        <ClassFocus />
      </CatalogGroup>
      <CatalogGroup title="CollapsibleChoice: as escolhas por nível">
        <LevelChoices />
      </CatalogGroup>
      <CatalogGroup title="Stepper">
        <Level />
      </CatalogGroup>
      <CatalogGroup title="ToggleRow: a distribuição por toque">
        <Distribution />
      </CatalogGroup>
    </div>
  )
}
