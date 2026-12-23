import { createHmac } from 'node:crypto';
import type { Outgoing } from '@til/agent-engine';
import type { readEnv } from './env.ts';
import type { Status, StoredAgent } from './store.ts';

export type Deliver = (agent: StoredAgent, messageId: string, out: Outgoing, isSample: boolean) => Promise<Status>;

/**
 * Simulated unless DELIVERY_MODE is "live", and always simulated for a sample
 * story. The webhook belongs to the messaging provider's side, which knows the
 * reader's number and consent. This app stores neither.
 */
export function makeDeliver(env: ReturnType<typeof readEnv>): Deliver {
  return async (agent, messageId, out, isSample) => {
    if (env.DELIVERY_MODE !== 'live' || isSample) return 'simulated';
    if (out.channel === 'in_app') return 'sent';
    const body = JSON.stringify({ messageId, userId: agent.userId, agentId: agent.id, text: out.message.text, button: out.message.button });
    const signature = createHmac('sha256', env.MESSAGING_WEBHOOK_SECRET!).update(body).digest('hex');
    try {
      const res = await fetch(env.MESSAGING_WEBHOOK_URL!, {
        method: 'POST', body, headers: { 'content-type': 'application/json', 'x-signature': `sha256=${signature}` }, signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? 'sent' : 'failed';
    } catch {
      return 'failed';
    }
  };
}
