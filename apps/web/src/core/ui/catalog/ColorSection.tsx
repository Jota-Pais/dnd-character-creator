import { contrastRatio, formatRatio, isOpaqueHex } from '../../utils/contrast'
import { COLOR_GROUPS, type CatalogColor } from './catalogTokens'

/**
 * O valor de um token de cor como o navegador o tem: o hex do `@theme`, ou o `color-mix` do derivado.
 * O Tailwind só põe no `:root` a variável que alguma classe usa, e as amostras usam todas. Sem o CSS
 * (o jsdom dos testes), vem vazio.
 */
function tokenValue(token: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim()
}

interface Measure {
  over: string
  ratio: string
  passes: boolean
}

/** O contraste da cor sobre cada fundo em que ela é usada, com a conta da WCAG. */
function measures(color: CatalogColor): Measure[] {
  const value = tokenValue(color.token)
  const measure = color.measure
  if (!measure || !isOpaqueHex(value)) return []
  return measure.over.flatMap(over => {
    const background = tokenValue(over)
    if (!isOpaqueHex(background)) return []
    const ratio = contrastRatio(value, background)
    return [{ over, ratio: formatRatio(ratio), passes: ratio >= measure.min }]
  })
}

function Swatch({ color }: { color: CatalogColor }) {
  const value = tokenValue(color.token)
  const shown = isOpaqueHex(value) ? value.toUpperCase() : value ? 'derivado' : ''
  const rows = measures(color)
  return (
    <li className="flex gap-3 rounded-card border border-line bg-surface p-3">
      <span aria-hidden="true" className={`size-12 shrink-0 rounded-control border border-line ${color.swatch}`} />
      <div className="min-w-0 space-y-0.5 text-small">
        <p>
          <span className="font-semibold text-ink">{color.token}</span>{' '}
          <span className="text-meta text-ink-faint tabular-nums">{shown}</span>
        </p>
        <p className="text-ink-muted">{color.use}</p>
        {rows.length > 0 && color.measure && (
          <p className="text-meta text-ink-faint tabular-nums">
            {`mínimo ${formatRatio(color.measure.min)}: `}
            {rows.map((row, i) => (
              <span key={row.over} className={row.passes ? undefined : 'text-danger'}>
                {i > 0 && ' · '}
                {`${row.over} ${row.ratio}`}
                {!row.passes && ' (abaixo)'}
              </span>
            ))}
          </p>
        )}
      </div>
    </li>
  )
}

/** As cores do tema, em grupos, com o valor e o contraste medidos no navegador. */
export function ColorSection() {
  return (
    <div className="space-y-6">
      {COLOR_GROUPS.map(group => (
        <div key={group.title} className="space-y-2">
          <h3 className="font-sans text-eyebrow uppercase text-ink-faint">{group.title}</h3>
          <ul className="grid gap-2 md:grid-cols-2">
            {group.colors.map(color => <Swatch key={color.token} color={color} />)}
          </ul>
        </div>
      ))}
    </div>
  )
}
