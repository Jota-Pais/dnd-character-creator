import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { findRollGuideEntry, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { findSpellGuideEntry } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { Button } from '../../../core/ui/actions/Button'
import { EmptyState } from '../../../core/ui/content/EmptyState'
import type { NoticeStackHandle } from '../../../core/ui/layers/NoticeStack'
import { Sheet } from '../../../core/ui/layers/Sheet'
import { cx } from '../../../core/ui/cx'
import { Tabs, TabPanel, type TabsPlacement } from '../../../core/ui/navigation/Tabs'
import { adjacentTab, tabId } from '../../../core/ui/navigation/tabNav'
import { useTabSwipe } from '../../../core/ui/navigation/tabSwipe'
import { TopBar } from '../../../core/ui/navigation/TopBar'
import { AppShell } from '../../../core/ui/shell/AppShell'
import { Page } from '../../../core/ui/shell/Page'
import { SIDE_TABS_FRAME } from '../../../core/ui/shell/pageWidth'
import { STICKY_GAP, shellCover } from '../../../core/ui/shell/stickyBars'
import { useMediaQuery } from '../../../core/utils/useMediaQuery'
import { useCharacterStore } from '../stores/characterStore'
import { usePlayStore } from '../stores/playStore'
import { DeathSaves } from './deathSaves/DeathSaves'
import { PlayHeader } from './header/PlayHeader'
import { HpSheet } from './hp/HpSheet'
import type { HpAction } from './hp/hpEntry'
import { SpellCastSheet } from './magic/SpellCastSheet'
import { NoticeToast } from './NoticeToast'
import { SessionNotes } from './notes/SessionNotes'
import { getPlayTabs, resolvePlayTab, type PlayTabId } from './playTabs'
import { NumberSourceSheet } from './recipe/NumberSourceSheet'
import type { NumberSource } from './recipe/numberSources'
import { RollRecipeSheet, type RecipeLink } from './recipe/RollRecipeSheet'
import { RestSheet } from './rest/RestSheet'
import { PlaySettings } from './settings/PlaySettings'
import { useWakeLock } from './settings/wakeLock'
import { REST_SECTION_ID } from './status/StatusTab'
import { usePlayView, type PlayTabProps, type SpellCastTarget } from './usePlayView'

/** O começo dos ids das abas e do painel: a aba Magia é `play-tab-magic`. */
const PLAY_TAB_PREFIX = 'play-tab'

/** Os testes contra a morte, no começo do conteúdo a 0 PV: a folha de PV que matou leva o foco a eles. */
export const DEATH_SAVES_ID = 'play-death-saves'

/** A classe (Tailwind) que o `<html>` leva enquanto o jogo está aberto: sem overscroll de lado. */
const NO_OVERSCROLL_X = 'overscroll-x-none'

/** As folhas do "⋯" do topo. */
type MorePanel = 'notes' | 'settings'

/**
 * A largura em que as abas saem do pé para a lateral: o `md` do Tailwind (48rem), o mesmo em que a
 * página e o topo alargam. A barra existe uma vez só (os ids das abas são únicos): o CSS sozinho não
 * a muda de lugar.
 */
const SIDE_TABS_QUERY = '(min-width: 48rem)'

/**
 * A coluna das abas na lateral: presa logo abaixo do topo (que encolhe ao rolar), da altura da tela
 * que sobra, rolando sozinha quando não cabe (o celular deitado). A folga de baixo é a do aviso,
 * para as últimas abas não ficarem atrás dele.
 */
const SIDE_TABS_CLASS =
  'sticky top-[var(--shell-top,0px)] h-[calc(100dvh-var(--shell-top,0px))] shrink-0 self-start overflow-y-auto ' +
  'pb-[var(--notice-cover,0px)]'

/**
 * Modo de jogo do D&D 5e: a ficha de UM personagem durante a sessão, na casca do Grimório (C6). O
 * topo preso (`PlayHeader`: a barra, o PV com o "−" e o "+", os números e os chips) encolhe ao
 * rolar; as abas ficam embaixo no celular e na lateral no computador (`getPlayTabs`: a Magia só para
 * quem conjura), e o jogo reabre na última aberta neste aparelho. A 0 PV, os testes contra a morte abrem o conteúdo, e o "+" continua
 * no topo. As notas da sessão e as configurações moram no "⋯". A ficha nunca muda aqui; tudo que a
 * tela altera passa pelo `run(op)` do playStore, que grava só o estado de jogo.
 */
export function PlayScreen() {
  const view = usePlayView()
  const exitPlay = useCharacterStore(s => s.exitPlay)
  const keepScreenOn = usePlayStore(s => s.prefs.keepScreenOn)
  const lastTab = usePlayStore(s => s.prefs.lastTab)
  const setLastTab = usePlayStore(s => s.setLastTab)
  // A tela não apaga sozinha enquanto a ficha está na mesa (preferência ligada por padrão).
  useWakeLock(keepScreenOn && view !== null)
  const tabs = view ? getPlayTabs(view.sheet) : []
  const [tab, setTab] = useState<PlayTabId>(() => resolvePlayTab(tabs, lastTab))
  const current = tabs.find(t => t.id === tab) ?? tabs[0]
  // Altura do aviso preso acima das abas: vira folga de fundo, para ele não cobrir o fim da página.
  const [toastHeight, setToastHeight] = useState(0)
  // A receita aberta. Guarda a entrada, mas mostra a versão atual do guia: se uma condição muda
  // com a folha aberta, o modo e as notas acompanham. `crit`: dano aberto como acerto crítico.
  const [recipe, setRecipe] = useState<{ entry: RollGuideEntry; crit: boolean } | null>(null)
  const openRecipe = (entry: RollGuideEntry, options?: { crit?: boolean }) =>
    setRecipe({ entry, crit: options?.crit ?? false })
  // O "de onde vem" aberto de um número que não se rola (CA, CD de magia, Percepção passiva).
  const [source, setSource] = useState<NumberSource | null>(null)
  // A magia aberta na folha de conjurar (o "Conjurar" das abas Magia e Ações).
  const [casting, setCasting] = useState<SpellCastTarget | null>(null)
  // A folha de PV, aberta pelo "−" (Dano) ou pelo "+" (Cura) do topo.
  const [hpAction, setHpAction] = useState<HpAction | null>(null)
  const [more, setMore] = useState<MorePanel | null>(null)
  const toastRef = useRef<NoticeStackHandle>(null)
  const damageRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const sideTabs = useMediaQuery(SIDE_TABS_QUERY)

  /** Rola até `el` ficar logo abaixo do topo preso. */
  function scrollBelowHeader(el: Element) {
    const rect = el.getBoundingClientRect()
    // Sem layout (o jsdom dos testes), nada a rolar.
    if (rect.height === 0) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollBy({ top: rect.top - shellCover('top') - STICKY_GAP, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  // Trocar de aba começa a aba nova do topo dela, e o aparelho lembra a escolha.
  function selectTab(next: PlayTabId) {
    setTab(next)
    setLastTab(next)
    if (window.scrollY > 0) window.scrollTo({ top: 0 })
  }

  // Abre a aba, com o foco nela (na barra de baixo ou na lateral). `sectionId`: abre a aba já na seção (o "Abrir a
  // Bolsa" do Usar um Objeto, os chips do topo), com o foco no título dela, logo abaixo do topo.
  function openTab(next: PlayTabId, sectionId?: string) {
    if (!tabs.some(t => t.id === next)) return
    flushSync(() => selectTab(next))
    const section = sectionId ? document.getElementById(sectionId) : null
    if (section) {
      section.querySelector('h2')?.focus({ preventScroll: true })
      scrollBelowHeader(section)
      return
    }
    document.getElementById(tabId(PLAY_TAB_PREFIX, next))?.focus({ preventScroll: true })
  }

  // O "Descanso" dos chips: abre a aba Estado nos descansos, com o foco no primeiro botão (o teclado e
  // o leitor de tela chegam junto).
  function openRests() {
    flushSync(() => selectTab('status'))
    const section = document.getElementById(REST_SECTION_ID)
    if (!section) return
    section.querySelector('button')?.focus({ preventScroll: true })
    scrollBelowHeader(section)
  }

  // Deslizar o dedo de lado no conteúdo e nas abas vai à aba vizinha, com o foco nela, como o toque.
  const swipe = useTabSwipe(direction => {
    const next = adjacentTab(tabs.map(t => t.id), current?.id ?? tab, direction)
    if (next) openTab(next)
  })

  // No celular, trocar de app pode descartar a aba sem aviso: o que está sendo digitado (nota da
  // sessão, nota de duração) grava assim que a página some.
  useEffect(() => {
    const flush = () => usePlayStore.getState().flushPendingEdits()
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  // O arrasto de lado nunca vira o "voltar página" do Chrome no celular, que tirava da mesa (e da
  // pilha do desfazer, que é só da sessão). O touch-action da raiz não basta: quem rola (a faixa de
  // chips, a lista do aviso, as folhas) volta a aceitar o arrasto de lado, e o excesso dele chega à
  // página. Por isso, enquanto o jogo está aberto, a página não tem overscroll horizontal.
  useEffect(() => {
    const root = document.documentElement
    root.classList.add(NO_OVERSCROLL_X)
    return () => root.classList.remove(NO_OVERSCROLL_X)
  }, [])

  // A folga de fundo acompanha a altura do aviso (uma variável CSS, medida como as barras presas).
  const open = view !== null
  useLayoutEffect(() => {
    contentRef.current?.style.setProperty('--notice-cover', `${Math.ceil(toastHeight)}px`)
  }, [toastHeight, open])

  if (!view || !current) {
    return (
      <AppShell header={<TopBar title="Modo de jogo" onBack={exitPlay} backLabel="Voltar aos personagens" />}>
        <Page>
          <EmptyState action={<Button onClick={exitPlay}>Voltar aos personagens</Button>}>
            Nenhuma ficha aberta no modo de jogo.
          </EmptyState>
        </Page>
      </AppShell>
    )
  }

  const tabProps: PlayTabProps = { ...view, openRecipe, openSource: setSource, openTab, openCast: setCasting }
  const TabComponent = current.component
  // A aba aberta dá nome ao painel: sem rolar a tela, o Tab seguinte entra no conteúdo dela.
  const focusOpenTab = () => document.getElementById(tabId(PLAY_TAB_PREFIX, current.id))?.focus({ preventScroll: true })
  // A folha da receita fechou, e quem a abriu sumiu com a ação dela (o "Falhei: encerrar" troca o
  // aviso de concentração, e o "Ver o que rolar" vai junto): o foco vai ao aviso que ficou ou, sem
  // aviso, à aba aberta, como depois do botão do próprio aviso.
  const focusAfterSheet = () => {
    if (!toastRef.current?.focus()) focusOpenTab()
  }
  // A folha de PV fechou, e o "−" que a abriu saiu com a morte: o foco vai ao título dos testes
  // contra a morte ("Morto", com o "Fui revivido"), ou à aba aberta.
  const focusAfterHp = () => {
    const title = document.getElementById(DEATH_SAVES_ID)?.querySelector<HTMLElement>('[tabindex="-1"]')
    if (title) title.focus()
    else focusOpenTab()
  }
  // A jogada de uma magia (a aba Magia, a folha da magia na aba Regras) se remonta pelo guia dela.
  const sheetEntry = recipe ? findRollGuideEntry(view.guide, recipe.entry.id) : undefined
  const spellMatch = recipe && !sheetEntry ? findSpellGuideEntry(view.draft, view.state, recipe.entry.id, view.guide) : null
  const liveRecipe = recipe ? sheetEntry ?? spellMatch?.entry ?? recipe.entry : null
  // Da folha de um ataque, o dano (e o dano a duas mãos) a um toque; do ataque de magia, o dano dela.
  const attackRow = liveRecipe ? view.guide.attacks.find(a => a.attack.id === liveRecipe.id) : undefined
  const spellAttack = spellMatch && spellMatch.entry.id === spellMatch.guide.attack?.id ? spellMatch.guide : null
  const recipeLinks: RecipeLink[] = attackRow
    ? [
      ...(attackRow.damage ? [{ label: 'Dano', entry: attackRow.damage }] : []),
      ...(attackRow.versatile ? [{ label: 'Dano a duas mãos', entry: attackRow.versatile }] : []),
    ]
    : spellAttack
      ? spellAttack.damage.map(entry => ({ label: spellAttack.instances ? `Dano por ${spellAttack.instances.noun}` : 'Dano', entry }))
      : []

  const tabBar = (placement: TabsPlacement, className?: string) => (
    <Tabs label="Seções da ficha" items={tabs} selected={current.id} onSelect={selectTab} placement={placement} idPrefix={PLAY_TAB_PREFIX} className={className} />
  )

  // A tela inteira (topo, conteúdo, abas, aviso, folhas) deixa ao navegador só a rolagem vertical e a
  // pinça. A faixa de chips, que rola de lado, continua rolando: o touch-action recomeça em cada
  // contêiner que rola.
  return (
    <div className="touch-pan-y touch-pinch-zoom">
      <AppShell
        header={
          <PlayHeader
            view={view}
            onOpenHp={setHpAction}
            onOpenRecipe={openRecipe}
            onOpenSource={setSource}
            onOpenRests={openRests}
            onOpenSection={sectionId => openTab('status', sectionId)}
            onOpenNotes={() => setMore('notes')}
            onOpenSettings={() => setMore('settings')}
            damageRef={damageRef}
          />
        }
        footer={
          // As abas também são área do gesto de trocar de aba.
          !sideTabs && <div {...swipe}>{tabBar('bottom')}</div>
        }
      >
        {/* A área do gesto de trocar de aba é o conteúdo todo, até as abas (deslizar no vazio abaixo
            de uma aba curta também troca); a folga de fundo é a do aviso preso acima das abas. No
            computador, as abas vêm antes da página, na mesma linha e na ordem do Tab, e as duas
            ficam centradas juntas, na largura do topo. */}
        <div
          ref={contentRef}
          {...swipe}
          className={cx('mx-auto flex w-full flex-1 flex-col pb-[var(--notice-cover,0px)] md:flex-row', SIDE_TABS_FRAME)}
        >
          {sideTabs && tabBar('side', SIDE_TABS_CLASS)}
          <Page size="wide" besideTabs={sideTabs}>
            {/* A 0 PV os testes contra a morte abrem o conteúdo; o dano e a cura continuam no topo
                (dano a 0 PV conta fracasso, cura acorda). Morto, só o "Fui revivido". */}
            {view.state.lifeState !== 'conscious' && (
              <div id={DEATH_SAVES_ID}>
                <DeathSaves
                  view={view}
                  bottomInset={toastHeight + shellCover('bottom')}
                  onLeave={() => damageRef.current?.focus()}
                />
              </div>
            )}
            <TabPanel idPrefix={PLAY_TAB_PREFIX} selected={current.id}>
              <TabComponent {...tabProps} />
            </TabPanel>
          </Page>
        </div>
      </AppShell>

      {/* O aviso fechado pelo próprio botão ("Desfazer", "Fechar") devolve o foco à aba aberta. */}
      <NoticeToast ref={toastRef} view={view} onOpenRecipe={openRecipe} onHeightChange={setToastHeight} onFocusAway={focusOpenTab} />

      {hpAction && <HpSheet view={view} action={hpAction} onClose={() => setHpAction(null)} onFocusAway={focusAfterHp} />}
      {more === 'notes' && (
        <Sheet title="Notas da sessão" onClose={() => setMore(null)}>
          <SessionNotes {...tabProps} />
        </Sheet>
      )}
      {more === 'settings' && (
        <Sheet title="Configurações do jogo" onClose={() => setMore(null)}>
          <PlaySettings />
        </Sheet>
      )}
      {liveRecipe && recipe && (
        <RollRecipeSheet
          key={`${liveRecipe.id}:${recipe.crit}`}
          entry={liveRecipe}
          appDice={view.appDice}
          onClose={() => setRecipe(null)}
          onFocusAway={focusAfterSheet}
          crit={recipe.crit}
          links={recipeLinks}
          critThreshold={attackRow?.critThreshold}
          attacksPerAction={attackRow?.attacksPerAction}
          onOpenLink={openRecipe}
        />
      )}
      {source && <NumberSourceSheet source={source} onClose={() => setSource(null)} />}
      {casting && <SpellCastSheet view={tabProps} target={casting} onClose={() => setCasting(null)} />}
      <RestSheet view={tabProps} />
    </div>
  )
}
