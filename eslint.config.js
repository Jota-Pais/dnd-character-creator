import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import uiLocks from './apps/web/ui-locks.json' with { type: 'json' }

// As camadas do site (apps/web/src), num sentido só: core ← systems ← features ← app. Cada camada
// só importa as que estão à esquerda dela, e um sistema não importa o outro. A regra olha o caminho
// relativo do import (e do import() dinâmico); os testes ficam de fora, porque montam o app inteiro.
const WEB = 'apps/web/src'
const WEB_TESTS = [`${WEB}/**/__tests__/**`, `${WEB}/**/*.test.{ts,tsx}`, `${WEB}/test/**`]
/** O import relativo que passa por uma destas pastas: '../../features/gallery', './app/App'. */
const through = folders => `^\\.{1,2}/(?:.*/)?(?:${folders})(?:/|$)`
/** A mesma expressão para o seletor do import() dinâmico, onde a barra vai escapada. */
const inSelector = regex => regex.replaceAll('/', '\\u002F')

/**
 * As regras de import de uma camada. `syntax` soma outras proibições de sintaxe aos mesmos arquivos
 * (as travas do Grimório, abaixo): no flat config, o bloco mais específico substitui a regra do mais
 * geral, então a trava de uma pasta repete as regras da camada dela neste mesmo bloco.
 */
function webLayer(files, forbidden, { syntax = [], ignores = [] } = {}) {
  return {
    files,
    ignores: [...WEB_TESTS, ...ignores],
    rules: {
      'no-restricted-imports': ['error', { patterns: forbidden.map(({ regex, message }) => ({ regex, message })) }],
      'no-restricted-syntax': ['error', ...forbidden.map(({ regex, message }) => ({
        selector: `ImportExpression[source.value=/${inSelector(regex)}/]`,
        message,
      })), ...syntax],
    },
  }
}

const ABOVE_CORE = {
  regex: through('systems|features|app'),
  message: 'O núcleo (core) não importa sistema, fluxo nem a casca do app: é o contrário que vale.',
}
const SYSTEM_RULES_IN_CORE = {
  regex: '^@rpg/rules/systems/',
  message: 'O núcleo (core) é agnóstico: regra de um sistema entra pelo módulo dele, em systems/<sistema>.',
}
const ABOVE_SYSTEMS = {
  regex: through('features|app'),
  message: 'Um sistema não importa os fluxos do app (features) nem a casca (app).',
}
const otherSystem = name => ({
  regex: `${through(name)}|^@rpg/rules/systems/${name}(?:/|$)`,
  message: `Um sistema não importa o outro: o que os dois usam mora no núcleo (core). (${name})`,
})
const ABOVE_FEATURES = {
  regex: through('app'),
  message: 'Um fluxo (features) não importa a casca do app: é ela que monta os fluxos.',
}

// As travas do Grimório (DESIGN.md, "Regras de código da tela"). Cada uma vale para a pasta assim que
// ela termina de migrar: as pastas e os arquivos de antes que ainda moram nelas estão em
// apps/web/ui-locks.json (folders e legacy), e na limpeza (C8) a trava passa ao site todo, sem
// exceção. O ESLint cobra o que se vê na árvore: o controle cru e o style fora de core/ui, e o
// tamanho do .tsx. O resto (emoji, cor fora dos tokens, a fonte de título) é do
// app/__tests__/uiLocks.test.ts.
const RAW_CONTROL = {
  selector: 'JSXOpeningElement[name.name=/^(button|input|select|textarea)$/]',
  message: 'Fora de core/ui, o controle vem dos componentes do Grimório (DESIGN.md, Components), não do elemento cru.',
}
const STYLE_PROP = {
  selector: 'JSXAttribute[name.name="style"]',
  message: 'Fora de core/ui, nada de style: a cor, o espaço e o tamanho vêm dos tokens (DESIGN.md).',
}
/** As regras de import da camada de uma pasta do site (o caminho a partir de apps/web/src). */
function layerOf(folder) {
  if (folder.startsWith('core')) return [ABOVE_CORE, SYSTEM_RULES_IN_CORE]
  if (folder.startsWith('systems/dnd5e')) return [ABOVE_SYSTEMS, otherSystem('ordem')]
  if (folder.startsWith('systems/ordem')) return [ABOVE_SYSTEMS, otherSystem('dnd5e')]
  if (folder.startsWith('systems')) return [ABOVE_SYSTEMS]
  if (folder.startsWith('features')) return [ABOVE_FEATURES]
  return []
}
/**
 * Os blocos da trava de uma pasta migrada: a camada dela com as proibições do Grimório, e o tamanho.
 * Sai exportada para o boundary.test.ts do motor travar uma pasta de mentira, fora de core/ui, antes
 * de alguma de verdade migrar.
 */
export function uiLock(folder) {
  const legacy = uiLocks.legacy.map(path => `${WEB}/${path}`)
  const inCoreUi = folder === 'core/ui' || folder.startsWith('core/ui/')
  return [
    webLayer([`${WEB}/${folder}/**/*.{ts,tsx}`], layerOf(folder), {
      syntax: inCoreUi ? [] : [RAW_CONTROL, STYLE_PROP],
      ignores: legacy,
    }),
    {
      files: [`${WEB}/${folder}/**/*.tsx`],
      ignores: [...WEB_TESTS, ...legacy],
      rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
    },
  ]
}

