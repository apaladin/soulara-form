"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";

/* ------------------------------------------------------------------ */
/*  Types & data                                                       */
/* ------------------------------------------------------------------ */

type Sex = "female" | "male" | "";
type Answers = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: string;
  deficiencies: string[];
  activity: string;
};

const GOALS = [
  { id: "energy", emoji: "⚡", label: "More energy", desc: "Beat the afternoon slump" },
  { id: "weight", emoji: "🎯", label: "Manage weight", desc: "Feel good in my body" },
  { id: "muscle", emoji: "💪", label: "Build strength", desc: "Fuel & recover better" },
  { id: "gut", emoji: "🌱", label: "Gut health", desc: "Less bloat, better digestion" },
  { id: "immunity", emoji: "🛡️", label: "Immunity", desc: "Stay resilient year-round" },
  { id: "glow", emoji: "✨", label: "Skin & glow", desc: "Nourish from within" },
];

const DEFICIENCIES = [
  { id: "iron", emoji: "🩸", label: "Iron" },
  { id: "vitd", emoji: "☀️", label: "Vitamin D" },
  { id: "b12", emoji: "🔋", label: "Vitamin B12" },
  { id: "magnesium", emoji: "🌙", label: "Magnesium" },
  { id: "omega3", emoji: "🐟", label: "Omega-3" },
  { id: "protein", emoji: "🍳", label: "Protein" },
  { id: "fibre", emoji: "🌾", label: "Fibre" },
  { id: "none", emoji: "🤷", label: "Not sure" },
];

