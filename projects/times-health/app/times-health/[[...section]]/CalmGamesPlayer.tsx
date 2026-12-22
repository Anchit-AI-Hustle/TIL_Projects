"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Play, Pause, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import g from "./calmGames.module.css";

function shuffle<T>(v: T[]): T[] {
  const a = [...v];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const KIND_NOTES = [
  "Aap roz jitna kar paate hain, wahi kaafi hai. Ek chhota kadam bhi aage badhna hai.",
  "You do not have to finish everything today. Rest is also part of staying well.",
  "Slow down your shoulders, unclench your jaw, and take one unhurried breath.",
  "Apna khayal rakhna swarth nahi — yeh aapko aur aapke parivar ko mazboot banata hai.",
  "Quiet progress still counts, even when nobody else sees it.",
  "Let the next two minutes belong only to calm — no notifications, no rush."
];

const CHIME_NOTES = [
  { label: "Sa", freq: 261.63, color: "#e5983b", height: 120 },
  { label: "Re", freq: 293.66, color: "#df6c7d", height: 108 },
  { label: "Ga", freq: 329.63, color: "#4e9ec9", height: 98 },
  { label: "Pa", freq: 392.0, color: "#3d946f", height: 90 },
  { label: "Dha", freq: 440.0, color: "#8e6cc4", height: 82 },
  { label: "Sa'", freq: 523.25, color: "#d67a45", height: 74 }
];

function playTone(freq: number) {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.2);
    setTimeout(() => void ctx.close(), 1300);
  } catch {
    // Ignore audio context restrictions.
  }
}

