import { useId } from 'react'
import { SystemEmblem } from '../../core/ui/content/SystemEmblem'
import { CharacterCard, type CharacterCardActions } from './CharacterCard'
import type { GalleryRow, GallerySection } from './useGalleryView'

type ActionsFor = (row: GalleryRow) => CharacterCardActions

function Cards({ rows, actionsFor }: { rows: GalleryRow[]; actionsFor: ActionsFor }) {
  return (
    <ul className="grid gap-2">
      {rows.map(row => (
        <CharacterCard key={row.key} row={row} actions={actionsFor(row)} />
      ))}
    </ul>
  )
}

/**
 * As fichas de um sistema. O cabeçalho, pequeno e com o emblema, só aparece quando os dois sistemas
 * têm fichas (docs/ux/arquitetura.md); os grupos do "Agrupar" vêm um nível abaixo dele.
 */
function SystemSection({ section, showHeader, actionsFor }: { section: GallerySection; showHeader: boolean; actionsFor: ActionsFor }) {
  const headingId = useId()
  const GroupHeading = showHeader ? 'h3' : 'h2'
  return (
    <section aria-labelledby={showHeader ? headingId : undefined} className="grid gap-3">
      {showHeader && (
        <h2 id={headingId} className="flex items-center gap-2 font-sans text-eyebrow font-semibold text-ink-muted uppercase">
          <SystemEmblem emblem={section.system.appearance.emblem} size={18} />
          {section.system.name}
        </h2>
      )}
      {section.groups.map(group =>
        group.title === null ? (
          <Cards key={group.key} rows={group.items} actionsFor={actionsFor} />
        ) : (
          <div key={group.key} className="grid gap-2">
            <GroupHeading className="font-sans text-small font-semibold text-ink-muted">
              {group.title} <span className="font-normal text-ink-faint">{group.items.length}</span>
            </GroupHeading>
            <Cards rows={group.items} actionsFor={actionsFor} />
          </div>
        ),
      )}
    </section>
  )
}

/** A lista de personagens, por sistema e, com o "Agrupar", em grupos dentro de cada um. */
export function GalleryList({ sections, showSystemHeaders, actionsFor }: {
  sections: GallerySection[]
  showSystemHeaders: boolean
  actionsFor: ActionsFor
}) {
  return (
    <div className="grid gap-6">
      {sections.map(section => (
        <SystemSection key={section.systemId} section={section} showHeader={showSystemHeaders} actionsFor={actionsFor} />
      ))}
    </div>
  )
}
