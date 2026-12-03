import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Capacitor } from '@capacitor/core'
import App from '../App'
import {
  applyUpdateOnReturn,
  AUTO_APPLY_MIN_AWAY_MS,
  SKIP_WAITING_MESSAGE,
  useAppUpdateStore,
  type SwContainer,
  type SwRegistration,
} from '../../core/pwa/serviceWorker'
import { takeOwnTrip } from '../../core/native/backgroundTrips'
import { useAppStore } from '../../core/stores/appStore'
import { useCharacterStore } from '../../systems/dnd5e/stores/characterStore'
import { useOrdemStore } from '../../systems/ordem/stores/characterStore'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { TEST_USER } from '../../test/setup'

const HOUR = 60 * 60 * 1000

/**
 * O APK com uma versão esperando (o registro de mentira; core/pwa/__tests__/serviceWorker.test.ts
 * tem o navegador simulado inteiro) e a ida ao segundo plano, com o relógio andando.
 */
function waitingVersion() {
  const postMessage = vi.fn()
  const reg = { waiting: { postMessage } } as unknown as SwRegistration
  const container = new EventTarget()
  useAppUpdateStore.setState({ updateReady: true, reloadPending: false })
  const doc = new EventTarget() as EventTarget & { visibilityState: DocumentVisibilityState }
  doc.visibilityState = 'visible'
  let now = 0
  const reload = vi.fn()
  applyUpdateOnReturn(reg, container as unknown as SwContainer, doc, { now: () => now, reload })
  const turn = (state: DocumentVisibilityState) => {
    doc.visibilityState = state
    doc.dispatchEvent(new Event('visibilitychange'))
  }
  const away = (ms: number) => {
    turn('hidden')
    now += ms
    turn('visible')
  }
  const applied = () => postMessage.mock.calls.some(([message]) => message === SKIP_WAITING_MESSAGE)
  /** O SW novo recebeu a mensagem e assumiu a página. */
  const takeOver = () => container.dispatchEvent(new Event('controllerchange'))
  return { away, applied, reload, takeOver }
}

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
  useOrdemStore.setState({ library: [] })
  useAppStore.getState().setActiveSystem(null)
  takeOwnTrip()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('a versão nova entra sozinha na volta à galeria (APK), só com ela parada', () => {
  it('com a folha "Novo personagem" aberta, não; fechada, sim', () => {
    render(<App />)
    const { away, applied } = waitingVersion()
    fireEvent.click(screen.getByRole('button', { name: 'Criar meu primeiro personagem' }))
    away(HOUR)
    expect(applied()).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    away(AUTO_APPLY_MIN_AWAY_MS)
    expect(applied()).toBe(true)
  })

  it('com o menu da conta ou o "⋯" de uma ficha abertos, não; fechados, sim', () => {
    useCharacterStore.getState().restoreCharacters([{ draft: structuredClone(COMPLETE_DRAFT), playState: null }])
    render(<App />)
    const { away, applied } = waitingVersion()
    const account = screen.getByRole('button', { name: `Conta: ${TEST_USER.email}` })
    fireEvent.click(account)
    away(HOUR)
    expect(applied()).toBe(false)
    fireEvent.click(account)

    const more = screen.getByRole('button', { name: 'Mais ações: Krusk' })
    fireEvent.click(more)
    away(HOUR)
    expect(applied()).toBe(false)
    fireEvent.click(more)

    away(AUTO_APPLY_MIN_AWAY_MS)
    expect(applied()).toBe(true)
  })

  // A volta do seletor traz o arquivo: recarregar ali perderia a importação.
  it('o "Importar ficha" marca a ida do seletor de arquivo: a volta dela não aplica, a seguinte sim', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
    render(<App />)
    const { away, applied } = waitingVersion()
    fireEvent.click(screen.getByRole('button', { name: `Conta: ${TEST_USER.email}` }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Importar ficha' }))
    away(5 * 60 * 1000)
    expect(applied()).toBe(false)

    away(AUTO_APPLY_MIN_AWAY_MS)
    expect(applied()).toBe(true)
  })

  // A recarga só vem quando o SW novo assume, e a galeria responde ao toque nesse meio.
  it('o "Jogar" tocado logo na volta, antes de o SW novo assumir: o jogo fica, sem recarregar', () => {
    useCharacterStore.getState().restoreCharacters([{ draft: structuredClone(COMPLETE_DRAFT), playState: null }])
    render(<App />)
    const { away, applied, reload, takeOver } = waitingVersion()
    away(AUTO_APPLY_MIN_AWAY_MS)
    expect(applied()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar: Krusk' }))
    takeOver()
    expect(reload).not.toHaveBeenCalled()
    expect(useAppStore.getState().activeSystemId).toBe('dnd5e')
    expect(useCharacterStore.getState().view).toBe('play')
  })

  it('com a ficha aberta no criador, nunca', () => {
    useCharacterStore.getState().restoreCharacters([{ draft: structuredClone(COMPLETE_DRAFT), playState: null }])
    render(<App />)
    const { away, applied } = waitingVersion()
    fireEvent.click(screen.getByRole('button', { name: 'Mais ações: Krusk' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Editar ficha' }))
    expect(useAppStore.getState().activeSystemId).toBe('dnd5e')
    away(HOUR)
    expect(applied()).toBe(false)
  })

  it('com a ficha aberta no jogo, nunca', () => {
    useCharacterStore.getState().restoreCharacters([{ draft: structuredClone(COMPLETE_DRAFT), playState: null }])
    render(<App />)
    const { away, applied } = waitingVersion()
    fireEvent.click(screen.getByRole('button', { name: 'Jogar: Krusk' }))
    expect(useCharacterStore.getState().view).toBe('play')
    away(HOUR)
    expect(applied()).toBe(false)
  })
})
