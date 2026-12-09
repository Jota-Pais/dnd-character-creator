import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '../actions/Button'
import { Avatar } from '../content/Avatar'
import { Note } from '../content/Note'
import { Dialog } from '../layers/Dialog'
import { LiveRegion } from '../layers/LiveRegion'
import { Menu } from '../layers/Menu'
import { Sheet, type SheetHandle } from '../layers/Sheet'
import { useSheetSteps, type SheetStep } from '../layers/sheetSteps'
import { CatalogGroup } from './CatalogGroup'
import { LayersNotices } from './LayersNotices'

type Spell = { name: string; meta: string; text: string }

const SPELLS: Spell[] = [
  {
    name: 'Bênção',
    meta: '1º nível · Concentração, até 1 minuto',
    text: 'Até três criaturas à sua escolha somam 1d4 às jogadas de ataque e aos testes de resistência enquanto a magia durar.',
  },
  {
    name: 'Escudo da Fé',
    meta: '1º nível · Concentração, até 10 minutos',
    text: 'Uma criatura à sua escolha ganha +2 na CA enquanto a magia durar.',
  },
]

/** A folha com o passo seguinte dentro dela: a lista e, tocada uma magia, o detalhe com o "←". */
function ReceivedSheet() {
  const [open, setOpen] = useState(false)
  const [spell, setSpell] = useState<Spell | null>(null)
  const sheet = useRef<SheetHandle>(null)
  function close() {
    setOpen(false)
    setSpell(null)
  }
  // O botão tocado some com o passo: o foco vai ao título do passo novo.
  function show(next: Spell) {
    flushSync(() => setSpell(next))
    sheet.current?.focusTitle()
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}>Recebeu uma magia?</Button>
      {open && (
        <Sheet
          ref={sheet}
          title={spell?.name ?? 'Recebeu uma magia?'}
          onClose={close}
          onBack={spell ? () => setSpell(null) : undefined}
          backLabel="Voltar à lista de magias"
        >
          {spell ? (
            <div className="grid gap-3.5">
              <p className="text-small text-ink-muted">{spell.meta}</p>
              <p>{spell.text}</p>
              <Button variant="primary" onClick={close}>
                Marcar em mim
              </Button>
            </div>
          ) : (
            <div className="grid gap-2">
              {SPELLS.map(s => (
                <Button key={s.name} onClick={() => show(s)} className="justify-between">
                  <span>{s.name}</span>
                  <span className="text-small text-ink-faint">{s.meta}</span>
                </Button>
              ))}
            </div>
          )}
        </Sheet>
      )}
    </>
  )
}

/** Abre um passo por cima do que está à vista, dentro da folha em volta. */
function StepButton({ label, step }: { label: string; step: SheetStep }) {
  const steps = useSheetSteps()
  return <Button onClick={() => steps?.push(step)}>{label}</Button>
}

const SOURCE_STEP: SheetStep = {
  title: 'De onde vem o +3',
  content: <Note>Sabedoria 16: modificador +3.</Note>,
}

const RECIPE_STEP: SheetStep = {
  title: 'O que rolar',
  backLabel: 'Voltar a Conjurar',
  content: (
    <div className="grid gap-3.5">
      <p>1d8 + 3: os pontos de vida que a criatura tocada recupera.</p>
      <StepButton label="De onde vem o +3" step={SOURCE_STEP} />
    </div>
  ),
}

/**
 * Os passos de dentro (useSheetSteps): a receita abre por cima da magia, e o "de onde vem" por cima
 * da receita. O "←" desce um passo, com o foco em quem o abriu; o "Fechar" fecha tudo.
 */
function CastSheet() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Conjurar: Curar Ferimentos</Button>
      {open && (
        <Sheet title="Conjurar: Curar Ferimentos" onClose={() => setOpen(false)}>
          <div className="grid gap-3.5">
            <p className="text-small text-ink-muted">1º nível · 1 ação · Toque</p>
            <StepButton label="O que rolar" step={RECIPE_STEP} />
          </div>
        </Sheet>
      )}
    </>
  )
}

/** A folha longa: o cabeçalho fica parado, e o conteúdo rola embaixo dele. */
function LongSheet() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Folha longa</Button>
      {open && (
        <Sheet title="Texto longo" onClose={() => setOpen(false)}>
          <div className="grid gap-3.5">
            {Array.from({ length: 14 }, (_, i) => (
              <Note key={i}>Parágrafo {i + 1}: o conteúdo rola embaixo do cabeçalho, e o "Fechar" fica à vista.</Note>
            ))}
          </div>
        </Sheet>
      )}
    </>
  )
}

/** O "⋯" de uma ficha, com o Excluir que pede o diálogo, e o da conta, com a informação no topo. */
function MenusAndDialog() {
  const [asking, setAsking] = useState(false)
  const [picked, setPicked] = useState('')
  const [turn, setTurn] = useState(0)
  function report(text: string) {
    setPicked(text)
    setTurn(n => n + 1)
  }
  const pick = (label: string) => () => report(`Você escolheu: ${label}.`)
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex items-center gap-1">
          <span>Borin</span>
          <Menu
            label="Mais ações: Borin"
            items={[
              { label: 'Editar ficha', onSelect: pick('Editar ficha') },
              { label: 'Imprimir / PDF', onSelect: pick('Imprimir / PDF') },
              { label: 'Duplicar', onSelect: pick('Duplicar') },
              { label: 'Exportar', onSelect: pick('Exportar') },
              { label: 'Excluir', danger: true, onSelect: () => setAsking(true) },
            ]}
          />
        </span>
        <span className="flex items-center gap-1">
          <span>A conta</span>
          <Menu
            label="Conta: voce@exemplo.com"
            icon={<Avatar>V</Avatar>}
            header={
              <>
                voce@exemplo.com
                <br />
                <span className="text-success">Em dia</span>
              </>
            }
            items={[
              { label: 'Importar ficha', onSelect: pick('Importar ficha') },
              { label: 'Exportar todas', onSelect: pick('Exportar todas') },
              { label: 'Sair', danger: true, onSelect: pick('Sair') },
            ]}
          />
        </span>
      </div>
      <LiveRegion turn={turn} className="text-small text-ink-muted">
        {picked}
      </LiveRegion>
      {asking && (
        <Dialog
          title="Excluir Borin?"
          text="A ficha e o que foi jogado nela somem deste aparelho e da sua conta."
          confirmLabel="Excluir personagem"
          cancelLabel="Manter"
          onConfirm={() => {
            setAsking(false)
            report('Borin seria excluído (no catálogo, nada é apagado).')
          }}
          onCancel={() => setAsking(false)}
        />
      )}
    </div>
  )
}

/** O que monta por cima da tela (DESIGN.md, Camadas): a folha, o menu, o diálogo e o aviso. */
export function LayersSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Sheet">
        <div className="flex flex-wrap gap-2">
          <ReceivedSheet />
          <CastSheet />
          <LongSheet />
        </div>
      </CatalogGroup>
      <CatalogGroup title="Menu e Dialog">
        <MenusAndDialog />
      </CatalogGroup>
      <CatalogGroup title="NoticeStack, LiveRegion e ChangeAnnouncer">
        <LayersNotices />
      </CatalogGroup>
    </div>
  )
}
