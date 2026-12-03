import { describe, it, expect, afterEach } from 'vitest'
import { fireEvent } from '@testing-library/react'
import { getOpener, trackPressedControls } from '../pressedControl'

let stop: (() => void) | null = null

afterEach(() => {
  stop?.()
  stop = null
  document.body.innerHTML = ''
})

function button(name: string): HTMLButtonElement {
  const el = document.createElement('button')
  el.textContent = name
  document.body.append(el)
  return el
}

describe('quem abriu a camada', () => {
  it('é o que tem o foco, quando há um', () => {
    stop = trackPressedControls()
    const opener = button('Abrir')
    opener.focus()
    expect(getOpener()).toBe(opener)
  })

  it('com o foco no body (o toque no Safari), é o último controle tocado, também por dentro dele', () => {
    stop = trackPressedControls()
    const opener = button('Abrir')
    const icon = document.createElement('span')
    opener.append(icon)
    fireEvent.pointerDown(icon)
    expect(document.activeElement).toBe(document.body)
    expect(getOpener()).toBe(opener)

    // O controle tocado que sumiu da tela não é para onde voltar.
    opener.remove()
    expect(getOpener()).toBeNull()
  })

  it('o toque fora de um controle esquece o anterior; desligado, nada fica anotado', () => {
    stop = trackPressedControls()
    const opener = button('Abrir')
    fireEvent.pointerDown(opener)
    fireEvent.pointerDown(document.body)
    expect(getOpener()).toBeNull()

    fireEvent.pointerDown(opener)
    stop()
    stop = null
    expect(getOpener()).toBeNull()
  })
})
