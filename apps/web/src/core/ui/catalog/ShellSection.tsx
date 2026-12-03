import { useState } from 'react'
import { ChoiceGroup } from '../choice/ChoiceGroup'
import { Card } from '../content/Card'
import { GainList } from '../content/GainList'
import { StepList, type StepListItem } from '../creator/StepList'
import { ListDetail } from '../shell/ListDetail'
import { Page, type PageSize } from '../shell/Page'
import { CatalogGroup } from './CatalogGroup'

/** Fichas de exemplo, como na lista de personagens. */
const SHEETS = [
  { name: 'Borin', line: 'Humano · Guerreiro · nível 1' },
  { name: 'Thalindra', line: 'Elfo · Mago · nível 3' },
  { name: 'Grom', line: 'Meio-Orc · Bárbaro · nível 2' },
]

const PAGE_SIZES: { size: PageSize; text: string }[] = [
  { size: 'column', text: 'A coluna (column), da lista de personagens e das etapas: até 40rem no computador.' },
  { size: 'wide', text: 'A larga (wide), do que se divide em colunas: até 48rem no md e 64rem no lg.' },
]

type ClassId = 'fighter' | 'rogue' | 'wizard'

/** Os números do livro (classes.json): o Dado de Vida e os testes de resistência. */
const CLASSES: { id: ClassId; name: string; hitDie: number; saves: string }[] = [
  { id: 'fighter', name: 'Guerreiro', hitDie: 10, saves: 'Força e Constituição' },
  { id: 'rogue', name: 'Ladino', hitDie: 8, saves: 'Destreza e Inteligência' },
  { id: 'wizard', name: 'Mago', hitDie: 6, saves: 'Inteligência e Sabedoria' },
]

type StepId = 'nome' | 'classe' | 'raca' | 'antecedente' | 'atributos' | 'pericias' | 'equipamento' | 'revisao'

const STEPS: StepListItem<StepId>[] = [
  { id: 'nome', name: 'Nome e nível', state: 'done' },
  { id: 'classe', name: 'Classe', state: 'done' },
  { id: 'raca', name: 'Raça', state: 'done' },
  { id: 'antecedente', name: 'Antecedente' },
  { id: 'atributos', name: 'Atributos', state: 'todo' },
  { id: 'pericias', name: 'Perícias e idiomas', state: 'todo' },
  { id: 'equipamento', name: 'Equipamento', state: 'todo' },
  { id: 'revisao', name: 'Revisão' },
]

/** Os antecedentes do livro, na ordem de backgrounds.json: a lista longa, que rola ao lado das etapas. */
const BACKGROUNDS = [
  'Acólito',
  'Artesão de Guilda',
  'Artista',
  'Charlatão',
  'Criminoso',
  'Eremita',
  'Forasteiro',
  'Herói do Povo',
  'Marinheiro',
  'Nobre',
  'Órfão',
  'Sábio',
  'Soldado',
]

/** A página num quadro: a margem, que soma a área segura, e os 18 px entre os blocos. */
function PageFrame({ size, text }: { size: PageSize; text: string }) {
  return (
    <div className="grid gap-1.5">
      <p className="text-small text-ink-muted">{text}</p>
      <div className="rounded-card border border-dashed border-line-strong">
        <Page size={size}>
          {SHEETS.map(sheet => (
            <Card key={sheet.name}>
              <p className="font-semibold text-ink">{sheet.name}</p>
              <p className="text-small text-ink-muted">{sheet.line}</p>
            </Card>
          ))}
        </Page>
      </div>
    </div>
  )
}

