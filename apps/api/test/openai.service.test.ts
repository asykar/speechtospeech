import { describe, expect, it } from 'bun:test';
import { buildRoleplayInstructions } from '../src/services/openai.service';

describe('OpenAI Service', () => {
  describe('buildRoleplayInstructions', () => {
    it('should correctly build roleplay instructions from scenario and persona', () => {
      const scenario = 'A customer calling a bank';
      const persona = 'Helpful agent';
      const result = buildRoleplayInstructions(scenario, persona);

      expect(result).toContain('Scenario: A customer calling a bank');
      expect(result).toContain('Persona: Helpful agent');
      expect(result).toContain('strictly based on the scenario');
    });
  });
});
