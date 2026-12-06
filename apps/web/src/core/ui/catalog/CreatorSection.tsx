import { useRef, useState } from 'react'
import { Button } from '../actions/Button'
import { LinkButton } from '../actions/LinkButton'
import { Card } from '../content/Card'
import { Note } from '../content/Note'
import { Stat } from '../content/Stat'
import { StatGrid } from '../content/StatGrid'
import { StepList, type StepListItem } from '../creator/StepList'
import { PendingList } from '../creator/PendingList'
import { ReadyPanel } from '../creator/ReadyPanel'
import { ReviewSection } from '../creator/ReviewSection'
import { SearchPicker, type SearchTexts } from '../creator/SearchPicker'
import { SheetSummary } from '../creator/SheetSummary'
import { StepSection } from '../creator/StepSection'
import { WizardFooter } from '../creator/WizardFooter'
import { TextField } from '../fields/TextField'
import { LiveRegion } from '../layers/LiveRegion'
import { Disclosure } from '../navigation/Disclosure'
import { CatalogGroup } from './CatalogGroup'
import { CreatorDemo } from './CreatorDemo'

/** Um estado de cada: a feita, a com pendência, a atual, a por fazer e a Revisão, sem selo. */
const SIDE_STEPS: StepListItem<string>[] = [
  { id: 'nome', name: 'Nome e nível', state: 'done' },
  { id: 'classe', name: 'Classe', state: 'done' },
  { id: 'raca', name: 'Raça', state: 'pending', missing: 1 },
  { id: 'antecedente', name: 'Antecedente', state: 'current' },
  { id: 'atributos', name: 'Atributos', state: 'todo' },
  { id: 'revisao', name: 'Revisão' },
]

/** A resposta dos toques que, no exemplo, não levam a outra tela. */
function useReport() {
  const [message, setMessage] = useState('')
  const [turn, setTurn] = useState(0)
  const report = (text: string) => {
    setMessage(text)
    setTurn(n => n + 1)
  }
  const region = (
    <LiveRegion turn={turn} className="text-small text-ink-muted">
      {message}
    </LiveRegion>
  )
  return { report, region }
}

/** A lista de etapas como no computador: na lateral, sempre à vista. */
function SideSteps() {
  const { report, region } = useReport()
  return (
    <div className="grid gap-2">
      <div className="max-w-xs rounded-card border border-line bg-canvas p-3">
        <StepList
          items={SIDE_STEPS}
          label="Etapas da ficha, na lateral"
          onSelect={id => report(`Você tocou: ${SIDE_STEPS.find(step => step.id === id)?.name}.`)}
        />
      </div>
      {region}
    </div>
  )
}

/** A última etapa: o nome ficou para depois, e a folha não tem "Deixar para depois". */
function LastStep() {
  const root = useRef<HTMLDivElement>(null)
  const [name, setName] = useState('')
  const [open, setOpen] = useState(false)
  const { report, region } = useReport()
  const missing = name.trim() ? undefined : 'dar um nome ao personagem'
  return (
    <div className="grid gap-2">
      {/* `overflow-hidden`: o rodapé preso fica no lugar dele, dentro do cartão, sem grudar no pé da página. */}
      <div ref={root} className="max-w-90 overflow-hidden rounded-card border border-line bg-canvas">
        <div className="p-4">
          <TextField
            label="Nome"
            value={name}
            onValueChange={setName}
            autoComplete="off"
            placeholder="Ex.: Borin, Thalindra, Grom"
            data-pending-target={missing ? '' : undefined}
          />
        </div>
        <WizardFooter
          pending={missing}
          primaryLabel="Concluir ficha"
          onPrimary={() => (missing ? setOpen(true) : report(`Ficha concluída: ${name.trim()}.`))}
          onBack={() => report('Você tocou: Voltar.')}
        />
      </div>
      {region}
      {open && <PendingList items={['Dar um nome ao personagem']} onClose={() => setOpen(false)} root={root} />}
    </div>
  )
}

/** O topo da Revisão: o resumo com os números, a seção longa fechada e o aviso que não trava. */
function ReviewTop() {
  const { report, region } = useReport()
  return (
    <div className="grid gap-2">
      <div className="grid max-w-90 gap-4 rounded-card border border-line bg-canvas p-4">
        <SheetSummary name="Thalindra" line="Elfo · Mago · nível 1" headingLevel={4}>
          <StatGrid>
            <Stat label="PV" value={8} />
            <Stat label="CA" value={13} />
            <Stat label="Iniciativa" value="+3" />
            <Stat label="Desloc." value="9 m" />
          </StatGrid>
        </SheetSummary>
        <Card list>
          <ReviewSection
            title="Magias"
            headingLevel={4}
            onChange={() => report('Você tocou: Alterar Magias.')}
            details={
              <>
                <Note>
                  Mãos Mágicas aparece em Alto Elfo e Mago. Repetir não é proibido, mas gasta uma escolha à toa — provavelmente
                  foi engano: troque uma delas.
                </Note>
                <Disclosure label="Ver as magias">
                  <p className="text-small text-ink-muted">
                    Truques de Mago: Mãos Mágicas, Raio de Fogo e Luz. Magias de Mago: Escudo Arcano, Mísseis Mágicos, Sono,
                    Detectar Magia, Armadura Arcana e Queda Suave.
                  </p>
                </Disclosure>
              </>
            }
          >
            Mago: 3 truques e 6 magias. Alto Elfo: 1 truque.
          </ReviewSection>
          <ReviewSection title="Antecedente" headingLevel={4} onChange={() => report('Você tocou: Alterar Antecedente.')}>
            Sábio
          </ReviewSection>
        </Card>
      </div>
      {region}
    </div>
  )
}

