// O jsdom não tem o AnimationEvent. Sem ele, o React DOM toma o jsdom por um navegador antigo e escuta
// o `webkitAnimationEnd` no lugar do `animationend`: o `fireEvent.animationEnd` nunca chega ao
// `onAnimationEnd` (o marcador que acende, core/ui/choice). Com ele, o teste dispara o mesmo evento do
// navegador. Vem antes do setup.ts, porque o React DOM escolhe o nome do evento ao carregar.
if (!('AnimationEvent' in globalThis)) {
  class AnimationEventPolyfill extends Event {
    readonly animationName: string
    readonly elapsedTime: number
    readonly pseudoElement: string

    constructor(type: string, init: AnimationEventInit = {}) {
      super(type, init)
      this.animationName = init.animationName ?? ''
      this.elapsedTime = init.elapsedTime ?? 0
      this.pseudoElement = init.pseudoElement ?? ''
    }
  }
  Object.defineProperty(globalThis, 'AnimationEvent', { value: AnimationEventPolyfill, configurable: true, writable: true })
}
