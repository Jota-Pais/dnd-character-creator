/**
 * O que o app guarda do aparelho, fora das fichas (docs/app-instalavel.md): a resposta do pedido de
 * armazenamento persistente, os avisos da galeria (a dica de instalar no iPhone, o lembrete de
 * cópia de segurança, as cópias de conflito que a sincronização criou) e a Ajuda do criador. É do
 * aparelho, como as preferências do jogo. Perder isto só faz um aviso voltar ou a Ajuda desligar:
 * tudo cai no padrão, e uma escrita que falha (cota, navegação privada) não vira erro.
 */

export const DEVICE_KEY = 'app-device'

export type PersistAnswer = {
  /** O navegador deu o armazenamento persistente. */
  granted: boolean
  /** O app estava instalado (tela cheia) quando pediu: instalar muda a resposta do Chrome. */
  installed: boolean
}

export type DeviceState = {
  persist: PersistAnswer | null
  /** Quando a dica de instalar no iPhone foi dispensada; null enquanto ela vale. */
  installHintDismissedAt: number | null
  /** Quando a última cópia de todas as fichas foi baixada. */
  lastBackupAt: number | null
  /** O "Agora não" do lembrete de cópia: até quando ele fica quieto. */
  backupSnoozedUntil: number | null
  /**
   * Cópias de conflito que a sincronização criou e a galeria ainda não mostrou (a mesma ficha mudou
   * em dois aparelhos, e a versão que perdeu virou uma ficha à parte). Fica guardado, e não só na
   * memória: o conflito pode ser resolvido com o jogo aberto, ou logo antes de a página recarregar,
   * e o aviso tem de estar lá na próxima vez que a galeria abrir. Zera no "Entendi".
   */
  unseenConflictCopies: number
  /** A Ajuda do criador (DESIGN.md, princípio 2): começa desligada e fica como a pessoa deixou. */
  creatorHelp: boolean
}

export const DEFAULT_DEVICE_STATE: DeviceState = {
  persist: null,
  installHintDismissedAt: null,
  lastBackupAt: null,
  backupSnoozedUntil: null,
  unseenConflictCopies: 0,
  creatorHelp: false,
}

const timeOrNull = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null)

function toDeviceState(raw: unknown): DeviceState {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_DEVICE_STATE }
  const r = raw as Record<string, unknown>
  const persist = r.persist as Record<string, unknown> | null | undefined
  return {
    persist: typeof persist === 'object' && persist !== null && typeof persist.granted === 'boolean'
      ? { granted: persist.granted, installed: persist.installed === true }
      : null,
    installHintDismissedAt: timeOrNull(r.installHintDismissedAt),
    lastBackupAt: timeOrNull(r.lastBackupAt),
    backupSnoozedUntil: timeOrNull(r.backupSnoozedUntil),
    unseenConflictCopies: typeof r.unseenConflictCopies === 'number' && Number.isInteger(r.unseenConflictCopies) && r.unseenConflictCopies > 0 ? r.unseenConflictCopies : 0,
    creatorHelp: r.creatorHelp === true,
  }
}

/** O estado salvo, campo a campo; JSON quebrado, campo estranho ou localStorage fora caem no padrão. */
export function loadDeviceState(): DeviceState {
  try {
    const raw = localStorage.getItem(DEVICE_KEY)
    return raw ? toDeviceState(JSON.parse(raw)) : { ...DEFAULT_DEVICE_STATE }
  } catch {
    return { ...DEFAULT_DEVICE_STATE }
  }
}

/** Grava os campos dados sobre o que está salvo; devolve o estado novo (o gravado, se gravou). */
export function updateDeviceState(patch: Partial<DeviceState>): DeviceState {
  const next = toDeviceState({ ...loadDeviceState(), ...patch })
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(next))
  } catch {
    // Sem onde gravar, o aviso só volta na próxima abertura.
  }
  return next
}
