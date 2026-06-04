import { describe, expect, it } from 'bun:test';

// Mendefinisikan env dummy sebelum mengimpor modul yang mem-parsing env
process.env.DATABASE_URL = 'mysql://root:password@localhost:3306/db';
process.env.OPENAI_API_KEY = 'sk-mock-key';

import { buildRoleplayInstructions } from '../src/services/prompt.service';
const { buildSafetyIdentifier } = await import('../src/services/openai.service');

/**
 * Unit test untuk modul OpenAI Service.
 * Memverifikasi pembuatan instruksi prompt roleplay dan keamanan hashing userId.
 */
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

  describe('buildSafetyIdentifier', () => {
    it('should produce a deterministic SHA-256 hash', () => {
      const userId = 'user-12345';
      const hash1 = buildSafetyIdentifier(userId);
      const hash2 = buildSafetyIdentifier(userId);

      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64); // Format hex dari SHA-256 harus 64 karakter
      expect(hash1).not.toContain(userId); // Harus terenkripsi, tidak memuat data asli
    });

    it('should produce different hashes for different user IDs', () => {
      const hash1 = buildSafetyIdentifier('user-1');
      const hash2 = buildSafetyIdentifier('user-2');

      expect(hash1).not.toBe(hash2);
    });
  });
});
