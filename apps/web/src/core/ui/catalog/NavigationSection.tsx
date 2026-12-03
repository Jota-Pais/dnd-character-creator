import { useState } from 'react'
import { Dices, HeartPulse, Search, Sparkles, Swords, Undo2 } from 'lucide-react'
import { IconButton } from '../actions/IconButton'
import { Card } from '../content/Card'
import { cx } from '../cx'
import { LiveRegion } from '../layers/LiveRegion'
import { Menu } from '../layers/Menu'
import { Disclosure } from '../navigation/Disclosure'
import { HelpButton } from '../navigation/HelpButton'
import { Tabs, TabPanel, type TabItem, type TabsPlacement } from '../navigation/Tabs'
import { TopBar } from '../navigation/TopBar'
import { adjacentTab } from '../navigation/tabNav'
import { useTabSwipe } from '../navigation/tabSwipe'
import { useDisclosure } from '../navigation/useDisclosure'
import { CatalogGroup } from './CatalogGroup'

type PlayTab = 'actions' | 'checks' | 'magic' | 'status' | 'rules'

const ICON = { size: 22, strokeWidth: 1.75 } as const

/** As abas do jogo como o protótipo as desenhou: ícone e rótulo. */
const PLAY_TABS: TabItem<PlayTab>[] = [
  { id: 'actions', label: 'Ações', icon: <Swords {...ICON} /> },
  { id: 'checks', label: 'Testes', icon: <Dices {...ICON} /> },
  { id: 'magic', label: 'Magia', icon: <Sparkles {...ICON} /> },
  { id: 'status', label: 'Estado', icon: <HeartPulse {...ICON} /> },
  { id: 'rules', label: 'Regras', icon: <Search {...ICON} /> },
]
const IDS = PLAY_TABS.map(tab => tab.id)
/** As mesmas, só com o rótulo, como o jogo de hoje até a C6. */
const TEXT_TABS = PLAY_TABS.map(({ id, label }) => ({ id, label }))

/** O que cada aba mostra no exemplo: algumas linhas, para a página rolar embaixo da barra. */
const LINES: Record<PlayTab, string[]> = {
  actions: ['Atacar: machado grande, +5 · 1d12 + 3 cortante', 'Fúria: ação bônus, 2 de 3', 'Esquivar', 'Disparada', 'Ajudar', 'Esconder-se'],
  checks: ['Força +3', 'Destreza +1', 'Constituição +2', 'Atletismo +5', 'Percepção +2', 'Sobrevivência +2'],
  magic: ['Espaços de magia e o grimório, só para quem conjura.'],
  status: ['Condições', 'Exaustão', 'Concentração', 'Descansos'],
  rules: ['A busca no topo: regras, magias e características.', 'Fúria', 'Defesa sem Armadura'],
}

const WHERE: Record<TabsPlacement, string> = { bottom: 'embaixo', top: 'em cima', side: 'na lateral' }

/** A moldura de cada exemplo. A de baixo é um celular que rola, com a barra presa ao pé. */
const FRAME: Record<TabsPlacement, string> = {
  bottom: 'mx-auto flex h-80 w-full max-w-90 flex-col overflow-y-auto',
  top: 'flex flex-col',
  side: 'flex min-h-64',
}

/** As abas num lugar, com o toque, o teclado e o deslizar do dedo na moldura. */
function TabsDemo({ placement, items }: { placement: TabsPlacement; items: readonly TabItem<PlayTab>[] }) {
  const [tab, setTab] = useState<PlayTab>('actions')
  const swipe = useTabSwipe(direction => {
    const next = adjacentTab(IDS, tab, direction)
    if (next) setTab(next)
  })
  const idPrefix = `catalogo-abas-${placement}`
  const tabs = (
    <Tabs
      label={`Seções da ficha, ${WHERE[placement]}`}
      items={items}
      selected={tab}
      onSelect={setTab}
      placement={placement}
      idPrefix={idPrefix}
    />
  )
  const panel = (
    <TabPanel idPrefix={idPrefix} selected={tab} className="grid flex-1 content-start gap-3 p-4">
      {LINES[tab].map(line => (
        <p key={line} className="text-small text-ink-muted">
          {line}
        </p>
      ))}
    </TabPanel>
  )
  // `isolate`: a barra presa (z-20) fica dentro da moldura, sem passar por cima do topo do catálogo.
  return (
    <div {...swipe} className={cx('isolate rounded-card border border-line bg-canvas', FRAME[placement])}>
      {placement === 'bottom' ? (
        <>
          {panel}
          {tabs}
        </>
      ) : (
        <>
          {tabs}
          {panel}
        </>
      )}
    </div>
  )
}

