import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { ComponentProps } from 'react'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import App from '../../../app/App'
import { handleBack, hasOpenLayer } from '../../../core/navigation/back'
import { useAppStore } from '../../../core/stores/appStore'
import { useDeviceStore } from '../../../core/stores/deviceStore'
import type { SyncStatus } from '../../../core/sync/engine'
import { DEFAULT_DEVICE_STATE, loadDeviceState } from '../../../core/utils/deviceStorage'
import { AccountMenu } from '../../auth/AccountMenu'
import { useAuthStore } from '../../auth/authStore'
import type { SignOutResult } from '../../auth/session'
import { IDLE_STATUS, useSyncStore } from '../../sync/syncStore'
import { describeSync, isSynced } from '../../sync/syncText'
import { useCharacterStore } from '../../../systems/dnd5e/stores/characterStore'
import { useOrdemStore } from '../../../systems/ordem/stores/characterStore'
import { TEST_USER } from '../../../test/setup'

/**
 * A conta em Personagens: o menu do avatar (quem está conectado, a sincronização, o "Sair") e os
 * avisos que pedem ação do jogador.
 */
const status = (over: Partial<SyncStatus> = {}): SyncStatus => ({ ...IDLE_STATUS, ...over })
const BACKUP_REMINDER = /Guarde uma cópia em arquivo/

type User = ReturnType<typeof userEvent.setup>

/** Abre o menu da conta, pelo avatar da barra de Personagens. */
async function openAccountMenu(user: User) {
  await user.click(screen.getByRole('button', { name: `Conta: ${TEST_USER.email}` }))
  return screen.getByRole('menu')
}

/** O menu da conta sozinho, com os fluxos de conta de mentira. */
function renderMenu(props: Partial<ComponentProps<typeof AccountMenu>> = {}) {
  return render(<AccountMenu onImport={() => {}} onReauth={() => {}} session={{ signOut: vi.fn() }} onSync={() => {}} {...props} />)
}

function withSheet() {
  useCharacterStore.getState().restoreCharacters([{ draft: structuredClone(COMPLETE_DRAFT), playState: null }])
}

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
  useOrdemStore.setState({ library: [] })
  useAppStore.getState().setActiveSystem(null)
  useDeviceStore.setState(DEFAULT_DEVICE_STATE)
  useSyncStore.setState({ status: IDLE_STATUS })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('a sincronização em uma frase', () => {
  it('diz se o que o jogador fez já está no servidor ou ainda mora só no aparelho', () => {
    expect(describeSync(status(), 'valid')).toBe('Conectado')
    expect(describeSync(status({ lastSyncedAt: 1 }), 'valid')).toBe('Em dia')
    expect(describeSync(status({ phase: 'syncing', pending: 2 }), 'valid')).toBe('Sincronizando…')
    expect(describeSync(status({ pending: 1 }), 'valid')).toBe('1 alteração a enviar')
    expect(describeSync(status({ pending: 3 }), 'valid')).toBe('3 alterações a enviar')
  })

  it('sem conseguir falar com o servidor, diz que as fichas estão no aparelho', () => {
    expect(describeSync(status({ phase: 'offline' }), 'valid')).toBe('Sem conexão: as fichas estão neste aparelho')
    expect(describeSync(status({ phase: 'offline', pending: 1 }), 'valid')).toBe('Sem conexão: 1 alteração guardada neste aparelho')
    expect(describeSync(status({ phase: 'offline', pending: 4 }), 'valid')).toBe('Sem conexão: 4 alterações guardadas neste aparelho')
    // O app abriu sem rede: o servidor ainda não confirmou a sessão desta abertura.
    expect(describeSync(status(), 'unknown')).toBe('Sem conexão: as fichas estão neste aparelho')
  })

  it('a sessão expirada vem antes de tudo, com o que ficou guardado', () => {
    expect(describeSync(status({ phase: 'offline' }), 'expired')).toBe('Sessão expirada')
    expect(describeSync(status({ phase: 'expired', pending: 2 }), 'valid')).toBe('Sessão expirada: 2 alterações guardadas neste aparelho')
    expect(describeSync(status({ phase: 'mismatch' }), 'valid')).toBe('Sincronização parada')
  })

  it('"em dia" é só com a sessão confirmada, um ciclo terminado e nada por enviar, recusado ou desconhecido', () => {
    expect(isSynced(status({ lastSyncedAt: 1 }), 'valid')).toBe(true)
    expect(isSynced(status(), 'valid')).toBe(false)
    expect(isSynced(status({ lastSyncedAt: 1 }), 'unknown')).toBe(false)
    expect(isSynced(status({ lastSyncedAt: 1, pending: 1 }), 'valid')).toBe(false)
    expect(isSynced(status({ lastSyncedAt: 1, refused: 1 }), 'valid')).toBe(false)
    expect(isSynced(status({ lastSyncedAt: 1, outdated: 1 }), 'valid')).toBe(false)
    expect(isSynced(status({ lastSyncedAt: 1, phase: 'offline' }), 'valid')).toBe(false)
  })
})

