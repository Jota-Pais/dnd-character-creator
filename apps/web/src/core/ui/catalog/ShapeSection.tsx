import { RADII, SHADOWS } from './catalogTokens'

/** A escada das superfícies: quanto mais alta, mais clara (DESIGN.md, Elevation). */
const LADDER = [
  { token: 'sunken', className: 'bg-sunken', use: 'campo' },
  { token: 'canvas', className: 'bg-canvas', use: 'tela' },
  { token: 'surface', className: 'bg-surface', use: 'cartão' },
  { token: 'raised', className: 'bg-raised', use: 'folha, menu, diálogo' },
] as const

/** Os raios por papel, a escada das superfícies e as sombras do que flutua. */
export function ShapeSection() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="font-sans text-eyebrow uppercase text-ink-faint">Raio</h3>
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {RADII.map(radius => (
            <li key={radius.token} className="space-y-2">
              <div aria-hidden="true" className={`h-14 border border-line-strong bg-surface ${radius.className}`} />
              <p className="text-small">
                <span className="font-semibold text-ink">{radius.token}</span>{' '}
                <span className="text-ink-faint">{radius.size}</span>
              </p>
              <p className="text-meta text-ink-muted">{radius.use}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="font-sans text-eyebrow uppercase text-ink-faint">Altura</h3>
        <ol className="flex flex-wrap gap-2">
          {LADDER.map((step, i) => (
            <li key={step.token} className={`min-w-32 flex-1 rounded-card border border-line p-3 ${step.className}`}>
              <p className="text-small font-semibold text-ink">{`${i + 1}. ${step.token}`}</p>
              <p className="text-meta text-ink-muted">{step.use}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-2">
        <h3 className="font-sans text-eyebrow uppercase text-ink-faint">Sombra</h3>
        <ul className="grid gap-6 rounded-card bg-sunken p-6 md:grid-cols-3">
          {SHADOWS.map(shadow => (
            <li key={shadow.token} className={`rounded-card border border-line bg-raised p-4 ${shadow.className}`}>
              <p className="text-small font-semibold text-ink">{shadow.token}</p>
              <p className="text-meta text-ink-muted">{shadow.use}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