const ACTIVITY = [
  { id: "low", emoji: "🛋️", label: "Mostly resting", desc: "Desk life, little exercise" },
  { id: "light", emoji: "🚶", label: "Lightly active", desc: "A few walks or workouts weekly" },
  { id: "active", emoji: "🏃", label: "Active", desc: "Exercise most days" },
  { id: "athlete", emoji: "🏋️", label: "Very active", desc: "Intense training or physical job" },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const cmToFtIn = (cm: number) => {
  const totalIn = cm / 2.54;
  const ft = Math.floor(totalIn / 12);
  const inch = Math.round(totalIn - ft * 12);
  return `${ft}'${inch}"`;
};

const ageHint = (a: number) =>
  a < 25 ? "Building lifelong habits early 🌟"
  : a < 40 ? "Prime time to invest in your health 💚"
  : a < 55 ? "Smart nutrition pays off now more than ever 🙌"
  : "Nourishing your best years ahead 🌿";

const weightHint = (w: number) =>
  w < 55 ? "Every body is different — let's fuel yours right."
  : w < 90 ? "Great — we'll tailor portions to match."
  : "Perfect, we'll build a plan that works for you.";

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function HealthQuiz() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");
  const firedConfetti = useRef(false);

  const [a, setA] = useState<Answers>({
    sex: "",
    age: 30,
    heightCm: 170,
    weightKg: 70,
    goal: "",
    deficiencies: [],
    activity: "",
  });

  // Step 0 = welcome, last step = results. Middle = questions.
  const TOTAL_QUESTIONS = 7;
  const isWelcome = step === 0;
  const isResults = step === TOTAL_QUESTIONS + 1;
  const questionIndex = step; // 1..7

  const progress = isWelcome
    ? 0
    : isResults
    ? 100
    : Math.round((questionIndex / TOTAL_QUESTIONS) * 100);

  const go = (next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const canAdvance = (() => {
    switch (step) {
      case 1: return a.sex !== "";
      case 5: return a.goal !== "";
      case 6: return a.deficiencies.length > 0;
      case 7: return a.activity !== "";
      default: return true; // sliders always valid
    }
  })();

  const toggleDeficiency = (id: string) => {
    setA((prev) => {
      if (id === "none") return { ...prev, deficiencies: ["none"] };
      const withoutNone = prev.deficiencies.filter((d) => d !== "none");
      const has = withoutNone.includes(id);
      return {
        ...prev,
        deficiencies: has
          ? withoutNone.filter((d) => d !== id)
          : [...withoutNone, id],
      };
    });
  };

  const fireConfetti = () => {
    if (firedConfetti.current) return;
    firedConfetti.current = true;
    const end = Date.now() + 900;
    const colors = ["#26a678", "#47c493", "#ffcf5c", "#ff7a59"];
    (function frame() {
      confetti({ particleCount: 4, angle: 60, spread: 70, origin: { x: 0 }, colors });
      confetti({ particleCount: 4, angle: 120, spread: 70, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const finish = () => {
    go(TOTAL_QUESTIONS + 1);
    setTimeout(fireConfetti, 250);
  };

  /* ---------- derived results ---------- */
  const results = useMemo(() => computeResults(a), [a]);

  /* ---------------------------------------------------------------- */
  /*  Render helpers                                                   */
  /* ---------------------------------------------------------------- */

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div className="page">
      <div className="brandbar">
        <div className="brand">
          <span className="leaf">
            <LeafIcon />
          </span>
          Soulara
        </div>
        {!isWelcome && !isResults && (
          <span className="step-count">
            {questionIndex} / {TOTAL_QUESTIONS}
          </span>
        )}
      </div>

      {!isWelcome && (
        <div className="progress-wrap">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={step}
          className="card"
          custom={dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* ---------------- WELCOME ---------------- */}
          {isWelcome && (
            <div className="welcome">
              <div className="hero-emoji">🥑</div>
              <h1 className="title">Let&apos;s build your Wellness Blueprint</h1>
              <p className="subtitle">
                Answer 7 quick questions and we&apos;ll craft a nutrition plan
                tailored to your body, goals &amp; lifestyle. Takes ~60 seconds.
              </p>
              <div className="perks">
                <div className="perk"><span className="dot">🎯</span> Personalised to your goals</div>
                <div className="perk"><span className="dot">🔬</span> Backed by nutrition science</div>
                <div className="perk"><span className="dot">🎁</span> Unlock a welcome offer at the end</div>
              </div>
              <div className="nav">
                <button className="btn btn-primary" onClick={() => go(1)}>
                  Start my quiz <ArrowIcon />
                </button>
              </div>
              <div className="trust">🔒 Your answers stay private — this is a demo</div>
            </div>
          )}

          {/* ---------------- Q1: SEX ---------------- */}
          {step === 1 && (
            <>
              <Header
                eyebrow="About you"
                emoji="👋"
                title="First up — what's your biological sex?"
                subtitle="This helps us calculate your nutrient needs accurately."
              />
              <div className="tiles">
                {(["female", "male"] as const).map((s) => (
                  <button
                    key={s}
                    className={`tile ${a.sex === s ? "selected" : ""}`}
                    onClick={() => setA({ ...a, sex: s })}
                  >
                    <span className="big-emoji">{s === "female" ? "🙋‍♀️" : "🙋‍♂️"}</span>
                    <span className="label">{s === "female" ? "Female" : "Male"}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ---------------- Q2: AGE ---------------- */}
          {step === 2 && (
            <>
              <Header
                eyebrow="About you"
                emoji="🎂"
                title="How young are you?"
                subtitle="Slide to your age — your body's needs shift over time."
              />
              <div className="slider-value">
                <span className="num">{a.age}</span>
                <span className="unit">years</span>
                <div className="hint">{ageHint(a.age)}</div>
              </div>
              <Slider
                min={16}
                max={80}
                value={a.age}
                onChange={(v) => setA({ ...a, age: v })}
              />
              <div className="range-ends"><span>16</span><span>80+</span></div>
            </>
          )}

          {/* ---------------- Q3: HEIGHT ---------------- */}
          {step === 3 && (
            <>
              <Header
                eyebrow="About you"
                emoji="📏"
                title="How tall are you?"
                subtitle="We'll use this to right-size your plan."
              />
              <div className="unit-toggle">
                <button className={heightUnit === "cm" ? "active" : ""} onClick={() => setHeightUnit("cm")}>cm</button>
                <button className={heightUnit === "ft" ? "active" : ""} onClick={() => setHeightUnit("ft")}>ft / in</button>
              </div>
              <div className="slider-value">
                {heightUnit === "cm" ? (
                  <>
                    <span className="num">{a.heightCm}</span>
                    <span className="unit">cm</span>
                  </>
                ) : (
                  <span className="num">{cmToFtIn(a.heightCm)}</span>
                )}
              </div>
              <Slider
                min={140}
                max={210}
                value={a.heightCm}
                onChange={(v) => setA({ ...a, heightCm: v })}
              />
              <div className="range-ends"><span>140cm</span><span>210cm</span></div>
            </>
          )}

          {/* ---------------- Q4: WEIGHT ---------------- */}
          {step === 4 && (
            <>
              <Header
                eyebrow="About you"
                emoji="⚖️"
                title="And your current weight?"
                subtitle="No judgement here — just fuelling you right."
              />
              <div className="unit-toggle">
                <button className={weightUnit === "kg" ? "active" : ""} onClick={() => setWeightUnit("kg")}>kg</button>
                <button className={weightUnit === "lb" ? "active" : ""} onClick={() => setWeightUnit("lb")}>lb</button>
              </div>
              <div className="slider-value">
                <span className="num">
                  {weightUnit === "kg" ? a.weightKg : Math.round(a.weightKg * 2.20462)}
                </span>
                <span className="unit">{weightUnit}</span>
                <div className="hint">{weightHint(a.weightKg)}</div>
              </div>
              <Slider
                min={40}
                max={150}
                value={a.weightKg}
                onChange={(v) => setA({ ...a, weightKg: v })}
              />
              <div className="range-ends"><span>40kg</span><span>150kg</span></div>
            </>
          )}

          {/* ---------------- Q5: GOAL ---------------- */}
          {step === 5 && (
            <>
              <Header
                eyebrow="Your goals"
                emoji="🌟"
                title="What matters most to you right now?"
                subtitle="Pick the goal you'd love to make progress on."
              />
              <div className="options">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    className={`option ${a.goal === g.id ? "selected" : ""}`}
                    onClick={() => setA({ ...a, goal: g.id })}
                  >
                    <span className="emoji">{g.emoji}</span>
                    <span>
                      <span className="label">{g.label}</span>
                      <div className="desc">{g.desc}</div>
                    </span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ---------------- Q6: DEFICIENCIES ---------------- */}
          {step === 6 && (
            <>
              <Header
                eyebrow="Your body"
                emoji="🧪"
                title="Anything you feel you're low on?"
                subtitle="Select all that apply — we'll target these in your plan."
              />
              <div className="options two">
                {DEFICIENCIES.map((d) => (
                  <button
                    key={d.id}
                    className={`option ${a.deficiencies.includes(d.id) ? "selected" : ""}`}
                    onClick={() => toggleDeficiency(d.id)}
                  >
                    <span className="emoji">{d.emoji}</span>
                    <span className="label">{d.label}</span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ---------------- Q7: ACTIVITY ---------------- */}
          {step === 7 && (
            <>
              <Header
                eyebrow="Lifestyle"
                emoji="🔥"
                title="How active is your typical week?"
                subtitle="Last one! This sets your energy needs."
              />
              <div className="options">
                {ACTIVITY.map((ac) => (
                  <button
                    key={ac.id}
                    className={`option ${a.activity === ac.id ? "selected" : ""}`}
                    onClick={() => setA({ ...a, activity: ac.id })}
                  >
                    <span className="emoji">{ac.emoji}</span>
                    <span>
                      <span className="label">{ac.label}</span>
                      <div className="desc">{ac.desc}</div>
                    </span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ---------------- RESULTS ---------------- */}
          {isResults && (
            <div>
              <div className="result-hero">
                <span className="badge">✅ Your Blueprint is ready</span>
                <div className="plan-name">{results.planName}</div>
                <p className="plan-sub">{results.planSub}</p>
              </div>

              <div className="stat-row">
                <div className="stat">
                  <div className="k">{results.bmi}</div>
                  <div className="l">BMI · {results.bmiTag}</div>
                </div>
                <div className="stat">
                  <div className="k">{results.calories}</div>
                  <div className="l">kcal / day*</div>
                </div>
                <div className="stat">
                  <div className="k">{results.protein}g</div>
                  <div className="l">protein / day*</div>
                </div>
              </div>

              <div className="rec-list">
                {results.recs.map((r, i) => (
                  <div className="rec" key={i}>
                    <span className="ic">{r.icon}</span>
                    <span>
                      <div className="rt">{r.title}</div>
                      <div className="rd">{r.detail}</div>
                    </span>
                  </div>
                ))}
              </div>

              {results.focusChips.length > 0 && (
                <div className="chips">
                  {results.focusChips.map((c) => (
                    <span className="chip" key={c}>{c}</span>
                  ))}
                </div>
              )}

              <div className="nav">
                <a
                  className="btn btn-primary"
                  href="https://soulara.com.au/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Shop my Soulara plan 🛒
                </a>
              </div>
              <button
                className="helper"
                style={{ width: "100%", background: "none" }}
                onClick={() => {
                  firedConfetti.current = false;
                  go(0);
                }}
              >
                ↺ Retake the quiz
              </button>

              <p className="disclaimer">
                *Estimates only, based on the Mifflin-St Jeor equation for
                demonstration purposes. This demo does not provide medical
                advice — consult a healthcare professional for personal guidance.
              </p>
            </div>
          )}

          {/* ---------------- NAV (questions only) ---------------- */}
          {!isWelcome && !isResults && (
            <>
              <div className="nav">
                <button className="btn btn-ghost" onClick={() => go(step - 1)}>
                  Back
                </button>
                <button
                  className="btn btn-primary"
                  disabled={!canAdvance}
                  onClick={() => (step === TOTAL_QUESTIONS ? finish() : go(step + 1))}
                >
                  {step === TOTAL_QUESTIONS ? "See my Blueprint ✨" : "Continue"}
                  {step !== TOTAL_QUESTIONS && <ArrowIcon />}
                </button>
              </div>
              {!canAdvance && (
                <div className="helper">Pick an option to continue 👆</div>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function Header({
  eyebrow,
  emoji,
  title,
  subtitle,
}: {
  eyebrow: string;
  emoji: string;
  title: string;
  subtitle: string;
}) {
  return (
    <>
      <span className="eyebrow">{emoji} {eyebrow}</span>
      <h2 className="title">{title}</h2>
      <p className="subtitle">{subtitle}</p>
    </>
  );
}

function Slider({
  min,
  max,
  value,
  onChange,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ ["--fill" as string]: `${fill}%` }}
    />
  );
}

function LeafIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M20 4C11 4 4 9 4 17c0 1.2.2 2.3.6 3.4C8 14 13 11 19 10c-4 3-7 6-8.4 10.6C16 20 21 15 21 7c0-1.1-.4-2.2-1-3Z"
        fill="#fff"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Results engine (demo heuristics)                                   */
/* ------------------------------------------------------------------ */

function computeResults(a: Answers) {
  const h = a.heightCm / 100;
  const bmiNum = a.weightKg / (h * h);
  const bmi = bmiNum.toFixed(1);
  const bmiTag =
    bmiNum < 18.5 ? "under" : bmiNum < 25 ? "healthy" : bmiNum < 30 ? "above" : "high";

  // Mifflin-St Jeor BMR
  const s = a.sex === "male" ? 5 : -161;
  const bmr = 10 * a.weightKg + 6.25 * a.heightCm - 5 * a.age + s;
  const activityFactor =
    a.activity === "low" ? 1.3
    : a.activity === "light" ? 1.45
    : a.activity === "active" ? 1.65
    : a.activity === "athlete" ? 1.85
    : 1.4;
  const calories = Math.round((bmr * activityFactor) / 10) * 10;
  const protein = Math.round(a.weightKg * (a.goal === "muscle" ? 1.8 : 1.3));

  const goalMeta: Record<string, { name: string; sub: string; icon: string; rec: string }> = {
    energy: {
      name: "The All-Day Energy Plan",
      sub: "Steady, slow-release fuel to keep you powered from sunrise to sunset.",
      icon: "⚡",
      rec: "Low-GI wholegrains & iron-rich greens to avoid energy crashes.",
    },
    weight: {
      name: "The Balanced Body Plan",
      sub: "Satisfying, portion-smart meals that keep you full and on track.",
      icon: "🎯",
      rec: "High-fibre, high-protein meals to stay fuller for longer.",
    },
    muscle: {
      name: "The Strength & Recovery Plan",
      sub: "Protein-forward meals engineered to help you build and bounce back.",
      icon: "💪",
      rec: "Complete plant proteins spread across your day for muscle repair.",
    },
    gut: {
      name: "The Happy Gut Plan",
      sub: "Fibre and ferment-rich meals to soothe digestion and reduce bloat.",
      icon: "🌱",
      rec: "Prebiotic fibre & fermented foods to feed your microbiome.",
    },
    immunity: {
      name: "The Resilience Plan",
      sub: "Antioxidant-packed meals to help you stay strong all year round.",
      icon: "🛡️",
      rec: "Vitamin C, zinc & colourful veg to support your immune system.",
    },
    glow: {
      name: "The Radiance Plan",
      sub: "Skin-loving healthy fats and antioxidants for a glow from within.",
      icon: "✨",
      rec: "Omega-3s and vitamin-E rich foods to nourish skin.",
    },
  };

  const meta = goalMeta[a.goal] ?? goalMeta.energy;

  const defLabels: Record<string, { icon: string; title: string; detail: string }> = {
    iron: { icon: "🩸", title: "Boost your iron", detail: "Lentils, tofu & leafy greens paired with vitamin C for absorption." },
    vitd: { icon: "☀️", title: "Top up vitamin D", detail: "Fortified foods & sensible sunlight to support mood and bones." },
    b12: { icon: "🔋", title: "Cover your B12", detail: "Fortified plant milks or a B12 supplement for steady energy." },
    magnesium: { icon: "🌙", title: "More magnesium", detail: "Nuts, seeds & dark chocolate to aid sleep and muscle relaxation." },
    omega3: { icon: "🐟", title: "Add omega-3s", detail: "Flax, chia & walnuts for heart, brain and skin health." },
    protein: { icon: "🍳", title: "Lift your protein", detail: "Legumes, tofu and tempeh spread evenly through the day." },
    fibre: { icon: "🌾", title: "Grow your fibre", detail: "Wholegrains, beans and veg to support digestion." },
  };

  const recs: { icon: string; title: string; detail: string }[] = [
    { icon: meta.icon, title: `Tailored for your goal`, detail: meta.rec },
  ];
  a.deficiencies
    .filter((d) => d !== "none")
    .slice(0, 3)
    .forEach((d) => defLabels[d] && recs.push(defLabels[d]));
  if (recs.length === 1) {
    recs.push({
      icon: "🥗",
      title: "A balanced foundation",
      detail: "A rainbow of whole plant foods to cover your daily essentials.",
    });
  }

  const focusChips = a.deficiencies
    .filter((d) => d !== "none" && defLabels[d])
    .map((d) => `${defLabels[d].icon} ${DEFICIENCIES.find((x) => x.id === d)?.label}`);

  return {
    planName: meta.name,
    planSub: meta.sub,
    bmi,
    bmiTag,
    calories,
    protein,
    recs,
    focusChips,
  };
}
