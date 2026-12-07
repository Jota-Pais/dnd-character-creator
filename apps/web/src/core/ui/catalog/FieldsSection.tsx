import { useRef, useState } from 'react'
import { Button } from '../actions/Button'
import { ToggleButton } from '../actions/ToggleButton'
import { FilePicker, type FilePickerHandle } from '../fields/FilePicker'
import { NumberField } from '../fields/NumberField'
import { NumberStepperField } from '../fields/NumberStepperField'
import { SearchField } from '../fields/SearchField'
import { SegmentedControl } from '../fields/SegmentedControl'
import { Switch } from '../fields/Switch'
import { TextAreaField } from '../fields/TextAreaField'
import { TextField } from '../fields/TextField'
import { LiveRegion } from '../layers/LiveRegion'
import { CatalogGroup } from './CatalogGroup'

const BOX = 'space-y-4 rounded-card border border-line bg-surface p-3'

function TextFields() {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('segredo')
  const [show, setShow] = useState(false)
  return (
    <div className={BOX}>
      <TextField label="Nome" placeholder="Ex.: Borin, Thalindra, Grom" value={name} onValueChange={setName} />
      <TextField
        label="Senha"
        type={show ? 'text' : 'password'}
        value={password}
        onValueChange={setPassword}
        hint="Pelo menos 8 caracteres."
        end={
          <ToggleButton pressed={show} onPressedChange={setShow}>
            Mostrar
          </ToggleButton>
        }
      />
      <TextField label="E-mail" type="email" value="borin@" onValueChange={() => {}} error="Escreva o e-mail inteiro, como nome@exemplo.com." />
      <TextField label="Conta" value="borin@exemplo.com" onValueChange={() => {}} readOnly hint="Só leitura: o e-mail desta conta." />
    </div>
  )
}

function OtherFields() {
  const [hp, setHp] = useState('')
  const [query, setQuery] = useState('caído')
  const [notes, setNotes] = useState('')
  return (
    <div className={BOX}>
      <NumberField
        label="Quanto?"
        placeholder="0"
        value={hp}
        onValueChange={setHp}
        hint={hp ? `Chega a quem usa como "${hp}".` : 'Digite −7 ou +5: o menos do celular chega como o do teclado.'}
      />
      <SearchField label="Buscar regra, ação ou condição" placeholder="Ex.: agarrar, caído, descanso" value={query} onValueChange={setQuery} />
      <TextAreaField label="Anotações" placeholder="O nome da taverna, a dívida com o anão…" value={notes} onValueChange={setNotes} />
    </div>
  )
}

/** A quantidade do rolador livre: o texto digitado, lido entre 1 e 100. */
function StepperFields() {
  const [text, setText] = useState('2')
  const parsed = Number.parseInt(text, 10)
  const value = Number.isNaN(parsed) ? 1 : Math.min(100, Math.max(1, parsed))
  return (
    <div className={BOX}>
      <NumberStepperField
        label="Quantidade"
        text={text}
        onTextChange={setText}
        value={value}
        min={1}
        max={100}
        decreaseLabel="Diminuir quantidade"
        increaseLabel="Aumentar quantidade"
        hint="De 1 a 100 dados."
      />
    </div>
  )
}

function Switches() {
  const [prone, setProne] = useState(true)
  const [poisoned, setPoisoned] = useState(false)
  return (
    <div className="divide-y divide-line rounded-card border border-line bg-surface px-3">
      <Switch label="Caído" checked={prone} onCheckedChange={setProne} />
      <Switch label="Envenenado" description="Desvantagem nas jogadas de ataque e nos testes de habilidade." checked={poisoned} onCheckedChange={setPoisoned} />
      <Switch label="Enfeitiçado" description="Apagada: a Defesa Sedutora te deixa imune." checked={false} onCheckedChange={() => {}} disabled />
    </div>
  )
}

function Segmented() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn')
  const [hpAction, setHpAction] = useState<'damage' | 'heal' | 'temp'>('damage')
  return (
    <div className={BOX}>
      <SegmentedControl
        label="Entrar ou criar conta"
        options={[{ value: 'signIn', label: 'Entrar' }, { value: 'signUp', label: 'Criar conta' }]}
        value={mode}
        onValueChange={setMode}
      />
      <SegmentedControl
        label="O que aplicar"
        options={[{ value: 'damage', label: 'Dano' }, { value: 'heal', label: 'Cura' }, { value: 'temp', label: 'PV temporários' }]}
        value={hpAction}
        onValueChange={setHpAction}
      />
    </div>
  )
}

/** O seletor escondido, aberto por um botão: o "Importar ficha" do menu da conta, na galeria. */
function FilePick() {
  const picker = useRef<FilePickerHandle>(null)
  const [chosen, setChosen] = useState('')
  const [turn, setTurn] = useState(0)
  return (
    <div className={BOX}>
      <Button onClick={() => picker.current?.open()}>Importar ficha</Button>
      <FilePicker
        ref={picker}
        accept="application/json,.json"
        onFile={file => {
          setChosen(`Chegou: ${file.name}. Em Personagens, a ficha entra e abre no criador.`)
          setTurn(n => n + 1)
        }}
      />
      <LiveRegion turn={turn} className="text-small text-ink-muted">
        {chosen}
      </LiveRegion>
    </div>
  )
}

/** Os campos (DESIGN.md, Campos), cada um nos estados que tem: vazio, com dica, com erro, só leitura, apagado. */
export function FieldsSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="TextField">
        <TextFields />
      </CatalogGroup>
      <CatalogGroup title="NumberField, SearchField e TextAreaField">
        <OtherFields />
      </CatalogGroup>
      <CatalogGroup title="NumberStepperField">
        <StepperFields />
      </CatalogGroup>
      <CatalogGroup title="Switch">
        <Switches />
      </CatalogGroup>
      <CatalogGroup title="SegmentedControl">
        <Segmented />
      </CatalogGroup>
      <CatalogGroup title="FilePicker">
        <FilePick />
      </CatalogGroup>
    </div>
  )
}