/** A ficha pronta: "Carimbar de novo" monta o painel outra vez, com o selo carimbando, como na conclusão. */
function ReadyDemo() {
  const [turn, setTurn] = useState(0)
  const { report, region } = useReport()
  return (
    <div className="grid gap-2">
      <div className="grid max-w-90 rounded-card border border-line bg-canvas">
        <ReadyPanel key={turn} name="Borin" summary="Anão · Guerreiro · nível 1" stamp={turn > 0} headingLevel={3}>
          <Button variant="primary" block onClick={() => report('Você tocou: Jogar.')}>
            Jogar
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => report('Você tocou: Imprimir.')}>Imprimir</Button>
            <Button onClick={() => report('Você tocou: Ajustar.')}>Ajustar</Button>
          </div>
          <LinkButton className="justify-self-center" onClick={() => report('Você tocou: Voltar aos personagens.')}>
            Voltar aos personagens
          </LinkButton>
        </ReadyPanel>
      </div>
      <Button className="justify-self-start" onClick={() => setTurn(n => n + 1)}>
        Carimbar de novo
      </Button>
      {region}
    </div>
  )
}

/** Magias de mago de 1º nível, para a lista longa com busca. */
const SPELL_OPTIONS = [
  ['alarme', 'Alarme', 'Abjuração, ritual'],
  ['armadura-arcana', 'Armadura Arcana', 'Abjuração'],
  ['compreender-idiomas', 'Compreender Idiomas', 'Adivinhação, ritual'],
  ['detectar-magia', 'Detectar Magia', 'Adivinhação, ritual'],
  ['disfarcar-se', 'Disfarçar-se', 'Ilusão'],
  ['enfeiticar-pessoa', 'Enfeitiçar Pessoa', 'Encantamento'],
  ['escudo-arcano', 'Escudo Arcano', 'Abjuração'],
  ['identificacao', 'Identificação', 'Adivinhação, ritual'],
  ['leque-cromatico', 'Leque Cromático', 'Ilusão'],
  ['maos-flamejantes', 'Mãos Flamejantes', 'Evocação'],
  ['misseis-magicos', 'Mísseis Mágicos', 'Evocação'],
  ['queda-suave', 'Queda Suave', 'Transmutação'],
  ['servo-invisivel', 'Servo Invisível', 'Conjuração, ritual'],
  ['sono', 'Sono', 'Encantamento'],
] as const

const SEARCH_TEXTS: SearchTexts = {
  label: 'Buscar magia',
  hint: 'Pelo nome ou pela escola ("evocação").',
  found: count => (count === 0 ? 'Nenhuma magia encontrada.' : count === 1 ? '1 magia encontrada.' : `${count} magias encontradas.`),
  more: count => `${count === 1 ? 'Mais 1 magia' : `Mais ${count} magias`}: busque pelo nome ou pela escola.`,
}

/** A lista longa com a busca, numa seção da etapa: as marcadas no topo, e quantas a busca deixou de fora. */
function SearchDemo() {
  const [chosen, setChosen] = useState<string[]>(['escudo-arcano'])
  const toggle = (value: string) =>
    setChosen(current => (current.includes(value) ? current.filter(v => v !== value) : current.length < 2 ? [...current, value] : current))
  return (
    <div className="max-w-90 rounded-card border border-line bg-canvas p-4">
      <StepSection title="Magias de 1º nível">
        <SearchPicker
          title="Magias"
          headingLevel={4}
          kind="checkbox"
          counter={{ chosen: chosen.length, total: 2 }}
          limitReason="Já são 2: desmarque uma para trocar."
          options={SPELL_OPTIONS.map(([value, name, line]) => ({ value, name, line, checked: chosen.includes(value) }))}
          onToggle={toggle}
          texts={SEARCH_TEXTS}
          limit={5}
        />
      </StepSection>
    </div>
  )
}

/** O criador (DESIGN.md, Criador): uma etapa de verdade e os estados que ela não mostra de uma vez. */
export function CreatorSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Uma etapa no celular: WizardHeader, WizardFooter, PendingList e a Revisão">
        <div className="space-y-3">
          <p className="text-small text-ink-muted">
            O guerreiro Borin na etapa de perícias. Toque em Continuar, no título da etapa e em Ajuda; a Revisão
            fica na lista de etapas.
          </p>
          <CreatorDemo />
        </div>
      </CatalogGroup>
      <CatalogGroup title="StepList na lateral, no computador">
        <SideSteps />
      </CatalogGroup>
      <CatalogGroup title="PendingList na última etapa">
        <LastStep />
      </CatalogGroup>
      <CatalogGroup title="SheetSummary e ReviewSection com detalhe: o topo da Revisão">
        <ReviewTop />
      </CatalogGroup>
      <CatalogGroup title="ReadyPanel: a ficha pronta, com o selo">
        <ReadyDemo />
      </CatalogGroup>
      <CatalogGroup title="StepSection e SearchPicker: a lista longa com a busca">
        <SearchDemo />
      </CatalogGroup>
    </div>
  )
}
