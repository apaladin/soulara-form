"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { playPop, playCollect, playWin, setMuted, unlockAudio } from "./sfx";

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
  { id: "energy", emoji: "⚡", label: "More energy", desc: "Beat the afternoon slump", cheer: "Let's supercharge your day!" },
  { id: "weight", emoji: "🎯", label: "Manage weight", desc: "Feel good in my body", cheer: "Balance mode: on!" },
  { id: "muscle", emoji: "💪", label: "Build strength", desc: "Fuel & recover better", cheer: "Time to build strength!" },
  { id: "gut", emoji: "🌱", label: "Gut health", desc: "Less bloat, better digestion", cheer: "Happy gut, happy you!" },
  { id: "immunity", emoji: "🛡️", label: "Immunity", desc: "Stay resilient year-round", cheer: "Building your shield!" },
  { id: "glow", emoji: "✨", label: "Skin & glow", desc: "Nourish from within", cheer: "Glow-up loading…" },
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
  { id: "low", emoji: "🛋️", label: "Mostly resting", desc: "Desk life, little exercise", cheer: "Rest is part of the plan" },
  { id: "light", emoji: "🚶", label: "Lightly active", desc: "A few walks or workouts weekly", cheer: "Every step counts!" },
  { id: "active", emoji: "🏃", label: "Active", desc: "Exercise most days", cheer: "Love the momentum!" },
  { id: "athlete", emoji: "🏋️", label: "Very active", desc: "Intense training or physical job", cheer: "Beast mode — respect!" },
];

const SEX_CHEER: Record<string, string> = {
  female: "Perfect — tailoring everything to you! 🙌",
  male: "Perfect — tailoring everything to you! 🙌",
};

/* encouraging line shown when each ingredient is collected on slider rounds */
const COLLECT_CHEER: Record<number, string> = {
  2: "Age locked in — nice! 🎂",
  3: "Height noted, looking good! 📏",
  4: "Got it — every body's welcome 💪",
  6: "Power-ups equipped! 🧪",
};

/* the 7 collectible ingredients that build your bowl — one per question */
const INGREDIENTS = ["🥬", "🍓", "🥑", "🍌", "🥜", "🫐", "🍯"];

const FLOATIES = ["🥑", "🥦", "🍓", "🥕", "🍋", "🫐", "🥬", "🍊", "🌿", "💧", "🥝", "🍅"];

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

const ageEmoji = (a: number) =>
  a < 23 ? "🧒" : a < 33 ? "🧑" : a < 45 ? "👩‍💼" : a < 58 ? "🧑‍🦳" : "🧓";

const heightEmoji = (cm: number) => (cm < 160 ? "🙂" : cm < 180 ? "🧍" : "🦒");

const weightHint = (w: number) =>
  w < 55 ? "Every body is different — let's fuel yours right."
  : w < 90 ? "Great — we'll tailor portions to match."
  : "Perfect, we'll build a plan that works for you.";

