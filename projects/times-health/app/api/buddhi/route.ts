import { NextResponse } from "next/server";
import { retrieve, urgent } from "../../lib/buddhiKnowledge";
import { planRoutineConversation } from "../../lib/assistantExecution";

const MAX_BODY_BYTES = 6000;
const MAX_QUESTION_LENGTH = 1000;
const headers = { "Cache-Control": "no-store" };

async function readBody(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";

  const decoder = new TextDecoder("utf-8", { fatal: true });
  let received = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return body + decoder.decode();

      received += value.byteLength;
      if (received > MAX_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  let question: string;
  let requestContext: string[] = [];
  try {
    const raw = await readBody(request);
    if (raw === null) {
      return NextResponse.json({ error: "Question too long" }, { status: 413, headers });
    }
    const body = JSON.parse(raw);
    question = typeof body?.question === "string" ? body.question.trim() : "";
    const history: string[] = Array.isArray(body?.history) ? (body.history as unknown[]).filter((x): x is string => typeof x === "string").slice(-6).map((x: string) => x.slice(0, 500)) : [];
    requestContext = history;
  } catch {
    return NextResponse.json({ error: "Unable to process your question." }, { status: 400, headers });
  }

  if (!question || question.length > MAX_QUESTION_LENGTH) {
    return NextResponse.json(
      { error: "Enter a question of up to 1000 characters." },
      { status: 400, headers },
    );
  }

  if (urgent(question)) {
    return NextResponse.json({
      mode: "urgent",
      answer: "Agar yeh symptoms abhi ho rahe hain ya koi emergency lag rahi hai, toh turant medical help lein. India mein 112 ya apne nazdeeki emergency number par call karein. Agar aap khud ko nuksaan pahunchane ke baare mein soch rahe hain, toh kisi bharosemand insaan se turant baat karein. Is assistant ka intezaar na karein.",
      sources: [],
    }, { headers });
  }


  const routine = planRoutineConversation([...requestContext, question]);
  if (routine) {
    return NextResponse.json({
      ...routine,
      sources: routine.mode === "action" ? [{id:"routine",title:"TimesHealth+ daily routine",url:"https://times-health.anchit-tandon.com/",route:"/times-health/lifeengine"}] : [],
    }, { headers });
  }

  const hits = retrieve(question);
  if (hits.length === 0) {
    return NextResponse.json({
      mode: "retrieval",
      answer: "Abhi mere paas is sawaal ka exact guide nahi hai. Aap yoga, ghar ka Indian diet plan, running, stress, neend, family care ya daily activity ke baare mein poochh sakte hain. Kisi bhi medical concern ke liye doctor se zaroor milein.",
      sources: [],
    }, { headers });
  }

  return NextResponse.json({
    mode: "retrieval",
    answer: hits.map(({ id, text }) => `${text} [${id}]`).join("\n\n"),
    sources: hits.map(({ id, title, url, route }) => ({ id, title, url, route })),
  }, { headers });
}
