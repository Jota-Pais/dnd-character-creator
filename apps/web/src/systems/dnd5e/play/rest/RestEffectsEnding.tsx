import { Callout } from '../../../../core/ui/content/Callout'

/**
 * Os efeitos ligados que acabam no descanso, que dura mais que eles (a Fúria, com o Frenesi): os
 * avisos que a conclusão vai dar (`effectsEnding` das prévias), antes do que volta. Nos dois
 * descansos; sem efeito a encerrar, nada.
 */
export function RestEffectsEnding({ lines }: { lines: readonly string[] }) {
  if (lines.length === 0) return null
  return (
    <Callout title="Ao descansar">
      <ul className="grid gap-1 text-small" data-testid="rest-effects-ending">
        {lines.map(line => <li key={line}>{line}</li>)}
      </ul>
    </Callout>
  )
}
