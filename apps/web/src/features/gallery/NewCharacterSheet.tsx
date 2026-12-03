import { CardButton } from '../../core/ui/actions/CardButton'
import { SystemEmblem } from '../../core/ui/content/SystemEmblem'
import { Sheet } from '../../core/ui/layers/Sheet'
import { SYSTEMS } from '../../systems/registry'
import { GALLERY_SYSTEM_IDS, type GallerySystemId } from './useGalleryView'

/**
 * A folha "Novo personagem" (docs/ux/fluxos.md, F2): um cartão por sistema, com o emblema, o nome e a
 * linha que o apresenta. O toque cria a ficha e abre o criador do sistema; a galeria sai da tela com
 * a folha, e o foco é do criador.
 */
export function NewCharacterSheet({ onClose, onCreate }: { onClose: () => void; onCreate: (systemId: GallerySystemId) => void }) {
  return (
    <Sheet title="Novo personagem" onClose={onClose}>
      <ul className="grid gap-2">
        {GALLERY_SYSTEM_IDS.map(systemId => {
          const system = SYSTEMS[systemId]
          return (
            <li key={systemId}>
              <CardButton
                icon={<SystemEmblem emblem={system.appearance.emblem} />}
                name={system.name}
                line={system.appearance.line}
                onClick={() => onCreate(systemId)}
              />
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
