import { useState } from 'react'
import { Avatar } from '../../core/ui/content/Avatar'
import { Dialog } from '../../core/ui/layers/Dialog'
import { Menu, type MenuItem } from '../../core/ui/layers/Menu'
import { requestSync } from '../sync/start'
import { useSyncStore } from '../sync/syncStore'
import { describeSync } from '../sync/syncText'
import { session as appSession } from './account'
import { useAuthStore } from './authStore'
import type { Session } from './session'

/** O que não subiu, dito ao sair: o que fica no aparelho e quando sobe. */
function describeUnsent(unsent: number): string {
  return unsent === 1
    ? '1 alteração ainda não foi enviada. Ela fica guardada neste aparelho e sobe quando você entrar de novo com esta conta.'
    : `${unsent} alterações ainda não foram enviadas. Elas ficam guardadas neste aparelho e sobem quando você entrar de novo com esta conta.`
}

/**
 * O menu da conta, no avatar da barra de Personagens (docs/ux/arquitetura.md): no topo, o e-mail e a
 * sincronização em palavras; nos itens, "Sincronizar agora" (ou "Entrar de novo", com a sessão
 * expirada), "Importar ficha", "Exportar todas" e "Sair", por último.
 *
 * A sincronização não é região viva: ela muda a cada ciclo, e anunciar isso seria ruído. O que pede
 * ação (a sessão que expirou, a cópia de conflito) é aviso da galeria, esse sim anunciado.
 *
 * Sair sempre pergunta antes (docs/ux/fluxos.md, F7): as fichas saem do aparelho. Com alteração que
 * não subiu, a pergunta vira outra, que explica o que fica guardado e oferece esperar a sincronização.
 */
export function AccountMenu({ onImport, onExportAll, onReauth, session = appSession, onSync = requestSync }: {
  /** Abre o seletor de arquivo da galeria. */
  onImport: () => void
  /** A cópia de todas as fichas; sem ficha, não há o que exportar, e o item some. */
  onExportAll?: () => void
  /** Abre a folha de entrar de novo. */
  onReauth: () => void
  /** Os fluxos de conta; os testes passam os deles. */
  session?: Pick<Session, 'signOut'>
  onSync?: () => void
}) {
  const user = useAuthStore(state => state.user)
  const sessionState = useAuthStore(state => state.session)
  const status = useSyncStore(state => state.status)
  const [leaving, setLeaving] = useState(false)
  /** A pergunta aberta: a de sair, ou a das alterações que não subiram, com quantas são. */
  const [asking, setAsking] = useState<'confirm' | { unsent: number } | null>(null)

  if (!user) return null

  async function leave(keepUnsent: boolean) {
    // O segundo toque no "Sair" enquanto sai não sai de novo (o diálogo já o apaga, `busy`).
    if (leaving) return
    setLeaving(true)
    const result = await session.signOut({ keepUnsent })
    setLeaving(false)
    // Saindo de verdade, a página recarrega; só volta aqui quando há o que confirmar.
    setAsking(result.ok ? null : { unsent: result.unsent })
  }

  function waitForSync() {
    setAsking(null)
    onSync()
  }

  const items: MenuItem[] = [
    sessionState === 'expired' ? { label: 'Entrar de novo', onSelect: onReauth } : { label: 'Sincronizar agora', onSelect: onSync },
    { label: 'Importar ficha', onSelect: onImport },
    ...(onExportAll ? [{ label: 'Exportar todas', onSelect: onExportAll }] : []),
    { label: 'Sair', onSelect: () => setAsking('confirm'), danger: true },
  ]

  return (
    <>
      <Menu
        label={`Conta: ${user.email}`}
        icon={<Avatar>{user.email.charAt(0).toUpperCase()}</Avatar>}
        header={
          <>
            {/* O espaço não aparece (começa a linha) e separa as duas partes na descrição do menu. */}
            <span className="block font-medium text-ink wrap-anywhere">{user.email}</span>{' '}
            {describeSync(status, sessionState)}
          </>
        }
        items={items}
      />
      {/* A troca de uma pergunta pela outra monta um diálogo novo (a `key`): o foco entra nele. Enquanto
          sai, a pergunta fica, apagada (`busy`): a saída já começou e não volta atrás. */}
      {asking === 'confirm' && (
        <Dialog
          key="confirm"
          title="Sair da conta?"
          text="As fichas saem deste aparelho e continuam na sua conta: elas voltam quando você entrar de novo."
          confirmLabel={leaving ? 'Saindo…' : 'Sair'}
          cancelLabel="Ficar conectado"
          busy={leaving}
          onConfirm={() => void leave(false)}
          onCancel={() => setAsking(null)}
        />
      )}
      {asking !== null && asking !== 'confirm' && (
        <Dialog
          key="unsent"
          title="Sair sem enviar as alterações?"
          text={describeUnsent(asking.unsent)}
          confirmLabel={leaving ? 'Saindo…' : 'Sair mesmo assim'}
          cancelLabel="Esperar a sincronização"
          busy={leaving}
          onConfirm={() => void leave(true)}
          onCancel={waitForSync}
        />
      )}
    </>
  )
}
