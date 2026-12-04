/**
 * O texto como a busca o compara: sem acento, em minúsculas ("Ação" e "acao" são o mesmo) e com o
 * "º" do "2º nível" como o "o" que o teclado do celular dá. A forma de compatibilidade (NFKD) separa
 * os dois: a letra do acento, e o "º" vira "o".
 */
export function foldForSearch(text: string): string {
  return text.normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/**
 * O texto tem todas as palavras da busca, em qualquer ordem e sem acento: "bola fogo" acha "Bola de
 * Fogo", e "2º nivel bardo" (ou "2o nivel bardo") acha a magia de 2º nível da lista do bardo. A busca
 * vazia acha tudo.
 */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = foldForSearch(text)
  return foldForSearch(query)
    .split(/\s+/)
    .filter(Boolean)
    .every(word => haystack.includes(word))
}
