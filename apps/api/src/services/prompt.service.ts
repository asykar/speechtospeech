/**
 * Membangun string instruksi sistem (prompt) terstruktur untuk sesi roleplay AI.
 * Ini adalah fungsi murni (pure function) yang tidak mengakses database atau environment variables,
 * sehingga aman digunakan dalam pengujian unit terisolasi.
 *
 * @param scenario - Deskripsi kondisi/situasi skenario roleplay.
 * @param persona - Aturan perilaku dan kepribadian yang harus diadopsi oleh model AI.
 * @returns String instruksi gabungan lengkap untuk konfigurasi session.
 */
export function buildRoleplayInstructions(scenario: string, persona: string): string {
  return `You are participating in a roleplay session.
Scenario: ${scenario}
Persona: ${persona}

Please act out your persona strictly based on the scenario. Be natural and conversational.`;
}
