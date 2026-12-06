import { useId, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { isNativeApp } from '../../core/native/nativeApp'
import { Button } from '../../core/ui/actions/Button'
import { EmptyState } from '../../core/ui/content/EmptyState'
import { Note } from '../../core/ui/content/Note'
import { FilePicker, type FilePickerHandle } from '../../core/ui/fields/FilePicker'
import { Dialog } from '../../core/ui/layers/Dialog'
import { LiveRegion } from '../../core/ui/layers/LiveRegion'
import { TopBar } from '../../core/ui/navigation/TopBar'
import { AppShell } from '../../core/ui/shell/AppShell'
import { Page } from '../../core/ui/shell/Page'
import { BAR_CONTENT_WIDTH } from '../../core/ui/shell/pageWidth'
import { AccountMenu } from '../auth/AccountMenu'
import { ReauthSheet } from '../auth/ReauthSheet'
import { useAuthStore } from '../auth/authStore'
import type { CharacterCardActions } from './CharacterCard'
import { GalleryFilter } from './GalleryFilter'
import { GalleryList } from './GalleryList'
import { GalleryNotices } from './GalleryNotices'
import { exportAllCharacters } from './libraryBackup'
import { NewCharacterSheet } from './NewCharacterSheet'
import { UNNAMED, useGalleryView, type GalleryRow } from './useGalleryView'

/** O "Novo personagem", preso embaixo, na largura da coluna da lista. */
function NewCharacterBar({ id, onClick }: { id: string; onClick: () => void }) {
  return (
    <div
      className={
        'border-t border-line bg-canvas pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] ' +
        'pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]'
      }
    >
      <div className={`mx-auto ${BAR_CONTENT_WIDTH.column}`}>
        <Button id={id} variant="primary" block icon={<Plus size={20} strokeWidth={1.75} />} onClick={onClick}>
          Novo personagem
        </Button>
      </div>
    </div>
  )
}

/**
 * Personagens, o início do app (docs/ux/arquitetura.md; DESIGN.md, "Personagens (o início)"): a
 * barra com o menu da conta, os avisos, a lista das fichas dos dois sistemas e o "Novo personagem",
 * o dourado da tela. Sem ficha, o vazio tem uma frase e o "Criar meu primeiro personagem", que faz as
 * vezes dele.
 *
 * O status da tela, uma região só, diz o resultado do que não muda de tela: a cópia restaurada, o
 * arquivo recusado, a ficha duplicada ou excluída.
 */
export function Gallery() {
  const view = useGalleryView()
  const user = useAuthStore(s => s.user)
  const [creating, setCreating] = useState(false)
  const [reauth, setReauth] = useState(false)
  const [deleting, setDeleting] = useState<GalleryRow | null>(null)
  // A ficha que recebe o foco quando a excluída some com o "⋯" de onde a exclusão saiu.
  const neighborAfterDelete = useRef<string | null>(null)
  const picker = useRef<FilePickerHandle>(null)
  const newButtonId = useId()
  const native = isNativeApp()

  /** Para onde vai o foco quando quem o tinha sumiu: a ficha pedida, ou o "Novo personagem", sempre na tela. */
  function focusCardOrNew(key: string | null) {
    const card = key ? document.querySelector<HTMLElement>(`[data-card="${key}"] button`) : null
    ;(card ?? document.getElementById(newButtonId))?.focus()
  }

  const exportAll = () => exportAllCharacters()
  const openReauth = () => setReauth(true)

  const actionsFor = (row: GalleryRow): CharacterCardActions => ({
    onPlay: () => view.actions.play(row),
    onResume: () => view.actions.resume(row),
    onEdit: () => view.actions.edit(row),
    onPrint: () => view.actions.print(row),
    onDuplicate: () => view.actions.duplicate(row),
    onExport: () => view.actions.exportOne(row),
    onDelete: () => setDeleting(row),
  })

  function confirmDelete(row: GalleryRow) {
    neighborAfterDelete.current = view.neighborOf(row)
    view.actions.remove(row)
    setDeleting(null)
  }

  return (
    <AppShell
      header={
        <TopBar
          title="Personagens"
          actions={
            <AccountMenu onImport={() => picker.current?.open()} onExportAll={view.total > 0 ? exportAll : undefined} onReauth={openReauth} />
          }
        />
      }
      footer={view.total > 0 && <NewCharacterBar id={newButtonId} onClick={() => setCreating(true)} />}
    >
      <Page>
        {/* As regiões vivas ficam montadas vazias e, vazias, não abrem espaço: a margem é do conteúdo. */}
        <div className="grid">
          <LiveRegion status as="div" turn={view.statusTurn} className="[&:not(:empty)]:mb-4.5">
            {view.status && <p className={view.status.error ? 'text-small text-danger' : 'text-small text-ink-muted'}>{view.status.text}</p>}
          </LiveRegion>
          <GalleryNotices latestChangeAt={view.latestChangeAt} onExportAll={exportAll} onReauth={openReauth} />

          <div className="grid gap-4.5">
            {view.filter.available && <GalleryFilter filter={view.filter} shown={view.shown} />}
            {view.total === 0 ? (
              <>
                <EmptyState
                  action={
                    <Button id={newButtonId} variant="primary" onClick={() => setCreating(true)}>
                      Criar meu primeiro personagem
                    </Button>
                  }
                >
                  Você ainda não tem personagens.
                </EmptyState>
                {/* O APK guarda à parte do navegador (docs/app-android.md): quem já jogava pelo site
                    abre o app vazio. As fichas chegam pela conta. */}
                {native && <Note>Já criou fichas pelo navegador do celular? Entre lá com esta mesma conta: elas aparecem aqui.</Note>}
              </>
            ) : view.shown === 0 ? (
              <EmptyState>Nenhuma ficha com “{view.filter.query.trim()}” no nome.</EmptyState>
            ) : (
              <GalleryList sections={view.sections} showSystemHeaders={view.showSystemHeaders} actionsFor={actionsFor} />
            )}
          </div>
        </div>
      </Page>

      <FilePicker ref={picker} accept="application/json,.json" onFile={file => void view.importFile(file)} />

      {creating && (
        <NewCharacterSheet
          onClose={() => setCreating(false)}
          onCreate={systemId => {
            setCreating(false)
            view.actions.create(systemId)
          }}
        />
      )}
      {deleting && (
        <Dialog
          title={deleting.entry.name === UNNAMED ? 'Excluir a ficha sem nome?' : `Excluir ${deleting.entry.name}?`}
          text={
            deleting.system.play
              ? 'A ficha e o que foi jogado nela somem deste aparelho e da sua conta.'
              : 'A ficha some deste aparelho e da sua conta.'
          }
          confirmLabel="Excluir personagem"
          cancelLabel="Manter"
          onConfirm={() => confirmDelete(deleting)}
          onCancel={() => setDeleting(null)}
          onFocusAway={() => focusCardOrNew(neighborAfterDelete.current)}
        />
      )}
      {reauth && user && (
        <ReauthSheet
          email={user.email}
          onClose={() => setReauth(false)}
          onDone={() => setReauth(false)}
          // O aviso da sessão expirada, de onde a folha saiu, some com a sessão de volta.
          onFocusAway={() => focusCardOrNew(null)}
        />
      )}
    </AppShell>
  )
}
