import { PrintAlert, PrintEntry, PrintGrid, PrintLabel, PrintNote, PrintSection, PrintSubheading } from '../print/PrintBlocks'
import { PrintFeature, PrintRuleEntry, PrintRuleParagraph } from '../print/PrintEntries'
import { PrintHeader, PrintLayout } from '../print/PrintLayout'
import { PrintRow, PrintTable } from '../print/PrintLists'
import { PrintBlank, PrintField, PrintStat, PrintTrack } from '../print/PrintNumbers'
import { CatalogGroup } from './CatalogGroup'

/**
 * A ficha impressa (DESIGN.md, Ficha impressa): duas páginas pequenas com cada peça, na tinta do
 * papel. A folha tem a largura do A4 (794 px) e rola de lado na coluna do catálogo, como na tela de
 * impressão. A primeira é a página corrida, a da ficha do D&D; a segunda, a da página 1 reservada,
 * com as tabelas da ficha do Ordem.
 */
export function PrintDemo() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="PrintLayout e as peças da página">
        <div className="overflow-x-auto pb-2">
          <PrintLayout
            header={
              <PrintHeader
                name="Krusk"
                lines={['Meio-Orc · Bárbaro 1 · Marinheiro', 'Bônus de proficiência +2']}
                emblem="d20"
                system="D&D 5e"
                aside={<PrintField label="Jogador" className="w-40" />}
              />
            }
          >
            <PrintGrid cols={6}>
              {[['Força', '17', '+3'], ['Destreza', '14', '+2'], ['Constituição', '13', '+1'], ['Inteligência', '12', '+1'], ['Sabedoria', '10', '+0'], ['Carisma', '8', '−1']].map(([label, value, note]) => (
                <PrintStat key={label} label={label} value={value} note={note} />
              ))}
            </PrintGrid>
            <PrintGrid cols={4}>
              <PrintStat label="Classe de armadura" value="14" />
              <PrintStat label="Pontos de vida" value="14" fill="Atuais" />
              <PrintStat label="Iniciativa" value="+2" />
              <PrintStat label="Deslocamento" value="9 m" />
            </PrintGrid>
            <PrintGrid cols={2}>
              <PrintSection title="Perícias">
                <PrintRow mark="filled" markLabel="proficiente" label="Atletismo (FOR)" value="+5" />
                <PrintRow mark="double" markLabel="bônus de proficiência dobrado" label="Intimidação (CAR)" value="+3" />
                <PrintRow mark="empty" markLabel="sem proficiência" label="Acrobacia (DES)" value="+2" />
                <PrintNote>● proficiente · ◉ bônus de proficiência dobrado</PrintNote>
              </PrintSection>
              <PrintSection title="Recursos" aside="voltam no descanso longo">
                <PrintEntry term="Fúria">
                  <PrintTrack count={2} label="Usos de Fúria" />
                </PrintEntry>
                <p>
                  PV temporários: <PrintBlank />
                </p>
              </PrintSection>
            </PrintGrid>
            <PrintSection title="Ataques">
              <PrintTable
                columns={[{ label: 'Ataque' }, { label: 'Bônus', align: 'right', cellClassName: 'font-semibold' }, { label: 'Dano' }]}
                rows={[
                  { cells: ['Machado Grande', '+5', '1d12 + 3 cortante'], note: '+2 de dano em fúria, sem armadura pesada (Dano de Fúria)' },
                  ['Golpe desarmado', '+5', '4 concussão'],
                ]}
              />
            </PrintSection>
            <PrintGrid cols={2}>
              <PrintSection title="Proficiências & Idiomas">
                <PrintEntry term="Armaduras:">leves, médias, escudos</PrintEntry>
                <PrintEntry term="Idiomas:">Comum, Orc</PrintEntry>
                <PrintAlert>
                  <strong className="font-semibold">Sem proficiência: Cota de Malha.</strong> Desvantagem em testes de Força ou Destreza.
                </PrintAlert>
              </PrintSection>
              <PrintSection title="Escolhas de Progressão">
                <PrintSubheading>Guerreiro</PrintSubheading>
                <PrintLabel>Manobras (nv 3)</PrintLabel>
                <p>Ataque Preciso, Riposta, Aparar</p>
              </PrintSection>
            </PrintGrid>
            <PrintSection title="Habilidades de Classe" flow columns>
              <PrintFeature name="Fúria" meta="nível 1">
                <p>No seu turno, como ação bônus, você pode entrar em fúria.</p>
              </PrintFeature>
              <PrintRuleEntry
                title="Mãos Flamejantes"
                subtitle="1º nível de evocação"
                facts={[
                  { label: 'Tempo de Conjuração', value: '1 ação' },
                  { label: 'Alcance', value: 'Pessoal (cone de 4,5 metros)' },
                  { label: 'Componentes', value: 'V, S' },
                  { label: 'Duração', value: 'Instantânea' },
                ]}
              >
                <PrintRuleParagraph>Cada criatura no cone faz um teste de resistência de Destreza.</PrintRuleParagraph>
                <PrintRuleParagraph label="Em níveis superiores.">O dano aumenta em 1d6 para cada nível acima do 1º.</PrintRuleParagraph>
              </PrintRuleEntry>
            </PrintSection>
          </PrintLayout>
        </div>
      </CatalogGroup>
      <CatalogGroup title="PrintLayout com a página 1 reservada e as tabelas do Ordem">
        <p className="text-small text-ink-muted">
          Na impressão, a página 1 reserva uma folha, com o cabeçalho dentro, e o inventário começa na folha seguinte.
        </p>
        <div className="overflow-x-auto pb-2">
          <PrintLayout
            header={
              <PrintHeader
                name="Agente"
                lines={['Ocultista · NEX 55%']}
                emblem="sigil"
                system="Ordem Paranormal"
                aside={<PrintField label="Jogador" className="w-40" />}
              />
            }
            firstPage={
              <PrintGrid cols={2} className="items-start gap-x-4">
                <PrintSection title="Perícias">
                  <PrintTable
                    dense
                    columns={[{ label: 'Perícia' }, { label: 'Treino', align: 'center' }, { label: 'Outros', align: 'center' }]}
                    rows={[['Acrobacia', '+5', <PrintBlank cell />], ['Atletismo', '0', '+2'], ['Luta', '+5', <PrintBlank cell />]]}
                  />
                </PrintSection>
                <PrintSection title="Ataques">
                  <PrintTable dense columns={[{ label: 'Arma' }, { label: 'Dano' }]} rows={[['Desarmado', '1d3 impacto']]} minRows={3} />
                </PrintSection>
              </PrintGrid>
            }
          >
            <PrintSection title="Inventário">
              <PrintTable
                columns={[{ label: 'Item', minWidth: 'wide' }, { label: 'Categoria', align: 'center', minWidth: 'narrow' }, { label: 'Espaços', align: 'center', minWidth: 'narrow' }]}
                rows={[['Faca de combate', 'I', '1']]}
                minRows={3}
              />
            </PrintSection>
          </PrintLayout>
        </div>
      </CatalogGroup>
    </div>
  )
}
