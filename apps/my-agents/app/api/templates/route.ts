import { TEMPLATES } from '@til/agent-engine';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({ templates: TEMPLATES });
}
