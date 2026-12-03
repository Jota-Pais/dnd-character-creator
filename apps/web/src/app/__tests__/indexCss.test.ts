import { describe, it, expect } from 'vitest'
import appCss from '../index.css?raw'

/**
 * O que o index.css faz com a primeira abertura do app (docs/app-instalavel.md). A capa da barra de
 * status (`body::before`, área segura) não tem texto, mas o `content` dela abre uma linha, e a linha
 * pede a fonte do body: com a Lora do site, o navegador a baixava junto com o JS, antes de haver
 * texto na tela, e no 4G lento a galeria abria ~0,4 s depois. Com uma fonte genérica, nada desce.
 */
describe('index.css', () => {
  it('a capa da barra de status (body::before) usa fonte genérica, não a do site', () => {
    const block = appCss.match(/body::before\s*\{([^}]*)\}/)?.[1]
    expect(block).toBeDefined()
    expect(block).toMatch(/font-family:\s*(sans-serif|serif|system-ui|monospace);/)
  })

  // O body soma a área segura para as telas antigas. A casca nova (AppShell) soma a dela em cada barra
  // e na página: com ela na tela, o body não soma de novo, senão a margem dobra no iPhone deitado e
  // no APK de ponta a ponta.
  it('o body soma a área segura só sem a casca nova (data-app-shell)', () => {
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

  // O <main> do criador anima a troca de etapa, e o rodapé fixo (StepNav, Voltar/Próximo) mora dentro
  // dele. Transform, filtro ou perspectiva no quadro final, que o `forwards` mantém, viram o bloco de
  // contenção do `position: fixed`: o rodapé descia para o fim da página, e no celular o "Próximo"
  // só aparecia depois de rolar a etapa inteira.
  it('a animação de troca de etapa (fadeIn) não deixa o rodapé fixo preso no <main>', () => {
    const keyframes = appCss.match(/@keyframes fadeIn\s*\{([\s\S]*?)\n {2}\}/)?.[1]
    expect(keyframes).toBeDefined()
    expect(keyframes).not.toMatch(/\b(transform|translate|scale|rotate|filter|perspective)\s*:/)
  })
})
