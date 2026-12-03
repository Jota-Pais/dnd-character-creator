import { useState } from 'react'
import { APP_NAME } from '../../core/brand'
import { useBackHandler } from '../../core/navigation/back'
import { loadSyncMeta } from '../../core/sync/syncStorage'
import { Note } from '../../core/ui/content/Note'
import { SegmentedControl } from '../../core/ui/fields/SegmentedControl'
import { TopBar } from '../../core/ui/navigation/TopBar'
import { AppShell } from '../../core/ui/shell/AppShell'
import { Page } from '../../core/ui/shell/Page'
import { countLocalSheets } from '../sync/syncLocal'
import { session as appSession } from './account'
import { AuthForm } from './AuthForm'
import type { Session } from './session'
import { useAuthForm, type AuthMode } from './useAuthForm'

const MODES = [
  { value: 'signIn', label: 'Entrar' },
  { value: 'signUp', label: 'Criar conta' },
] as const satisfies readonly { value: AuthMode; label: string }[]

/**
 * A tela de entrar e de criar conta: o portão do app (sem conta ninguém usa, decisão do dono de
 * 2026-11-21), com o "Entrar | Criar conta" numa escolha de dois lados (docs/ux/arquitetura.md). E-mail
 * e senha, sem confirmação de e-mail e sem "esqueci a senha": quem esquece pede a quem cuida do app,
 * que define uma nova por comando. A folha de entrar de novo, quando a sessão expira, é a
 * `ReauthSheet`, com o mesmo formulário.
 */
export function AuthScreen({ onDone, session = appSession }: {
  onDone?: () => void
  /** Os fluxos de conta; os testes passam os deles. */
  session?: Pick<Session, 'signIn' | 'signUp' | 'discardAndSignIn'>
}) {
  const form = useAuthForm({ session, onDone })
  // As fichas que o aparelho já tinha antes de qualquer conta: passam a ser de quem entrar.
  const [orphanSheets] = useState(() => (loadSyncMeta().owner === null ? countLocalSheets() : 0))

  // O voltar do Android: de "Criar conta" volta a "Entrar". A tela de entrar em si é raiz, como a
  // galeria: sem nada registrado, o APK minimiza.
  useBackHandler(form.mode === 'signUp' ? () => form.switchMode('signIn') : null, 'screen')

  return (
    <AppShell header={<TopBar title={APP_NAME} />}>
      <Page>
        <div className="mx-auto grid w-full max-w-sm gap-4">
          {/* Com o e-mail travado pelo "Entrar como", só cabe entrar naquela conta: criar conta com
              o e-mail dela não faz sentido. */}
          {!form.lockedEmail && (
            <SegmentedControl label="Entrar ou criar conta" options={MODES} value={form.mode} onValueChange={form.switchMode} />
          )}
          <p className="text-ink-muted">
            {form.mode === 'signUp'
              ? 'Com a conta, suas fichas aparecem em qualquer aparelho em que você entrar.'
              : 'Entre para ver suas fichas em qualquer aparelho.'}
          </p>
          {orphanSheets > 0 && (
            <Note>
              {orphanSheets === 1
                ? 'A ficha que já está neste aparelho continua guardada e vai para a conta em que você entrar.'
                : `As ${orphanSheets} fichas que já estão neste aparelho continuam guardadas e vão para a conta em que você entrar.`}
            </Note>
          )}
          <AuthForm form={form} />
        </div>
      </Page>
    </AppShell>
  )
}
