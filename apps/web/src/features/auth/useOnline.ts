import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Sem a informação, conta como com rede: quem decide é a resposta do servidor. */
const isOnline = () => navigator.onLine !== false

/**
 * Se o aparelho diz que tem rede, acompanhando a queda e a volta dela. É só para avisar: entrar
 * precisa de internet, e a tela diz isso antes do toque. Quem decide se deu certo é o servidor.
 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, isOnline, () => true)
}