/** O catálogo de uma etapa: no celular, só a lista; no computador, o detalhe da marcada ao lado. */
function ClassCatalog() {
  const [chosen, setChosen] = useState<ClassId>('fighter')
  const shown = CLASSES.find(option => option.id === chosen) ?? CLASSES[0]
  return (
    <ListDetail
      mobile="list"
      list={
        <ChoiceGroup
          title="Classe"
          headingLevel={4}
          kind="radio"
          items={CLASSES.map(option => ({
            value: option.id,
            name: option.name,
            line: `Dado de Vida d${option.hitDie}`,
            checked: option.id === chosen,
          }))}
          onToggle={setChosen}
        />
      }
      detail={
        <Card className="grid gap-3">
          <h4 className="font-title text-heading font-semibold text-ink">{shown.name}</h4>
          <p className="text-eyebrow text-ink-faint uppercase">Você ganha no 1º nível</p>
          <GainList
            items={[
              { label: 'Pontos de vida', value: `${shown.hitDie} + Constituição no 1º nível; d${shown.hitDie} a cada nível depois` },
              { label: 'Resistências', value: `testes de ${shown.saves}` },
            ]}
          />
        </Card>
      }
    />
  )
}

/** O criador: no celular, só a etapa; no computador, a lista de etapas ao lado, presa à vista. */
function CreatorSplit() {
  const [open, setOpen] = useState<StepId>('antecedente')
  const [background, setBackground] = useState<string | null>(null)
  const items = STEPS.map(step => {
    if (step.id === open) return { ...step, state: 'current' as const }
    if (step.id !== 'antecedente') return step
    return background ? { ...step, state: 'done' as const } : { ...step, state: 'pending' as const, missing: 1 }
  })
  const openName = STEPS.find(step => step.id === open)?.name
  return (
    <ListDetail
      mobile="detail"
      list={<StepList items={items} label="Etapas da ficha, ao lado da etapa" onSelect={setOpen} />}
      detail={
        open === 'antecedente' ? (
          <ChoiceGroup
            title="Antecedente"
            headingLevel={4}
            counter={{ chosen: background ? 1 : 0, total: 1 }}
            description="O que o personagem fazia antes da aventura."
            kind="radio"
            items={BACKGROUNDS.map(name => ({ value: name, name, checked: name === background }))}
            onToggle={setBackground}
          />
        ) : (
          <div className="grid gap-1.5">
            <h4 className="font-title text-heading font-semibold text-ink">{openName}</h4>
            <p className="text-small text-ink-muted">
              Aqui fica a etapa aberta. No exemplo, só o Antecedente tem o que escolher.
            </p>
          </div>
        )
      }
    />
  )
}

/** A casca (DESIGN.md, Casca e impressão): a própria página do catálogo, a página e a lista com o detalhe. */
export function ShellSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="AppShell: esta página">
        <p className="text-small text-ink-muted">
          O catálogo mora num AppShell, como as telas do app: a barra do topo fica presa, e o conteúdo vai no
          main. A casca mede a barra e dá à página o scroll-padding da altura dela, com 8 px de folga, e o foco
          nunca para atrás da barra: volte pelo Tab (Shift+Tab) do fim da página para conferir. Ela também
          anota o controle tocado, para a folha devolver o foco a ele no Safari.
        </p>
      </CatalogGroup>
      <CatalogGroup title="Page: a coluna e a larga">
        <div className="grid gap-4">
          {PAGE_SIZES.map(page => (
            <PageFrame key={page.size} size={page.size} text={page.text} />
          ))}
        </div>
      </CatalogGroup>
      <CatalogGroup title="ListDetail no catálogo de uma etapa: a lista no celular">
        <div className="space-y-3">
          <p className="text-small text-ink-muted">
            No celular, só a lista, e a escolha vira foco. No computador, a lista à esquerda e o detalhe da
            marcada à direita; abaixo de 768 px, o detalhe some.
          </p>
          <ClassCatalog />
        </div>
      </CatalogGroup>
      <CatalogGroup title="ListDetail no criador: a etapa no celular">
        <div className="space-y-3">
          <p className="text-small text-ink-muted">
            No celular, só a etapa, e a lista de etapas fica na folha do título. No computador, a lista fica à
            esquerda, presa logo abaixo da barra enquanto a etapa rola; toque numa etapa para abri-la.
          </p>
          <CreatorSplit />
        </div>
      </CatalogGroup>
    </div>
  )
}
