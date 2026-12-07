import { Button } from '../actions/Button'
import { LinkButton } from '../actions/LinkButton'
import { Avatar } from '../content/Avatar'
import { Badge } from '../content/Badge'
import { Callout } from '../content/Callout'
import { Card } from '../content/Card'
import { EmptyState } from '../content/EmptyState'
import { FeatureList } from '../content/FeatureList'
import { GainList } from '../content/GainList'
import { Note } from '../content/Note'
import { Ornament } from '../content/Ornament'
import { Section } from '../content/Section'
import { SystemEmblem } from '../content/SystemEmblem'
import { Term } from '../content/Term'
import { CatalogGroup } from './CatalogGroup'
import { ContentNumbers } from './ContentNumbers'

const EYEBROW = 'font-sans text-eyebrow uppercase text-ink-faint'

function Gains() {
  return (
    <Card className="grid gap-4">
      <section className="grid gap-2">
        <h4 className={EYEBROW}>Você ganha</h4>
        <GainList
          items={[
            { label: 'Pontos de vida', value: '10 + o modificador de Constituição' },
            { label: 'Proficiências', value: 'Todas as armaduras, escudos, armas simples e marciais' },
            { label: 'Resistências', value: 'Força e Constituição' },
          ]}
        />
      </section>
      <section className="grid gap-2">
        <h4 className={EYEBROW}>No 1º nível</h4>
        <FeatureList
          items={[
            { name: 'Estilo de Luta', text: 'Um jeito de lutar que reforça o seu combate. Escolha abaixo.' },
            { name: 'Retomar o Fôlego', text: 'Como ação bônus, recupere 1d10 + o seu nível de guerreiro em PV. Volta no descanso curto ou longo.' },
          ]}
        />
      </section>
      <section className="grid gap-2">
        <h4 className={EYEBROW}>Nos próximos níveis</h4>
        <FeatureList later items={[{ name: '2º nível: Surto de Ação' }, { name: '3º nível: Arquétipo Marcial' }]} />
      </section>
    </Card>
  )
}

function Callouts() {
  return (
    <div className="space-y-3">
      <Callout title="Faltam 2 coisas">
        <div className="flex items-center gap-3">
          <span className="flex-1 text-small">Classe: escolher o Estilo de Luta</span>
          <Button>Resolver</Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex-1 text-small">Perícias: escolher mais 1 perícia</span>
          <Button>Resolver</Button>
        </div>
      </Callout>
      <Callout tone="help" title="Ajuda ligada." text="Em destaque, as classes mais fáceis para começar, com a conta de cada uma." />
      <Callout title="Caído." text="Desvantagem nas jogadas de ataque. Levantar-se custa metade do deslocamento." />
    </div>
  )
}

function Identity() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="flex items-center gap-2">
        <Avatar emblem="d20" />
        <span>Borin</span>
      </span>
      <span className="flex items-center gap-2">
        <Avatar emblem="sigil" />
        <span>Lia Duarte</span>
      </span>
      <span className="flex items-center gap-2">
        <Avatar>J</Avatar>
        <span>A conta</span>
      </span>
      <SystemEmblem emblem="d20" label="D&D 5e" />
      <SystemEmblem emblem="sigil" label="Ordem Paranormal" />
    </div>
  )
}

/** O que mostra (DESIGN.md, Conteúdo): o texto, os selos e a identidade, e depois os números. */
export function ContentSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Card">
        <Card>
          <p>O cartão guarda um bloco da página: a opção escolhida, a ficha na lista, um grupo de linhas.</p>
        </Card>
      </CatalogGroup>
      <CatalogGroup title="Section">
        <Section title="Neste turno" level={4} action={<LinkButton>Novo turno</LinkButton>}>
          <Card>
            <p>Ação, Bônus, Movimento e Reação.</p>
          </Card>
        </Section>
      </CatalogGroup>
      <CatalogGroup title="GainList e FeatureList">
        <Gains />
      </CatalogGroup>
      <CatalogGroup title="Callout: a pendência e a Ajuda">
        <Callouts />
      </CatalogGroup>
      <CatalogGroup title="Note">
        <Note>O que a raça deixa escolher fica nas etapas Atributos e Perícias e idiomas.</Note>
      </CatalogGroup>
      <CatalogGroup title="Badge">
        <div className="flex flex-wrap gap-2">
          <Badge>proficiente</Badge>
          <Badge tone="success">feita</Badge>
          <Badge tone="warning">faltam 2</Badge>
          <Badge tone="suggested">Boa para começar</Badge>
        </div>
      </CatalogGroup>
      <CatalogGroup title="Term">
        <p>
          <Term definition="quão difícil é te acertar">CA</Term>
        </p>
        <p>
          <Term definition="o alvo precisa tirar esse número ou mais para resistir">CD de magia</Term>
        </p>
      </CatalogGroup>
      <CatalogGroup title="Avatar e SystemEmblem">
        <Identity />
      </CatalogGroup>
      <CatalogGroup title="EmptyState">
        <div className="space-y-3">
          <EmptyState action={<Button variant="primary">Criar meu primeiro personagem</Button>}>
            Nenhum personagem ainda. Em poucos minutos, o primeiro fica pronto.
          </EmptyState>
          <EmptyState>Nada encontrado.</EmptyState>
        </div>
      </CatalogGroup>
      <CatalogGroup title="Ornament">
        <Ornament className="mx-auto" />
      </CatalogGroup>
      <ContentNumbers />
    </div>
  )
}
