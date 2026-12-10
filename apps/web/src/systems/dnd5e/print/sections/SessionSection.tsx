import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintBlank, PrintTrack } from '../../../../core/ui/print/PrintNumbers'
import { formatXpProgress } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import type { PrintSheet } from '../printSheet'

/**
 * O que muda durante a sessão, para preencher a lápis na mesa: os pontos de vida, os testes contra a
 * morte, a experiência (pela tabela da p. 15) e a Inspiração (p. 127), que você tem ou não tem: uma
 * bolinha só.
 */
export function SessionSection({ sheet }: { sheet: PrintSheet }) {
  return (
    <PrintSection title="Controle de Sessão (preencha a lápis)">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5">
        <span>
          PV Atual: <PrintBlank />
          {sheet.hp !== null && ` / ${sheet.hp}`}
        </span>
        <span>
          PV Temporário: <PrintBlank />
        </span>
        <span>
          Testes contra a Morte — Sucessos: <PrintTrack count={3} label="Sucessos nos testes contra a morte" />
          {' · '}Falhas: <PrintTrack count={3} label="Falhas nos testes contra a morte" />
        </span>
        <span>
          XP: <PrintBlank size="medium" />
          <span className="text-print-muted"> ({formatXpProgress(sheet.level)})</span>
        </span>
        <span>
          Inspiração: <PrintTrack count={1} label="Inspiração" />
        </span>
      </div>
    </PrintSection>
  )
}
