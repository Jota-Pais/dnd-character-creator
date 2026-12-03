import type { ReactNode } from 'react'

/** Um grupo de uma seção do catálogo: o título pequeno, em maiúsculas, e o que ele mostra. */
export function CatalogGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-sans text-eyebrow uppercase text-ink-faint">{title}</h3>
      {children}
    </div>
  )
}
