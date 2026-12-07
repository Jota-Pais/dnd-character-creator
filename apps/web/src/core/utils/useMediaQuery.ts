import { useCallback, useSyncExternalStore } from 'react'

/**
 * Se a consulta de mídia vale agora, acompanhando a mudança (alargar a janela, girar o tablet). Para o
 * que o CSS sozinho não resolve: o mesmo elemento em outro lugar da tela, como as abas do jogo, que
 * vão do pé à lateral no computador sem existir duas vezes (os ids delas são únicos).
 *
 * Sem `matchMedia` (o jsdom dos testes, um navegador antigo), ou com um `matchMedia` sem eventos (o
 * dos testes que só perguntam pelo movimento reduzido), a consulta não vale.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia?.(query)
      list?.addEventListener?.('change', onChange)
      return () => list?.removeEventListener?.('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches === true, () => false)
}
