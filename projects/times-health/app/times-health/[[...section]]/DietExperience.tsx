"use client";
import { useEffect, useState } from "react";
import { Apple, ArrowUpRight, Check, CheckCircle2, Clock, Sparkles, Utensils } from "lucide-react";
import {
  dietComparison,
  dietConditions,
  dietFaqs,
  dietGoals,
  dietJourneySteps,
  dietMealSwaps,
  dietPlans,
  dietSampleDay,
  dietSource
} from "./sourceCatalog";
import s from "./dietExperience.module.css";

const swapStorageKey = "times-health-diet-saved-swaps-v1";

export default function DietExperience() {
  const [goalId, setGoalId] = useState<string>(dietGoals[0].id);
  const [swapId, setSwapId] = useState<string>(dietMealSwaps[0].id);
  const [savedSwaps, setSavedSwaps] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(swapStorageKey) || "[]");
      if (Array.isArray(raw)) {
        setSavedSwaps(raw.filter((id): id is string => typeof id === "string"));
      }
    } catch {
      // Ignore storage restrictions in private browsing modes.
    }
  }, []);

  const activeGoal = dietGoals.find((g) => g.id === goalId) ?? dietGoals[0];
  const activeSwap = dietMealSwaps.find((m) => m.id === swapId) ?? dietMealSwaps[0];
  const isSaved = savedSwaps.includes(activeSwap.id);

  function toggleSavedSwap(id: string) {
    setSavedSwaps((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(swapStorageKey, JSON.stringify(next));
      } catch {
        // Session-only fallback if storage is unavailable.
      }
      return next;
    });
  }

  return (
    <div id="diet-experience" className={s.diet} data-diet-experience="v1">
      <section className={s.panel} aria-label="Personalised diet goals">
        <div>
          <p className={s.eyebrow}>
            <Apple size={15} aria-hidden="true" /> TIMES HEALTH+ DIET · PERSONALISED CARE
          </p>
          <h2 className={s.heading}>Your health, your needs, your nutrition.</h2>
        </div>
        <p className={s.lead}>
          Choose a health goal to see how certified Times Health+ dietitians adapt everyday Indian home-cooked meals around your schedule, cravings and blood reports.
        </p>
        <div className={s.goalTabs} role="group" aria-label="Choose a diet goal">
          {dietGoals.map((goal) => (
            <button
              key={goal.id}
              type="button"
              className={s.goalTab}
              aria-pressed={goal.id === activeGoal.id}
              onClick={() => setGoalId(goal.id)}
            >
              {goal.label}
            </button>
          ))}
        </div>
        <div className={s.goalDetail} aria-live="polite">
          <div className={s.goalCopy}>
            <h3>{activeGoal.headline}</h3>
            <p>{activeGoal.summary}</p>
            <ul className={s.checkList}>
              {activeGoal.points.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={s.conditionsBox}>
            <strong>Specialised plans across 16+ health conditions</strong>
            <div className={s.conditionChips}>
              {dietConditions.map((condition) => (
                <span key={condition}>{condition}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={s.panel} aria-label="Sample Indian meal day and smart meal swapper">
        <div>
          <p className={s.eyebrow}>
            <Utensils size={15} aria-hidden="true" /> HOME-COOKED INDIAN MEALS
          </p>
          <h2 className={s.heading}>What a real Indian day looks like</h2>
        </div>
        <p className={s.lead}>
          No exotic ingredients or crash diets. Plans are built around dal, roti, rice, curd and seasonal sabzis you already cook at home.
        </p>
        <div className={s.split}>
          <article className={s.dayCard}>
            <div className={s.dayMeta}>
              <span className={s.pill}>
                <Clock size={13} aria-hidden="true" /> {dietSampleDay.label}
              </span>
              <span className={s.pill}>{dietSampleDay.fibre}</span>
              <span className={s.pill}>{dietSampleDay.total}</span>
            </div>
            <ul className={s.mealList}>
              {dietSampleDay.meals.map((meal) => (
                <li key={meal.time} className={s.mealItem}>
                  <div>
                    <span className={s.mealTime}>
                      {meal.time} · {meal.slot}
                    </span>
                    <span className={s.mealDish}>{meal.dish}</span>
                  </div>
                  <span className={s.mealKcal}>{meal.kcal}</span>
                </li>
              ))}
            </ul>
            <p className={s.note}>
              Illustrative sample day from Times Health+ Diet Plans. Your dietitian calculates calories, protein and portions around your individual reports.
            </p>
          </article>

          <article className={s.swapCard} aria-label="Interactive meal swapper">
            <div>
              <p className={s.eyebrow}>
                <Sparkles size={14} aria-hidden="true" /> MEAL SWAPPER
              </p>
              <h3 style={{ margin: "6px 0 4px", fontSize: 20 }}>One smart snack swap</h3>
              <p className={s.note}>Tap a swap to see how small everyday switches reduce excess calories without giving up familiar Indian flavours.</p>
            </div>
            <div className={s.swapOptions} role="group" aria-label="Choose a meal swap">
              {dietMealSwaps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={s.swapButton}
                  aria-pressed={item.id === activeSwap.id}
                  onClick={() => setSwapId(item.id)}
                >
                  <div>
                    <strong>{item.swap}</strong>
                    <small>Instead of {item.insteadOf.toLowerCase()}</small>
                  </div>
                  <span className={s.swapBadge}>{item.saves}</span>
                </button>
              ))}
            </div>
            <div className={s.swapSummary} aria-live="polite">
              <strong>
                {activeSwap.swap} · {activeSwap.saves}
              </strong>
              <p>{activeSwap.tip}</p>
              <button
                type="button"
                className={s.swapSave}
                aria-pressed={isSaved}
                onClick={() => toggleSavedSwap(activeSwap.id)}
              >
                <Check size={16} aria-hidden="true" />
                {isSaved ? "Saved to my swap list (" + savedSwaps.length + ")" : "Save this swap on this device"}
              </button>
            </div>
          </article>
        </div>
      </section>

      <section className={s.panel} aria-label="Times Health+ diet programmes">
        <div>
          <p className={s.eyebrow}>DIETITIAN-LED PROGRAMMES</p>
          <h2 className={s.heading}>Choose the level of support you need</h2>
        </div>
        <p className={s.lead}>
          Every programme pairs you 1-on-1 with a certified dietitian, weekly personalised meal plans and daily WhatsApp support. Confirm current fees, No Cost EMI options and free 15-minute call slots on the official Times Health+ page.
        </p>
        <div className={s.planGrid} data-layout="diet-plans">
          {dietPlans.map((plan) => (
            <article
              key={plan.id}
              className={plan.id === "transform" ? `${s.planCard} ${s.planFeatured}` : s.planCard}
              data-diet-plan={plan.id}
            >
              <span className={s.planTag}>{plan.tag}</span>
              <h3>{plan.name}</h3>
              <p>{plan.summary}</p>
              <ul className={s.checkList}>
                {plan.highlights.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <a className={s.planCta} href={plan.source} target="_blank" rel="noopener noreferrer">
                View {plan.name} on Times Health+ <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className={s.panel} aria-label="How your nutrition journey works">
        <div>
          <p className={s.eyebrow}>YOUR NUTRITION JOURNEY</p>
          <h2 className={s.heading}>Four steps from first call to lasting habits</h2>
        </div>
        <div className={s.stepsGrid} data-layout="diet-steps">
          {dietJourneySteps.map((item) => (
            <article key={item.step} className={s.stepCard}>
              <span className={s.stepNum}>{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={s.panel} aria-label="Why choose Times Health+ Diet">
        <div>
          <p className={s.eyebrow}>WHY TIMES HEALTH+ DIET</p>
          <h2 className={s.heading}>Built for real Indian routines</h2>
        </div>
        <div className={s.compareList}>
          <div className={s.compareHead} aria-hidden="true">
            <span>Comparison point</span>
            <span>Times Health+</span>
            <span>Other diet programmes</span>
          </div>
          {dietComparison.map((row) => (
            <div key={row.point} className={s.compareRow}>
              <span className={s.comparePoint}>{row.point}</span>
              <span className={s.compareGood}>Times Health+: {row.timesHealth}</span>
              <span className={s.compareOther}>Others: {row.others}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={s.panel} aria-label="Frequently asked questions about Times Health+ Diet">
        <div>
          <p className={s.eyebrow}>YOUR QUESTIONS, ANSWERED</p>
          <h2 className={s.heading}>Common questions</h2>
        </div>
        <div className={s.faqList}>
          {dietFaqs.map((faq) => (
            <details key={faq.q} className={s.faq}>
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
        <p className={s.note}>
          Diet programme details are informational summaries of{" "}
          <a href={dietSource} target="_blank" rel="noopener noreferrer">
            timeshealthplus.com/TH/diet-plans
          </a>
          . Consult a qualified clinician for medical diagnosis or medication changes.
        </p>
      </section>
    </div>
  );
}
