import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChoiceGroup } from '../choice/ChoiceGroup'
import { Callout } from '../content/Callout'
import { Card } from '../content/Card'
import { PendingList } from '../creator/PendingList'
import { PendingSummary } from '../creator/PendingSummary'
import { ReviewSection } from '../creator/ReviewSection'
import { StepIntro } from '../creator/StepIntro'
import { StepList, type StepListItem } from '../creator/StepList'
import { WizardFooter } from '../creator/WizardFooter'
import { WizardHeader, type WizardHeaderHandle } from '../creator/WizardHeader'
import { LiveRegion } from '../layers/LiveRegion'
import { Sheet } from '../layers/Sheet'
import { toggleDemo } from './demoToggle'

type StepId = 'nome' | 'classe' | 'raca' | 'antecedente' | 'atributos' | 'pericias' | 'equipamento' | 'revisao'

/** As etapas do guerreiro: ele não conjura, e a de Magias não aparece. */
const STEPS: readonly { id: StepId; name: string }[] = [
  { id: 'nome', name: 'Nome e nível' },
  { id: 'classe', name: 'Classe' },
  { id: 'raca', name: 'Raça' },
  { id: 'antecedente', name: 'Antecedente' },
  { id: 'atributos', name: 'Atributos' },
  { id: 'pericias', name: 'Perícias e idiomas' },
  { id: 'equipamento', name: 'Equipamento' },
  { id: 'revisao', name: 'Revisão' },
]

/** As etapas que o exemplo já traz feitas, com o resumo da Revisão (o arranjo padrão e o anão da montanha). */
const DONE: Partial<Record<StepId, string>> = {
  nome: 'Borin · nível 1',
  classe: 'Guerreiro · Defesa',
  raca: 'Anão da Montanha',
  antecedente: 'Soldado',
  atributos: 'FOR 17 · DES 13 · CON 16 · INT 8 · SAB 12 · CAR 10',
}

const SKILLS = ['Acrobacia', 'Adestrar Animais', 'Atletismo', 'História', 'Intuição', 'Intimidação', 'Percepção', 'Sobrevivência'] as const
/** O que o Soldado já dá: a classe não repete (pág. 125). */
const FROM_BACKGROUND: readonly string[] = ['Atletismo', 'Intimidação']
const SKILL_COUNT = 2

/** A primeira escolha do equipamento inicial do guerreiro, com os nomes da tabela. */
const ARMOR = [
  { value: 'chain-mail', name: 'Cota de Malha', line: 'Armadura pesada: CA 16.' },
  { value: 'leather', name: 'Couro, Arco Longo e Flechas (20)', line: 'Armadura leve: CA 11 + Destreza, e um arco.' },
] as const

