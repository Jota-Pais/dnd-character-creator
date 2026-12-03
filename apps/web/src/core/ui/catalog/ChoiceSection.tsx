import { useState } from 'react'
import { ChoiceFocus } from '../choice/ChoiceFocus'
import { ChoiceGroup } from '../choice/ChoiceGroup'
import { Stepper } from '../choice/Stepper'
import { CatalogGroup } from './CatalogGroup'

const BOX = 'rounded-card border border-line bg-surface p-3'

/**
 * O toque como o criador o trata (o `toggleChoice` do motor, que o núcleo não importa): marcada sai;
 * na escolha de 1, a nova troca a marcada; na de N, a nova para no limite.
 */
function toggle(current: string[], value: string, max: number): string[] {
  if (current.includes(value)) return current.filter(item => item !== value)
  if (max === 1) return [value]
  return current.length >= max ? current : [...current, value]
}

const STYLES = [
  { value: 'archery', name: 'Arquearia', line: '+2 nas jogadas de ataque com armas de ataque à distância.' },
  { value: 'defense', name: 'Defesa', line: '+1 na CA enquanto usar armadura.' },
  { value: 'dueling', name: 'Duelismo', line: '+2 no dano com uma arma corpo a corpo numa só mão.' },
  { value: 'protection', name: 'Proteção', line: 'Com escudo, impõe desvantagem ao ataque contra um aliado perto.' },
] as const

const SKILLS = ['Acrobacia', 'Adestrar Animais', 'Atletismo', 'História', 'Intuição', 'Intimidação', 'Percepção', 'Sobrevivência'] as const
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
  const [chosen, setChosen] = useState<string[]>(['Atletismo'])
  const full = chosen.length >= 2
  return (
    <div className={BOX}>
      <ChoiceGroup
        title="Perícias da classe (Guerreiro)"
        description="Como Guerreiro, escolha 2 da lista."
        counter={{ chosen: chosen.length, total: 2 }}
        kind="checkbox"
        layout="picks"
        items={SKILLS.map(skill => {
          const checked = chosen.includes(skill)
          const fromBackground = skill === 'Intimidação'
          return {
            value: skill,
            name: skill,
            checked,
            disabled: fromBackground || (full && !checked),
            reason: fromBackground ? 'Intimidação já vem do antecedente Soldado.' : full && !checked ? 'Já são 2: desmarque uma para trocar.' : undefined,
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

/** As escolhas (DESIGN.md, Escolha), de verdade: o toque segue a regra do criador. */
export function ChoiceSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="ChoiceGroup em lista (Option), de rádio">
        <FightingStyle />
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
      <CatalogGroup title="Stepper">
        <Level />
      </CatalogGroup>
    </div>
  )
}
