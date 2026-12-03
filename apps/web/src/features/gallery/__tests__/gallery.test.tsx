import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { EMPTY_DRAFT as ORDEM_EMPTY } from '@rpg/rules/systems/ordem/types/character'
import { useAppStore } from '../../../core/stores/appStore'
import { useCharacterStore } from '../../../systems/dnd5e/stores/characterStore'
import { useOrdemStore } from '../../../systems/ordem/stores/characterStore'
import { Gallery } from '../Gallery'
import { FILTER_FROM, INVALID_FILE } from '../useGalleryView'

/**
 * Personagens: o filtro (só a partir de `FILTER_FROM` fichas), as ações do "⋯" de cada ficha, o
 * status da tela e para onde vai o foco quando a ficha some. O que abre outra tela (o "Jogar", o
 * "Continuar", o "Novo personagem") está em app/__tests__/App.smoke.test.tsx.
 */
const AGENT = {
  ...ORDEM_EMPTY,
  name: 'Bianca',
  attributes: { agility: 2, strength: 2, intellect: 2, presence: 2, vigor: 1 },
  origin: 'academic',
  class: 'combatant' as const,
}

type User = ReturnType<typeof userEvent.setup>

/** Fichas prontas do D&D, com estes nomes. */
function withDnd(...names: string[]) {
  useCharacterStore.getState().restoreCharacters(names.map(name => ({ draft: { ...structuredClone(COMPLETE_DRAFT), name }, playState: null })))
}

/** Uma ficha do D&D sem o antecedente: uma etapa por fazer. */
function withPending(name: string) {
  useCharacterStore.getState().restoreCharacters([{ draft: { ...structuredClone(COMPLETE_DRAFT), name, background: null }, playState: null }])
}

const heroes = (count: number) => Array.from({ length: count }, (_, i) => `Herói ${i + 1}`)

/** Os nomes, na ordem em que a lista os mostra. */
const shownNames = () => [...document.querySelectorAll('[data-card]')].map(card => card.querySelector('p')?.textContent)

async function chooseFromMenu(user: User, name: string, item: string) {
  await user.click(screen.getByRole('button', { name: `Mais ações: ${name}` }))
  await user.click(screen.getByRole('menuitem', { name: item }))
}

