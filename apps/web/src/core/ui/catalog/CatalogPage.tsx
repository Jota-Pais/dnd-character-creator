import { useEffect } from 'react'
import { APP_NAME } from '../../brand'
import { trackPressedControls } from '../layers/pressedControl'
import { TopBar } from '../navigation/TopBar'
import { ActionsSection } from './ActionsSection'
import { ChoiceSection } from './ChoiceSection'
import { ColorSection } from './ColorSection'
import { ContentSection } from './ContentSection'
import { CreatorSection } from './CreatorSection'
import { FieldsSection } from './FieldsSection'
import { IconSection } from './IconSection'
import { LayersSection } from './LayersSection'
import { NavigationSection } from './NavigationSection'
import { ShapeSection } from './ShapeSection'
import { TypeSection } from './TypeSection'

/**
 * As seções do catálogo, na ordem do DESIGN.md: os tokens e depois um grupo de componentes por seção
 * (a pasta do grupo em core/ui), cada componente com os estados dele.
 */
const SECTIONS = [
  { id: 'cores', title: 'Cores', Body: ColorSection },
  { id: 'texto', title: 'Texto', Body: TypeSection },
  { id: 'forma', title: 'Forma e altura', Body: ShapeSection },
  { id: 'icones', title: 'Ícones', Body: IconSection },
  { id: 'acoes', title: 'Ações', Body: ActionsSection },
  { id: 'campos', title: 'Campos', Body: FieldsSection },
  { id: 'escolha', title: 'Escolha', Body: ChoiceSection },
  { id: 'conteudo', title: 'Conteúdo', Body: ContentSection },
  { id: 'camadas', title: 'Camadas', Body: LayersSection },
  { id: 'navegacao', title: 'Navegação', Body: NavigationSection },
  { id: 'criador', title: 'Criador', Body: CreatorSection },
] as const

/**
 * O catálogo do Grimório (DESIGN.md, Components): os tokens e os componentes como o app os desenha,
 * para conferir a olho e no leitor de tela. Só existe no `npm run dev`, em /?catalogo (main.tsx), sem
 * o portão da conta. A página não usa o fundo nem a fonte do body, que são os de antes até a C3.
 */
export function CatalogPage() {
  // As camadas devolvem o foco a quem as abriu, e no Safari o toque não dá foco ao botão.
  useEffect(() => trackPressedControls(), [])
  return (
    <div className="min-h-dvh bg-canvas font-sans text-body text-ink">
      <TopBar title={`Catálogo do ${APP_NAME}`} />
      <main className="mx-auto max-w-3xl space-y-8 px-4 pt-4.5 pb-12">
        <p className="text-lead text-ink-muted">
          Os tokens e os componentes do DESIGN.md, desenhados pelo próprio app. Esta página só existe em
          desenvolvimento.
        </p>
        <nav aria-label="Seções do catálogo">
          <ul className="flex flex-wrap gap-2">
            {SECTIONS.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-button font-medium text-ink hover:bg-raised"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {SECTIONS.map(({ id, title, Body }) => (
          <section key={id} id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-18 space-y-4">
            <h2 id={`${id}-titulo`} className="font-title text-heading font-semibold">
              {title}
            </h2>
            <Body />
          </section>
        ))}
      </main>
    </div>
  )
}
