import { describe, it, expect, afterEach, vi } from 'vitest'
import { focusPendingTarget } from '../pendingTarget'

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

function mount(html: string): void {
  document.body.innerHTML = html
}

describe('focusPendingTarget', () => {
  it('sem item marcado, não faz nada', () => {
    mount('<button>Continuar</button>')
    expect(focusPendingTarget()).toBe(false)
    expect(document.body).toHaveFocus()
  })

  it('marcado o campo, o foco vai nele', () => {
    mount('<label>Nome <input id="nome" data-pending-target></label>')
    expect(focusPendingTarget()).toBe(true)
    expect(document.getElementById('nome')).toHaveFocus()
  })

  it('marcado o grupo que se fez focável, o foco vai ao grupo, como no protótipo', () => {
    mount(
      '<div id="classes" role="radiogroup" aria-label="Classes" data-pending-target tabindex="-1">' +
        '<button role="radio" aria-checked="false" tabindex="0">Guerreiro</button></div>',
    )
    focusPendingTarget()
    expect(document.getElementById('classes')).toHaveFocus()
  })

  it('marcado o grupo, o foco vai à primeira opção livre, pulando a bloqueada', () => {
    mount(
      '<section data-pending-target><h3>Perícias</h3>' +
        '<button role="checkbox" aria-checked="false" aria-disabled="true">Intimidação</button>' +
        '<button id="acrobacia" role="checkbox" aria-checked="false">Acrobacia</button></section>',
    )
    focusPendingTarget()
    expect(document.getElementById('acrobacia')).toHaveFocus()
  })

  it('no grupo de rádio, o foco vai à parada do Tab dele, não à opção fora do Tab', () => {
    mount(
      '<div data-pending-target role="radiogroup" aria-label="Ferramenta">' +
        '<button role="radio" aria-checked="false" tabindex="-1">Ferreiro</button>' +
        '<button id="cervejeiro" role="radio" aria-checked="true" tabindex="0">Cervejeiro</button></div>',
    )
    focusPendingTarget()
    expect(document.getElementById('cervejeiro')).toHaveFocus()
  })

  it('procura só dentro da raiz que recebe', () => {
    mount('<input id="fora" data-pending-target><div id="raiz"><input id="dentro" data-pending-target></div>')
    focusPendingTarget(document.getElementById('raiz')!)
    expect(document.getElementById('dentro')).toHaveFocus()
  })

  it('rola até o item, no meio, deslizando só sem o "reduzir movimento"', () => {
    mount('<input id="nome" data-pending-target>')
    const input = document.getElementById('nome')!
    const scroll = vi.fn()
    input.scrollIntoView = scroll
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
    focusPendingTarget()
    expect(scroll).toHaveBeenLastCalledWith({ block: 'center', behavior: 'smooth' })
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)', media: query }))
    focusPendingTarget()
    expect(scroll).toHaveBeenLastCalledWith({ block: 'center', behavior: 'auto' })
  })
})
