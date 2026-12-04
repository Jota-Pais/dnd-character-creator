import { describe, it, expect } from 'vitest'
import { GLOSSARY, GLOSSARY_TERMS } from '../glossary'

describe('GLOSSARY', () => {
  it('todo termo tem rótulo e definição não vazios', () => {
    for (const id of GLOSSARY_TERMS) {
      expect(GLOSSARY[id].term.length).toBeGreaterThan(0)
      expect(GLOSSARY[id].definition.length).toBeGreaterThan(0)
    }
  })
})