describe('o menu da conta', () => {
  it('fica no avatar de Personagens; aberto, diz quem está conectado e a sincronização, sem falar a cada ciclo', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByRole('button', { name: `Conta: ${TEST_USER.email}` })).toHaveTextContent('T')
    const menu = await openAccountMenu(user)
    expect(menu).toHaveAccessibleDescription(`${TEST_USER.email} Conectado`)
    expect(screen.getByText(TEST_USER.email).closest('[aria-live]')).toBeNull()

    act(() => { useSyncStore.setState({ status: status({ phase: 'offline', pending: 2 }) }) })
    expect(menu).toHaveAccessibleDescription(`${TEST_USER.email} Sem conexão: 2 alterações guardadas neste aparelho`)
    // Personagens continua com uma região de status só (a do resultado de importar, duplicar e excluir).
    expect(screen.getAllByRole('status')).toHaveLength(1)
  })

  it('os itens: sincronizar, importar e, por último, sair', async () => {
    const user = userEvent.setup()
    render(<App />)
    const menu = await openAccountMenu(user)
    expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Sincronizar agora', 'Importar ficha', 'Sair'])
  })

  it('o "Sincronizar agora" pede a sincronização agora', async () => {
    const user = userEvent.setup()
    const onSync = vi.fn()
    renderMenu({ onSync })
    await openAccountMenu(user)
    await user.click(screen.getByRole('menuitem', { name: 'Sincronizar agora' }))
    expect(onSync).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('sem ninguém conectado, não aparece', () => {
    useAuthStore.setState({ user: null, session: 'unknown' })
    const { container } = renderMenu()
    expect(container).toBeEmptyDOMElement()
  })
})