/** A barra do topo: o início, com a marca; a tela com "←" e as ações; o título longo, que corta. */
function TopBars() {
  const [touched, setTouched] = useState('')
  const [turn, setTurn] = useState(0)
  const report = (what: string) => () => {
    setTouched(`Você tocou: ${what}.`)
    setTurn(n => n + 1)
  }
  return (
    <div className="space-y-3">
      <div className="rounded-card border border-line bg-canvas">
        <TopBar title="Personagens" className="rounded-t-card" />
        <p className="p-4 text-small text-ink-muted">O início: a marca no lugar do "←".</p>
      </div>
      <div className="rounded-card border border-line bg-canvas">
        <TopBar
          title="Borin"
          className="rounded-t-card"
          onBack={report('Voltar aos personagens')}
          backLabel="Voltar aos personagens"
          actions={
            <>
              <IconButton label="Desfazer" onClick={report('Desfazer')}>
                <Undo2 {...ICON} />
              </IconButton>
              <Menu
                label="Mais: notas e configurações"
                items={[
                  { label: 'Notas da sessão', onSelect: report('Notas da sessão') },
                  { label: 'Configurações', onSelect: report('Configurações') },
                ]}
              />
            </>
          }
        />
        <p className="p-4 text-small text-ink-muted">Outra tela: o "←" e as ações de ícone.</p>
      </div>
      <div className="rounded-card border border-line bg-canvas">
        <TopBar title="Thorgrim Escudo-de-Ferro, o Inabalável das Montanhas" className="rounded-t-card" onBack={report('Voltar')} />
        <p className="p-4 text-small text-ink-muted">O título longo corta com reticências.</p>
      </div>
      <LiveRegion turn={turn} className="text-small text-ink-muted">
        {touched}
      </LiveRegion>
    </div>
  )
}

/** O "ver mais" num cartão e o "?" no canto de uma ação, com o texto embaixo, na largura toda. */
function Disclosures() {
  const help = useDisclosure()
  return (
    <div className="grid gap-3">
      <Card className="grid gap-1">
        <p className="text-body text-ink">Bárbaro, 1º nível: Fúria e Defesa sem Armadura.</p>
        <Disclosure label="Ver as características dos próximos níveis">
          <p className="text-small text-ink-muted">2º nível: Ataque Descuidado e Sentido de Perigo.</p>
        </Disclosure>
      </Card>
      <Card as="article">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h4 className="font-sans text-body font-semibold text-ink">Esquivar</h4>
            <p className="text-small text-ink-muted">Ação</p>
          </div>
          <HelpButton label="O que é: Esquivar" {...help.button} />
        </div>
        <p {...help.panel} className="pt-2 text-small text-ink">
          Até o começo do seu próximo turno, toda jogada de ataque contra você tem desvantagem se você puder ver
          o atacante, e você tem vantagem nos testes de resistência de Destreza. Você perde esse benefício se
          estiver incapacitado ou se seu deslocamento cair para 0 (pág. 194).
        </p>
      </Card>
    </div>
  )
}

/**
 * Como se anda pelo app (DESIGN.md, Navegação). A barra do topo vem por último: o título dela é o h1
 * da tela, e depois dele o catálogo não pode voltar a um h3 sem pular o h2 (o axe cobra).
 */
export function NavigationSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Tabs">
        <div className="space-y-4">
          <p className="text-small text-ink-muted">
            Embaixo, no celular: toque, use as setas ou deslize o dedo de lado na moldura.
          </p>
          <TabsDemo placement="bottom" items={PLAY_TABS} />
          <p className="text-small text-ink-muted">Em cima, só com o rótulo, como o jogo de hoje até a C6.</p>
          <TabsDemo placement="top" items={TEXT_TABS} />
          <p className="text-small text-ink-muted">Na lateral, no computador: as setas para cima e para baixo.</p>
          <TabsDemo placement="side" items={PLAY_TABS} />
        </div>
      </CatalogGroup>
      <CatalogGroup title="Disclosure: o ver mais e o ?">
        <Disclosures />
      </CatalogGroup>
      <CatalogGroup title="TopBar">
        <TopBars />
      </CatalogGroup>
    </div>
  )
}