export default defineConfig([
  // .claude/worktrees: cópias do repositório de sessões paralelas, cada uma com o próprio lint.
  // apps/mobile/android: o projeto nativo; o JS de lá é o do Capacitor, copiado pelo build.
  globalIgnores(['**/dist', '.claude', 'apps/mobile/android']),
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // O motor de regras não sabe de tela: roda também no servidor (apps/api). O site importa o motor,
    // nunca o contrário. (API do navegador ele já não compila: o tsconfig do pacote não tem DOM nem
    // os tipos do Vite.) Vale para toda extensão e também para o import() dinâmico.
    files: ['packages/rules/**/*.{ts,tsx,mts,cts}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            regex: '^(react|react-dom|zustand)(/|$)',
            message: 'O motor de regras não depende de React nem de zustand: isso é do site (apps/web).',
          },
          {
            regex: '^@capacitor/',
            message: 'O motor de regras não conhece o APK: o Capacitor é do site (apps/web/src/core/native).',
          },
          {
            regex: '^@rpg/web(/|$)|(^|/)apps/',
            message: 'O motor de regras não importa o site: o site é que importa o motor (@rpg/rules).',
          },
        ],
      }],
      'no-restricted-syntax': ['error', {
        selector: 'ImportExpression[source.value=/^(react|react-dom|zustand)(\\u002F|$)|^@capacitor\\u002F|^@rpg\\u002Fweb(\\u002F|$)|(^|\\u002F)apps\\u002F/]',
        message: 'O motor de regras não carrega tela, APK nem site, nem por import(): isso é do site (apps/web).',
      }],
    },
  },
  {
    // A API roda no Node: os globais são os dele, não os do navegador. Ela não importa tela, APK
    // nem o site; do repositório, só o contrato (@rpg/contracts) e o que o motor tem sem tela.
    files: ['apps/api/**/*.{ts,mts,cts}'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            regex: '^(react|react-dom|zustand)(/|$)|^@capacitor/',
            message: 'A API não tem tela nem APK: isso é do site (apps/web).',
          },
          {
            regex: '^@rpg/(web|mobile)(/|$)|(^|/)apps/(web|mobile)(/|$)',
            message: 'A API não importa o site nem o app: o que os dois lados trocam mora no contrato (@rpg/contracts).',
          },
        ],
      }],
    },
  },
  {
    // O contrato é lido pelo navegador e pelo Node: só importa o Zod e os próprios arquivos.
    files: ['packages/contracts/**/*.{ts,tsx,mts,cts}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^(?!\\.{1,2}/|zod(/|$))',
          message: 'O contrato (@rpg/contracts) só depende do Zod: nada de React, Node, motor, site ou API.',
        }],
      }],
    },
  },
  {
    // O site não importa a API, e do contrato só leva os tipos: os schemas trazem o Zod, que é
    // validação do servidor. Valor do contrato em tempo de execução vem de @rpg/contracts/constants.
    files: [`${WEB}/**/*.{ts,tsx}`],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', {
        patterns: [
          {
            regex: '^@rpg/api(/|$)|(^|/)apps/api(/|$)',
            message: 'O site não importa a API: os dois falam por HTTP, pelo contrato (@rpg/contracts).',
          },
          {
            regex: '^@rpg/contracts(/(?!constants$).*)?$',
            allowTypeImports: true,
            message: 'Do contrato o site só importa tipos (import type) e os valores de @rpg/contracts/constants: os schemas trazem o Zod.',
          },
          {
            regex: '^zod(/|$)',
            message: 'O Zod é a validação do servidor: o site não o carrega.',
          },
        ],
      }],
    },
  },
  // As camadas do site. O sistema leva as duas regras num bloco só: no flat config, a regra do bloco
  // mais específico substitui a do mais geral, não soma.
  webLayer([`${WEB}/core/**/*.{ts,tsx}`], [ABOVE_CORE, SYSTEM_RULES_IN_CORE]),
  webLayer([`${WEB}/systems/*.{ts,tsx}`], [ABOVE_SYSTEMS]),
  webLayer([`${WEB}/systems/dnd5e/**/*.{ts,tsx}`], [ABOVE_SYSTEMS, otherSystem('ordem')]),
  webLayer([`${WEB}/systems/ordem/**/*.{ts,tsx}`], [ABOVE_SYSTEMS, otherSystem('dnd5e')]),
  webLayer([`${WEB}/features/**/*.{ts,tsx}`], [ABOVE_FEATURES]),
  // As travas do Grimório, depois das camadas: o bloco de cada pasta migrada vale sobre o da camada.
  ...uiLocks.folders.flatMap(uiLock),
  {
    // Componente de tela (.tsx) não mora no motor.
    files: ['packages/rules/**/*.tsx'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'Program',
        message: 'O motor de regras não tem .tsx: componente de tela é do site (apps/web).',
      }],
    },
  },
])
