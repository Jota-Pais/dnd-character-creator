import './app/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.tsx'
import { startServiceWorker } from './core/pwa/serviceWorker'
import { refuseAutomaticInstallOffer } from './core/pwa/platform'
import { isNativeApp, startNativeApp } from './core/native/nativeApp'
import { preloadAfterOpening } from './core/utils/lazyScreen'
import { startAccount } from './features/auth/account'

const root = document.getElementById('root')!

// O catálogo do Grimório (DESIGN.md, Components): só no `npm run dev`, em /?catalogo, sem o app em
// volta (a conta, o service worker, a sincronização). No build de produção, o import.meta.env.DEV
// vale false, e o import() sai do JS junto com o catálogo.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('catalogo')) {
  void import('./core/ui/catalog/CatalogPage').then(({ CatalogPage }) => {
    createRoot(root).render(
      <StrictMode>
        <CatalogPage />
      </StrictMode>,
    )
  })
} else {
  startApp()
}

function startApp() {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

  const whenLoaded = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise(resolve => window.addEventListener('load', resolve, { once: true }))
  const swContainer = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined

  // O app instalável e sem rede (docs/app-instalavel.md): só no build de produção. No APK, a versão
  // nova também entra sozinha na volta à galeria (docs/app-android.md).
  void startServiceWorker({
    isProd: import.meta.env.PROD,
    container: swContainer,
    whenLoaded,
    doc: document,
    native: isNativeApp(),
  })

  // As telas sob demanda (a de cada sistema, a ficha imprimível) descem antes de qualquer troca de versão
  // (core/utils/lazyScreen.ts): na primeira visita, quando a abertura termina, sem disputar a rede com
  // a primeira tela e as fontes dela; com a página vinda do SW ou escondida, na hora.
  void preloadAfterOpening({
    fromServiceWorker: !!swContainer?.controller,
    doc: document,
    whenLoaded,
    root,
    fonts: document.fonts,
  })

  // No Android, o app é o APK: o Chrome não oferece sozinho instalar o site como um segundo app.
  refuseAutomaticInstallOffer(window, isNativeApp())

  // O APK do Android (docs/app-android.md): o voltar do aparelho e o aviso de APK velho. No navegador, nada.
  void startNativeApp()

  // A conta (docs/servidor-e-sincronizacao.md): o App já decidiu entre a tela de entrar e a galeria
  // pelo que o aparelho lembra; aqui o servidor confirma a sessão em segundo plano e, confirmada, a
  // sincronização liga. Fica fora dos componentes: montar o app não fala com o servidor.
  startAccount()
}
