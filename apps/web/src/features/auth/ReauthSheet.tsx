import { Sheet } from '../../core/ui/layers/Sheet'
import { session as appSession } from './account'
import { AuthForm } from './AuthForm'
import type { Session } from './session'
import { useAuthForm } from './useAuthForm'

/**
 * A folha de entrar de novo (docs/ux/fluxos.md, F7): a sessão expirou, e o uso continua, com as
 * fichas no aparelho. O e-mail vem travado, porque as fichas do aparelho são daquela conta, e não há
 * criar conta. Fecha no "Fechar", no Esc e no voltar do Android, sem tirar ninguém das fichas.
 */
export function ReauthSheet({ email, onClose, onDone, onFocusAway, session = appSession }: {
  /** O e-mail da conta conectada neste aparelho. */
  email: string
  onClose: () => void
  /** Entrou: a sessão vale de novo. */
  onDone: () => void
  /** Quem abriu a folha sumiu com a entrada (o aviso da sessão expirada): para onde vai o foco. */
  onFocusAway?: () => void
  /** Os fluxos de conta; os testes passam os deles. */
  session?: Pick<Session, 'signIn' | 'signUp' | 'discardAndSignIn'>
}) {
  const form = useAuthForm({ session, onDone, fixedEmail: email })
  return (
    <Sheet title="Entrar de novo" onClose={onClose} onFocusAway={onFocusAway}>
      <div className="grid gap-4">
        <p className="text-ink-muted">Sua sessão expirou. As fichas continuam neste aparelho; entre de novo para voltar a sincronizar.</p>
        <AuthForm form={form} />
      </div>
    </Sheet>
  )
}
