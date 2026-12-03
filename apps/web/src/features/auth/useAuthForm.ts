import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { PASSWORD_MIN_LENGTH } from '@rpg/contracts/constants'
import type { OtherAccount, Session, SignResult } from './session'

export type AuthMode = 'signIn' | 'signUp'
export type AuthErrors = { email?: string; password?: string; form?: string }

/** Depois disto sem resposta, a tela diz que o servidor está acordando (o plano gratuito dorme). */
const SLOW_AFTER_MS = 5_000

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** O que falta ou está errado, antes de ir ao servidor; `null` quando dá para enviar. */
export function validateCredentials(mode: AuthMode, email: string, password: string): AuthErrors | null {
  const found: AuthErrors = {}
  const address = email.trim()
  if (!address) found.email = 'Informe o e-mail.'
  else if (!EMAIL_PATTERN.test(address)) found.email = 'E-mail inválido.'
  if (!password) found.password = 'Informe a senha.'
  else if (mode === 'signUp' && password.length < PASSWORD_MIN_LENGTH) found.password = `A senha precisa de pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`
  return found.email || found.password ? found : null
}

/** O foco num campo do formulário, já na tela (depois do `flushSync` de quem chama). */
const focusField = (id: string) => document.getElementById(id)?.focus()

/** O e-mail como a conta o guarda: sem espaço em volta e em minúsculas. A senha vai como foi digitada. */
const credentials = (email: string, password: string) => ({ email: email.trim().toLowerCase(), password })

export interface AuthFormOptions {
  /** Os fluxos de conta; os testes passam os deles. */
  session: Pick<Session, 'signIn' | 'signUp' | 'discardAndSignIn'>
  onDone?: () => void
  /**
   * Entrar de novo na conta deste e-mail (a sessão expirou): ele vem travado e não destrava, porque
   * as fichas do aparelho são daquela conta.
   */
  fixedEmail?: string
}

/**
 * O formulário de entrar e de criar conta, sem a tela: os campos, a conferência antes do servidor, o
 * envio e as respostas. É o mesmo no portão do app (`AuthScreen`) e na folha de entrar de novo
 * (`ReauthSheet`), que o mostram com o `AuthForm`.
 *
 * O erro de um campo leva o foco a ele (docs/ux/fluxos.md, F1); a recusa do formulário inteiro (a
 * senha errada, sem conexão) fica na região do formulário, com o foco no botão. A mesma mensagem
 * numa tentativa nova entra num parágrafo novo, para ser anunciada de novo (`attempt`).
 */
export function useAuthForm({ session, onDone, fixedEmail }: AuthFormOptions) {
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState(fixedEmail ?? '')
  const [lockedEmail, setLockedEmail] = useState(fixedEmail !== undefined)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [sending, setSending] = useState(false)
  const [slow, setSlow] = useState(false)
  const [errors, setErrors] = useState<AuthErrors>({})
  const [attempt, setAttempt] = useState(0)
  const [other, setOther] = useState<OtherAccount | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const slowTimer = useRef<number | null>(null)
  const emailId = useId()
  const passwordId = useId()

  useEffect(() => () => {
    if (slowTimer.current !== null) window.clearTimeout(slowTimer.current)
  }, [])

  function switchMode(next: AuthMode) {
    setMode(next)
    setErrors({})
    setOther(null)
    setConfirmDiscard(false)
  }

  /** Mostra os erros já na tela e leva o foco ao primeiro campo errado, que diz o que corrigir. */
  function fail(found: AuthErrors) {
    flushSync(() => {
      setErrors(found)
      setAttempt(n => n + 1)
    })
    if (found.email) focusField(emailId)
    else if (found.password) focusField(passwordId)
  }

  function show(result: SignResult) {
    if (result.ok) {
      onDone?.()
      return
    }
    if (result.kind === 'otherAccount') {
      setOther(result.other)
      setErrors({})
      setAttempt(n => n + 1)
    } else if (result.kind === 'fields') {
      const { email: emailError, password: passwordError, ...rest } = result.fields
      const leftover = Object.values(rest)[0]
      fail({ email: emailError, password: passwordError, form: emailError || passwordError ? undefined : leftover ?? result.message })
    } else {
      fail({ form: result.message })
    }
  }

  async function run(action: () => Promise<SignResult>) {
    // O botão apagado é `aria-disabled`: quem segura o segundo envio (o Enter num campo) é esta
    // conferência.
    if (sending) return
    setSending(true)
    setSlow(false)
    slowTimer.current = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    try {
      show(await action())
    } finally {
      if (slowTimer.current !== null) window.clearTimeout(slowTimer.current)
      slowTimer.current = null
      setSending(false)
      setSlow(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    const invalid = validateCredentials(mode, email, password)
    if (invalid) {
      fail(invalid)
      return
    }
    setErrors({})
    setOther(null)
    const data = credentials(email, password)
    void run(() => (mode === 'signUp' ? session.signUp(data) : session.signIn(data)))
  }

  /**
   * Entrar com a conta dona das alterações: o e-mail dela, travado, e a senha a digitar. O botão
   * tocado some com o painel, e o foco vai à senha, o que falta para entrar.
   */
  function enterAsOwner() {
    if (!other) return
    const owner = other.owner.email
    flushSync(() => {
      setEmail(owner)
      setLockedEmail(true)
      setPassword('')
      switchMode('signIn')
    })
    focusField(passwordId)
  }

  /** Destrava o e-mail que o "Entrar como" travou; o link some, e o foco vai ao campo, para digitar. */
  function unlockEmail() {
    flushSync(() => {
      setLockedEmail(false)
      setEmail('')
    })
    focusField(emailId)
  }

  /** Entra apagando as alterações da outra conta, depois da confirmação. */
  function discard() {
    setConfirmDiscard(false)
    void run(() => session.discardAndSignIn(credentials(email, password)))
  }

  return {
    mode,
    switchMode,
    email,
    setEmail,
    lockedEmail,
    /** O e-mail travado pelo "Entrar como" destrava; o da folha de entrar de novo, não. */
    canUnlockEmail: lockedEmail && fixedEmail === undefined,
    unlockEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    sending,
    slow,
    errors,
    attempt,
    other,
    enterAsOwner,
    confirmDiscard,
    setConfirmDiscard,
    discard,
    submit,
    emailId,
    passwordId,
  }
}

export type AuthFormView = ReturnType<typeof useAuthForm>
