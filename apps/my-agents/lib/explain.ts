export type Issue = { path: string; message: string };

/** What to fix, in the builder's own terms. */
export function explain(issues: Issue[] | undefined): string {
  const { path = '', message = '' } = issues?.[0] ?? {};
  const field = path.replace(/^(agent|config)\./, '');
  if (field.startsWith('name')) return 'Give the agent a name.';
  if (field.startsWith('scope')) return 'Add a topic to watch. A combined agent needs two to eight.';
  if (field.startsWith('ruleTree')) return message.startsWith('Rules can') ? `${message}.` : 'Every rule group needs at least one word.';
  if (field.startsWith('channels')) return 'Choose at least one channel.';
  if (field.startsWith('cadence')) return 'Choose a time for the brief.';
  if (field.startsWith('materiality')) return 'The price move must be above 0 and at most 100.';
  return 'Check the agent settings.';
}
