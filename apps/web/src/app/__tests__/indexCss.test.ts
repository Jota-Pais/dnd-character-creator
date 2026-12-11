import { describe, it, expect } from 'vitest'
import appCss from '../index.css?raw'

/**
 * O que o index.css faz com a primeira abertura do app (docs/app-instalavel.md). A capa da barra de
 * status (`body::before`, área segura) não tem texto, mas o `content` dela abre uma linha, e a linha
 * pede a fonte do body: com a do site (a Lora, antes do redesenho), o navegador a baixava junto com o
 * JS, antes de haver texto na tela, e no 4G lento a galeria abria ~0,4 s depois. Com uma fonte
 * genérica, nada desce.
 */
describe('index.css', () => {
  it('a capa da barra de status (body::before) usa fonte genérica, não a do site', () => {
    const block = appCss.match(/body::before\s*\{([^}]*)\}/)?.[1]
    expect(block).toBeDefined()
    expect(block).toMatch(/font-family:\s*(sans-serif|serif|system-ui|monospace);/)
  })

  // O body soma a área segura para a tela sem a casca (a da impressão). A casca (AppShell) soma a dela
  // em cada barra e na página: com ela na tela, o body não soma de novo, senão a margem dobra no
  // iPhone deitado e no APK de ponta a ponta.
  it('o body soma a área segura só sem a casca (data-app-shell)', () => {
    const body = appCss.match(/\n {2}body\s*\{([^}]*)\}/)?.[1]
    expect(body).toMatch(/padding: env\(safe-area-inset-top\) env\(safe-area-inset-right\) env\(safe-area-inset-bottom\) env\(safe-area-inset-left\);/)
    expect(appCss.match(/body:has\(\[data-app-shell\]\)\s*\{([^}]*)\}/)?.[1]).toMatch(/padding: 0;/)
  })

  // As fontes do Grimório (DESIGN.md, Typography) saem do próprio site, como as de antes: o service
  // worker só guarda o que é do site. E só o latim e o latim estendido, porque cada arquivo que o
  // build emite entra no cache do SW, e o português não usa os outros subconjuntos.
  it('as fontes do Grimório saem dos pacotes do site, só em latim e latim estendido', () => {
    const faces = [...appCss.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(m => m[1])
    const families = faces.map(face => face.match(/font-family:\s*'([^']+)'/)?.[1])
    expect(families.filter(f => f === 'Inter Variable')).toHaveLength(2)
    expect(families.filter(f => f === 'Cormorant Garamond Variable')).toHaveLength(2)
    for (const face of faces) {
      expect(face).toMatch(/src: url\('@fontsource-variable\/[a-z-]+\/files\/[a-z-]+-latin(-ext)?-wght-normal\.woff2'\)/)
      expect(face).toMatch(/font-display: swap;/)
    }
    expect(appCss).not.toMatch(/fonts\.(googleapis|gstatic)\.com/)
  })

  // A limpeza do redesenho (C8) tirou o visual de antes: as fontes Cinzel e Lora (e os pacotes delas),
  // a paleta de pergaminho e ouro, as superfícies da casca antiga, o tema vermelho das telas antigas
  // do Ordem com o Símbolo Maior que girava, a Cinzel dos títulos e a animação de troca de etapa do
  // criador antigo. As animações do jogo (o PV e os dados) ficam.
  it('o visual de antes do Grimório saiu, e as animações do jogo ficaram', () => {
    expect(appCss).not.toMatch(/@fontsource-variable\/(?:cinzel|lora)|--font-(?:fantasy|body)\b/)
    expect(appCss).not.toMatch(/--color-(?:parchment|gold)-|--color-surface-(?:base|raised)\b/)
    expect(appCss).not.toMatch(/\.theme-ordem|sigilSpin|\.animate-fade-in|@keyframes fadeIn\b/)
    expect(appCss).not.toMatch(/h1,\s*h2,\s*h3\s*\{/)
    for (const name of ['hp-flash', 'roll-in', 'nat20', 'nat20-spark', 'nat1']) {
      expect(appCss, name).toMatch(new RegExp(`--animate-${name}:`))
      expect(appCss, name).toMatch(new RegExp(`@keyframes ${name} \\{`))
    }
  })
})
