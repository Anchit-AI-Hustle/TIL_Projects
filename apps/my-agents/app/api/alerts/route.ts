import { handle, readVisitor } from '../../../lib/http.ts';
import { getStore } from '../../../lib/store.ts';

/** The visitor's delivery log, newest first. */
export const GET = handle(async (request: Request) => {
  const visitor = readVisitor(request);
  return Response.json({ alerts: visitor ? await getStore().listMessages(visitor) : [] });
});
