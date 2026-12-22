"use client";
import { useEffect, useState } from "react";
import { useExperience } from "./ExperiencePreferences";
import css from "./immersive.module.css";

const TECHNIQUES = [
  {
    id: "box",
    name: "Box Breathing (4-4-4-4)",
    goal: "Steady focus & calm nervous system",
    phases: [
      { label: "Breathe in", secs: 4, expand: true },
      { label: "Hold gently", secs: 4, expand: true },
      { label: "Breathe out", secs: 4, expand: false },
      { label: "Hold empty", secs: 4, expand: false }
    ]
  },
  {
    id: "478",
    name: "4-7-8 Sleep Breath",
    goal: "Evening wind-down & restful sleep",
    phases: [
      { label: "Breathe in", secs: 4, expand: true },
      { label: "Hold gently", secs: 7, expand: true },
      { label: "Slow exhale", secs: 8, expand: false }
    ]
  },
  {
    id: "anulom",
    name: "Anulom Vilom (4-4-6)",
    goal: "Traditional yogic balance & mental clarity",
    phases: [
      { label: "Left nostril in", secs: 4, expand: true },
      { label: "Hold gently", secs: 4, expand: true },
      { label: "Right nostril out", secs: 6, expand: false },
      { label: "Right nostril in", secs: 4, expand: true },
      { label: "Hold gently", secs: 4, expand: true },
      { label: "Left nostril out", secs: 6, expand: false }
    ]
  },
  {
    id: "coherent",
    name: "Coherent Breath (5-5)",
    goal: "Daily stress reset & steady rhythm",
    phases: [
      { label: "Breathe in", secs: 5, expand: true },
      { label: "Breathe out", secs: 5, expand: false }
    ]
  }
] as const;

export default function ImmersivePractice({ theme }: { theme: "yoga" | "loosenup" }) {
  const { mode } = useExperience();
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(120);
  const [techId, setTechId] = useState<string>(TECHNIQUES[0].id);
  const [angle, setAngle] = useState(0);
  const [pose, setPose] = useState(0);
  const yoga = theme === "yoga";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (!document.hidden) setElapsed((v) => v + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (elapsed >= duration) setRunning(false);
  }, [elapsed, duration]);

  const tech = TECHNIQUES.find((t) => t.id === techId) ?? TECHNIQUES[0];
  const cycleSecs = tech.phases.reduce((sum, p) => sum + p.secs, 0);
  const inCycle = elapsed % cycleSecs;
  let acc = 0;
  let activePhase: (typeof tech.phases)[number] = tech.phases[0];
  let phaseLeft = tech.phases[0].secs;
  for (const p of tech.phases) {
    if (inCycle < acc + p.secs) {
      activePhase = p;
      phaseLeft = acc + p.secs - inCycle;
      break;
    }
    acc += p.secs;
  }
  const completedCycles = Math.floor(elapsed / cycleSecs);
  const reduced = mode === "essential";

  return (
    <section
      id={yoga ? "posture-guide" : "breathing-exercises"}
      className={css.panel}
      data-immersive-practice={theme}
    >
      <div>
        <small>{yoga ? "GUIDED PRACTICE" : "GUIDED BREATHING EXERCISES"}</small>
        <h2>{yoga ? "Explore movement in space" : "Breathing studio · 4 proven rhythms"}</h2>
        <p>
          {yoga
            ? "Rotate the stylised posture model to explore its shape. This is an illustrative guide, not a posture assessment."
            : `${tech.goal}. Follow the gentle rhythm if comfortable; stop if you feel dizzy.`}
        </p>
      </div>

      {!yoga && (
        <div className={css.controls} role="group" aria-label="Breathing techniques">
          {TECHNIQUES.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={techId === t.id}
              onClick={() => {
                setTechId(t.id);
                setRunning(false);
                setElapsed(0);
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      <div
        className={css.stage}
        data-running={running && !reduced}
        data-phase={activePhase.expand ? "Breathe in" : "Breathe out"}
      >
        {yoga ? (
          <div className={css.model} style={{ transform: `rotateY(${angle}deg)` }} data-pose={pose}>
            <i className={css.head} />
            <i className={css.torso} />
            <i className={css.armLeft} />
            <i className={css.armRight} />
            <i className={css.legLeft} />
            <i className={css.legRight} />
          </div>
        ) : (
          <div className={css.orb}>
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {yoga ? (
        <>
          <label>
            Rotate model{" "}
            <input
              type="range"
              min="-180"
              max="180"
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
          </label>
          <div className={css.controls}>
            {["Standing", "Arms raised"].map((label, i) => (
              <button key={label} type="button" aria-pressed={pose === i} onClick={() => setPose(i)}>
                {label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div aria-live="polite" style={{ fontWeight: 700 }}>
            {running
              ? `${activePhase.label} · ${phaseLeft}s`
              : elapsed >= duration
                ? "Session complete · Take a moment"
                : `${tech.name} · Ready`}{" "}
            · {elapsed}s / {duration}s ({completedCycles} cycles)
          </div>
          <div className={css.controls}>
            <button
              type="button"
              onClick={() => {
                if (elapsed >= duration) setElapsed(0);
                setRunning((v) => !v);
              }}
            >
              {running ? "Pause" : elapsed ? "Resume" : "Start breathing"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setElapsed(0);
              }}
            >
              Reset
            </button>
            {([60, 120, 300] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                aria-pressed={duration === sec}
                onClick={() => {
                  setDuration(sec);
                  setRunning(false);
                  setElapsed(0);
                }}
              >
                {sec / 60} min
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
