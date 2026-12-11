import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Os extratos dos livros (`docs/_book-extracts`, fora do git) trazem a marca d'água do comprador em
 * cada página: o nome e o e-mail, numa linha só. O repositório é público, e a marca nunca entra nele
 * (decisão do dono). Este teste acha a marca no extrato e confere que nenhum arquivo do repositório
 * tem o nome ou o e-mail, sem escrevê-los em lugar nenhum: a falha diz só o caminho do arquivo.
 *
 * O extrato só existe na cópia principal do repositório: numa worktree, ele é procurado lá, pelo
 * `--git-common-dir`. Sem o extrato (a CI, um clone novo), o teste não roda.
 */
const root = path.resolve(__dirname, '../../../..')
const EXTRACTS = 'docs/_book-extracts'
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/u
/** Quantas vezes a linha com e-mail precisa se repetir para ser a marca de página, e não um contato do livro. */
const MIN_PAGES = 10

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 })
}

function findExtractsDir(): string | null {
  const candidates = [path.join(root, EXTRACTS)]
  try {
    const commonDir = git(['rev-parse', '--path-format=absolute', '--git-common-dir']).trim()
    candidates.push(path.join(path.dirname(commonDir), EXTRACTS))
  } catch {
    // Sem git, fica só a cópia de agora.
  }
  return candidates.find(dir => existsSync(dir)) ?? null
}

interface Watermark { name: string; email: string }

/** A marca: a linha com e-mail que mais se repete no extrato, com o nome antes do e-mail. */
function findWatermark(text: string): Watermark | null {
  const counts = new Map<string, number>()
  for (const line of text.split(/\r?\n/u)) {
    const trimmed = line.trim()
    if (EMAIL.test(trimmed)) counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1)
  }
  const [top] = [...counts].sort((a, b) => b[1] - a[1])
  if (!top || top[1] < MIN_PAGES) return null
  const email = top[0].match(EMAIL)![0]
  return { name: top[0].slice(0, top[0].indexOf(email)).trim(), email }
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

const extractsDir = findExtractsDir()
const extracts = extractsDir
  ? readdirSync(extractsDir).filter(file => file.endsWith('.txt')).map(file => ({
    file,
    mark: findWatermark(readFileSync(path.join(extractsDir, file), 'utf8')),
  }))
  : []
const marks = extracts.flatMap(extract => (extract.mark ? [extract.mark] : []))

describe("a marca d'água dos livros", () => {
  it.skipIf(!extracts.some(extract => extract.file === 'ordem-paranormal.txt'))(
    'o extrato do Ordem tem a marca, senão o teste abaixo não guarda nada',
    () => {
      expect(extracts.find(extract => extract.file === 'ordem-paranormal.txt')?.mark).not.toBeNull()
    },
  )

  it.skipIf(marks.length === 0)('nenhum arquivo do repositório tem o nome ou o e-mail do comprador', () => {
    const patterns = marks.flatMap(mark => [
      new RegExp(mark.name.split(/\s+/u).map(escape).join('\\s+'), 'iu'),
      new RegExp(escape(mark.email), 'iu'),
    ])
    // Os do git e os novos que ainda não entraram (fora os ignorados, como os próprios extratos).
    const files = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter(Boolean)
    const offenders = files.filter(file => {
      const full = path.join(root, file)
      if (!existsSync(full) || !statSync(full).isFile()) return false
      const bytes = readFileSync(full)
      if (bytes.subarray(0, 8000).includes(0)) return false
      const text = bytes.toString('utf8')
      return patterns.some(pattern => pattern.test(text))
    })
    expect(offenders).toEqual([])
  }, 60_000)
})
