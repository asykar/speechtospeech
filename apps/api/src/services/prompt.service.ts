export function buildRoleplayInstructions(scenario: string, persona: string): string {
  return `You are participating in a roleplay session.
Scenario: ${scenario}
Persona: ${persona}

Please act out your persona strictly based on the scenario. Be natural and conversational.`;
}
