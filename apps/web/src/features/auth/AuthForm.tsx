import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@rpg/contracts/constants'
import { Button } from '../../core/ui/actions/Button'
import { LinkButton } from '../../core/ui/actions/LinkButton'
import { ToggleButton } from '../../core/ui/actions/ToggleButton'
import { Callout } from '../../core/ui/content/Callout'
import { Note } from '../../core/ui/content/Note'
import { TextField } from '../../core/ui/fields/TextField'
import { Dialog } from '../../core/ui/layers/Dialog'
import { LiveRegion } from '../../core/ui/layers/LiveRegion'
import { exportAllCharacters } from '../gallery/libraryBackup'
import type { AuthFormView } from './useAuthForm'
import { useOnline } from './useOnline'

const changes = (n: number) => (n === 1 ? '1 alteração' : `${n} alterações`)

/**
 * O formulário de entrar (DESIGN.md, Campos), o mesmo no portão e na folha de entrar de novo: o
 * e-mail, a senha com o "Mostrar", um botão só e as respostas do servidor. As regiões vivas existem
 * vazias desde o início, na ordem da tela: a falta de rede, o erro de cada campo, o do formulário e o
 * das alterações de outra conta. O espaço entre os blocos vem de cada um (`mt-4`), não da grade: a
 * região vazia, que fica montada, não abre um vão.
 */
export function AuthForm({ form }: { form: AuthFormView }) {
  const online = useOnline()
  const { mode, errors, attempt, other } = form

  return (
    <div className="grid">
      {/* Sem rede, entrar não funciona: a tela diz antes do toque, e a rede que cai ou volta com a
          tela aberta é anunciada. */}
      <LiveRegion as="div">
        {!online && <Note className="mb-4">Sem internet agora. Entrar precisa de rede; as fichas deste aparelho continuam guardadas.</Note>}
      </LiveRegion>

      <form onSubmit={form.submit} noValidate className="grid">
        <TextField
          id={form.emailId}
          label="E-mail"
          type="email"
          value={form.email}
          onValueChange={form.setEmail}
          readOnly={form.lockedEmail}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="email"
          error={errors.email}
          errorKey={attempt}
        />
        <TextField
          id={form.passwordId}
          className="mt-4"
          label="Senha"
          type={form.showPassword ? 'text' : 'password'}
          value={form.password}
          onValueChange={form.setPassword}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
          hint={mode === 'signUp' ? `Pelo menos ${PASSWORD_MIN_LENGTH} caracteres. Guarde-a: o app não tem “esqueci a senha”.` : undefined}
          error={errors.password}
          errorKey={attempt}
          end={
            <ToggleButton pressed={form.showPassword} onPressedChange={form.setShowPassword}>
              Mostrar
            </ToggleButton>
          }
        />

        {/* A recusa do formulário inteiro e a demora do servidor. A mesma recusa numa tentativa
            nova entra num parágrafo novo, para ser dita de novo. */}
        <LiveRegion as="div" turn={attempt} className="text-small">
          {errors.form && <p className="mt-4 text-danger">{errors.form}</p>}
          {form.sending && form.slow && <p className="mt-4 text-ink-muted">O servidor está acordando: pode levar até um minuto.</p>}
        </LiveRegion>

        <Button type="submit" variant="primary" block disabled={form.sending} className="mt-4">
          {form.sending ? 'Aguarde…' : mode === 'signUp' ? 'Criar conta' : 'Entrar'}
        </Button>
      </form>

      {/* O aparelho guarda alterações de outra conta que ainda não subiram: entrar por cima as
          apagaria, ou as mandaria para a conta errada. Quem decide é a pessoa. */}
      <LiveRegion as="div" turn={attempt}>
        {other && (
          <Callout
            className="mt-4"
            title="Alterações de outra conta."
            text={
              <>
                Este aparelho guarda {changes(other.unsent)} de <strong className="font-semibold">{other.owner.email}</strong> que ainda não foram
                enviadas. Entrar com outra conta as apagaria.
              </>
            }
          >
            <div className="grid gap-2">
              <Button block onClick={form.enterAsOwner}>
                Entrar como {other.owner.email}
              </Button>
              <Button block onClick={() => exportAllCharacters()}>
                Exportar as fichas deste aparelho
              </Button>
              <Button block variant="danger" onClick={() => form.setConfirmDiscard(true)}>
                Descartar e entrar com outra conta
              </Button>
            </div>
          </Callout>
        )}
      </LiveRegion>

      {form.canUnlockEmail && (
        <p className="mt-4 text-small">
          <LinkButton onClick={form.unlockEmail}>Usar outro e-mail</LinkButton>
        </p>
      )}
      {mode === 'signIn' && <p className="mt-4 text-small text-ink-muted">Esqueceu a senha? Peça uma nova a quem cuida do app no seu grupo.</p>}

      {form.confirmDiscard && other && (
        <Dialog
          title="Apagar as alterações não enviadas?"
          text={`${changes(other.unsent)} que não ${other.unsent === 1 ? 'foi enviada se perde' : 'foram enviadas se perdem'}. O que já subiu continua na conta de ${other.owner.email}.`}
          confirmLabel="Apagar e entrar"
          cancelLabel="Manter as alterações"
          onConfirm={form.discard}
          onCancel={() => form.setConfirmDiscard(false)}
        />
      )}
    </div>
  )
}
