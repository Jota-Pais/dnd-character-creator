import { PrintEntry, PrintGrid, PrintNote, PrintSection } from '../print/PrintBlocks'
import { PrintHeader, PrintLayout } from '../print/PrintLayout'
import { PrintRow, PrintTable } from '../print/PrintLists'
import { PrintBlank, PrintField, PrintStat, PrintTrack } from '../print/PrintNumbers'
import { CatalogGroup } from './CatalogGroup'

/**
 * A ficha impressa (DESIGN.md, Ficha impressa): uma página pequena com cada peça, na tinta do papel. A
 * folha tem a largura do A4 (794 px) e rola de lado na coluna do catálogo, como na tela de impressão.
 */
export function PrintDemo() {
  return (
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
              columns={[{ label: 'Ataque' }, { label: 'Bônus', align: 'right' }, { label: 'Dano' }]}
              rows={[['Machado Grande', '+5', '1d12 + 3 cortante'], ['Golpe desarmado', '+5', '4 concussão']]}
            />
          </PrintSection>
          <PrintSection title="Personagem (preencha a lápis)" flow>
            <PrintField label="Tendência" />
            <PrintField label="Traços de personalidade" lines={1} />
          </PrintSection>
        </PrintLayout>
      </div>
    </CatalogGroup>
  )
}
