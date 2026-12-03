import { TYPE_ROLES } from './catalogTokens'

/** Os papéis de texto, cada um com a fonte, o tamanho e onde entra. */
export function TypeSection() {
  return (
    <ul className="divide-y divide-line rounded-card border border-line bg-surface">
      {TYPE_ROLES.map(role => (
        <li key={role.role} className="space-y-1 p-3">
          <p className="text-meta text-ink-faint">
            <span className="font-semibold text-ink-muted">{role.role}</span> · {role.spec}
          </p>
          <p className={role.className}>{role.sample}</p>
          <p className="text-small text-ink-muted">{role.use}</p>
        </li>
      ))}
    </ul>
  )
}