/** O título e a linha das etapas que o exemplo mostra abertas, como no protótipo. As feitas abrem no escolhido. */
const INTRO: Partial<Record<StepId, { title: string; lead: string }>> = {
  pericias: { title: 'Perícias e idiomas', lead: 'Perícias, ferramentas e idiomas de todas as fontes: o que você já tem e o que falta escolher.' },
  equipamento: { title: 'Equipamento', lead: 'O equipamento inicial da classe e do antecedente. Cada opção mostra o que dá.' },
  revisao: { title: 'Revisão', lead: 'Confira tudo. “Alterar” leva à etapa e volta para cá.' },
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

/**
 * Uma etapa do criador num celular que rola (DESIGN.md, Criador), de verdade: o topo com a lista de
 * etapas e a Ajuda, o rodapé que diz o que falta, a folha "Falta nesta etapa" e a Revisão.
 */
export function CreatorDemo() {
  const phone = useRef<HTMLDivElement>(null)
  const header = useRef<WizardHeaderHandle>(null)
  const [step, setStep] = useState<StepId>('pericias')
  const [visited, setVisited] = useState<ReadonlySet<StepId>>(() => new Set(STEPS.slice(0, 6).map(s => s.id)))
  const [skills, setSkills] = useState<string[]>([])
  const [armor, setArmor] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const [toReview, setToReview] = useState(false)
  const [layer, setLayer] = useState<'steps' | 'pending' | null>(null)
  const [message, setMessage] = useState('')
  const [turn, setTurn] = useState(0)

  const index = STEPS.findIndex(s => s.id === step)

  function pendingOf(id: StepId): string[] {
    const left = SKILL_COUNT - skills.length
    if (id === 'pericias' && left > 0) return [`Escolher mais ${left} ${left === 1 ? 'perícia' : 'perícias'}`]
    if (id === 'equipamento' && !armor) return ['Escolher a armadura']
    return []
  }
  const allPending = STEPS.flatMap(s => pendingOf(s.id).map(text => ({ step: s.id, stepName: s.name, text: lowerFirst(text) })))

  function report(text: string) {
    setMessage(text)
    setTurn(n => n + 1)
  }

  function go(id: StepId, returning = false) {
    setStep(id)
    setVisited(current => new Set(current).add(id))
    setToReview(returning)
    if (phone.current) phone.current.scrollTop = 0
  }

  // O "Alterar" e o "Resolver" somem com a troca de etapa: o foco vai ao título, que diz a nova.
  function goAndFocus(id: StepId, returning: boolean) {
    flushSync(() => go(id, returning))
    header.current?.focusTitle()
  }

  const advance = () => go(STEPS[Math.min(index + 1, STEPS.length - 1)].id)

  function back() {
    if (toReview) go('revisao')
    else if (index === 0) report('Você tocou: Voltar aos personagens.')
    else go(STEPS[index - 1].id)
  }

  // Como no protótipo: quem veio da Revisão volta a ela; a Revisão só conclui sem nada faltando.
  function primary() {
    const n = allPending.length
    if (toReview) go('revisao')
    else if (step !== 'revisao') {
      if (pendingOf(step).length) setLayer('pending')
      else advance()
    } else if (n) report(`Falta resolver ${n === 1 ? '1 coisa' : `${n} coisas`} antes de concluir.`)
    else report('Ficha concluída: aqui viria o selo de ficha pronta.')
  }

  const steps: StepListItem<StepId>[] = STEPS.map(s => {
    if (s.id === step) return { ...s, state: 'current' }
    if (s.id === 'revisao') return s
    if (!visited.has(s.id)) return { ...s, state: 'todo' }
    const missing = pendingOf(s.id).length
    return missing ? { ...s, state: 'pending', missing } : { ...s, state: 'done' }
  })
  const done = STEPS.filter(s => s.id !== 'revisao' && visited.has(s.id) && pendingOf(s.id).length === 0).length

  /** O escolhido da etapa, para a Revisão. */
  function summary(id: StepId): string {
    if (id === 'pericias') return [...FROM_BACKGROUND, ...skills].join(', ')
    if (id === 'equipamento') return ARMOR.find(a => a.value === armor)?.name ?? ''
    return DONE[id] ?? ''
  }

  /** O que falta na etapa, para a Revisão: a linha em laranja embaixo do escolhido. */
  function missingOf(id: StepId): string | undefined {
    if (pendingOf(id).length === 0) return undefined
    if (id === 'pericias') return `Falta escolher ${SKILL_COUNT - skills.length}.`
    return 'Falta escolher.'
  }

  function body() {
    switch (step) {
      case 'pericias':
        return (
          <div data-pending-target={pendingOf('pericias').length ? '' : undefined}>
            <ChoiceGroup
              title="Perícias da classe (Guerreiro)"
              headingLevel={4}
              description="Como Guerreiro, escolha 2 da lista."
              counter={{ chosen: skills.length, total: SKILL_COUNT }}
              kind="checkbox"
              layout="picks"
              items={SKILLS.map(skill => {
                const checked = skills.includes(skill)
                const fixed = FROM_BACKGROUND.includes(skill)
                const full = skills.length >= SKILL_COUNT && !checked
                return {
                  value: skill,
                  name: skill,
                  checked,
                  disabled: fixed || full,
                  reason: fixed ? 'Já vem do antecedente Soldado.' : full ? 'Já são 2: desmarque uma para trocar.' : undefined,
                }
              })}
              onToggle={value => setSkills(current => toggleDemo(current, value, SKILL_COUNT))}
            />
          </div>
        )
      case 'equipamento':
        return (
          <div data-pending-target={armor ? undefined : ''}>
            <ChoiceGroup
              title="Armadura (Guerreiro)"
              headingLevel={4}
              counter={{ chosen: armor ? 1 : 0, total: 1 }}
              kind="radio"
              items={ARMOR.map(option => ({ ...option, checked: armor === option.value }))}
              onToggle={setArmor}
            />
          </div>
        )
      case 'revisao':
        return (
          <>
            <PendingSummary items={allPending} onResolve={id => goAndFocus(id, false)} />
            <Card list>
              {STEPS.filter(s => s.id !== 'revisao').map(s => (
                <ReviewSection key={s.id} title={s.name} headingLevel={4} missing={missingOf(s.id)} onChange={() => goAndFocus(s.id, true)}>
                  {summary(s.id)}
                </ReviewSection>
              ))}
            </Card>
          </>
        )
      default:
        return (
          <Card className="grid gap-1">
            <p className="text-body text-ink">{DONE[step]}</p>
            <p className="text-small text-ink-muted">Etapa feita. No exemplo, só as perícias e o equipamento têm o que escolher.</p>
          </Card>
        )
    }
  }

  const pending = pendingOf(step)
  const intro = INTRO[step]
  return (
    <div className="grid gap-2">
      {/* `isolate`: o topo e o rodapé presos (z-20) ficam dentro do celular, sem passar por cima do catálogo. */}
      <div ref={phone} className="isolate mx-auto flex h-136 w-full max-w-90 flex-col overflow-y-auto rounded-card border border-line bg-canvas">
        <WizardHeader
          ref={header}
          stepName={STEPS[index].name}
          stepNumber={index + 1}
          stepCount={STEPS.length}
          done={done}
          total={STEPS.length - 1}
          onBack={back}
          onOpenSteps={() => setLayer('steps')}
          help={{ on: help, onChange: setHelp }}
          onClose={() => report('Você tocou: Fechar e voltar aos personagens.')}
        />
        <div className="grid flex-1 content-start gap-3 p-4">
          {intro && <StepIntro title={intro.title} lead={intro.lead} headingLevel={4} />}
          {help && <Callout tone="help" title="Ajuda ligada." text="No criador, a etapa mostra aqui a sugestão, com a conta." />}
          {body()}
        </div>
        <WizardFooter
          pending={pending.length ? lowerFirst(pending[0]) : undefined}
          primaryLabel={toReview ? 'Voltar à Revisão' : step === 'revisao' ? 'Concluir ficha' : 'Continuar'}
          onPrimary={primary}
          onBack={back}
        />
      </div>
      <LiveRegion turn={turn} className="text-center text-small text-ink-muted">
        {message}
      </LiveRegion>
      {layer === 'steps' && (
        <Sheet title="Etapas" onClose={() => setLayer(null)}>
          <div className="grid gap-3">
            <StepList
              items={steps}
              onSelect={id => {
                setLayer(null)
                go(id)
              }}
            />
            <p className="text-meta text-ink-faint">Etapa que não se aplica ao personagem não aparece (Magias, para quem não conjura).</p>
          </div>
        </Sheet>
      )}
      {layer === 'pending' && <PendingList items={pending} onClose={() => setLayer(null)} onSkip={advance} root={phone} />}
    </div>
  )
}
