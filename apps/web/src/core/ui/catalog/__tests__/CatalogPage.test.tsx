import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axeViolations } from '../../../../test/axe'
import { APP_NAME } from '../../../brand'
import { CatalogPage } from '../CatalogPage'
import { COLOR_GROUPS, RADII, SHADOWS, TYPE_ROLES } from '../catalogTokens'

afterEach(() => {
  cleanup()
})

const SECTIONS = ['Cores', 'Texto', 'Forma e altura', 'Ícones', 'Ações', 'Campos', 'Escolha', 'Conteúdo', 'Camadas', 'Navegação', 'Criador', 'Casca', 'Impressão']

describe('o catálogo do Grimório (/?catalogo)', () => {
  it('tem o título com o nome do app e uma seção por assunto, com o atalho de cada uma', () => {
    render(<CatalogPage />)
    expect(screen.getByRole('heading', { level: 1, name: `Catálogo do ${APP_NAME}` })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Seções do catálogo' })
    for (const title of SECTIONS) {
      const section = screen.getByRole('region', { name: title })
      expect(within(nav).getByRole('link', { name: title })).toHaveAttribute('href', `#${section.id}`)
    }
  })

  it('mostra cada cor, papel de texto, raio e sombra do tema', () => {
    render(<CatalogPage />)
    const colors = screen.getByRole('region', { name: 'Cores' })
    for (const color of COLOR_GROUPS.flatMap(group => group.colors)) {
      expect(within(colors).getByText(color.token)).toBeInTheDocument()
    }
    const type = screen.getByRole('region', { name: 'Texto' })
    for (const role of TYPE_ROLES) expect(within(type).getByText(role.role)).toBeInTheDocument()
    const shapes = screen.getByRole('region', { name: 'Forma e altura' })
    for (const { token } of [...RADII, ...SHADOWS]) expect(within(shapes).getAllByText(token).length).toBeGreaterThan(0)
  })

  it('mostra cada variante do Button acesa e apagada, com o motivo, e a Ajuda nos dois estados', async () => {
    render(<CatalogPage />)
    const actions = screen.getByRole('region', { name: 'Ações' })
    const buttons = within(actions).getAllByRole('button')
    for (const variant of ['primary', 'secondary', 'ghost', 'danger']) {
      const ofVariant = buttons.filter(button => button.dataset.variant === variant)
      expect(ofVariant.some(button => !button.hasAttribute('aria-disabled'))).toBe(true)
      const off = ofVariant.find(button => button.getAttribute('aria-disabled') === 'true')
      expect(off).toHaveAccessibleDescription(/^Apagado: /)
    }
    const [helpOff, helpOn] = within(actions).getAllByRole('button', { name: 'Ajuda' })
    expect(helpOff).toHaveAttribute('aria-pressed', 'false')
    expect(helpOn).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(helpOff)
    expect(helpOff).toHaveAttribute('aria-pressed', 'true')
  })

  // As três partes das Camadas em testes separados: cada um monta o catálogo inteiro, e juntas passavam
  // dos 5 s na suíte cheia.
  it('nas Camadas, a folha anda um passo e volta à lista', async () => {
    render(<CatalogPage />)
    const layers = screen.getByRole('region', { name: 'Camadas' })
    await userEvent.click(within(layers).getByRole('button', { name: 'Recebeu uma magia?' }))
    await userEvent.click(screen.getByRole('button', { name: /^Bênção/ }))
    const detail = screen.getByRole('dialog', { name: 'Bênção' })
    expect(within(detail).getByRole('heading', { name: 'Bênção' })).toHaveFocus()
    await userEvent.click(within(detail).getByRole('button', { name: 'Voltar à lista de magias' }))
    const list = screen.getByRole('dialog', { name: 'Recebeu uma magia?' })
    await userEvent.click(within(list).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('nas Camadas, o "⋯" pede o diálogo, e o "Manter" devolve o foco ao "⋯"', async () => {
    render(<CatalogPage />)
    const layers = screen.getByRole('region', { name: 'Camadas' })
    await userEvent.click(within(layers).getByRole('button', { name: 'Mais ações: Borin' }))
    expect(screen.getAllByRole('menuitem').at(-1)).toHaveTextContent('Excluir')
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir' }))
    expect(screen.getByRole('alertdialog', { name: 'Excluir Borin?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Manter' }))
    expect(within(layers).getByRole('button', { name: 'Mais ações: Borin' })).toHaveFocus()
  })

  it('nas Camadas, o aviso traz o "Desfazer"', async () => {
    render(<CatalogPage />)
    const layers = screen.getByRole('region', { name: 'Camadas' })
    await userEvent.click(within(layers).getByRole('button', { name: 'Gastar Fúria' }))
    const notice = screen.getByText('Fúria: 1 de 3.').closest<HTMLElement>('[role="status"]')!
    await userEvent.click(within(notice).getByRole('button', { name: 'Desfazer' }))
    expect(notice).toHaveTextContent('Desfeito: Fúria de volta a 2 de 3.')
  })

  it('na Navegação, as abas andam pelas setas e o "?" abre a explicação', async () => {
    render(<CatalogPage />)
    const navigation = screen.getByRole('region', { name: 'Navegação' })
    const bottom = within(navigation).getByRole('tablist', { name: 'Seções da ficha, embaixo' })
    within(bottom).getByRole('tab', { name: 'Ações' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(within(bottom).getByRole('tab', { name: 'Testes' })).toHaveAttribute('aria-selected', 'true')
    expect(within(navigation).getByRole('tabpanel', { name: 'Testes' })).toHaveTextContent('Atletismo +5')

    const help = within(navigation).getByRole('button', { name: 'O que é: Esquivar' })
    await userEvent.click(help)
    expect(help).toHaveAttribute('aria-expanded', 'true')
    expect(within(navigation).getByText(/vantagem nos testes de resistência de Destreza/)).toBeVisible()

    await userEvent.click(within(navigation).getByRole('button', { name: 'Voltar aos personagens' }))
    expect(within(navigation).getByText('Você tocou: Voltar aos personagens.')).toBeInTheDocument()
  })

  it('no Criador, o Continuar com pendência leva ao que falta, e a Revisão volta pelo Alterar', async () => {
    render(<CatalogPage />)
    const creator = screen.getByRole('region', { name: 'Criador' })
    const title = within(creator).getByRole('button', { name: 'Etapas: Perícias e idiomas, 6 de 8' })
    expect(within(creator).getByText('Falta: escolher mais 2 perícias')).toBeInTheDocument()
    await userEvent.click(within(creator).getByRole('button', { name: 'Continuar' }))
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Falta nesta etapa' })).getByRole('button', { name: 'Resolver agora' }))
    expect(within(creator).getByRole('checkbox', { name: 'Acrobacia' })).toHaveFocus()

    await userEvent.click(title)
    const steps = screen.getByRole('dialog', { name: 'Etapas' })
    expect(within(steps).getByRole('button', { name: '6. Perícias e idiomas, atual' })).toHaveAttribute('aria-current', 'step')
    await userEvent.click(within(steps).getByRole('button', { name: '8. Revisão' }))
    expect(within(creator).getByRole('button', { name: 'Etapas: Revisão, 8 de 8' })).toHaveFocus()
    expect(within(creator).getByText('Faltam 2 coisas')).toBeInTheDocument()

    await userEvent.click(within(creator).getByRole('button', { name: 'Alterar Classe' }))
    expect(within(creator).getByRole('button', { name: 'Etapas: Classe, 2 de 8' })).toHaveFocus()
    await userEvent.click(within(creator).getByRole('button', { name: 'Voltar à Revisão' }))
    // O primeiro "Concluir ficha" é o do celular; o outro é o da última etapa, logo abaixo.
    await userEvent.click(within(creator).getAllByRole('button', { name: 'Concluir ficha' })[0])
    expect(within(creator).getByText('Falta resolver 2 coisas antes de concluir.')).toBeInTheDocument()
  })

  it('na Casca, o catálogo mostra o detalhe da marcada, e a lista de etapas abre a etapa ao lado', async () => {
    render(<CatalogPage />)
    const shell = screen.getByRole('region', { name: 'Casca' })
    expect(within(shell).getByRole('heading', { level: 4, name: 'Guerreiro' })).toBeInTheDocument()
    await userEvent.click(within(shell).getByRole('radio', { name: 'Ladino' }))
    expect(within(shell).getByRole('heading', { level: 4, name: 'Ladino' })).toBeInTheDocument()
    expect(within(shell).getByText('8 + Constituição no 1º nível; d8 a cada nível depois')).toBeInTheDocument()

    const steps = within(shell).getByRole('navigation', { name: 'Etapas da ficha, ao lado da etapa' })
    expect(within(steps).getByRole('button', { name: '4. Antecedente, atual' })).toHaveAttribute('aria-current', 'step')
    await userEvent.click(within(shell).getByRole('radio', { name: 'Soldado' }))
    await userEvent.click(within(steps).getByRole('button', { name: '5. Atributos, a fazer' }))
    expect(within(shell).getByRole('heading', { level: 4, name: 'Atributos' })).toBeInTheDocument()
    expect(within(steps).getByRole('button', { name: '4. Antecedente, feita' })).not.toHaveAttribute('aria-current')
    expect(within(steps).getByRole('button', { name: '5. Atributos, atual' })).toHaveFocus()
  })

  // O axe sobre o catálogo inteiro leva uns 4 s sozinho, e mais com a suíte toda rodando junto.
  it('não tem violação do axe', async () => {
    const { container } = render(<CatalogPage />)
    expect(await axeViolations(container)).toEqual([])
  }, 30_000)
})