const SINGLE_SELECT = [1, 5, 7]; // steps that auto-advance on tap

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function HealthQuiz() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [heightUnit, setHeightUnit] = useState<"cm" | "ft">("cm");
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");

  // game state
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [floaters, setFloaters] = useState<{ id: number; text: string }[]>([]);
  const [reaction, setReaction] = useState<{ emoji: string; msg: string; n: number } | null>(null);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const floatId = useRef(0);
  const advancing = useRef(false);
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

  const TOTAL_QUESTIONS = 7;
  const isWelcome = step === 0;
  const isResults = step === TOTAL_QUESTIONS + 1;
  const questionIndex = step;
  const level = doneSteps.length; // 0..7
  const progress = isWelcome ? 0 : isResults ? 100 : Math.round((questionIndex / TOTAL_QUESTIONS) * 100);

  const go = (next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleSound = () => {
    setSoundOn((v) => {
      const nv = !v;
      setMuted(!nv);
      if (nv) unlockAudio();
      return nv;
    });
  };

  /* ---------- effects ---------- */
  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => setReaction(null), 1250);
    return () => clearTimeout(t);
  }, [reaction]);

  /* ---------- fun helpers ---------- */
  const originOf = (e?: { clientX: number; clientY: number }) =>
    e && typeof window !== "undefined"
      ? { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight }
      : { x: 0.5, y: 0.5 };

  const burst = (e?: { clientX: number; clientY: number }) => {
    const colors = ["#26a678", "#47c493", "#ffcf5c", "#ff7a59"];
    confetti({ particleCount: 24, spread: 62, startVelocity: 28, scalar: 0.85, ticks: 90, gravity: 1.1, origin: originOf(e), colors });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
  };

  /* rain the *chosen* emoji as confetti + a splash of brand colour */
  const emojiBurst = (emoji: string, e?: { clientX: number; clientY: number }) => {
    const origin = originOf(e);
    const colors = ["#26a678", "#47c493", "#ffcf5c", "#ff7a59"];
    try {
      const shape = (confetti as unknown as { shapeFromText: (o: { text: string; scalar: number }) => unknown }).shapeFromText({ text: emoji, scalar: 2.4 });
      confetti({ shapes: [shape as never], scalar: 2.4, particleCount: 16, spread: 75, startVelocity: 34, gravity: 1.05, ticks: 140, origin });
    } catch {
      /* older canvas-confetti without shapeFromText — colour burst is enough */
    }
    confetti({ particleCount: 20, spread: 60, startVelocity: 26, scalar: 0.8, ticks: 90, gravity: 1.1, origin, colors });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([10, 30, 14]);
  };

  /* selection-specific encouragement: emoji rain + a tailored pop-up */
  const celebrate = (e: React.MouseEvent, emoji: string, msg: string) => {
    emojiBurst(emoji, e);
    setReaction({ emoji, msg, n: doneSteps.length + 1 });
  };

  const addFloater = (text: string) => {
    const id = floatId.current++;
    setFloaters((f) => [...f, { id, text }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 950);
  };

  /* award XP + collect the ingredient for a step (once) */
  const award = (s: number) => {
    if (doneSteps.includes(s)) return;
    const gain = 50 + streak * 10;
    setDoneSteps((prev) => [...prev, s]);
    setXp((x) => x + gain);
    setStreak((st) => st + 1);
    addFloater(`+${gain} XP`);
    playCollect();
  };

  const advanceFrom = (s: number) => {
    if (s === TOTAL_QUESTIONS) finish();
    else go(s + 1);
  };

  /* single-select: tap an option → tailored celebration → auto-advance */
  const chooseAndGo = (e: React.MouseEvent, s: number, id: string, emoji: string, msg: string, apply: () => void) => {
    if (advancing.current) return;
    advancing.current = true;
    apply();
    celebrate(e, emoji, msg);
    award(s);
    setLockedId(id);
    setTimeout(() => {
      setLockedId(null);
      advancing.current = false;
      advanceFrom(s);
    }, 880);
  };

  /* slider / multi-select: explicit "collect" button */
  const collectAndGo = (e: React.MouseEvent, s: number, emoji: string, msg: string) => {
    celebrate(e, emoji, msg);
    award(s);
    setTimeout(() => advanceFrom(s), 880);
  };

  const toggleDeficiency = (id: string) => {
    setA((prev) => {
      if (id === "none") return { ...prev, deficiencies: ["none"] };
      const withoutNone = prev.deficiencies.filter((d) => d !== "none");
      const has = withoutNone.includes(id);
      return { ...prev, deficiencies: has ? withoutNone.filter((d) => d !== id) : [...withoutNone, id] };
    });
  };

  const bigConfetti = () => {
    if (firedConfetti.current) return;
    firedConfetti.current = true;
    const end = Date.now() + 1200;
    const colors = ["#26a678", "#47c493", "#ffcf5c", "#ff7a59"];
    confetti({ particleCount: 160, spread: 100, startVelocity: 48, origin: { y: 0.4 }, colors });
    (function frame() {
      confetti({ particleCount: 6, angle: 60, spread: 80, origin: { x: 0 }, colors });
      confetti({ particleCount: 6, angle: 120, spread: 80, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const finish = () => {
    go(TOTAL_QUESTIONS + 1);
    setTimeout(() => {
      bigConfetti();
      playWin();
    }, 250);
  };

  const restart = () => {
    firedConfetti.current = false;
    setXp(0);
    setStreak(0);
    setDoneSteps([]);
    setA({ sex: "", age: 30, heightCm: 170, weightKg: 70, goal: "", deficiencies: [], activity: "" });
    go(0);
  };

  const results = useMemo(() => computeResults(a), [a]);

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 70 : -70, opacity: 0, scale: 0.96 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d > 0 ? -70 : 70, opacity: 0, scale: 0.96 }),
  };
  const spring = { type: "spring" as const, stiffness: 320, damping: 30, mass: 0.7 };

  return (
    <div className="page">
      {/* background */}
      <div className="aurora"><span className="b1" /><span className="b2" /><span className="b3" /></div>
      <div className="floaties">
        {FLOATIES.map((f, i) => (
          <span key={i} className="floatie" style={{
            left: `${(i * 8.3 + 4) % 96}%`, top: `${(i * 37) % 90}%`,
            animationDuration: `${7 + (i % 5) * 2}s`, animationDelay: `${(i % 6) * -1.3}s`,
            fontSize: `${22 + (i % 4) * 7}px`, opacity: 0.4 + (i % 3) * 0.08,
          }}>{f}</span>
        ))}
      </div>

      <div className="brandbar">
        <div className="brand"><span className="leaf"><LeafIcon /></span>Soulara</div>
        <div className="brandbar-right">
          {!isWelcome && !isResults && <span className="step-count">{questionIndex} / {TOTAL_QUESTIONS}</span>}
          <button className="sound-toggle" onClick={toggleSound} aria-label={soundOn ? "Mute sound" : "Unmute sound"} title={soundOn ? "Sound on" : "Sound off"}>
            {soundOn ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      {/* HUD + progress + ingredient tray */}
      {!isWelcome && (
        <>
          <div className="hud">
            <motion.span className="pill xp" key={xp} initial={{ scale: 1 }} animate={{ scale: [1.18, 1] }} transition={{ duration: 0.3 }}>
              <span className="ic">⭐</span> {xp} XP
            </motion.span>
            <span className="pill level">🏅 Lvl {level}</span>
            {streak >= 2 && <span className="pill streak">🔥 {streak} streak</span>}
          </div>

          <div className="progress-track">
            <div className="progress-wrap"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
            <motion.div className="mascot" style={{ left: `${progress}%` }}
              animate={{ y: [0, -5, 0], rotate: [-6, 6, -6] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}>
              {isResults ? "🎉" : "🥑"}
            </motion.div>
          </div>

          <div className="tray">
            {INGREDIENTS.map((ing, i) => {
              const filled = doneSteps.includes(i + 1);
              return (
                <motion.div key={i} className={`slot ${filled ? "filled" : ""}`}
                  animate={filled ? { scale: [0.5, 1.25, 1] } : { scale: 1 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                  {filled ? ing : <span className="ghost">{ing}</span>}
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} className="card" custom={dir} variants={variants}
          initial="enter" animate="center" exit="exit" transition={spring}>

          {/* ---------------- WELCOME ---------------- */}
          {isWelcome && (
            <div className="welcome">
              <div className="hero-emoji">🥣</div>
              <h1 className="title">Build Your Wellness Bowl</h1>
              <p className="subtitle">
                A 60-second game: answer 7 quick questions, collect an ingredient
                for each, and unlock your personalised nutrition bowl. 🎮
              </p>
              <div className="perks">
                <div className="perk"><span className="dot">🍓</span> Collect all 7 ingredients</div>
                <div className="perk"><span className="dot">⭐</span> Earn XP &amp; level up as you go</div>
                <div className="perk"><span className="dot">🏆</span> Unlock your custom bowl + a welcome offer</div>
              </div>
              <div className="nav">
                <button className="btn btn-primary" onClick={() => { unlockAudio(); playPop(); go(1); }}>
                  Let&apos;s play <span className="arrow-nudge"><ArrowIcon /></span>
                </button>
              </div>
              <div className="trust">🔒 Just tap to answer — your data stays private (demo)</div>
            </div>
          )}

          {/* ---------------- Q1: SEX (auto-advance) ---------------- */}
          {step === 1 && (
            <>
              <Header eyebrow="Round 1 · About you" emoji="👋" title="What's your biological sex?" subtitle="Tap to choose — we'll jump to the next round automatically." />
              <div className="tiles">
                {(["female", "male"] as const).map((s) => (
                  <button key={s} className={`tile ${a.sex === s ? "selected" : ""} ${lockedId === s ? "locked" : ""}`}
                    onClick={(e) => chooseAndGo(e, 1, s, s === "female" ? "🙋‍♀️" : "🙋‍♂️", SEX_CHEER[s], () => setA({ ...a, sex: s }))}>
                    <span className="big-emoji">{s === "female" ? "🙋‍♀️" : "🙋‍♂️"}</span>
                    <span className="label">{s === "female" ? "Female" : "Male"}</span>
                  </button>
                ))}
              </div>
              <BackLink step={step} go={go} />
            </>
          )}

          {/* ---------------- Q2: AGE ---------------- */}
          {step === 2 && (
            <>
              <Header eyebrow="Round 2 · About you" emoji="🎂" title="How young are you?" subtitle="Slide to your age, then grab your ingredient." />
              <ReactiveEmoji emoji={ageEmoji(a.age)} />
              <div className="slider-value"><span className="num">{a.age}</span><span className="unit">years</span><div className="hint">{ageHint(a.age)}</div></div>
              <Slider min={16} max={80} value={a.age} onChange={(v) => setA({ ...a, age: v })} />
              <div className="range-ends"><span>16</span><span>80+</span></div>
              <CollectNav step={step} onCollect={collectAndGo} go={go} emoji={INGREDIENTS[step - 1]} msg={COLLECT_CHEER[step]} />
            </>
          )}

          {/* ---------------- Q3: HEIGHT ---------------- */}
          {step === 3 && (
            <>
              <Header eyebrow="Round 3 · About you" emoji="📏" title="How tall are you?" subtitle="We'll right-size your bowl." />
              <ReactiveEmoji emoji={heightEmoji(a.heightCm)} />
              <div className="unit-toggle">
                <button className={heightUnit === "cm" ? "active" : ""} onClick={() => setHeightUnit("cm")}>cm</button>
                <button className={heightUnit === "ft" ? "active" : ""} onClick={() => setHeightUnit("ft")}>ft / in</button>
              </div>
              <div className="slider-value">
                {heightUnit === "cm" ? (<><span className="num">{a.heightCm}</span><span className="unit">cm</span></>) : (<span className="num">{cmToFtIn(a.heightCm)}</span>)}
              </div>
              <Slider min={140} max={210} value={a.heightCm} onChange={(v) => setA({ ...a, heightCm: v })} />
              <div className="range-ends"><span>140cm</span><span>210cm</span></div>
              <CollectNav step={step} onCollect={collectAndGo} go={go} emoji={INGREDIENTS[step - 1]} msg={COLLECT_CHEER[step]} />
            </>
          )}

          {/* ---------------- Q4: WEIGHT ---------------- */}
          {step === 4 && (
            <>
              <Header eyebrow="Round 4 · About you" emoji="⚖️" title="And your current weight?" subtitle="No judgement — just fuelling you right." />
              <ReactiveEmoji emoji="💪" />
              <div className="unit-toggle">
                <button className={weightUnit === "kg" ? "active" : ""} onClick={() => setWeightUnit("kg")}>kg</button>
                <button className={weightUnit === "lb" ? "active" : ""} onClick={() => setWeightUnit("lb")}>lb</button>
              </div>
              <div className="slider-value"><span className="num">{weightUnit === "kg" ? a.weightKg : Math.round(a.weightKg * 2.20462)}</span><span className="unit">{weightUnit}</span><div className="hint">{weightHint(a.weightKg)}</div></div>
              <Slider min={40} max={150} value={a.weightKg} onChange={(v) => setA({ ...a, weightKg: v })} />
              <div className="range-ends"><span>40kg</span><span>150kg</span></div>
              <CollectNav step={step} onCollect={collectAndGo} go={go} emoji={INGREDIENTS[step - 1]} msg={COLLECT_CHEER[step]} />
            </>
          )}

          {/* ---------------- Q5: GOAL (auto-advance) ---------------- */}
          {step === 5 && (
            <>
              <Header eyebrow="Round 5 · Your quest" emoji="🌟" title="What's your #1 goal?" subtitle="Tap the one you'd love to win at." />
              <div className="options">
                {GOALS.map((g) => (
                  <button key={g.id} className={`option ${a.goal === g.id ? "selected" : ""} ${lockedId === g.id ? "locked" : ""}`}
                    onClick={(e) => chooseAndGo(e, 5, g.id, g.emoji, `${g.cheer} ${g.emoji}`, () => setA({ ...a, goal: g.id }))}>
                    <span className="emoji">{g.emoji}</span>
                    <span><span className="label">{g.label}</span><div className="desc">{g.desc}</div></span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
              <BackLink step={step} go={go} />
            </>
          )}

          {/* ---------------- Q6: DEFICIENCIES (multi) ---------------- */}
          {step === 6 && (
            <>
              <Header eyebrow="Round 6 · Power-ups" emoji="🧪" title="Anything you're running low on?" subtitle="Tap all that apply — then collect your ingredient." />
              <div className="options two">
                {DEFICIENCIES.map((d) => (
                  <button key={d.id} className={`option ${a.deficiencies.includes(d.id) ? "selected" : ""}`}
                    onClick={(e) => {
                      const adding = !a.deficiencies.includes(d.id);
                      if (adding) emojiBurst(d.emoji, e); else burst(e);
                      playPop();
                      toggleDeficiency(d.id);
                    }}>
                    <span className="emoji">{d.emoji}</span>
                    <span className="label">{d.label}</span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
              <div className="nav">
                <button className="btn btn-ghost" onClick={() => go(step - 1)}>Back</button>
                <button className="btn btn-primary" disabled={a.deficiencies.length === 0} onClick={(e) => collectAndGo(e, 6, "🧪", COLLECT_CHEER[6])}>
                  Collect ingredient 🧺
                </button>
              </div>
              {a.deficiencies.length === 0 && <div className="tap-hint">Pick at least one 👆</div>}
            </>
          )}

          {/* ---------------- Q7: ACTIVITY (auto-advance → finish) ---------------- */}
          {step === 7 && (
            <>
              <Header eyebrow="Final round · Lifestyle" emoji="🔥" title="How active is your week?" subtitle="Last one — tap to complete your bowl!" />
              <div className="options">
                {ACTIVITY.map((ac) => (
                  <button key={ac.id} className={`option ${a.activity === ac.id ? "selected" : ""} ${lockedId === ac.id ? "locked" : ""}`}
                    onClick={(e) => chooseAndGo(e, 7, ac.id, ac.emoji, `${ac.cheer} ${ac.emoji}`, () => setA({ ...a, activity: ac.id }))}>
                    <span className="emoji">{ac.emoji}</span>
                    <span><span className="label">{ac.label}</span><div className="desc">{ac.desc}</div></span>
                    <span className="check"><CheckIcon /></span>
                  </button>
                ))}
              </div>
              <BackLink step={step} go={go} />
            </>
          )}

          {/* ---------------- RESULTS ---------------- */}
          {isResults && (
            <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }}>
              <motion.div className="result-hero" variants={reveal}>
                <span className="badge">🏆 Bowl unlocked · {xp} XP earned</span>
                <div style={{ fontSize: 46, margin: "6px 0 4px" }}>{INGREDIENTS.join("")}</div>
                <div className="plan-name">{results.planName}</div>
                <p className="plan-sub">{results.planSub}</p>
              </motion.div>

              <motion.div className="stat-row" variants={reveal}>
                <div className="stat"><div className="k"><CountUp to={Number(results.bmi)} decimals={1} /></div><div className="l">BMI · {results.bmiTag}</div></div>
                <div className="stat"><div className="k"><CountUp to={results.calories} /></div><div className="l">kcal / day*</div></div>
                <div className="stat"><div className="k"><CountUp to={results.protein} suffix="g" /></div><div className="l">protein / day*</div></div>
              </motion.div>

              <div className="rec-list">
                {results.recs.map((r, i) => (
                  <motion.div className="rec" key={i} variants={reveal}>
                    <span className="ic">{r.icon}</span>
                    <span><div className="rt">{r.title}</div><div className="rd">{r.detail}</div></span>
                  </motion.div>
                ))}
              </div>

              {results.focusChips.length > 0 && (
                <motion.div className="chips" variants={reveal}>
                  {results.focusChips.map((c) => (<span className="chip" key={c}>{c}</span>))}
                </motion.div>
              )}

              <motion.div className="nav" variants={reveal}>
                <a className="btn btn-primary" href="https://soulara.com.au/" target="_blank" rel="noopener noreferrer">Shop my Soulara bowl 🛒</a>
              </motion.div>
              <button className="helper" style={{ width: "100%", background: "none" }} onClick={restart}>↺ Play again</button>

              <p className="disclaimer">
                *Estimates only, based on the Mifflin-St Jeor equation for demonstration purposes.
                This demo does not provide medical advice — consult a healthcare professional for personal guidance.
              </p>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* +XP floaters */}
      <AnimatePresence>
        {floaters.map((f) => (
          <motion.div key={f.id} className="xp-float"
            initial={{ y: 0, opacity: 0, scale: 0.6 }}
            animate={{ y: -60, opacity: 1, scale: 1 }}
            exit={{ y: -100, opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}>
            {f.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* selection-specific encouragement pop */}
      <AnimatePresence>
        {reaction && (
          <motion.div className="reaction"
            initial={{ scale: 0.5, opacity: 0, y: 14, rotate: -5 }}
            animate={{ scale: 1, opacity: 1, y: 0, rotate: 0 }}
            exit={{ scale: 0.7, opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 420, damping: 20 }}>
            <motion.span className="reaction-emoji"
              animate={{ rotate: [-8, 8, -8], scale: [1, 1.12, 1] }}
              transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}>
              {reaction.emoji}
            </motion.span>
            <span className="reaction-msg">{reaction.msg}</span>
            <span className="reaction-sub">🧺 Ingredient {reaction.n}/7 collected</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

const reveal = {
  hidden: { y: 18, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { type: "spring" as const, stiffness: 300, damping: 26 } },
};

function BackLink({ step, go }: { step: number; go: (n: number) => void }) {
  return (
    <button className="back-link" onClick={() => go(step - 1)}>
      ← Back
    </button>
  );
}

function CollectNav({
  step,
  onCollect,
  go,
  emoji,
  msg,
}: {
  step: number;
  onCollect: (e: React.MouseEvent, s: number, emoji: string, msg: string) => void;
  go: (n: number) => void;
  emoji: string;
  msg: string;
}) {
  return (
    <div className="nav">
      <button className="btn btn-ghost" onClick={() => go(step - 1)}>Back</button>
      <button className="btn btn-primary" onClick={(e) => onCollect(e, step, emoji, msg)}>
        Collect ingredient 🧺
      </button>
    </div>
  );
}

function ReactiveEmoji({ emoji }: { emoji: string }) {
  return (
    <div style={{ height: 74, display: "grid", placeItems: "center" }}>
      <AnimatePresence mode="popLayout">
        <motion.span key={emoji} className="react-emoji"
          initial={{ scale: 0.3, opacity: 0, rotate: -20 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.3, opacity: 0, rotate: 20 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}>
          {emoji}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function CountUp({ to, decimals = 0, suffix = "" }: { to: number; decimals?: number; suffix?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const duration = 900;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(to * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n.toFixed(decimals)}{suffix}</>;
}

function Header({ eyebrow, emoji, title, subtitle }: { eyebrow: string; emoji: string; title: string; subtitle: string }) {
  return (
    <>
      <span className="eyebrow">{emoji} {eyebrow}</span>
      <h2 className="title">{title}</h2>
      <p className="subtitle">{subtitle}</p>
    </>
  );
}

function Slider({ min, max, value, onChange }: { min: number; max: number; value: number; onChange: (v: number) => void }) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <input type="range" min={min} max={max} value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ ["--fill" as string]: `${fill}%` }} />
  );
}

function LeafIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M20 4C11 4 4 9 4 17c0 1.2.2 2.3.6 3.4C8 14 13 11 19 10c-4 3-7 6-8.4 10.6C16 20 21 15 21 7c0-1.1-.4-2.2-1-3Z" fill="#fff" />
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
  const bmiTag = bmiNum < 18.5 ? "under" : bmiNum < 25 ? "healthy" : bmiNum < 30 ? "above" : "high";

  const s = a.sex === "male" ? 5 : -161;
  const bmr = 10 * a.weightKg + 6.25 * a.heightCm - 5 * a.age + s;
  const activityFactor =
    a.activity === "low" ? 1.3 : a.activity === "light" ? 1.45 : a.activity === "active" ? 1.65 : a.activity === "athlete" ? 1.85 : 1.4;
  const calories = Math.round((bmr * activityFactor) / 10) * 10;
  const protein = Math.round(a.weightKg * (a.goal === "muscle" ? 1.8 : 1.3));

  const goalMeta: Record<string, { name: string; sub: string; icon: string; rec: string }> = {
    energy: { name: "The All-Day Energy Bowl", sub: "Steady, slow-release fuel to keep you powered from sunrise to sunset.", icon: "⚡", rec: "Low-GI wholegrains & iron-rich greens to avoid energy crashes." },
    weight: { name: "The Balanced Body Bowl", sub: "Satisfying, portion-smart meals that keep you full and on track.", icon: "🎯", rec: "High-fibre, high-protein meals to stay fuller for longer." },
    muscle: { name: "The Strength & Recovery Bowl", sub: "Protein-forward meals engineered to help you build and bounce back.", icon: "💪", rec: "Complete plant proteins spread across your day for muscle repair." },
    gut: { name: "The Happy Gut Bowl", sub: "Fibre and ferment-rich meals to soothe digestion and reduce bloat.", icon: "🌱", rec: "Prebiotic fibre & fermented foods to feed your microbiome." },
    immunity: { name: "The Resilience Bowl", sub: "Antioxidant-packed meals to help you stay strong all year round.", icon: "🛡️", rec: "Vitamin C, zinc & colourful veg to support your immune system." },
    glow: { name: "The Radiance Bowl", sub: "Skin-loving healthy fats and antioxidants for a glow from within.", icon: "✨", rec: "Omega-3s and vitamin-E rich foods to nourish skin." },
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

  const recs: { icon: string; title: string; detail: string }[] = [{ icon: meta.icon, title: `Tailored for your goal`, detail: meta.rec }];
  a.deficiencies.filter((d) => d !== "none").slice(0, 3).forEach((d) => defLabels[d] && recs.push(defLabels[d]));
  if (recs.length === 1) recs.push({ icon: "🥗", title: "A balanced foundation", detail: "A rainbow of whole plant foods to cover your daily essentials." });

  const focusChips = a.deficiencies.filter((d) => d !== "none" && defLabels[d]).map((d) => `${defLabels[d].icon} ${DEFICIENCIES.find((x) => x.id === d)?.label}`);

  return { planName: meta.name, planSub: meta.sub, bmi, bmiTag, calories, protein, recs, focusChips };
}
