import { describe, it, expect } from 'vitest'
import path from 'node:path'
import { ESLint } from 'eslint'
import ts from 'typescript'

/**
 * A fronteira do motor (CLAUDE.md, "Regra do pacote puro"): o que entra aqui roda também no servidor
 * que virá, sem navegador, sem React e sem o Vite. As duas guardas são o ESLint (o que se importa) e
 * o tsconfig do pacote (o que compila); este teste passa um arquivo de mentira por cada uma, no
 * caminho do motor, e confere que ela recusa.
 */
const root = path.resolve(__dirname, '../../../..')
const probePath = path.join(root, 'packages/rules/src/__probe__.ts')

async function lint(code: string, file = probePath): Promise<string[]> {
  const eslint = new ESLint({ cwd: root })
  const [result] = await eslint.lintText(code, { filePath: file })
  return result.messages.map(m => m.ruleId ?? m.message)
}

/** Os erros de tipo do arquivo de mentira, compilado com o tsconfig do código do motor. */
function typeErrors(code: string): string[] {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    path.join(root, 'packages/rules/tsconfig.json'),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: d => { throw new Error(String(d.messageText)) } },
  )!
  const host = ts.createCompilerHost(parsed.options)
  const probe = path.normalize(probePath)
  const getSourceFile = host.getSourceFile.bind(host)
  const fileExists = host.fileExists.bind(host)
  host.getSourceFile = (file, language, ...rest) =>
    path.normalize(file) === probe ? ts.createSourceFile(file, code, language) : getSourceFile(file, language, ...rest)
  host.fileExists = file => path.normalize(file) === probe || fileExists(file)
  const program = ts.createProgram([probePath, path.join(root, 'packages/rules/src/runtime.d.ts')], parsed.options, host)
  return ts.getPreEmitDiagnostics(program, program.getSourceFile(probePath))
    .map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
}

