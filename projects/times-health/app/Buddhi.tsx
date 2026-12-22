"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import s from "./disha.module.css";
import { executeAssistantAction, type AssistantAction } from "./lib/assistantExecution";

type Mode = "chat" | "talk" | "call";
type Source = { id: string; title: string; url: string; route: string };
type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  mode?: string;
  sources?: Source[];
  action?: AssistantAction;
  actionStatus?: string;
  actionBusy?: boolean;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const STARTERS = [
  "Half marathon training",
  "Ghar ka Indian diet plan",
  "Stress & neend ke liye",
  "Maa-baap ki family care",
  "Find sports venues & book a court"
] as const;

const WELCOME: Message = {
  id: "welcome",
  role: "assistant",
  text: "Namaste! Main Disha hoon — aapki sehat ki guiding light, har din.\n\nYoga, ghar ka diet plan, running, sports booking, stress ya maa-baap ki family care — jo bhi sawaal ho, Chat, Talk ya Call mode mein poochhein."
};

function formatClock(sec: number) {
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}

function getSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function Disha() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("chat");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Voice (Talk & Call) state
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [interim, setInterim] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("Tap mic aur Hinglish ya English mein bolein");

  // Live Call state
  const [callActive, setCallActive] = useState(false);
  const [callMuted, setCallMuted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const box = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const restoreFocus = useRef(false);
  const callActiveRef = useRef(false);
  const callMutedRef = useRef(false);
  const speakerOnRef = useRef(true);
  const messagesRef = useRef<Message[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechCtor()));
  }, []);

  useEffect(() => {
    callActiveRef.current = callActive;
  }, [callActive]);

  useEffect(() => {
    callMutedRef.current = callMuted;
  }, [callMuted]);

  useEffect(() => {
    speakerOnRef.current = speakerOn;
  }, [speakerOn]);

  useEffect(() => {
    if (open && mode === "chat") {
      box.current?.focus();
    } else if (!open && restoreFocus.current) {
      restoreFocus.current = false;
      trigger.current?.focus();
    }
  }, [open, mode]);

  useEffect(() => {
    if (open && mode === "chat") {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages, busy, open, mode]);

  useEffect(() => {
    if (!callActive) return;
    const id = setInterval(() => setCallSeconds((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [callActive]);

  const stopSpeech = useCallback(() => {
    try {
      recRef.current?.abort();
    } catch {
      // Ignore abort errors when recognition already stopped.
    }
    recRef.current = null;
    setListening(false);
    setInterim("");
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors.
      }
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      abort.current?.abort();
      stopSpeech();
    };
  }, [stopSpeech]);

  const speakText = useCallback((text: string, onDone?: () => void) => {
    if (!speakerOnRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) {
      onDone?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/\[[a-z]+\]/gi, "").trim();
      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = "en-IN";
      utter.rate = 0.98;
      const voices = window.speechSynthesis.getVoices();
      const indian = voices.find((v) => /en[-_]IN|hi[-_]IN/i.test(v.lang));
      if (indian) utter.voice = indian;
      utter.onstart = () => setSpeaking(true);
      utter.onend = () => {
        setSpeaking(false);
        onDone?.();
      };
      utter.onerror = () => {
        setSpeaking(false);
        onDone?.();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeaking(false);
      onDone?.();
    }
  }, []);

  async function executeAction(messageId: string, action: AssistantAction) {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionBusy: true, actionStatus: undefined } : m))
    );
    try {
      const result = await executeAssistantAction(action);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, actionBusy: false, actionStatus: result } : m))
      );
    } catch (e) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                actionBusy: false,
                actionStatus:
                  e instanceof Error ? e.message : "I could not save this routine. Please try again."
              }
            : m
        )
      );
    }
  }

  const ask = useCallback(
    async (q: string, options?: { speakReply?: boolean; resumeCallAfter?: boolean }) => {
      const clean = q.trim();
      if (!clean || busy) return;
      setQuestion("");
      setBusy(true);
      setError("");
      const history = messagesRef.current
        .filter((m) => m.role === "user")
        .slice(-8)
        .map((m) => m.text);
      setMessages((prev) => [...prev, { id: "u-" + Date.now(), role: "user", text: clean }]);

      const controller = new AbortController();
      abort.current = controller;
      try {
        const res = await fetch("/api/disha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: clean, history }),
          signal: controller.signal
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unavailable");
        const replyMsg: Message = {
          id: "a-" + Date.now(),
          role: "assistant",
          text: data.answer,
          mode: data.mode,
          sources: Array.isArray(data.sources) ? data.sources : [],
          action: data.action?.type === "save_reminder_schedule" ? data.action : undefined
        };
        setMessages((prev) => [...prev, replyMsg]);
        if (options?.speakReply) {
          setVoiceStatus("Disha bol rahi hai…");
          speakText(data.answer, () => {
            if (options.resumeCallAfter && callActiveRef.current && !callMutedRef.current) {
              setVoiceStatus("Call connected · Disha sun rahi hai…");
            } else {
              setVoiceStatus("Tap mic aur agla sawaal bolein");
            }
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Disha abhi connect nahi ho paa rahi hai. Thodi der baad try karein ya services explore karein.");
        }
      } finally {
        if (abort.current === controller) setBusy(false);
      }
    },
    [busy, speakText]
  );

  const startListening = useCallback(
    (forCall = false) => {
      const Ctor = getSpeechCtor();
      if (!Ctor) {
        setVoiceStatus("Is browser mein live mic voice input available nahi hai — neeche quick topics tap karein ya Chat mode use karein.");
        return;
      }
      try {
        recRef.current?.abort();
      } catch {
        // ignore
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
      }
      const rec = new Ctor();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = false;

      let finalTranscript = "";
      rec.onresult = (event) => {
        let interimStr = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript ?? "";
          if (item.isFinal) finalTranscript += text + " ";
          else interimStr += text;
        }
        setInterim((finalTranscript + interimStr).trim());
      };
      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setVoiceStatus("Mic permission allow karein, ya neeche topic tap karein.");
        } else if (ev.error !== "aborted") {
          setVoiceStatus("Awaaz clear nahi aayi — phir se tap karke bolein.");
        }
      };
      rec.onend = () => {
        setListening(false);
        const spoken = finalTranscript.trim();
        setInterim("");
        if (spoken) {
          void ask(spoken, { speakReply: true, resumeCallAfter: forCall });
        } else if (forCall && callActiveRef.current) {
          setVoiceStatus("Call connected · Mic tap karke bolein");
        }
      };

      recRef.current = rec;
      setListening(true);
      setInterim("");
      setVoiceStatus(forCall ? "Call connected · Disha sun rahi hai…" : "Sun rahi hoon… ab bolein");
      try {
        rec.start();
      } catch {
        setListening(false);
        setVoiceStatus("Mic start nahi ho paya — phir se try karein.");
      }
    },
    [ask]
  );

  function stopListening() {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }

  function startCall() {
    setCallActive(true);
    setCallMuted(false);
    setCallSeconds(0);
    setError("");
    setVoiceStatus("Call connected · Disha namaste keh rahi hai…");
    speakText("Namaste! Main Disha hoon, aapki sehat ki guiding light. Aaj main aapki kya madad kar sakti hoon?", () => {
      if (callActiveRef.current && !callMutedRef.current) {
        if (getSpeechCtor()) {
          startListening(true);
        } else {
          setVoiceStatus("Call active · Neeche quick topic tap karein ya helpline dial karein.");
        }
      }
    });
  }

  function endCall() {
    setCallActive(false);
    setCallMuted(false);
    stopSpeech();
    setVoiceStatus("Call ended · Dubara call karne ke liye Start tap karein.");
  }

  function switchMode(next: Mode) {
    if (next !== "call" && callActive) {
      setCallActive(false);
      setCallMuted(false);
    }
    stopSpeech();
    setMode(next);
    setError("");
    if (next === "talk") setVoiceStatus("Tap mic aur Hinglish ya English mein bolein");
    if (next === "call") setVoiceStatus("Disha se hands-free voice call karein ya direct helpline dial karein");
  }

  function close() {
    abort.current?.abort();
    setCallActive(false);
    setCallMuted(false);
    stopSpeech();
    restoreFocus.current = true;
    setBusy(false);
    setOpen(false);
  }

  function resetChat() {
    abort.current?.abort();
    stopSpeech();
    setBusy(false);
    setError("");
    setQuestion("");
    setMessages([WELCOME]);
    if (mode === "chat") box.current?.focus();
  }

  if (path?.includes("/case-study") || path?.includes("/deck")) return null;

  const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.id !== "welcome");
  const latestUser = [...messages].reverse().find((m) => m.role === "user");

  return (
    <aside className={open ? s.dockOpen : s.dock} data-disha-assistant data-buddhi-assistant>
      {open ? (
        <section
          className={s.window}
          aria-label="Disha health assistant"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <header className={s.header}>
            <div className={s.headerTop}>
              <div className={s.headerBrand}>
                <span className={s.avatar} aria-hidden="true">
                  <Sparkles size={19} />
                </span>
                <div className={s.headerTitle}>
                  <strong>
                    Disha <span className={s.liveDot} aria-hidden="true" />
                  </strong>
                  <span>Aapki sehat ki guiding light, har din</span>
                </div>
              </div>
              <div className={s.headerActions}>
                {messages.length > 1 && (
                  <button
                    type="button"
                    className={s.iconBtn}
                    onClick={resetChat}
                    aria-label="New conversation"
                    title="Naya sawaal shuru karein"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className={s.iconBtn}
                  onClick={close}
                  aria-label="Close Disha"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className={s.modeBar} role="tablist" aria-label="Disha interaction modes">
              <button
                type="button"
                role="tab"
                className={s.modeTab}
                aria-selected={mode === "chat"}
                onClick={() => switchMode("chat")}
              >
                <MessageSquare size={15} aria-hidden="true" /> Chat
              </button>
              <button
                type="button"
                role="tab"
                className={s.modeTab}
                aria-selected={mode === "talk"}
                onClick={() => switchMode("talk")}
              >
                <Mic size={15} aria-hidden="true" /> Talk
              </button>
              <button
                type="button"
                role="tab"
                className={s.modeTab}
                aria-selected={mode === "call"}
                onClick={() => switchMode("call")}
              >
                <Phone size={15} aria-hidden="true" /> Call
              </button>
            </div>
          </header>

          {mode === "chat" && (
            <>
              <div className={s.messages} aria-live="polite">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={
                      msg.role === "user"
                        ? s.bubbleUser
                        : msg.mode === "urgent"
                          ? s.bubbleUrgent
                          : s.bubbleAssistant
                    }
                  >
                    <p>{msg.text}</p>
                    {msg.action && (
                      <div className={s.actionCard}>
                        <strong>{msg.action.label}</strong>
                        <ul>
                          {(["move", "water", "sleep"] as const).map((kind) => (
                            <li key={kind}>
                              {{ move: "Movement", water: "Hydration", sleep: "Wind-down" }[kind]} ·{" "}
                              {msg.action!.rules[kind].time}
                            </li>
                          ))}
                        </ul>
                        {msg.actionStatus ? (
                          <p role="status">{msg.actionStatus}</p>
                        ) : (
                          <button
                            type="button"
                            disabled={!!msg.actionBusy}
                            onClick={() => void executeAction(msg.id, msg.action!)}
                          >
                            {msg.actionBusy ? "Saving…" : "Save my routine"}
                          </button>
                        )}
                      </div>
                    )}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className={s.sources}>
                        <span className={s.sourcesLabel}>Verified sources · Open directly</span>
                        {msg.sources.map((src) => (
                          <div key={src.id} className={s.sourceCard}>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={s.sourceLink}
                            >
                              {src.title} <ArrowUpRight size={13} aria-hidden="true" />
                            </a>
                            <a href={src.route} className={s.featurePill}>
                              Open feature
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {messages.length === 1 && !busy && (
                  <div className={s.chips} role="group" aria-label="Suggested topics">
                    {STARTERS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        className={s.chip}
                        disabled={busy}
                        onClick={() => void ask(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {busy && (
                  <div className={s.typing}>
                    <span className={s.dots} aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>Disha dhoondh rahi hai…</span>
                  </div>
                )}

                {error && (
                  <p role="alert" className={s.error}>
                    {error}
                  </p>
                )}
                <div ref={endRef} />
              </div>

              <div className={s.composerWrap}>
                <form
                  className={s.composer}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void ask(question);
                  }}
                >
                  <label htmlFor="disha-question" className={s.srOnly}>
                    Ask Disha
                  </label>
                  <textarea
                    ref={box}
                    id="disha-question"
                    className={s.input}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void ask(question);
                      }
                    }}
                    maxLength={1000}
                    rows={1}
                    placeholder="Disha se poochhein…"
                  />
                  <button
                    type="submit"
                    className={s.sendBtn}
                    disabled={busy || !question.trim()}
                    aria-label="Send message to Disha"
                  >
                    <Send size={17} />
                  </button>
                </form>
                <p className={s.disclaimer}>
                  General wellness guidance only · Medical diagnosis nahi · Chat history save nahi hoti
                </p>
              </div>
            </>
          )}

          {mode === "talk" && (
            <div className={s.stage} data-disha-mode="talk" aria-live="polite">
              <div className={s.voiceOrbWrap}>
                <button
                  type="button"
                  className={listening ? `${s.micOrb} ${s.micOrbActive}` : s.micOrb}
                  onClick={() => (listening ? stopListening() : startListening(false))}
                  aria-label={listening ? "Stop listening" : "Start talking to Disha"}
                  aria-pressed={listening}
                >
                  {listening ? <MicOff size={30} /> : <Mic size={30} />}
                </button>
                <h3 className={s.stageTitle}>
                  {listening ? "Sun rahi hoon…" : speaking ? "Disha bol rahi hai…" : "Talk to Disha"}
                </h3>
                <p className={s.stageSub}>{interim || voiceStatus}</p>
              </div>

              <div className={s.voiceControls}>
                <button
                  type="button"
                  className={s.callBtn}
                  onClick={() => {
                    const next = !speakerOn;
                    setSpeakerOn(next);
                    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                      setSpeaking(false);
                    }
                  }}
                  aria-pressed={speakerOn}
                >
                  {speakerOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {speakerOn ? "Voice reply: On" : "Voice reply: Muted"}
                </button>
              </div>

              {!speechSupported && (
                <p className={s.stageSub}>
                  Tap any quick topic below — Disha bol kar aur text mein jawab degi:
                </p>
              )}

              <div className={s.chips} role="group" aria-label="Voice quick topics">
                {STARTERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className={s.chip}
                    disabled={busy}
                    onClick={() => void ask(q, { speakReply: true })}
                  >
                    {q}
                  </button>
                ))}
              </div>

              {error && (
                <p role="alert" className={s.error}>
                  {error}
                </p>
              )}

              {latestAssistant && (
                <div className={s.transcriptBox}>
                  {latestUser && <small>Aapne kaha: “{latestUser.text}”</small>}
                  <p>{latestAssistant.text}</p>
                  {latestAssistant.sources && latestAssistant.sources.length > 0 && (
                    <div className={s.sources}>
                      {latestAssistant.sources.map((src) => (
                        <div key={src.id} className={s.sourceCard}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={s.sourceLink}
                          >
                            {src.title} <ArrowUpRight size={13} aria-hidden="true" />
                          </a>
                          <a href={src.route} className={s.featurePill}>
                            Open feature
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {mode === "call" && (
            <div className={s.stage} data-disha-mode="call" aria-live="polite">
              <div className={s.voiceOrbWrap}>
                <button
                  type="button"
                  className={callActive ? `${s.micOrb} ${s.micOrbActive}` : s.micOrb}
                  onClick={() => (callActive ? (listening ? stopListening() : startListening(true)) : startCall())}
                  aria-label={callActive ? (listening ? "Pause voice call mic" : "Speak on Disha call") : "Start voice call with Disha"}
                >
                  <PhoneCall size={30} />
                </button>
                {callActive && <span className={s.callTimer}>{formatClock(callSeconds)}</span>}
                <h3 className={s.stageTitle}>
                  {callActive
                    ? speaking
                      ? "Disha is speaking…"
                      : listening
                        ? "Disha is listening…"
                        : "Voice call connected"
                    : "Voice Call with Disha"}
                </h3>
                <p className={s.stageSub}>{interim || voiceStatus}</p>
              </div>

              <div className={s.voiceControls}>
                {!callActive ? (
                  <button
                    type="button"
                    className={`${s.callBtn} ${s.callPrimary}`}
                    onClick={startCall}
                  >
                    <PhoneCall size={16} /> Start voice call
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className={s.callBtn}
                      aria-pressed={callMuted}
                      onClick={() => {
                        const next = !callMuted;
                        setCallMuted(next);
                        if (next) stopListening();
                        else startListening(true);
                      }}
                    >
                      {callMuted ? <MicOff size={16} /> : <Mic size={16} />}
                      {callMuted ? "Unmute" : "Mute"}
                    </button>
                    <button
                      type="button"
                      className={s.callBtn}
                      aria-pressed={!speakerOn}
                      onClick={() => {
                        const next = !speakerOn;
                        setSpeakerOn(next);
                        if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                          window.speechSynthesis.cancel();
                          setSpeaking(false);
                        }
                      }}
                    >
                      {speakerOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      {speakerOn ? "Speaker" : "Silent"}
                    </button>
                    <button type="button" className={s.callEndBtn} onClick={endCall}>
                      <PhoneOff size={16} /> End call
                    </button>
                  </>
                )}
              </div>

              {callActive && (
                <div className={s.chips} role="group" aria-label="Quick call prompts">
                  {STARTERS.slice(0, 2).map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={s.chip}
                      disabled={busy}
                      onClick={() => void ask(q, { speakReply: true, resumeCallAfter: true })}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {latestAssistant && callActive && (
                <div className={s.transcriptBox}>
                  <small>Disha (live transcript)</small>
                  <p>{latestAssistant.text}</p>
                </div>
              )}

              <div className={s.helplines}>
                <span className={s.helplinesLabel}>Direct phone call helplines</span>
                <a href="tel:+919355160275" className={s.helplineLink}>
                  <span>
                    Times Health+ Support Desk
                    <small>Yoga &amp; Diet plans assistance · +91-9355160275</small>
                  </span>
                  <Phone size={17} aria-hidden="true" />
                </a>
                <a href="tel:112" className={`${s.helplineLink} ${s.helplineUrgent}`}>
                  <span>
                    India Emergency Helpline (112)
                    <small>Medical, ambulance or immediate danger</small>
                  </span>
                  <PhoneCall size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </section>
      ) : (
        <button
          ref={trigger}
          type="button"
          className={s.launcher}
          onClick={() => setOpen(true)}
          aria-label="Open Disha assistant"
          title="Disha — Aapki sehat ki guiding light, har din"
        >
          <span className={s.launcherOrb} aria-hidden="true">
            <Sparkles size={15} />
          </span>
          <span className={s.launcherCopy}>
            <span>Disha</span>
            <small>Chat · Talk · Call</small>
          </span>
        </button>
      )}
    </aside>
  );
}
