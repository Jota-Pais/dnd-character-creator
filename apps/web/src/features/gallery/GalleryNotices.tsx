import { useState, type ReactNode } from 'react'
import { useNativeVersionStore } from '../../core/native/appVersion'
import { isNativeApp } from '../../core/native/nativeApp'
import { sheetsPlace, shouldShowInstallHint } from '../../core/pwa/platform'
import { applyUpdate, useAppUpdateStore } from '../../core/pwa/serviceWorker'
import { useDeviceStore } from '../../core/stores/deviceStore'
import { Button } from '../../core/ui/actions/Button'
import { Card } from '../../core/ui/content/Card'
import { LiveRegion } from '../../core/ui/layers/LiveRegion'
import { useAuthStore } from '../auth/authStore'
import { useSyncStore } from '../sync/syncStore'
import { isSynced } from '../sync/syncText'
import { BACKUP_SNOOZE_MS, shouldRemindBackup } from './backupReminder'

/**
 * Os avisos da lista de personagens (docs/ux/arquitetura.md): uma pilha compacta no topo, um por
 * linha, só os que pedem ação. Do app instalável (docs/app-instalavel.md): a versão nova pronta, o APK
 * velho demais (só no APK do Android; docs/app-android.md), a dica de instalar no iPhone e o lembrete
 * de cópia de segurança. Da conta e da sincronização (docs/servidor-e-sincronizacao.md): a sessão que
 * expirou, a cópia que um conflito criou e a ficha que não pôde subir. Moram só aqui, onde não há
 * jogo aberto.
 *
 * A dica e o lembrete não aparecem juntos: a dica vem primeiro, e o lembrete espera ela ser
 * dispensada. Com a sincronização em dia, o lembrete não aparece: as fichas já estão guardadas fora
 * do aparelho.
 *
 * A pilha é uma região viva montada vazia: a versão nova termina de baixar, a sessão expira no
 * servidor e os avisos da sincronização chegam ao fim de um ciclo, todos com a lista já aberta. Vazia,
 * ela não ocupa espaço; com aviso, o espaço até a lista é o dela.
 */
export function GalleryNotices({ latestChangeAt, onExportAll, onReauth }: {
  /** A última mudança nas fichas e nos estados de jogo deste aparelho; null sem ficha. */
  latestChangeAt: number | null
  onExportAll: () => void
  /** Abre a folha de entrar de novo. */
  onReauth: () => void
}) {
  const updateReady = useAppUpdateStore(s => s.updateReady)
  const nativeOutdated = useNativeVersionStore(s => s.outdated)
  const device = useDeviceStore()
  const sessionState = useAuthStore(s => s.session)
  const sync = useSyncStore(s => s.status)
  const conflictCopies = device.unseenConflictCopies
  // A hora de quando a lista abriu: o lembrete não aparece nem some com o relógio andando.
  const [now] = useState(() => Date.now())

  const native = isNativeApp()
  const installHint = shouldShowInstallHint(window, device.installHintDismissedAt)
  const backupReminder =
    !installHint &&
    !isSynced(sync, sessionState) &&
    shouldRemindBackup({ latestChangeAt, lastBackupAt: device.lastBackupAt, snoozedUntil: device.backupSnoozedUntil, now })

  return (
    <LiveRegion as="div" className="grid gap-2 [&:not(:empty)]:mb-4.5">
      {updateReady && (
        <Notice
          actions={
            <Button onClick={() => { if (!applyUpdate()) useAppUpdateStore.setState({ updateReady: false }) }}>Atualizar agora</Button>
          }
        >
          {/* No APK, abrir pelo ícone só traz de volta a tela que o Android guardou: não há "próxima
              abertura" a prometer. A versão esperando entra pelo toque, ou sozinha na volta do segundo
              plano à lista parada (applyUpdateOnReturn), que o aviso não promete: depende de onde a
              pessoa estiver ao voltar. E "versão nova do app" lá é o APK novo, o aviso de baixo. */}
          {native
            ? 'Atualização pronta: toque em Atualizar agora para usá-la.'
            : 'Versão nova do app pronta: ela entra na próxima vez que você abrir o app.'}
        </Notice>
      )}
      {/* O APK só muda com a parte nativa, e quem o distribui é o grupo: o app não baixa nada. */}
      {nativeOutdated && <Notice>Tem uma versão nova do app: peça o APK no grupo.</Notice>}
      {sessionState === 'expired' && (
        <Notice actions={<Button onClick={onReauth}>Entrar de novo</Button>}>
          Sua sessão expirou. As fichas continuam neste aparelho; entre de novo para voltar a sincronizar.
        </Notice>
      )}
      {conflictCopies > 0 && (
        <Notice actions={<Button variant="ghost" onClick={() => device.update({ unseenConflictCopies: 0 })}>Entendi</Button>}>
          {conflictCopies === 1 ? 'Uma ficha mudou' : 'Algumas fichas mudaram'} em dois aparelhos ao mesmo tempo. A versão que não ficou
          virou uma cópia, com “conflito” no nome: confira as duas e apague a que não quiser.
        </Notice>
      )}
      {sync.outdated > 0 && (
        <Notice>
          {sync.outdated === 1 ? 'Uma ficha foi alterada' : 'Algumas fichas foram alteradas'} numa versão mais nova do app. Atualize o app neste
          aparelho para {sync.outdated === 1 ? 'vê-la' : 'vê-las'} e voltar a sincronizá-{sync.outdated === 1 ? 'la' : 'las'}.
        </Notice>
      )}
      {sync.refused > 0 && (
        <Notice actions={<Button onClick={onExportAll}>Exportar todas</Button>}>
          {sync.refused === 1 ? 'Uma ficha não pôde ser enviada ao servidor' : 'Algumas fichas não puderam ser enviadas ao servidor'}:{' '}
          {sync.refused === 1 ? 'ela continua' : 'elas continuam'} só neste aparelho. Guarde uma cópia em arquivo.
        </Notice>
      )}
      {installHint && (
        <Notice actions={<Button variant="ghost" onClick={() => device.update({ installHintDismissedAt: Date.now() })}>Entendi</Button>}>
          <strong className="font-semibold text-ink">Instale no iPhone:</strong> toque em Compartilhar e em “Adicionar à Tela de Início”.
          Instalado, o app abre sem internet e guarda as fichas com mais segurança.
          {/* No iPhone, o app da tela de início guarda à parte do navegador e começa vazio: as fichas
              chegam pela conta, não pelo aparelho. */}
          {' No app instalado, entre com esta mesma conta: as fichas aparecem lá.'}
        </Notice>
      )}
      {backupReminder && (
        <Notice
          actions={
            <>
              <Button onClick={onExportAll}>Exportar todas</Button>
              <Button variant="ghost" onClick={() => device.update({ backupSnoozedUntil: Date.now() + BACKUP_SNOOZE_MS })}>
                Agora não
              </Button>
            </>
          }
        >
          {device.lastBackupAt === null
            ? `As fichas ficam só ${sheetsPlace(window, native)}. Guarde uma cópia em arquivo.`
            : `Sua última cópia das fichas é de ${new Date(device.lastBackupAt).toLocaleDateString('pt-BR')}. Guarde uma nova.`}
        </Notice>
      )}
    </LiveRegion>
  )
}

/** Um aviso: o texto pequeno e, na mesma linha quando cabe, as ações. */
function Notice({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <Card list className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <p className="min-w-0 flex-1 basis-60 py-1 text-small text-ink-muted">{children}</p>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </Card>
  )
}