describe('a fronteira do motor', () => {
  it('o ESLint recusa tela, APK e site, também por import() dinâmico', async () => {
    expect(await lint("import { useState } from 'react'\nexport const a = useState\n")).toContain('no-restricted-imports')
    expect(await lint("import { Capacitor } from '@capacitor/core'\nexport const a = Capacitor\n")).toContain('no-restricted-imports')
    expect(await lint("export const a = () => import('react-dom')\n")).toContain('no-restricted-syntax')
    expect(await lint("export const a = () => import('@capacitor/app')\n")).toContain('no-restricted-syntax')
    expect(await lint("export const a = () => import('./core/dice')\n")).toEqual([])
  }, 30_000)

  it('o ESLint recusa .tsx no motor, mesmo sem import', async () => {
    expect(await lint('export const a = 1\n', probePath.replace(/\.ts$/, '.tsx'))).toContain('no-restricted-syntax')
  }, 30_000)

  /**
   * As camadas do site (apps/web/src): core ← systems ← features ← app, e um sistema não importa o
   * outro. A guarda é a mesma, o ESLint, então o arquivo de mentira de cada camada passa por aqui.
   */
  it('o ESLint recusa o import que sobe de camada no site, também por import() dinâmico', async () => {
    const at = (file: string) => path.join(root, 'apps/web/src', file)
    const core = at('core/ui/__probe__.ts')
    expect(await lint("import { SYSTEMS } from '../../systems/registry'\nexport const a = SYSTEMS\n", core)).toContain('no-restricted-imports')
    expect(await lint("import { GlobalGallery } from '../../features/gallery/GlobalGallery'\nexport const a = GlobalGallery\n", core)).toContain('no-restricted-imports')
    expect(await lint("export const a = () => import('../../app/App')\n", core)).toContain('no-restricted-syntax')
    expect(await lint("import { RACES } from '@rpg/rules/systems/dnd5e/utils/raceUtils'\nexport const a = RACES\n", core)).toContain('no-restricted-imports')
    expect(await lint("import { roll } from '@rpg/rules/core/dice'\nimport { handleBack } from '../navigation/back'\nexport const a = [roll, handleBack]\n", core)).toEqual([])

    const dnd = at('systems/dnd5e/play/__probe__.ts')
    expect(await lint("import { GlobalGallery } from '../../../features/gallery/GlobalGallery'\nexport const a = GlobalGallery\n", dnd)).toContain('no-restricted-imports')
    expect(await lint("import { loadLibrary } from '../../ordem/storage/storage'\nexport const a = loadLibrary\n", dnd)).toContain('no-restricted-imports')
    expect(await lint("import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'\nexport type A = OrdemCharacterDraft\n", dnd)).toContain('no-restricted-imports')
    expect(await lint("export const a = () => import('../../ordem/OrdemApp')\n", dnd)).toContain('no-restricted-syntax')
    expect(await lint("import { loadLibrary } from '../storage/storage'\nimport { handleBack } from '../../../core/navigation/back'\nexport const a = [loadLibrary, handleBack]\n", dnd)).toEqual([])

    const ordem = at('systems/ordem/creator/__probe__.ts')
    expect(await lint("import { loadLibrary } from '../../dnd5e/storage/storage'\nexport const a = loadLibrary\n", ordem)).toContain('no-restricted-imports')

    const registry = at('systems/__probe__.ts')
    expect(await lint("import { GlobalGallery } from '../features/gallery/GlobalGallery'\nexport const a = GlobalGallery\n", registry)).toContain('no-restricted-imports')
    expect(await lint("import { dnd5eSystem } from './dnd5e'\nimport { ordemSystem } from './ordem'\nexport const a = [dnd5eSystem, ordemSystem]\n", registry)).toEqual([])

    const feature = at('features/gallery/__probe__.ts')
    expect(await lint("import App from '../../app/App'\nexport const a = App\n", feature)).toContain('no-restricted-imports')
    expect(await lint("import { loadLibrary } from '../../systems/dnd5e/storage/storage'\nimport { loadLibrary as ordem } from '../../systems/ordem/storage/storage'\nexport const a = [loadLibrary, ordem]\n", feature)).toEqual([])

    // Os testes montam o app inteiro de qualquer camada: ficam fora da regra.
    const test = at('core/utils/__tests__/__probe__.test.ts')
    expect(await lint("import App from '../../../app/App'\nexport const a = App\n", test)).toEqual([])
  }, 60_000)

  /**
   * As travas do Grimório (DESIGN.md, "Regras de código da tela"), no site todo desde a limpeza do
   * redesenho (C8): fora de core/ui, o controle cru e o `style` são recusados, e o .tsx tem até 300
   * linhas. A trava entra no bloco da camada de cada pasta: se viesse num bloco à parte, ele
   * substituiria o da camada, e o import que sobe de camada passaria.
   */
  it('o ESLint trava o site todo sem perder as regras de cada camada', async () => {
    const at = (file: string) => path.join(root, 'apps/web/src', file)
    const raw = 'export function Probe() {\n  return <button type="button" style={{ margin: 0 }}>Ok</button>\n}\n'
    const restricted = (ids: string[]) => ids.filter(id => id === 'no-restricted-syntax')
    const long = (lines: number) => Array.from({ length: lines }, (_, i) => `export const a${i} = ${i}`).join('\n') + '\n'

    // Fora de core/ui, em toda camada, o controle cru e o style são recusados; o componente do Grimório, não.
    for (const file of [
      '__probe__.tsx', 'app/__probe__.tsx', 'features/gallery/__probe__.tsx', 'systems/__probe__.tsx',
      'systems/dnd5e/ui/__probe__.tsx', 'systems/ordem/__probe__.tsx', 'core/utils/__probe__.tsx',
    ]) {
      expect(restricted(await lint(raw, at(file))), file).toHaveLength(2)
    }
    const feature = at('features/gallery/__probe__.tsx')
    expect(restricted(await lint("import { Button } from '../../core/ui/actions/Button'\nexport function Probe() {\n  return <Button>Ok</Button>\n}\n", feature))).toEqual([])
    // A camada continua recusando o import que sobe ou cruza.
    expect(await lint("import App from '../../app/App'\nexport const a = App\n", feature)).toContain('no-restricted-imports')
    expect(await lint("export const a = () => import('../../app/App')\n", feature)).toContain('no-restricted-syntax')
    expect(await lint("import { loadLibrary } from '../../ordem/storage/storage'\nexport const a = loadLibrary\n", at('systems/dnd5e/ui/__probe__.tsx'))).toContain('no-restricted-imports')
    expect(await lint("import { GlobalGallery } from '../../features/gallery/GlobalGallery'\nexport const a = GlobalGallery\n", at('core/utils/__probe__.tsx'))).toContain('no-restricted-imports')
    // Os testes ficam de fora, como nas camadas.
    expect(restricted(await lint(raw, at('features/gallery/__probe__.test.tsx')))).toEqual([])

    // Em core/ui, o controle cru e o style são do próprio componente; o tamanho vale no site todo.
    const ui = at('core/ui/__probe__.tsx')
    expect(restricted(await lint(raw, ui))).toEqual([])
    expect(await lint(long(301), ui)).toContain('max-lines')
    expect(await lint(long(300), ui)).not.toContain('max-lines')
    expect(await lint(long(301), at('systems/dnd5e/play/__probe__.tsx'))).toContain('max-lines')
    expect(await lint(long(301), at('features/gallery/__probe__.test.tsx'))).not.toContain('max-lines')
  }, 60_000)

  it('o tsconfig do código não compila o que só o Vite (ou o navegador) tem', () => {
    expect(typeErrors('export const a = import.meta.env.DEV\n').join('\n')).toMatch(/'env' does not exist/)
    expect(typeErrors("import logo from './logo.svg'\nexport const a = logo\n").join('\n')).toMatch(/Cannot find module '.\/logo.svg'/)
    expect(typeErrors("import './x.css'\n")).not.toEqual([])
    expect(typeErrors('export const a = window.localStorage\n').join('\n')).toMatch(/Cannot find name 'window'/)
    expect(typeErrors('export const a = structuredClone({ b: 1 })\n')).toEqual([])
  }, 30_000)
})