beforeEach(() => {
  localStorage.clear()
  useCharacterStore.setState({ library: [] })
  useOrdemStore.setState({ library: [] })
  useAppStore.getState().setActiveSystem(null)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('o filtro', () => {
  it(`só aparece a partir de ${FILTER_FROM} fichas, contando os dois sistemas`, () => {
    withDnd(...heroes(FILTER_FROM - 2))
    useOrdemStore.getState().restoreCharacters([structuredClone(AGENT)])
    const { unmount } = render(<Gallery />)
    expect(screen.queryByRole('button', { name: 'Filtrar' })).toBeNull()
    unmount()

    withDnd('Lia')
    render(<Gallery />)
    expect(screen.getByRole('button', { name: 'Filtrar' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('a busca acha pelo trecho do nome, sem acento nem caixa, e conta o que achou numa região que já existia', async () => {
    const user = userEvent.setup()
    withDnd('Borin', 'Antônio', 'Antonia', 'Krusk', 'Lia', 'Mira')
    render(<Gallery />)
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    const regions = [...document.querySelectorAll('[aria-live]')]

    await user.type(screen.getByLabelText('Buscar pelo nome'), 'ANTONI')
    expect(new Set(shownNames())).toEqual(new Set(['Antônio', 'Antonia']))
    expect(regions).toContain(screen.getByText('2 fichas encontradas.'))

    await user.clear(screen.getByLabelText('Buscar pelo nome'))
    await user.type(screen.getByLabelText('Buscar pelo nome'), 'zz')
    expect(shownNames()).toEqual([])
    expect(screen.getByText('Nenhuma ficha com “zz” no nome.')).toBeInTheDocument()
    expect(regions).toContain(screen.getByText('Nenhuma ficha encontrada.'))
  })

  it('agrupar por estado da ficha separa as que têm pendência, com o título e a conta de cada grupo', async () => {
    const user = userEvent.setup()
    withDnd(...heroes(FILTER_FROM - 1))
    withPending('Lia')
    render(<Gallery />)
    // Fechado, a lista é a de sempre: sem grupos.
    expect(screen.queryByRole('heading', { name: /^Prontas/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    await user.click(within(screen.getByRole('radiogroup', { name: 'Agrupar' })).getByRole('radio', { name: 'Estado da ficha' }))
    const pending = screen.getByRole('heading', { level: 2, name: 'Com pendências 1' })
    const ready = screen.getByRole('heading', { level: 2, name: `Prontas ${FILTER_FROM - 1}` })
    // As que têm pendência vêm primeiro: são as que o jogador está no meio de fazer.
    expect(pending.compareDocumentPosition(ready) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(shownNames()[0]).toBe('Lia')
  })

  it('ordenar pelo nome', async () => {
    const user = userEvent.setup()
    withDnd('Mira', 'Borin', 'Lia', 'Krusk', 'Antônio', 'Zed')
    render(<Gallery />)
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    await user.click(within(screen.getByRole('radiogroup', { name: 'Ordenar' })).getByRole('radio', { name: 'Nome (A–Z)' }))
    expect(shownNames()).toEqual(['Antônio', 'Borin', 'Krusk', 'Lia', 'Mira', 'Zed'])
  })

  it('fechar o "Filtrar" o limpa: a lista volta a ser a de sempre, e a busca abre vazia', async () => {
    const user = userEvent.setup()
    withDnd(...heroes(FILTER_FROM))
    render(<Gallery />)
    const before = shownNames()
    const filter = screen.getByRole('button', { name: 'Filtrar' })
    await user.click(filter)
    await user.type(screen.getByLabelText('Buscar pelo nome'), 'Herói 1')
    await user.click(within(screen.getByRole('radiogroup', { name: 'Ordenar' })).getByRole('radio', { name: 'Nome (A–Z)' }))
    expect(shownNames()).toHaveLength(1)

    await user.click(filter)
    expect(filter).toHaveAttribute('aria-expanded', 'false')
    expect(shownNames()).toEqual(before)

    await user.click(filter)
    expect(screen.getByLabelText('Buscar pelo nome')).toHaveValue('')
    expect(within(screen.getByRole('radiogroup', { name: 'Ordenar' })).getByRole('radio', { name: 'Editadas recentemente' })).toBeChecked()
  })
})

describe('excluir', () => {
  it('pergunta antes; excluída, o status diz qual, e o foco vai à ficha seguinte', async () => {
    const user = userEvent.setup()
    withDnd('Borin', 'Lia', 'Mira')
    render(<Gallery />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    const [first, second] = shownNames()

    await chooseFromMenu(user, first!, 'Excluir')
    const dialog = screen.getByRole('alertdialog', { name: `Excluir ${first}?` })
    expect(dialog).toHaveAccessibleDescription('A ficha e o que foi jogado nela somem deste aparelho e da sua conta.')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir personagem' }))

    expect(useCharacterStore.getState().library).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent(`Ficha de ${first} excluída.`)
    expect(screen.getByRole('button', { name: `Jogar: ${second}` })).toHaveFocus()
  })

  it('a última da lista passa o foco à anterior; a única, ao "Criar meu primeiro personagem"', async () => {
    const user = userEvent.setup()
    withDnd('Borin', 'Lia')
    render(<Gallery />)
    const [first, last] = shownNames()

    await chooseFromMenu(user, last!, 'Excluir')
    await user.click(screen.getByRole('button', { name: 'Excluir personagem' }))
    expect(screen.getByRole('button', { name: `Jogar: ${first}` })).toHaveFocus()

    await chooseFromMenu(user, first!, 'Excluir')
    await user.click(screen.getByRole('button', { name: 'Excluir personagem' }))
    expect(screen.getByRole('button', { name: 'Criar meu primeiro personagem' })).toHaveFocus()
  })

  it('o "Manter" não exclui e devolve o foco ao "⋯" da ficha', async () => {
    const user = userEvent.setup()
    withDnd('Borin')
    render(<Gallery />)
    await chooseFromMenu(user, 'Borin', 'Excluir')
    await user.click(screen.getByRole('button', { name: 'Manter' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(useCharacterStore.getState().library).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Mais ações: Borin' })).toHaveFocus()
  })

  it('o agente do Ordem, que não tem jogo, e a ficha sem nome', async () => {
    const user = userEvent.setup()
    useOrdemStore.getState().restoreCharacters([structuredClone(AGENT)])
    withDnd('')
    render(<Gallery />)

    await chooseFromMenu(user, 'Bianca', 'Excluir')
    expect(screen.getByRole('alertdialog', { name: 'Excluir Bianca?' })).toHaveAccessibleDescription('A ficha some deste aparelho e da sua conta.')
    await user.click(screen.getByRole('button', { name: 'Manter' }))

    await chooseFromMenu(user, 'Sem nome', 'Excluir')
    expect(screen.getByRole('alertdialog', { name: 'Excluir a ficha sem nome?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Excluir personagem' }))
    expect(screen.getByRole('status')).toHaveTextContent('Ficha excluída.')
  })
})

describe('as outras ações do "⋯"', () => {
  it('"Duplicar" põe a cópia na lista e diz no status', async () => {
    const user = userEvent.setup()
    withDnd('Borin')
    render(<Gallery />)
    await chooseFromMenu(user, 'Borin', 'Duplicar')
    expect(useCharacterStore.getState().library).toHaveLength(2)
    expect(shownNames()).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent('Cópia de Borin criada.')
  })

  it('"Imprimir / PDF" abre a ficha imprimível do sistema dela', async () => {
    const user = userEvent.setup()
    useOrdemStore.getState().restoreCharacters([structuredClone(AGENT)])
    render(<Gallery />)
    await chooseFromMenu(user, 'Bianca', 'Imprimir / PDF')
    expect(useAppStore.getState().activeSystemId).toBe('ordem')
    expect(useOrdemStore.getState().view).toBe('print')
  })

  it('"Exportar" baixa o arquivo da ficha, sem sair de Personagens', async () => {
    const user = userEvent.setup()
    withDnd('Borin')
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<Gallery />)
    await chooseFromMenu(user, 'Borin', 'Exportar')
    expect(click).toHaveBeenCalledTimes(1)
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })
})

describe('importar', () => {
  it('o arquivo que não é ficha nem cópia: o status diz por quê, e nada muda', async () => {
    render(<Gallery />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['{"oi":1}'], 'outro.json', { type: 'application/json' })] } })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(INVALID_FILE))
    expect(useCharacterStore.getState().library).toHaveLength(0)
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })
})