export default function CalmGamesPlayer({ id, name }: { id: string; name: string }) {
  // 1. Bubble Pop
  const [popped, setPopped] = useState<number[]>([]);

  // 2. Calm Count
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: 16 }, (_, i) => i + 1));
  const [nextNum, setNextNum] = useState(1);

  // 3. Calm Pairs
  const [deck, setDeck] = useState<number[]>([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
  const [openCards, setOpenCards] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  // 4. Sunbeam Catch
  const [beamsCaught, setBeamsCaught] = useState(0);
  const [beamPos, setBeamPos] = useState({ x: 35, y: 45 });

  // 5. Breathing Ring (Bloom) & 18. Trace the Square
  const [breathRunning, setBreathRunning] = useState(false);
  const [breathSec, setBreathSec] = useState(0);

  // 6. Colour Sort
  const initialStones = [
    { id: 1, color: "amber", label: "Amber", bg: "#ffd782", fg: "#5e3d05" },
    { id: 2, color: "sky", label: "Sky", bg: "#b8e1fa", fg: "#164666" },
    { id: 3, color: "sage", label: "Sage", bg: "#bfe6cc", fg: "#18492e" },
    { id: 4, color: "sky", label: "Sky", bg: "#b8e1fa", fg: "#164666" },
    { id: 5, color: "sage", label: "Sage", bg: "#bfe6cc", fg: "#18492e" },
    { id: 6, color: "amber", label: "Amber", bg: "#ffd782", fg: "#5e3d05" },
    { id: 7, color: "sage", label: "Sage", bg: "#bfe6cc", fg: "#18492e" },
    { id: 8, color: "amber", label: "Amber", bg: "#ffd782", fg: "#5e3d05" },
    { id: 9, color: "sky", label: "Sky", bg: "#b8e1fa", fg: "#164666" }
  ];
  const [unsorted, setUnsorted] = useState(initialStones);
  const [pickedStone, setPickedStone] = useState<number | null>(null);
  const [sortHint, setSortHint] = useState("Select a stone, then tap its matching bowl.");

  // 7. Zen Sand & 17. Mirror Mandala canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const [brushColor, setBrushColor] = useState("#f2a72b");

  // 8. Star Connect
  const starPts = [
    { n: 1, x: 45, y: 175 },
    { n: 2, x: 95, y: 110 },
    { n: 3, x: 155, y: 135 },
    { n: 4, x: 195, y: 65 },
    { n: 5, x: 255, y: 95 },
    { n: 6, x: 295, y: 45 },
    { n: 7, x: 335, y: 120 },
    { n: 8, x: 270, y: 170 }
  ];
  const [starsDone, setStarsDone] = useState(0);

  // 9. Gentle Stack
  const [stackLevels, setStackLevels] = useState<number[]>([88]);
  const stackColors = ["#4fa67c", "#7bc1e8", "#f6bd54", "#e78ea0", "#9b87d4", "#5eb59a", "#f29d62"];

  // 10. Kind Notes
  const [noteIdx, setNoteIdx] = useState(0);

  // 11. Rangoli Colours
  const [rangoliColor, setRangoliColor] = useState("#f2a72b");
  const [petals, setPetals] = useState<string[]>(Array(12).fill("#fff3dd"));

  // 12. Picture Tiles (3x3 solvable sliding puzzle)
  const [tiles, setTiles] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 0, 8]);

  // 13. Wind Chimes
  const [lastChime, setLastChime] = useState("Tap any chime bar to play a gentle note.");

  // 14. Spot the Odd One
  const [spotRound, setSpotRound] = useState(1);
  const [oddIdx, setOddIdx] = useState(11);

  // 15. Sky Lanterns
  const [lanterns, setLanterns] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const [wish, setWish] = useState("Shanti");

  // 16. Ripple Pond
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [koi, setKoi] = useState({ x: 55, y: 55 });

  useEffect(() => {
    setOrder(shuffle(Array.from({ length: 16 }, (_, i) => i + 1)));
    setDeck(shuffle([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]));
  }, [id]);

  useEffect(() => {
    if (openCards.length !== 2) return;
    const [a, b] = openCards;
    if (deck[a] === deck[b]) {
      setMatched((prev) => [...prev, a, b]);
      setOpenCards([]);
      return;
    }
    const t = setTimeout(() => setOpenCards([]), 650);
    return () => clearTimeout(t);
  }, [openCards, deck]);

  useEffect(() => {
    if (!breathRunning) return;
    const t = setInterval(() => setBreathSec((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [breathRunning]);

  useEffect(() => {
    if (id !== "sand" && id !== "mandala") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = id === "sand" ? "#f1ddb5" : "#1b2644";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [id]);

  function resetCurrent() {
    setPopped([]);
    setNextNum(1);
    setOrder(shuffle(Array.from({ length: 16 }, (_, i) => i + 1)));
    setDeck(shuffle([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]));
    setOpenCards([]);
    setMatched([]);
    setBeamsCaught(0);
    setBeamPos({ x: 35, y: 45 });
    setBreathRunning(false);
    setBreathSec(0);
    setUnsorted(initialStones);
    setPickedStone(null);
    setSortHint("Select a stone, then tap its matching bowl.");
    setStarsDone(0);
    setStackLevels([88]);
    setNoteIdx(0);
    setPetals(Array(12).fill("#fff3dd"));
    setTiles([1, 2, 3, 4, 5, 6, 7, 0, 8]);
    setSpotRound(1);
    setOddIdx(Math.floor(Math.random() * 16));
    setLanterns([]);
    setRipples([]);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.fillStyle = id === "sand" ? "#f1ddb5" : "#1b2644";
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }
  }

  function getCanvasCoords(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function onCanvasDown(e: PointerEvent<HTMLCanvasElement>) {
    drawingRef.current = true;
    lastPt.current = getCanvasCoords(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onCanvasMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !lastPt.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasCoords(e);
    const prev = lastPt.current;

    if (id === "sand") {
      ctx.strokeStyle = "#b99157";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (const offset of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y + offset);
        ctx.lineTo(pt.x, pt.y + offset);
        ctx.stroke();
      }
    } else if (id === "mandala") {
      const cx = canvasRef.current.width / 2;
      const cy = canvasRef.current.height / 2;
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      const segs = 8;
      for (let i = 0; i < segs; i++) {
        const angle = (i * Math.PI * 2) / segs;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(prev.x - cx, prev.y - cy);
        ctx.lineTo(pt.x - cx, pt.y - cy);
        ctx.stroke();
        ctx.scale(1, -1);
        ctx.beginPath();
        ctx.moveTo(prev.x - cx, prev.y - cy);
        ctx.lineTo(pt.x - cx, pt.y - cy);
        ctx.stroke();
        ctx.restore();
      }
    }
    lastPt.current = pt;
  }

  function onCanvasUp() {
    drawingRef.current = false;
    lastPt.current = null;
  }

  function moveTile(idx: number) {
    const emptyIdx = tiles.indexOf(0);
    const r1 = Math.floor(idx / 3), c1 = idx % 3;
    const r2 = Math.floor(emptyIdx / 3), c2 = emptyIdx % 3;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...tiles];
    [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
    setTiles(next);
  }

  const tilesSolved = tiles.every((v, i) => (i === 8 ? v === 0 : v === i + 1));
  const bloomCycle = breathSec % 12;
  const bloomPhase = !breathRunning ? "Ready" : bloomCycle < 4 ? "Inhale (4s)" : bloomCycle < 6 ? "Hold (2s)" : "Exhale (6s)";
  const traceSide = Math.floor((breathSec % 16) / 4);
  const traceLabels = ["Inhale · Top (4s)", "Hold · Right (4s)", "Exhale · Bottom (4s)", "Hold · Left (4s)"];

  const progressText =
    id === "pop" ? `${popped.length}/30` :
    id === "count" ? `${nextNum - 1}/16` :
    id === "pairs" ? `${matched.length / 2}/6 pairs` :
    id === "catch" ? `${beamsCaught}/10 sunbeams` :
    id === "sort" ? `${9 - unsorted.length}/9 sorted` :
    id === "stars" ? `${starsDone}/8 stars` :
    id === "stack" ? `${stackLevels.length}/7 blocks` :
    id === "spot" ? `Round ${Math.min(5, spotRound)}/5` :
    id === "bloom" || id === "trace" ? `${Math.floor(breathSec / (id === "bloom" ? 12 : 16))} cycles` :
    "Open-ended calm";

  return (
    <div className={g.player} data-game-player={id}>
      <div className={g.head}>
        <div>
          <p className={g.eyebrow}>PLAY IN-APP · NO PRESSURE</p>
          <h3>{name}</h3>
        </div>
        <span className={g.badge} aria-live="polite">{progressText}</span>
      </div>

      {id === "pop" && (
        <>
          <p className={g.desc}>Tap each bubble at your own pace to release tension.</p>
          {popped.length === 30 ? (
            <div className={g.done} role="status">Nicely done. Enjoy a moment of stillness.</div>
          ) : (
            <div className={g.bubbleBoard}>
              {Array.from({ length: 30 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={"Bubble " + (i + 1)}
                  disabled={popped.includes(i)}
                  data-popped={popped.includes(i)}
                  onClick={() => setPopped((v) => (v.includes(i) ? v : [...v, i]))}
                />
              ))}
            </div>
          )}
        </>
      )}

      {id === "count" && (
        <>
          <p className={g.desc}>Tap the numbers in calm order from 1 to 16.</p>
          {nextNum === 17 ? (
            <div className={g.done} role="status">Nicely done. All 16 numbers complete.</div>
          ) : (
            <div className={g.countBoard}>
              {order.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={n < nextNum}
                  data-complete={n < nextNum}
                  aria-label={"Number " + n}
                  onClick={() => { if (n === nextNum) setNextNum((v) => v + 1); }}
                >
                  {n < nextNum ? "✓" : n}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {id === "pairs" && (
        <>
          <p className={g.desc}>Turn over two cards and find all 6 matching nature symbols.</p>
          {matched.length === 12 ? (
            <div className={g.done} role="status">Nicely done. All 6 pairs matched.</div>
          ) : (
            <div className={g.pairBoard}>
              {deck.map((n, i) => {
                const visible = openCards.includes(i) || matched.includes(i);
                return (
                  <button
                    type="button"
                    key={i}
                    disabled={openCards.length === 2 || visible}
                    aria-label={"Card " + (i + 1) + (visible ? ", " + ["Sun", "Leaf", "Moon", "Heart", "Flower", "Star"][n] : "")}
                    data-revealed={visible}
                    onClick={() => setOpenCards((v) => [...v, i])}
                  >
                    {visible ? ["☀", "❧", "☾", "♡", "✿", "☆"][n] : "?"}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {id === "catch" && (
        <>
          <p className={g.desc}>Tap the glowing golden sunbeam as it gently moves across the sky.</p>
          {beamsCaught >= 10 ? (
            <div className={g.done} role="status">10 warm sunbeams collected. Take a slow breath.</div>
          ) : (
            <div className={g.skyBoard}>
              <button
                type="button"
                className={g.sunbeamBtn}
                style={{ left: `${beamPos.x}%`, top: `${beamPos.y}%` }}
                aria-label="Catch sunbeam"
                onClick={() => {
                  setBeamsCaught((v) => v + 1);
                  setBeamPos({ x: 18 + Math.round(Math.random() * 64), y: 22 + Math.round(Math.random() * 56) });
                }}
              />
            </div>
          )}
        </>
      )}

      {id === "bloom" && (
        <>
          <p className={g.desc}>Follow the expanding golden bloom ring: 4s inhale, 2s hold, 6s exhale.</p>
          <div className={g.bloomStage}>
            <div
              className={g.bloomOrb}
              style={{ transform: breathRunning && bloomCycle < 6 ? "scale(1.22)" : "scale(0.88)" }}
            >
              {bloomPhase}
            </div>
            <button
              type="button"
              className={`${g.btn} ${g.btnPrimary}`}
              onClick={() => setBreathRunning((v) => !v)}
            >
              {breathRunning ? <Pause size={16} /> : <Play size={16} />}
              {breathRunning ? "Pause bloom" : "Start breathing ring"}
            </button>
          </div>
        </>
      )}

      {id === "sort" && (
        <>
          <p className={g.desc}>{sortHint}</p>
          {unsorted.length === 0 ? (
            <div className={g.done} role="status">All stones neatly sorted into their bowls.</div>
          ) : (
            <div className={g.sortWrap}>
              <div className={g.stoneRow}>
                {unsorted.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={pickedStone === st.id ? `${g.stoneBtn} ${g.stoneSelected}` : g.stoneBtn}
                    style={{ background: st.bg, color: st.fg }}
                    aria-pressed={pickedStone === st.id}
                    onClick={() => { setPickedStone(st.id); setSortHint(`Now tap the ${st.label} bowl.`); }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className={g.bowlGrid}>
                {([["amber", "Amber bowl"], ["sky", "Sky bowl"], ["sage", "Sage bowl"]] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={g.bowlBtn}
                    onClick={() => {
                      const st = unsorted.find((x) => x.id === pickedStone);
                      if (!st) { setSortHint("Tap a stone first."); return; }
                      if (st.color === key) {
                        setUnsorted((prev) => prev.filter((x) => x.id !== st.id));
                        setPickedStone(null);
                        setSortHint("Nicely placed. Choose the next stone.");
                      } else {
                        setSortHint(`Try the ${st.label} bowl for that stone.`);
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {(id === "sand" || id === "mandala") && (
        <div className={g.canvasWrap}>
          <p className={g.desc}>
            {id === "sand"
              ? "Drag with your finger or mouse to rake smooth parallel grooves in warm zen sand."
              : "Draw anywhere to create an instant 8-way radial mirror mandala."}
          </p>
          {id === "mandala" && (
            <div className={g.palette} role="group" aria-label="Mandala colours">
              {["#f2a72b", "#f28fa0", "#7cc0ee", "#88d4ab", "#d5b8ff"].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={brushColor === c ? `${g.swatch} ${g.swatchActive}` : g.swatch}
                  style={{ background: c }}
                  aria-label={"Colour " + c}
                  onClick={() => setBrushColor(c)}
                />
              ))}
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={480}
            height={240}
            className={g.canvas}
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={onCanvasUp}
            onPointerLeave={onCanvasUp}
          />
        </div>
      )}

      {id === "stars" && (
        <>
          <p className={g.desc}>Tap the stars from 1 to 8 to connect a calm night constellation.</p>
          {starsDone >= 8 && <div className={g.done} role="status">Constellation complete. Look up and breathe.</div>}
          <div className={g.svgStage}>
            <svg viewBox="0 0 380 210" style={{ width: "100%", display: "block", background: "#1b274b" }}>
              {starPts.slice(0, Math.max(0, starsDone - 1)).map((p, i) => (
                <line key={p.n} x1={p.x} y1={p.y} x2={starPts[i + 1].x} y2={starPts[i + 1].y} stroke="#ffe699" strokeWidth="2.5" strokeLinecap="round" />
              ))}
              {starPts.map((p) => {
                const active = p.n <= starsDone;
                const isNext = p.n === starsDone + 1;
                return (
                  <g key={p.n} style={{ cursor: "pointer" }} onClick={() => { if (isNext) setStarsDone(p.n); }}>
                    <circle cx={p.x} cy={p.y} r={isNext ? 15 : 12} fill={active ? "#ffc857" : isNext ? "#ffe9a8" : "#44588c"} />
                    <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill={active || isNext ? "#1b274b" : "#dce6ff"}>{p.n}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}

      {id === "stack" && (
        <>
          <p className={g.desc}>Build a balanced 7-block pastel tower at your own steady rhythm.</p>
          {stackLevels.length >= 7 ? (
            <div className={g.done} role="status">Steady 7-block tower complete.</div>
          ) : (
            <div className={g.stackStage}>
              {[...stackLevels].reverse().map((w, idx) => (
                <div key={idx} className={g.stackRow} style={{ width: `${w}%`, background: stackColors[(stackLevels.length - 1 - idx) % stackColors.length] }} />
              ))}
              <button
                type="button"
                className={`${g.btn} ${g.btnPrimary}`}
                onClick={() => setStackLevels((prev) => [...prev, Math.max(36, prev[prev.length - 1] - 8)])}
              >
                Place next block ({stackLevels.length}/7)
              </button>
            </div>
          )}
        </>
      )}

      {id === "kind" && (
        <>
          <p className={g.desc}>Read a gentle reminder for yourself today.</p>
          <div className={g.noteCard}>
            <blockquote>“{KIND_NOTES[noteIdx]}”</blockquote>
            <div className={g.actions} style={{ justifyContent: "center" }}>
              <button
                type="button"
                className={`${g.btn} ${g.btnPrimary}`}
                onClick={() => setNoteIdx((v) => (v + 1) % KIND_NOTES.length)}
              >
                <Sparkles size={15} /> Next kind note
              </button>
            </div>
          </div>
        </>
      )}

      {id === "rangoli" && (
        <>
          <p className={g.desc}>Pick a festive colour and tap any petal to colour your own Indian Rangoli.</p>
          <div className={g.palette} role="group" aria-label="Rangoli colours">
            {["#f2a72b", "#d9465a", "#4fa67c", "#5098c9", "#9b72cf", "#fff3dd"].map((c) => (
              <button
                key={c}
                type="button"
                className={rangoliColor === c ? `${g.swatch} ${g.swatchActive}` : g.swatch}
                style={{ background: c }}
                aria-label={"Rangoli colour " + c}
                onClick={() => setRangoliColor(c)}
              />
            ))}
          </div>
          <div className={g.svgStage}>
            <svg viewBox="0 0 240 240" style={{ width: "100%", display: "block", background: "#fffaf0" }}>
              {petals.map((fill, i) => (
                <path
                  key={i}
                  d="M120 120 Q138 65 120 26 Q102 65 120 120 Z"
                  fill={fill}
                  stroke="#b5834a"
                  strokeWidth="1.5"
                  transform={`rotate(${i * 30} 120 120)`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setPetals((prev) => prev.map((c, idx) => (idx === i ? rangoliColor : c)))}
                />
              ))}
              <circle cx="120" cy="120" r="18" fill={rangoliColor} stroke="#7d4f12" strokeWidth="2" />
            </svg>
          </div>
        </>
      )}

      {id === "tiles" && (
        <>
          <p className={g.desc}>Tap any tile next to the open space to arrange 1 to 8 in order.</p>
          {tilesSolved ? (
            <div className={g.done} role="status">Picture tiles complete — 1 to 8 in harmony.</div>
          ) : (
            <div className={g.tileBoard}>
              {tiles.map((v, i) => (
                <button
                  key={i}
                  type="button"
                  className={v === 0 ? `${g.tileBtn} ${g.tileEmpty}` : g.tileBtn}
                  disabled={v === 0}
                  onClick={() => moveTile(i)}
                >
                  {v === 0 ? "" : v}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {id === "chimes" && (
        <>
          <p className={g.desc}>{lastChime}</p>
          <div className={g.chimeRow}>
            {CHIME_NOTES.map((n) => (
              <button
                key={n.label}
                type="button"
                className={g.chimeBar}
                style={{ background: n.color, height: n.height }}
                onClick={() => { playTone(n.freq); setLastChime(`Playing chime ${n.label} (${Math.round(n.freq)} Hz)`); }}
              >
                {n.label}
              </button>
            ))}
          </div>
          <div className={g.actions}>
            <button
              type="button"
              className={`${g.btn} ${g.btnPrimary}`}
              onClick={() => {
                CHIME_NOTES.forEach((n, idx) => setTimeout(() => playTone(n.freq), idx * 240));
                setLastChime("Playing gentle pentatonic breeze…");
              }}
            >
              <Volume2 size={16} /> Gentle breeze
            </button>
          </div>
        </>
      )}

      {id === "spot" && (
        <>
          <p className={g.desc}>Find the one circle with a softer shade. No rush.</p>
          {spotRound > 5 ? (
            <div className={g.done} role="status">All 5 calm observation rounds complete.</div>
          ) : (
            <div className={g.spotGrid}>
              {Array.from({ length: 16 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={g.spotBtn}
                  style={{ background: i === oddIdx ? "#b6ddf5" : "#64aedc" }}
                  aria-label={i === oddIdx ? "Subtle shade circle" : "Circle " + (i + 1)}
                  onClick={() => {
                    if (i === oddIdx) {
                      setSpotRound((r) => r + 1);
                      setOddIdx(Math.floor(Math.random() * 16));
                    }
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {id === "lantern" && (
        <>
          <p className={g.desc}>Choose a word and tap anywhere in the night sky to release a glowing lantern.</p>
          <div className={g.actions}>
            {["Shanti", "Gratitude", "Hope", "Rest"].map((w) => (
              <button
                key={w}
                type="button"
                className={wish === w ? `${g.btn} ${g.btnPrimary}` : g.btn}
                onClick={() => setWish(w)}
              >
                {w}
              </button>
            ))}
          </div>
          <div
            className={g.nightStage}
            role="button"
            tabIndex={0}
            aria-label="Tap to release a sky lantern"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width) * 100;
              const y = ((e.clientY - r.top) / r.height) * 100;
              setLanterns((prev) => [...prev.slice(-10), { id: Date.now(), x, y, text: wish }]);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLanterns((prev) => [...prev.slice(-10), { id: Date.now(), x: 25 + Math.random() * 50, y: 78, text: wish }]);
              }
            }}
          >
            {lanterns.map((l) => (
              <span key={l.id} className={g.lanternItem} style={{ left: `${l.x}%`, top: `${l.y}%` }}>
                {l.text}
              </span>
            ))}
          </div>
        </>
      )}

      {id === "pond" && (
        <>
          <p className={g.desc}>Tap the water to send gentle ripples across the pond.</p>
          <div
            className={g.pondStage}
            role="button"
            tabIndex={0}
            aria-label="Tap to make a water ripple"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width) * 100;
              const y = ((e.clientY - r.top) / r.height) * 100;
              setKoi({ x, y });
              setRipples((prev) => [...prev.slice(-8), { id: Date.now(), x, y }]);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                const x = 25 + Math.random() * 50, y = 25 + Math.random() * 50;
                setKoi({ x, y });
                setRipples((prev) => [...prev.slice(-8), { id: Date.now(), x, y }]);
              }
            }}
          >
            {ripples.map((rp) => (
              <span key={rp.id} className={g.ripple} style={{ left: `${rp.x}%`, top: `${rp.y}%` }} />
            ))}
            <span
              style={{
                position: "absolute",
                left: `${koi.x}%`,
                top: `${koi.y}%`,
                transform: "translate(-50%, -50%)",
                width: 24,
                height: 12,
                borderRadius: "50%",
                background: "#f4a336",
                transition: "left 1.2s ease, top 1.2s ease",
                pointerEvents: "none"
              }}
            />
          </div>
        </>
      )}

      {id === "trace" && (
        <>
          <p className={g.desc}>Follow the glowing dot along each edge of the square for 4-4-4-4 box breathing.</p>
          <div className={g.bloomStage}>
            <svg viewBox="0 0 180 180" style={{ width: 170, height: 170 }}>
              <rect x="24" y="24" width="132" height="132" rx="18" fill="#e8f5ee" stroke="#3c8a66" strokeWidth="3" strokeDasharray="6 4" />
              <circle
                cx={traceSide === 0 ? 90 : traceSide === 1 ? 156 : traceSide === 2 ? 90 : 24}
                cy={traceSide === 0 ? 24 : traceSide === 1 ? 90 : traceSide === 2 ? 156 : 90}
                r="10"
                fill="#f2a72b"
              />
              <text x="90" y="95" textAnchor="middle" fontSize="12" fontWeight="800" fill="#184737">
                {breathRunning ? traceLabels[traceSide] : "Ready"}
              </text>
            </svg>
            <button
              type="button"
              className={`${g.btn} ${g.btnPrimary}`}
              onClick={() => setBreathRunning((v) => !v)}
            >
              {breathRunning ? <Pause size={16} /> : <Play size={16} />}
              {breathRunning ? "Pause trace" : "Start square trace"}
            </button>
          </div>
        </>
      )}

      <div className={g.actions}>
        <button type="button" className={g.btn} onClick={resetCurrent}>
          <RotateCcw size={15} /> Play again
        </button>
      </div>
    </div>
  );
}
