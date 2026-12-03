/**
 * O menos dos campos de número (o `NumberField` e quem lê o texto dele: o PV, o rolador livre, o
 * número da conjuração): vale o do teclado ("-"), o tipográfico ("−") e a meia-risca ("–"), que o
 * teclado do celular oferece no lugar do hífen. Os dois últimos viram o primeiro.
 */
export function normalizeMinus(text: string): string {
  return text.replace(/[−–]/g, '-')
}
