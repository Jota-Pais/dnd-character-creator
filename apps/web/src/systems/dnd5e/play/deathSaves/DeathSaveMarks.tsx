import type { DeathSaveCount } from '@rpg/rules/systems/dnd5e/types/playState'
import { cx } from '../../../../core/ui/cx'

/** A cor da marca cheia: o sucesso em `success`, o fracasso em `danger`. */
const FILLED = {
  success: 'data-marked:border-success data-marked:bg-success',
  failure: 'data-marked:border-danger data-marked:bg-danger',
} as const

/**
 * Uma fileira de marcas: as três bolinhas, cheias até a contagem, com a conta no nome ("Sucessos: 1
 * de 3"). Não se tocam: quem marca é o d20 (e o dano a 0 PV), e quem corrige é o desfazer. O
 * resultado de cada teste já vem no aviso do pé.
 */
function MarkRow({ label, count, tone }: { label: string; count: DeathSaveCount; tone: keyof typeof FILLED }) {
  return (
    <div role="img" aria-label={`${label}: ${count} de 3`} className="flex items-center gap-1.5">
      <span className="w-24 text-small text-ink-muted">{label}</span>
      {[0, 1, 2].map(i => (
        <span key={i} data-marked={i < count || undefined} className={cx('size-6 rounded-full border-2 border-line-strong', FILLED[tone])} />
      ))}
    </div>
  )
}

/** Os sucessos e os fracassos dos testes contra a morte (pág. 199). */
export function DeathSaveMarks({ successes, failures }: { successes: DeathSaveCount; failures: DeathSaveCount }) {
  return (
    <div className="grid gap-1.5">
      <MarkRow label="Sucessos" count={successes} tone="success" />
      <MarkRow label="Fracassos" count={failures} tone="failure" />
    </div>
  )
}
