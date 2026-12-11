import { describe, it, expect } from 'vitest'
import {
  formatDamageRoll,
  formatWeaponDamage,
  formatWeaponProperty,
  formatWeaponSummary,
  formatArmorSummary,
  getWeaponAttack,
  getUnarmedStrike,
  formatAttackDamage,
  isMonkWeapon,
  isUnarmedStrikeInScope,
  type AttackContext,
} from '../weaponFormat'
import { getWeaponById, getArmorById, getPackById, formatPackContents } from '../equipmentUtils'
import { FIGHTING_STYLES } from '../classUtils'

function ctx(
  strMod: number, dexMod: number, proficiencyBonus: number, proficient: boolean,
  extra: Partial<AttackContext> = {},
): AttackContext {
  return { strMod, dexMod, proficiencyBonus, proficient, ...extra }
}

const TWF_BASE = 'com outra arma leve na outra mão: ataque extra como ação bônus, sem somar o modificador no dano (a menos que seja negativo)'

describe('weaponFormat', () => {
  it('formatDamageRoll cobre dados, dano fixo e ausência de dano', () => {
    expect(formatDamageRoll({ dice: 1, sides: 8 })).toBe('1d8')
    expect(formatDamageRoll({ dice: 2, sides: 6 })).toBe('2d6')
    expect(formatDamageRoll({ flat: 1 })).toBe('1')
    expect(formatDamageRoll(null)).toBe('—')
  })

  it('formatWeaponProperty traduz as propriedades para português', () => {
    expect(formatWeaponProperty({ kind: 'finesse' })).toBe('acuidade')
    expect(formatWeaponProperty({ kind: 'light' })).toBe('leve')
    expect(formatWeaponProperty({ kind: 'two-handed' })).toBe('duas mãos')
    expect(formatWeaponProperty({ kind: 'versatile', alternateDamage: { dice: 1, sides: 10 } })).toBe('versátil (1d10)')
    expect(formatWeaponProperty({ kind: 'thrown', normalRange: 6, longRange: 18 })).toBe('arremesso (6/18 m)')
  })

  // O alcance com casa decimal sai com a vírgula do formatMeters, como o livro: a rede "(1,5/4,5)",
  // a zarabatana "(7,5/30)" (p. 151). Antes saía "1.5/4.5 m".
  it('formatWeaponProperty escreve o alcance quebrado com vírgula', () => {
    expect(formatWeaponProperty({ kind: 'thrown', normalRange: 1.5, longRange: 4.5 })).toBe('arremesso (1,5/4,5 m)')
    expect(formatWeaponProperty({ kind: 'ammunition', normalRange: 7.5, longRange: 30 })).toBe('munição (7,5/30 m)')
    expect(formatWeaponProperty({ kind: 'range', normalRange: 1.5, longRange: 4.5 })).toBe('alcance (1,5/4,5 m)')
    expect(formatWeaponSummary(getWeaponById('net')!)).toBe('— · especial, arremesso (1,5/4,5 m)')
  })

  it('formatWeaponDamage inclui o tipo de dano em português', () => {
    const rapier = getWeaponById('rapier')!
    expect(formatWeaponDamage(rapier)).toBe('1d8 perfurante')
  })

  it('formatWeaponSummary distingue rapieira de espada curta (o caso do playtest, F1)', () => {
    // Rapieira: 1d8 perfurante, acuidade (uma mão)
    expect(formatWeaponSummary(getWeaponById('rapier')!)).toBe('1d8 perfurante · acuidade')
    // Espada Curta: 1d6 perfurante, acuidade + leve
    expect(formatWeaponSummary(getWeaponById('shortsword')!)).toBe('1d6 perfurante · acuidade, leve')
  })

  describe('formatArmorSummary (F1 — armaduras/escudos)', () => {
    it('leve mostra CA + Des; média limita a +2; pesada é fixa', () => {
      expect(formatArmorSummary(getArmorById('leather')!)).toBe('CA 11 + Des')
      expect(formatArmorSummary(getArmorById('hide')!)).toBe('CA 12 + Des (máx. +2)')
      expect(formatArmorSummary(getArmorById('ring-mail')!)).toBe('CA 14 · desv. em Furtividade')
    })
    it('escudo mostra +2', () => {
      expect(formatArmorSummary(getArmorById('shield')!)).toBe('CA +2 (escudo)')
    })
    it('com a Maestria em Armadura Média (pág. 170), a média sai com o teto dela e sem a desvantagem; as outras, como a tabela', () => {
      const mastery = { maxDex: 3, noStealthDisadvantage: true }
      expect(formatArmorSummary(getArmorById('half-plate')!)).toBe('CA 15 + Des (máx. +2) · desv. em Furtividade')
      expect(formatArmorSummary(getArmorById('half-plate')!, mastery)).toBe('CA 15 + Des (máx. +3)')
      expect(formatArmorSummary(getArmorById('ring-mail')!, mastery)).toBe('CA 14 · desv. em Furtividade')
      expect(formatArmorSummary(getArmorById('plate')!, mastery)).toBe('CA 18 · Força 15, desv. em Furtividade')
    })
  })

  describe('formatPackContents (F1 — pacotes)', () => {
    it('lista o conteúdo do pacote com quantidades', () => {
      const contents = formatPackContents(getPackById('entertainers-pack')!)
      expect(contents).toContain('Mochila')
      expect(contents).toMatch(/\d+×/) // tem itens com quantidade > 1
    })
  })

  describe('getWeaponAttack (F5 — linha de ataque por arma)', () => {
    it('arma de acuidade usa Destreza quando ela é melhor', () => {
      // Rapieira (acuidade), Força +1, Destreza +3, prof +2 → usa Destreza
      const atk = getWeaponAttack(getWeaponById('rapier')!, ctx(1, 3, 2, true))
      expect(atk).toEqual({ name: 'Rapieira', ability: 'Destreza', attackBonus: '+5', proficient: true, damage: '1d8+3 perfurante', properties: 'acuidade', attacksPerAction: 1, notes: [] })
    })

    it('arma corpo a corpo sem acuidade usa Força', () => {
      // Espada Grande (2d6, sem acuidade), Força +3, Destreza +1, prof +2 → usa Força
      const atk = getWeaponAttack(getWeaponById('greatsword')!, ctx(3, 1, 2, true))
      expect(atk).toEqual({ name: 'Espada Grande', ability: 'Força', attackBonus: '+5', proficient: true, damage: '2d6+3 cortante', properties: 'pesada, duas mãos', attacksPerAction: 1, notes: [] })
    })

    it('arma à distância usa Destreza', () => {
      // Arco Longo (à distância), Força +3, Destreza +2, prof +2 → usa Destreza
      const atk = getWeaponAttack(getWeaponById('longbow')!, ctx(3, 2, 2, true))
      expect(atk.ability).toBe('Destreza')
      expect(atk.attackBonus).toBe('+4')
      expect(atk.damage).toBe('1d8+2 perfurante')
    })

    it('acuidade vale também na arma à distância: dardo com Força melhor usa Força (p. 148, p. 196)', () => {
      const dart = getWeaponAttack(getWeaponById('dart')!, ctx(3, 2, 2, true))
      expect(dart.ability).toBe('Força')
      expect(dart.attackBonus).toBe('+5')
      expect(dart.damage).toBe('1d4+3 perfurante')
      // Funda: à distância sem acuidade, segue na Destreza mesmo com Força melhor.
      expect(getWeaponAttack(getWeaponById('sling')!, ctx(3, 2, 2, true)).ability).toBe('Destreza')
    })

    it('leva as propriedades da arma: a adaga do bardo mostra o alcance de arremesso (p. 149)', () => {
      // Adaga (1d4 perfurante; acuidade, leve, arremesso 6/18 m), Força 0, Destreza +1, prof +2
      const atk = getWeaponAttack(getWeaponById('dagger')!, ctx(0, 1, 2, true))
      expect(atk).toEqual({
        name: 'Adaga',
        ability: 'Destreza',
        attackBonus: '+3',
        proficient: true,
        damage: '1d4+1 perfurante',
        properties: 'acuidade, leve, arremesso (6/18 m)',
        attacksPerAction: 1,
        notes: [],
      })
    })

    it('arma de munição mostra o alcance; arma sem propriedade fica vazia', () => {
      expect(getWeaponAttack(getWeaponById('longbow')!, ctx(0, 2, 2, true)).properties).toBe('munição (45/180 m), pesada, duas mãos')
      expect(getWeaponAttack(getWeaponById('mace')!, ctx(1, 0, 2, true)).properties).toBe('')
    })

    it('sem proficiência na arma, o bônus de proficiência não entra no ataque (p. 148)', () => {
      // Feiticeiro com uma maça (a "qualquer arma simples" do equipamento): Força +1, prof +2
      const atk = getWeaponAttack(getWeaponById('mace')!, ctx(1, 0, 2, false))
      expect(atk.attackBonus).toBe('+1')
      expect(atk.proficient).toBe(false)
      // o dano não muda: proficiência nunca entrou nele
      expect(atk.damage).toBe('1d6+1 concussão')
    })

    it('zarabatana (dano fixo 1) sai com a conta resolvida', () => {
      expect(getWeaponAttack(getWeaponById('blowgun')!, ctx(0, 3, 2, true)).damage).toBe('4 perfurante')
      expect(getWeaponAttack(getWeaponById('blowgun')!, ctx(0, -1, 2, true)).damage).toBe('0 perfurante')
      // Destreza 6: 1-2 daria -1; o dano fixo tem piso 0
      expect(getWeaponAttack(getWeaponById('blowgun')!, ctx(0, -2, 2, true)).damage).toBe('0 perfurante')
    })

    it('modificador 0 não aparece no dano', () => {
      // Porrete (1d4 concussão), Força 0, Destreza 0, prof +2 → dano sem "+0"
      const atk = getWeaponAttack(getWeaponById('club')!, ctx(0, 0, 2, true))
      expect(atk.damage).toBe('1d4 concussão')
      expect(atk.attackBonus).toBe('+2')
    })
  })

  // p. 85: Arquearia entra no número; Duelismo, Armas Grandes e Duas Armas dependem de como a
  // arma é empunhada e viram nota — nunca mexem no número.
  describe('Estilo de Luta na linha de ataque', () => {
    const style = (id: string) => {
      const s = FIGHTING_STYLES.find(f => f.id === id)!
      return s.effects!.weaponAttacks!.map(value => ({ source: s.name, value }))
    }

    it('Arquearia soma +2 no arco longo, mas não na adaga arremessada (arma corpo a corpo)', () => {
      const bow = getWeaponAttack(getWeaponById('longbow')!, ctx(0, 3, 2, true, { effects: style('archery') }))
      expect(bow.attackBonus).toBe('+7')
      expect(bow.damage).toBe('1d8+3 perfurante')
      expect(bow.notes).toEqual(['inclui +2 no ataque (Arquearia)'])
      const dagger = getWeaponAttack(getWeaponById('dagger')!, ctx(0, 3, 2, true, { effects: style('archery') }))
      expect(dagger.attackBonus).toBe('+5')
    })

    it('Arquearia vale no dardo, que é arma à distância', () => {
      expect(getWeaponAttack(getWeaponById('dart')!, ctx(0, 3, 2, true, { effects: style('archery') })).attackBonus).toBe('+7')
    })

    it('Duelismo vira nota em arma de uma mão (versátil incluída), e não muda o dano', () => {
      const longsword = getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 2, true, { effects: style('dueling') }))
      expect(longsword.damage).toBe('1d8+3 cortante')
      expect(longsword.attackBonus).toBe('+5')
      expect(longsword.notes).toEqual(['+2 de dano empunhando-a numa mão, sem outra arma (Duelismo)'])
      const greatsword = getWeaponAttack(getWeaponById('greatsword')!, ctx(3, 0, 2, true, { effects: style('dueling') }))
      expect(greatsword.notes).toEqual([])
      const bow = getWeaponAttack(getWeaponById('shortbow')!, ctx(0, 3, 2, true, { effects: style('dueling') }))
      expect(bow.notes).toEqual([])
    })

    it('Combate com Armas Grandes: nota em arma de duas mãos ou versátil corpo a corpo, não na maça', () => {
      const note = 'rerrola 1 e 2 nos dados de dano empunhando-a com as duas mãos (Combate com Armas Grandes)'
      const gwf = { effects: style('great-weapon-fighting') }
      expect(getWeaponAttack(getWeaponById('greatsword')!, ctx(3, 0, 2, true, gwf)).notes).toEqual([note])
      expect(getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 2, true, gwf)).notes).toEqual([note])
      expect(getWeaponAttack(getWeaponById('mace')!, ctx(3, 0, 2, true, gwf)).notes).toEqual([])
      // arco longo é de duas mãos, mas à distância
      expect(getWeaponAttack(getWeaponById('longbow')!, ctx(3, 0, 2, true, gwf)).notes).toEqual([])
      expect(getWeaponAttack(getWeaponById('greatsword')!, ctx(3, 0, 2, true, gwf)).damage).toBe('2d6+3 cortante')
    })

    it('arma leve: a regra-base do ataque da outra mão (p. 197), trocada pelo Combate com Duas Armas', () => {
      const pair = { twoWeaponFighting: { weapons: 'melee-light' as const, source: null, carriesTwo: true } }
      expect(getWeaponAttack(getWeaponById('shortsword')!, ctx(0, 3, 2, true, pair)).notes).toEqual([TWF_BASE])
      // uma arma leve só: a regra-base não tem o que dizer
      expect(getWeaponAttack(getWeaponById('shortsword')!, ctx(0, 3, 2, true)).notes).toEqual([])
      // o Estilo de Luta aparece mesmo sem o par (é a escolha do personagem que ele lembra)
      const twf = getWeaponAttack(getWeaponById('shortsword')!, ctx(0, 3, 2, true, { effects: style('two-weapon-fighting') }))
      expect(twf.notes).toEqual([
        'com outra arma leve na outra mão: ataque extra como ação bônus, somando o modificador no dano (Combate com Duas Armas)',
      ])
      expect(twf.damage).toBe('1d6+3 perfurante')
      // besta de mão é leve, mas à distância: não é combate com duas armas
      expect(getWeaponAttack(getWeaponById('hand-crossbow')!, ctx(0, 3, 2, true, pair)).notes).toEqual([])
    })

    // Ambidestro: "Você pode usar combater com duas armas mesmo que a arma de uma mão que você está
    // empunhando não seja leve" (linhas 14945-14947).
    it('com o Ambidestro, a nota vale na arma corpo a corpo de uma mão que não é leve; na de duas mãos, não', () => {
      const dual = { twoWeaponFighting: { weapons: 'melee-one-handed' as const, source: 'Ambidestro', carriesTwo: true } }
      const base = 'com outra arma corpo a corpo na outra mão: ataque extra como ação bônus, sem somar o modificador no dano (a menos que seja negativo) (Ambidestro)'
      expect(getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 2, true, dual)).notes).toEqual([base])
      expect(getWeaponAttack(getWeaponById('dagger')!, ctx(3, 0, 2, true, dual)).notes).toEqual([base])
      expect(getWeaponAttack(getWeaponById('greatsword')!, ctx(3, 0, 2, true, dual)).notes).toEqual([])
      // O Estilo de Luta vale no ataque da outra mão, leve ou não.
      const styled = getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 2, true, { ...dual, effects: style('two-weapon-fighting') }))
      expect(styled.notes).toEqual([
        'com outra arma corpo a corpo na outra mão: ataque extra como ação bônus, somando o modificador no dano (Combate com Duas Armas, Ambidestro)',
      ])
    })
  })

  // p. 48: em fúria, sem armadura pesada, o Dano de Fúria entra "quando você desferir um ataque
  // com arma corpo-a-corpo usando Força" — condicional, então nota, nunca o número. Arremessar é
  // ataque à distância (p. 149 e 197).
  describe('Dano de Fúria na linha de ataque', () => {
    const rage = (value: number, blockedBy?: string): Partial<AttackContext> => ({
      effects: [{
        source: 'Fúria',
        value: { weapons: 'melee-strength', conditionalDamage: { resource: 'rage-damage', condition: 'em fúria, sem armadura pesada' } },
        conditionalDamage: { value, name: 'Dano de Fúria', condition: 'em fúria, sem armadura pesada', ...(blockedBy ? { blockedBy } : {}) },
      }],
    })
    const notes = (id: string, str: number, dex: number, extra = rage(2)) =>
      getWeaponAttack(getWeaponById(id)!, ctx(str, dex, 2, true, extra)).notes

    it('machado grande com Força: a nota com o valor, e o dano sem o bônus', () => {
      const atk = getWeaponAttack(getWeaponById('greataxe')!, ctx(3, 1, 2, true, rage(3)))
      expect(atk.damage).toBe('1d12+3 cortante')
      expect(atk.notes).toEqual(['+3 de dano em fúria, sem armadura pesada (Dano de Fúria)'])
    })

    it('arma de acuidade cuja linha usa Destreza: vale atacando com Força', () => {
      expect(notes('rapier', 1, 3)).toEqual(['+2 de dano em fúria, sem armadura pesada, atacando com Força em vez de Destreza (Dano de Fúria)'])
      // Com a Força melhor, a linha já usa Força: sem ressalva.
      expect(notes('rapier', 3, 1)).toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria)'])
    })

    it('arma de arremesso: só sem arremessar, que é ataque à distância', () => {
      expect(notes('handaxe', 3, 1)).toEqual(['+2 de dano em fúria, sem armadura pesada, atacando corpo a corpo, sem arremessar (Dano de Fúria)'])
      expect(notes('dagger', 1, 3)).toEqual(['+2 de dano em fúria, sem armadura pesada, atacando corpo a corpo com Força em vez de Destreza, sem arremessar (Dano de Fúria)'])
    })

    it('arma à distância não leva a nota — nem o dardo, de arremesso e acuidade', () => {
      expect(notes('longbow', 1, 3)).toEqual([])
      expect(notes('dart', 1, 3)).toEqual([])
    })

    it('de armadura pesada: a nota diz que não vale agora', () => {
      expect(notes('greataxe', 3, 1, rage(2, 'Placas'))).toEqual([
        '+2 de dano em fúria, sem armadura pesada (Dano de Fúria) — não vale agora: você está de Placas',
      ])
    })

    it('sem o valor calculado, a declaração sozinha não vira nota', () => {
      const declared = { effects: [{ source: 'Fúria', value: rage(2).effects![0].value }] }
      expect(notes('greataxe', 3, 1, declared)).toEqual([])
    })

    // p. 197 pelo inglês (decisão do dono, 2026-10-29): o golpe desarmado não é arma, mas é
    // "melee weapon attack" — o Dano de Fúria vale nele.
    describe('golpe desarmado', () => {
      const MONK = { source: 'Artes Marciais', die: 4, condition: 'sem armadura nem escudo' }

      it('com Força: a mesma nota das armas, e o dano sem o bônus', () => {
        const atk = getUnarmedStrike({ strMod: 3, dexMod: 1, proficiencyBonus: 2, ...rage(2) })
        expect(atk.damage).toBe('4 concussão')
        expect(atk.notes).toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria)'])
      })

      it('monge com Destreza pelas Artes Marciais: vale atacando com Força', () => {
        const notes = getUnarmedStrike({ strMod: 1, dexMod: 3, proficiencyBonus: 2, martialArts: MONK, ...rage(2) }).notes
        expect(notes).toContain('+2 de dano em fúria, sem armadura pesada, atacando com Força em vez de Destreza (Dano de Fúria)')
        // Com a Força melhor, as Artes Marciais ficam na Força: sem ressalva.
        expect(getUnarmedStrike({ strMod: 3, dexMod: 1, proficiencyBonus: 2, martialArts: MONK, ...rage(2) }).notes)
          .toContain('+2 de dano em fúria, sem armadura pesada (Dano de Fúria)')
      })

      it('de armadura pesada: a nota diz que não vale agora', () => {
        expect(getUnarmedStrike({ strMod: 3, dexMod: 1, proficiencyBonus: 2, ...rage(3, 'Placas') }).notes).toEqual([
          '+3 de dano em fúria, sem armadura pesada (Dano de Fúria) — não vale agora: você está de Placas',
        ])
      })

      // O piso 0 é sobre o dano TOTAL (decisão 14): com a linha em 0, "0 + 2" erraria.
      it('Força baixa, dano em 0: a nota diz a conta inteira com o bônus', () => {
        // Força 6-7: 1 − 2 dá 0 na linha, mas em fúria 1 − 2 + 2 = 1, não 2.
        const str7 = getUnarmedStrike({ strMod: -2, dexMod: 0, proficiencyBonus: 2, ...rage(2) })
        expect(str7.damage).toBe('0 concussão')
        expect(str7.notes).toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria): com ele, o dano é 1 (1 − 2 + 2)'])
        // Força 8-9: a linha diz que não causa dano, e a nota diz quanto causa em fúria.
        expect(getUnarmedStrike({ strMod: -1, dexMod: 0, proficiencyBonus: 2, ...rage(2) }).notes)
          .toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria): com ele, o dano é 2 (1 − 1 + 2)'])
        // Força 2-3: nem com o bônus passa de 0.
        expect(getUnarmedStrike({ strMod: -4, dexMod: 0, proficiencyBonus: 2, ...rage(2, 'Placas') }).notes).toEqual([
          '+2 de dano em fúria, sem armadura pesada (Dano de Fúria): com ele, o dano é 0 (1 − 4 + 2, mínimo 0) — não vale agora: você está de Placas',
        ])
        // Com dano positivo, o bônus soma no número da linha: sem conta.
        expect(getUnarmedStrike({ strMod: 0, dexMod: 0, proficiencyBonus: 2, ...rage(2) }).notes)
          .toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria)'])
      })
    })

    // No jogo, com a fúria ligada (`met`), a condição é satisfeita pelo estado: o bônus entra no
    // número da linha que cumpre o escopo, com a parcela em `includedBonuses`.
    describe('em fúria (a condição satisfeita pelo estado)', () => {
      const raging = (value: number, blockedBy?: string): Partial<AttackContext> => {
        const [effect] = rage(value, blockedBy).effects!
        return { effects: [{ ...effect, conditionalDamage: { ...effect.conditionalDamage!, met: true } }] }
      }

      it('machado grande com Força: 1d12+5, com a parcela Dano de Fúria +2 e sem a nota', () => {
        const atk = getWeaponAttack(getWeaponById('greataxe')!, ctx(3, 1, 2, true, raging(2)))
        expect(atk.damage).toBe('1d12+5 cortante')
        expect(atk.notes).toEqual([])
        expect(atk.includedBonuses).toEqual({ attack: [], damage: [{ label: 'Dano de Fúria', value: 2 }] })
        // O versátil soma também: espada longa a duas mãos.
        expect(getWeaponAttack(getWeaponById('longsword')!, ctx(3, 1, 2, true, raging(2))).versatileDamage).toBe('1d10+5')
      })

      it('rapieira com a Destreza maior: a linha usa Destreza e o bônus continua nota', () => {
        const atk = getWeaponAttack(getWeaponById('rapier')!, ctx(1, 3, 2, true, raging(2)))
        expect(atk.damage).toBe('1d8+3 perfurante')
        expect(atk.notes).toEqual(['+2 de dano em fúria, sem armadura pesada, atacando com Força em vez de Destreza (Dano de Fúria)'])
        expect(atk.includedBonuses).toBeUndefined()
      })

      // Acuidade: "você pode escolher usar seu modificador de Força ou de Destreza" (p. 148). No
      // empate, a Força não custa nada e soma o Dano de Fúria: a regra de ouro o põe no número.
      it('rapieira com FOR = DES: a linha fica na Força e soma; sem a fúria, o empate segue com a Destreza', () => {
        const atk = getWeaponAttack(getWeaponById('rapier')!, ctx(3, 3, 2, true, raging(2)))
        expect(atk.ability).toBe('Força')
        expect(atk.attackBonus).toBe('+5')
        expect(atk.damage).toBe('1d8+5 perfurante')
        expect(atk.notes).toEqual([])
        expect(atk.includedBonuses).toEqual({ attack: [], damage: [{ label: 'Dano de Fúria', value: 2 }] })
        // Sem a fúria ligada (a Revisão, o PDF) ou de Placas, nada muda: Destreza e a nota.
        for (const off of [rage(2), raging(2, 'Placas')]) {
          const atRest = getWeaponAttack(getWeaponById('rapier')!, ctx(3, 3, 2, true, off))
          expect(atRest.ability).toBe('Destreza')
          expect(atRest.damage).toBe('1d8+3 perfurante')
        }
        // Adaga: a linha corpo a corpo soma, e arremessada não.
        const dagger = getWeaponAttack(getWeaponById('dagger')!, ctx(3, 3, 2, true, raging(2)))
        expect(dagger.damage).toBe('1d4+5 perfurante')
        expect(dagger.notes).toEqual(['arremessando, sem o Dano de Fúria'])
      })

      it('golpe desarmado com Artes Marciais e FOR = DES: fica na Força e soma', () => {
        const MONK = { source: 'Artes Marciais', die: 4, condition: 'sem armadura nem escudo' }
        const atk = getUnarmedStrike({ strMod: 3, dexMod: 3, proficiencyBonus: 2, martialArts: MONK, ...raging(2) })
        expect(atk.ability).toBe('Força')
        expect(atk.damage).toBe('1d4+5 concussão')
        expect(getUnarmedStrike({ strMod: 3, dexMod: 3, proficiencyBonus: 2, martialArts: MONK, ...rage(2) }).ability).toBe('Destreza')
      })

      it('machadinha: a linha corpo a corpo soma, com a nota de que arremessando não soma', () => {
        const atk = getWeaponAttack(getWeaponById('handaxe')!, ctx(3, 1, 2, true, raging(2)))
        expect(atk.damage).toBe('1d6+5 cortante')
        expect(atk.notes).toEqual(['arremessando, sem o Dano de Fúria'])
      })

      it('de Placas: continua nota, que não vale agora', () => {
        const atk = getWeaponAttack(getWeaponById('greataxe')!, ctx(3, 1, 2, true, raging(2, 'Placas')))
        expect(atk.damage).toBe('1d12+3 cortante')
        expect(atk.notes).toEqual(['+2 de dano em fúria, sem armadura pesada (Dano de Fúria) — não vale agora: você está de Placas'])
      })

      it('golpe desarmado de dano fixo: soma ao total, e o piso 0 vale sobre o total (decisões 25 e 27)', () => {
        // Força 6: 1 − 2 + 2 = 1, não 0 + 2.
        const weak = getUnarmedStrike({ strMod: -2, dexMod: 0, proficiencyBonus: 2, ...raging(2) })
        expect(weak.damage).toBe('1 concussão')
        expect(weak.fixedDamageBase).toBe(1)
        expect(weak.notes).toEqual([])
        expect(getUnarmedStrike({ strMod: -4, dexMod: 0, proficiencyBonus: 2, ...raging(2) }).damage).toBe('0 concussão')
        expect(getUnarmedStrike({ strMod: 3, dexMod: 1, proficiencyBonus: 2, ...raging(2) }).damage).toBe('6 concussão')
      })

      it('a Arquearia continua parcela do ataque, com a nota da Revisão', () => {
        const archery = FIGHTING_STYLES.find(s => s.id === 'archery')!
        const bow = getWeaponAttack(getWeaponById('longbow')!, ctx(0, 3, 2, true, {
          effects: [{ source: archery.name, value: archery.effects!.weaponAttacks![0] }],
        }))
        expect(bow.notes).toEqual(['inclui +2 no ataque (Arquearia)'])
        expect(bow.includedBonuses).toEqual({ attack: [{ label: 'Arquearia', value: 2, note: 'inclui +2 no ataque (Arquearia)' }], damage: [] })
      })
    })
  })

  // p. 149: arma de recarga dispara uma munição por ação, "não importando quantos ataques você
  // possua"; o Especialista em Besta ignora a recarga das bestas com que se é proficiente (p. 169).
  describe('recarga e ataques por ação', () => {
    const extraAttack = (value: number) => ({ attacksPerAction: { value, source: 'Ataque Extra' } })
    const crossbowExpert = {
      loadingOverrides: [{
        source: 'Especialista em Besta',
        value: { weapons: ['hand-crossbow', 'light-crossbow', 'heavy-crossbow'], requiresProficiency: true },
      }],
    }
    const RELOAD = 'recarga: um disparo por ação, ação bônus ou reação, mesmo com os 2 ataques de Ataque Extra'

    it('sem Ataque Extra: 1 ataque, sem nota de recarga', () => {
      const atk = getWeaponAttack(getWeaponById('light-crossbow')!, ctx(0, 3, 2, true))
      expect(atk.attacksPerAction).toBe(1)
      expect(atk.notes).toEqual([])
    })

    it('com Ataque Extra: a espada leva o total, a besta leve fica em 1 e diz por quê', () => {
      expect(getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 3, true, extraAttack(3))).attacksPerAction).toBe(3)
      const bow = getWeaponAttack(getWeaponById('light-crossbow')!, ctx(0, 3, 3, true, extraAttack(2)))
      expect(bow.attacksPerAction).toBe(1)
      expect(bow.notes).toEqual([RELOAD])
    })

    it('zarabatana também tem recarga, e o Especialista em Besta não a alcança (não é besta)', () => {
      const blowgun = getWeaponAttack(getWeaponById('blowgun')!, ctx(0, 3, 3, true, { ...extraAttack(2), ...crossbowExpert }))
      expect(blowgun.attacksPerAction).toBe(1)
      expect(blowgun.notes).toEqual([RELOAD])
    })

    it('Especialista em Besta proficiente: a besta pesada volta ao total, com a nota de onde veio', () => {
      const heavy = getWeaponAttack(getWeaponById('heavy-crossbow')!, ctx(0, 3, 3, true, { ...extraAttack(2), ...crossbowExpert }))
      expect(heavy.attacksPerAction).toBe(2)
      expect(heavy.notes).toEqual(['inclui Especialista em Besta (ignora a recarga)'])
    })

    it('Especialista em Besta sem proficiência na besta: a recarga continua valendo', () => {
      const hand = getWeaponAttack(getWeaponById('hand-crossbow')!, ctx(0, 3, 3, false, { ...extraAttack(2), ...crossbowExpert }))
      expect(hand.attacksPerAction).toBe(1)
      expect(hand.notes).toEqual([RELOAD])
    })

    it('o golpe desarmado leva o total de ataques', () => {
      expect(getUnarmedStrike({ strMod: 3, dexMod: 0, proficiencyBonus: 3, ...extraAttack(2) }).attacksPerAction).toBe(2)
    })
  })

  // Auxílio Divino (linhas 20519-20521): "seus ataques com arma causam 1d4 de dano radiante extra ao
  // atingirem". A Rede é arma e acerta sem causar dano (p. 150): o acerto causa só o 1d4 radiante
  // (decisão de 2026-10-30).
  describe('dano extra na arma que acerta sem causar dano (Rede)', () => {
    const favor: Partial<AttackContext> = {
      effects: [{ source: 'Auxílio Divino', value: { weapons: 'weapon-attack', extraDamage: { dice: { count: 1, sides: 4 }, damageType: 'radiant' } } }],
    }

    it('a Rede com o Auxílio Divino: o dano da linha é só o dado a mais', () => {
      const net = getWeaponAttack(getWeaponById('net')!, ctx(3, 2, 2, true, favor))
      expect(net.damage).toBe('—')
      expect(net.extraDamage).toEqual([{ label: 'Auxílio Divino', count: 1, sides: 4, damageType: 'radiant' }])
      expect(formatAttackDamage(net)).toBe('1d4 radiante')
    })

    it('sem o efeito, a Rede continua sem dano', () => {
      const net = getWeaponAttack(getWeaponById('net')!, ctx(3, 2, 2, true))
      expect(net.extraDamage).toBeUndefined()
      expect(formatAttackDamage(net)).toBe('—')
    })
  })

  // p. 149: "Um valor de dano aparece entre parênteses [...] quando usada com as duas mãos".
  describe('arma versátil', () => {
    it('espada longa mostra o dano a duas mãos como segundo valor', () => {
      const atk = getWeaponAttack(getWeaponById('longsword')!, ctx(3, 0, 2, true))
      expect(atk.versatileDamage).toBe('1d10+3')
      expect(formatAttackDamage(atk)).toBe('1d8+3 cortante (1d10+3 a duas mãos)')
    })

    it('arma sem versátil não tem segundo valor', () => {
      const atk = getWeaponAttack(getWeaponById('mace')!, ctx(3, 0, 2, true))
      expect(atk.versatileDamage).toBeUndefined()
      expect(formatAttackDamage(atk)).toBe('1d6+3 concussão')
    })
  })

  // p. 104: arma de monge = espada curta e arma simples corpo a corpo sem duas mãos nem pesada.
  describe('Artes Marciais', () => {
    const ma = (die: number) => ({ martialArts: { source: 'Artes Marciais', die, condition: 'sem armadura nem escudo' } })

    it('arma de monge: espada curta e simples corpo a corpo leves; clava grande e dardo não', () => {
      expect(isMonkWeapon(getWeaponById('shortsword')!)).toBe(true)
      expect(isMonkWeapon(getWeaponById('quarterstaff')!)).toBe(true)
      expect(isMonkWeapon(getWeaponById('spear')!)).toBe(true)
      expect(isMonkWeapon(getWeaponById('greatclub')!)).toBe(false)
      expect(isMonkWeapon(getWeaponById('dart')!)).toBe(false)
      expect(isMonkWeapon(getWeaponById('scimitar')!)).toBe(false)
    })

    it('monge 1 de bordão com Destreza melhor: usa Destreza, e o d6 do bordão fica acima do d4', () => {
      const atk = getWeaponAttack(getWeaponById('quarterstaff')!, ctx(1, 3, 2, true, ma(4)))
      expect(atk.ability).toBe('Destreza')
      expect(atk.attackBonus).toBe('+5')
      expect(formatAttackDamage(atk)).toBe('1d6+3 concussão (1d8+3 a duas mãos)')
      expect(atk.notes).toEqual(['inclui Artes Marciais (sem armadura nem escudo)'])
    })

    it('monge 5 de clava (1d4): o dano vira 1d6', () => {
      const atk = getWeaponAttack(getWeaponById('club')!, ctx(0, 3, 3, true, ma(6)))
      expect(atk.damage).toBe('1d6+3 concussão')
    })

    it('monge 11 de bordão: d8 nas duas empunhaduras, sem segundo valor repetido', () => {
      const atk = getWeaponAttack(getWeaponById('quarterstaff')!, ctx(0, 4, 4, true, ma(8)))
      expect(atk.damage).toBe('1d8+4 concussão')
      expect(atk.versatileDamage).toBeUndefined()
    })

    it('fora da arma de monge não vale: a clava grande segue na Força e no d8', () => {
      const atk = getWeaponAttack(getWeaponById('greatclub')!, ctx(1, 4, 2, true, ma(10)))
      expect(atk.ability).toBe('Força')
      expect(atk.damage).toBe('1d8+1 concussão')
      expect(atk.notes).toEqual([])
    })

    it('Força melhor e dado da arma maior: nada muda, e nenhuma nota', () => {
      const atk = getWeaponAttack(getWeaponById('spear')!, ctx(3, 1, 2, true, ma(4)))
      expect(atk.ability).toBe('Força')
      expect(atk.notes).toEqual([])
    })
  })

  // p. 197: "1 + seu modificador de Força. Você é proficiente com seus ataques desarmados".
  describe('getUnarmedStrike', () => {
    it('qualquer personagem: 1 + Força, concussão, proficiente', () => {
      const atk = getUnarmedStrike({ strMod: 3, dexMod: 1, proficiencyBonus: 2 })
      expect(atk).toEqual({
        name: 'Golpe desarmado', ability: 'Força', attackBonus: '+5', proficient: true,
        damage: '4 concussão', fixedDamageBase: 1, properties: '', attacksPerAction: 1, notes: [],
      })
    })

    it('dano fixo sai resolvido, com piso 0: Força 8 dá 0, Força 6 e Força 3 também', () => {
      expect(getUnarmedStrike({ strMod: -1, dexMod: 0, proficiencyBonus: 2 }).damage).toBe('0 concussão')
      expect(getUnarmedStrike({ strMod: -2, dexMod: 0, proficiencyBonus: 2 }).damage).toBe('0 concussão')
      expect(getUnarmedStrike({ strMod: -4, dexMod: 0, proficiencyBonus: 2 }).damage).toBe('0 concussão')
    })

    it('Força 10: só o 1', () => {
      expect(getUnarmedStrike({ strMod: 0, dexMod: 0, proficiencyBonus: 2 }).damage).toBe('1 concussão')
    })

    it('monge 11: d8 de Artes Marciais com Destreza, e o golpe da ação bônus na nota', () => {
      const atk = getUnarmedStrike({
        strMod: 0, dexMod: 4, proficiencyBonus: 4,
        martialArts: { source: 'Artes Marciais', die: 8, condition: 'sem armadura nem escudo' },
      })
      expect(atk.ability).toBe('Destreza')
      expect(atk.attackBonus).toBe('+8')
      expect(atk.damage).toBe('1d8+4 concussão')
      expect(atk.notes[0]).toBe('inclui Artes Marciais (sem armadura nem escudo)')
      expect(atk.notes[1]).toMatch(/ação bônus \(Artes Marciais\)$/)
    })

    it('Especialista em Briga: 1d4 + Força (p. 169); com Artes Marciais maior, fica o dado dela', () => {
      const brawler = { source: 'Especialista em Briga', value: 4 }
      const atk = getUnarmedStrike({ strMod: 2, dexMod: 0, proficiencyBonus: 2, unarmedDie: brawler })
      expect(atk.damage).toBe('1d4+2 concussão')
      expect(atk.notes).toEqual(['inclui o d4 de Especialista em Briga'])
      const monk = getUnarmedStrike({
        strMod: 0, dexMod: 3, proficiencyBonus: 3, unarmedDie: brawler,
        martialArts: { source: 'Artes Marciais', die: 6, condition: 'sem armadura nem escudo' },
      })
      expect(monk.damage).toBe('1d6+3 concussão')
    })

    it('efeitos de arma não alcançam o golpe desarmado; os de escopo unarmed, sim', () => {
      const atk = getUnarmedStrike({
        strMod: 0, dexMod: 0, proficiencyBonus: 2,
        effects: [
          { source: 'Arquearia', value: { weapons: 'ranged', attackBonus: 2 } },
          { source: 'Duelismo', value: { weapons: 'melee-one-handed', note: '+2 de dano sem outra arma' } },
          { source: 'Golpes de Chi', value: { weapons: 'unarmed', note: 'conta como arma mágica' } },
        ],
      })
      expect(atk.attackBonus).toBe('+2')
      expect(atk.notes).toEqual(['conta como arma mágica (Golpes de Chi)'])
    })

    // Não é arma (p. 197), mas é ataque corpo a corpo com arma pelo inglês (2026-10-29): só o
    // escopo que fala do ataque, não da arma, o alcança.
    it.each([
      ['unarmed', true], ['melee-strength', true], ['weapon-attack', true], ['melee-weapon-attack', true],
      ['ranged', false], ['melee-one-handed', false], ['melee-two-handed', false], ['melee-light', false],
    ] as const)('escopo %s alcança o golpe desarmado: %s', (scope, expected) => {
      expect(isUnarmedStrikeInScope(scope)).toBe(expected)
    })
  })
})