describe('sair', () => {
  const signOutWith = (...results: SignOutResult[]) => ({
    signOut: vi.fn<(options?: { keepUnsent?: boolean }) => Promise<SignOutResult>>(async () => results.shift() ?? { ok: true }),
  })

  async function askToLeave(user: User) {
    await openAccountMenu(user)
    await user.click(screen.getByRole('menuitem', { name: 'Sair' }))
  }

  it('pergunta antes, mesmo com tudo enviado (as fichas saem do aparelho), com o foco no "Ficar conectado"', async () => {
    const user = userEvent.setup()
    const session = signOutWith({ ok: true })
    renderMenu({ session })
    await askToLeave(user)
    const dialog = screen.getByRole('alertdialog', { name: 'Sair da conta?' })
    expect(dialog).toHaveAccessibleDescription('As fichas saem deste aparelho e continuam na sua conta: elas voltam quando você entrar de novo.')
    expect(within(dialog).getByRole('button', { name: 'Ficar conectado' })).toHaveFocus()
    expect(session.signOut).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Sair' }))
    expect(session.signOut).toHaveBeenCalledWith({ keepUnsent: false })
  })

  it('com alteração que não subiu, a pergunta vira outra, que diz o que fica guardado', async () => {
    const user = userEvent.setup()
    const session = signOutWith({ ok: false, unsent: 2 }, { ok: true })
    renderMenu({ session })
    await askToLeave(user)
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Sair sem enviar as alterações?' })
    expect(dialog).toHaveAccessibleDescription('2 alterações ainda não foram enviadas. Elas ficam guardadas neste aparelho e sobem quando você entrar de novo com esta conta.')
    expect(within(dialog).getByRole('button', { name: 'Esperar a sincronização' })).toHaveFocus()
    expect(hasOpenLayer()).toBe(true)

    await user.click(within(dialog).getByRole('button', { name: 'Sair mesmo assim' }))
    expect(session.signOut).toHaveBeenLastCalledWith({ keepUnsent: true })
  })

  it('uma alteração só: o texto no singular', async () => {
    const user = userEvent.setup()
    renderMenu({ session: signOutWith({ ok: false, unsent: 1 }) })
    await askToLeave(user)
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('1 alteração ainda não foi enviada. Ela fica guardada neste aparelho e sobe quando você entrar de novo com esta conta.')
  })

  it('o "Esperar a sincronização" fecha e sincroniza; o "Ficar conectado" e o voltar do Android fecham sem sair', async () => {
    const user = userEvent.setup()
    const onSync = vi.fn()
    const session = signOutWith({ ok: false, unsent: 2 })
    renderMenu({ session, onSync })
    await askToLeave(user)
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    await user.click(screen.getByRole('button', { name: 'Esperar a sincronização' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(onSync).toHaveBeenCalledTimes(1)
    expect(hasOpenLayer()).toBe(false)
    // O foco volta ao avatar, de onde a pergunta saiu.
    expect(screen.getByRole('button', { name: `Conta: ${TEST_USER.email}` })).toHaveFocus()

    await askToLeave(user)
    await user.click(screen.getByRole('button', { name: 'Ficar conectado' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()

    await askToLeave(user)
    act(() => { handleBack() })
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(session.signOut).toHaveBeenCalledTimes(1)
  })

  it('enquanto sai, a pergunta fica, apagada, e o segundo toque não sai de novo', async () => {
    const user = userEvent.setup()
    let finish: (result: SignOutResult) => void = () => {}
    const session = { signOut: vi.fn(() => new Promise<SignOutResult>(resolve => { finish = resolve })) }
    renderMenu({ session })
    await askToLeave(user)
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    const leaving = screen.getByRole('button', { name: 'Saindo…' })
    expect(leaving).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Ficar conectado' })).toHaveAttribute('aria-disabled', 'true')
    await user.click(leaving)
    act(() => { handleBack() })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(session.signOut).toHaveBeenCalledTimes(1)
    await act(async () => { finish({ ok: true }) })
  })
})

describe('os avisos da conta na galeria', () => {
  it('a sessão expirada pede para entrar de novo, no aviso e no menu da conta, e a folha vem com o e-mail travado', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByText(/Sua sessão expirou/)).toBeNull()

    act(() => { useAuthStore.setState({ session: 'expired' }) })
    const notice = screen.getByText(/Sua sessão expirou\. As fichas continuam neste aparelho; entre de novo para voltar a sincronizar\./)
    expect(notice.closest('[aria-live="polite"]')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Entrar de novo' }))
    const sheet = screen.getByRole('dialog', { name: 'Entrar de novo' })
    expect(within(sheet).getByLabelText('E-mail')).toHaveValue(TEST_USER.email)
    expect(within(sheet).getByLabelText('E-mail')).toHaveAttribute('readonly')
    await user.click(within(sheet).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    // No menu da conta, o "Entrar de novo" toma o lugar do "Sincronizar agora".
    const menu = await openAccountMenu(user)
    expect(menu).toHaveAccessibleDescription(`${TEST_USER.email} Sessão expirada`)
    expect(within(menu).queryByRole('menuitem', { name: 'Sincronizar agora' })).toBeNull()
    await user.click(within(menu).getByRole('menuitem', { name: 'Entrar de novo' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Entrar de novo' })).getByRole('button', { name: 'Fechar' }))

    // Personagens continua ali: a sessão expirada não tira ninguém das fichas.
    expect(screen.getByRole('heading', { level: 1, name: 'Personagens' })).toBeInTheDocument()
  })

  it('a cópia de conflito é avisada (também depois de recarregar a página), e o "Entendi" a dá por vista', async () => {
    const user = userEvent.setup()
    render(<App />)
    act(() => { useDeviceStore.getState().update({ unseenConflictCopies: 1 }) })
    expect(screen.getByText(/Uma ficha mudou em dois aparelhos ao mesmo tempo\. A versão que não ficou virou uma cópia, com “conflito” no nome/)).toBeInTheDocument()

    // O botão do próprio aviso: a região viva é a dos avisos da galeria, que já existia.
    const notice = screen.getByText(/Uma ficha mudou em dois aparelhos/)
    expect(notice.closest('[aria-live="polite"]')).not.toBeNull()
    await user.click(within(notice.parentElement!).getByRole('button', { name: 'Entendi' }))
    expect(screen.queryByText(/em dois aparelhos/)).toBeNull()
    expect(loadDeviceState().unseenConflictCopies).toBe(0)

    act(() => { useDeviceStore.getState().update({ unseenConflictCopies: 3 }) })
    expect(screen.getByText(/Algumas fichas mudaram em dois aparelhos/)).toBeInTheDocument()
  })

  it('a ficha que o servidor recusou e a que pede um app mais novo viram aviso', () => {
    render(<App />)
    act(() => { useSyncStore.setState({ status: status({ refused: 1, outdated: 2 }) }) })
    expect(screen.getByText(/Uma ficha não pôde ser enviada ao servidor: ela continua só neste aparelho\. Guarde uma cópia em arquivo\./)).toBeInTheDocument()
    expect(screen.getByText(/Algumas fichas foram alteradas numa versão mais nova do app\. Atualize o app neste aparelho para vê-las e voltar a sincronizá-las\./)).toBeInTheDocument()
  })
})

describe('o lembrete de cópia de segurança, com a conta', () => {
  it('com a sincronização em dia não aparece: as fichas já estão guardadas fora do aparelho', () => {
    withSheet()
    useSyncStore.setState({ status: status({ lastSyncedAt: Date.now() }) })
    render(<App />)
    expect(screen.queryByText(BACKUP_REMINDER)).toBeNull()
  })

  it('volta quando há alteração que não subiu, ou sem conexão', () => {
    withSheet()
    useSyncStore.setState({ status: status({ lastSyncedAt: Date.now(), phase: 'offline', pending: 1 }) })
    render(<App />)
    expect(screen.getByText(BACKUP_REMINDER)).toBeInTheDocument()
  })
})
