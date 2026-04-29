import type { BranchId, PathStep } from '../types';

export function buildInitialPrompt(scenario: string, unit: string, context: string): string {
  const lines: string[] = [
    'Simulate the following refinery what-if scenario and return a JSON response conforming exactly to the schema.',
    '',
    `Scenario: ${scenario}`,
    `Focused Unit: ${unit || 'Not specified'}`,
    `Current Operating Context: ${context || 'None provided'}`,
  ];
  return lines.join('\n');
}

export function buildFollowUpPrompt(
  branchId: BranchId,
  action: string,
  effect: string,
  history: PathStep[],
): string {
  const pathLines = history.map((step, i) => `  ${i + 1}. Operator action: "${step.action}" → Immediate effect: "${step.effect}"`);
  const lines: string[] = [
    `The operator has selected Branch ${branchId}: "${action}".`,
    `Confirmed immediate effect: ${effect}`,
    '',
    'Decision path to this point:',
    ...pathLines,
    '',
    'Continue the simulation. Generate the next set of decision branches that build contextually on the prior operator choices. Do not repeat actions already taken.',
  ];
  return lines.join('\n');
}
