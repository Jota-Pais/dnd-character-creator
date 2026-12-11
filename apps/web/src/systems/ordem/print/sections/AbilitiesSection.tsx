import type { ClassPower } from '@rpg/rules/systems/ordem/types/power'
import type { TrilhaFeature } from '@rpg/rules/systems/ordem/types/trilha'
import { getExpertDie, getExpertSkills } from '@rpg/rules/systems/ordem/utils/characterUtils'
import {
  getAffinityState, getParanormalInstances, getSanityBreakdown, getSourceLabel, isParanormalElement, OPPRESSOR_OF,
} from '@rpg/rules/systems/ordem/utils/paranormalPowerUtils'
import { getPower } from '@rpg/rules/systems/ordem/utils/powerUtils'
import { getReachedTrilhaSlots } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { ELEMENT_NAMES, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { getResolvedAbilityNotes, resolveDtInText, splitResolvedNotes } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { PrintEntry, PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import type { PrintableSheetView } from '../usePrintableSheetView'
import { CurseEntries } from './CurseEntries'

/** O valor que a ficha já resolveu para a habilidade (os selos do Criar Selo), no fim do texto dela, nunca numa linha à parte. */
function ResolvedNote({ note }: { note: string | undefined }) {
  if (!note) return null
  return <strong className="font-semibold"> — {note}.</strong>
}

/**
 * As habilidades e os poderes, em texto corrido: o poder da origem, a habilidade da classe, o
 * Perito, a trilha, os poderes de classe e os paranormais, a afinidade, a Sanidade já descontada e
 * as maldições do equipamento. Cada um com o nome em negrito e de onde vem, e a DT em sigla trocada
 * pelo número ("DT Vig" vira "DT 18 — Vig").
 */
export function AbilitiesSection({ view }: { view: PrintableSheetView }) {
  const { draft, cls, origin, trilha } = view
  const text = (description: string) => resolveDtInText(draft, description)
  const trilhaFeatures = trilha
    ? getReachedTrilhaSlots(draft.nex).map(nex => trilha.features.find(f => f.nex === nex)).filter((f): f is TrilhaFeature => Boolean(f))
    : []
  // O Transcender sai da lista: o poder paranormal que ele dá entra abaixo, com a fonte.
  const powers = draft.powerChoices
    .filter((id): id is string => Boolean(id) && id !== 'transcend')
    .map(getPower)
    .filter((p): p is ClassPower => Boolean(p))
  const paranormal = getParanormalInstances(draft).filter(instance => instance.power)
  const affinity = getAffinityState(draft)
  const sanity = getSanityBreakdown(draft, cls)
  const expertSkills = getExpertSkills(draft)
  const expertDie = getExpertDie(draft.nex)
  // As notas que resolvem um valor por atributo saem junto da habilidade dona; as outras, à parte.
  const { inline, leftovers } = splitResolvedNotes(getResolvedAbilityNotes(draft), [
    origin?.power.name, cls.classAbility.name, ...trilhaFeatures.map(f => f.name), ...powers.map(p => p.name),
  ])

  return (
    <PrintSection title="Habilidades / Poderes" flow columns>
      <>
        {origin && (
          <PrintFeature name={origin.power.name} meta="origem">
            <p>
              {text(origin.power.description)}
              <ResolvedNote note={inline.get(origin.power.name)} />
            </p>
          </PrintFeature>
        )}
        <PrintFeature name={cls.classAbility.name} meta={cls.name}>
          <p>
            {text(cls.classAbility.description)}
            <ResolvedNote note={inline.get(cls.classAbility.name)} />
          </p>
        </PrintFeature>
        {expertSkills.length > 0 && (
          <PrintFeature name={`Perito em ${expertSkills.map(id => getSkillName(id)).join(' e ')}`}>
            <p>
              Gaste {expertDie.pe} PE para somar +{expertDie.die} no teste dessas perícias (no seu NEX).
            </p>
          </PrintFeature>
        )}
        {leftovers.map((n, i) => (
          <PrintEntry key={i} term={`${n.source}:`}>{`${n.note}.`}</PrintEntry>
        ))}
        {trilhaFeatures.map(f => (
          <PrintFeature key={f.name} name={f.name} meta={`trilha ${trilha?.name}, NEX ${f.nex}%`}>
            <p>
              {text(f.description)}
              <ResolvedNote note={inline.get(f.name)} />
            </p>
          </PrintFeature>
        ))}
        {powers.map(p => (
          <PrintFeature key={p.id} name={p.name} meta="poder">
            <p>
              {text(p.description)}
              <ResolvedNote note={inline.get(p.name)} />
            </p>
          </PrintFeature>
        ))}
        {paranormal.map(instance => {
          const power = instance.power!
          const element = isParanormalElement(instance.element) ? ` — ${ELEMENT_NAMES[instance.element]}` : ''
          const copy = instance.isAffinityCopy ? ', 2ª escolha — Afinidade' : ''
          const learnedRitual = instance.choice?.ritualId ? getRitualById(instance.choice.ritualId) : undefined
          const learnedPower = instance.choice?.classPowerId ? getPower(instance.choice.classPowerId) : undefined
          return (
            <PrintFeature key={instance.key} name={power.name} meta={`poder paranormal${element}${copy}; ${getSourceLabel(instance.key)}`}>
              <p>
                {text(power.description)}
              {instance.isAffinityCopy && power.affinityDescription && <strong className="font-semibold"> Afinidade: {power.affinityDescription}</strong>}
              {learnedRitual && (
                <>
                  {' '}
                  Ritual aprendido: <strong className="font-semibold">{learnedRitual.name}</strong> (descrição na seção Rituais).
                </>
              )}
              {learnedPower && (
                <>
                  {' '}
                  Poder aprendido: <strong className="font-semibold">{learnedPower.name}.</strong> {text(learnedPower.description)}
                </>
              )}
              </p>
            </PrintFeature>
          )
        })}
        {affinity.active && affinity.element && (
          <PrintFeature name={`Afinidade Elemental — ${ELEMENT_NAMES[affinity.element]}`}>
            <p>{`Conjura rituais de ${ELEMENT_NAMES[affinity.element]} sem componentes ritualísticos; +2d20 em testes contra efeitos de ${ELEMENT_NAMES[affinity.element]} e −2d20 contra efeitos de ${ELEMENT_NAMES[OPPRESSOR_OF[affinity.element]]} (elemento opressor); pode aprender rituais que exijam afinidade com o elemento.`}</p>
          </PrintFeature>
        )}
        {sanity.total > 0 && (
          <PrintNote>
            Sanidade já descontada: −{sanity.total}
            {sanity.transcendPenalty > 0
              && ` (Transcender ×${sanity.transcendCount} — sem o ganho de SAN desses NEX${sanity.cultistPenalty > 0 ? '; metade da SAN inicial pela origem' : ''})`}
            {sanity.transcendPenalty === 0 && sanity.cultistPenalty > 0 && ' (metade da SAN inicial — Traços do Outro Lado)'}.
          </PrintNote>
        )}
        <CurseEntries view={view} />
      </>
    </PrintSection>
  )
}
