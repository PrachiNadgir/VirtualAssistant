import React, { useContext } from "react";
import { Link } from "react-router-dom";
import {
  FiAward,
  FiBookOpen,
  FiClock,
  FiCpu,
  FiMic,
  FiPlay,
  FiZap,
  FiTarget,
} from "react-icons/fi";
import { userDataContext } from "../Context/userContext";

const successStats = [
  { label: "Adaptive sessions", value: "24/7" },
  { label: "Practice rounds", value: "3+" },
  { label: "Feedback depth", value: "Instant" },
];

const focusTracks = [
  { title: "Technical rounds", description: "Deep-dive questions tailored to your role and experience." },
  { title: "Coding challenges", description: "Production-style prompts with clarity on approach and tradeoffs." },
  { title: "Behavioral coaching", description: "Refine communication, ownership, and leadership stories." },
];

const featureCards = [
  {
    title: "Realistic mock interviews",
    description: "Choose your role, difficulty, duration, and get a polished interview flow that mirrors a real hiring loop.",
    icon: FiMic,
  },
  {
    title: "Actionable feedback",
    description: "Receive instant evaluation, strengths, weaknesses, and a final report you can review before the next round.",
    icon: FiAward,
  },
  {
    title: "Targeted prep paths",
    description: "Build confidence with structured practice blocks for coding, system design, and behavioral answers.",
    icon: FiBookOpen,
  },
];

const HomePage = () => {
  const { userData } = useContext(userDataContext);
  const userName = userData?.name?.split(" ")[0] || "there";

  return (
    <div className="platform-shell min-h-screen text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="platform-card rounded-[32px] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.34)] xl:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-sm font-medium text-sky-200">
                <FiZap /> AI Interview Preparation Platform
              </p>
              <h1 className="text-3xl font-semibold text-white sm:text-4xl">
                Welcome back, {userName}. Your next interview prep session is ready.
              </h1>
              <p className="mt-3 text-lg text-slate-300">
                Practice adaptive mock interviews, sharpen your answers, and receive coaching that feels like a real hiring panel.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/interview" className="rounded-full border border-sky-400/30 bg-sky-500/15 px-5 py-3 font-semibold text-sky-100 transition hover:bg-sky-500/25">
                Start mock interview
              </Link>
              <Link to="/customize" className="rounded-full border border-white/10 bg-white/5 px-5 py-3 font-semibold text-slate-100 transition hover:bg-white/10">
                Personalize interviewer
              </Link>
            </div>
          </div>
        </header>

        <main className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <section className="platform-card rounded-[32px] p-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-sm font-medium text-emerald-200">
              <FiPlay /> Live prep studio
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-white">
              Train for technical, coding, and behavioral rounds in one place.
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-300">
              The platform adapts to your role, experience, and challenge level so each session feels realistic and focused.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {successStats.map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="text-2xl font-semibold text-white">{item.value}</div>
                  <div className="mt-1 text-sm text-slate-400">{item.label}</div>
                </div>
              ))}
            </div>
          </section>

          <aside className="platform-card rounded-[32px] p-8">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-sky-400/10 p-3 text-sky-300">
                <FiCpu size={20} />
              </div>
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Today’s focus</p>
                <h3 className="text-xl font-semibold text-white">Adaptive interview mode</h3>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {focusTracks.map((track) => (
                <div key={track.title} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <div className="flex items-start gap-2">
                    <FiTarget className="mt-1 text-sky-300" />
                    <div>
                      <div className="font-semibold text-white">{track.title}</div>
                      <div className="mt-1 text-sm leading-6 text-slate-400">{track.description}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/interview" className="mt-6 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-4 py-3 font-semibold text-sky-100 transition hover:bg-sky-500/25">
              <FiPlay /> Open interview simulator
            </Link>
          </aside>
        </main>

        <section className="grid gap-6 xl:grid-cols-3">
          {featureCards.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="platform-card rounded-[28px] p-6">
                <div className="inline-flex rounded-2xl border border-white/10 bg-white/5 p-3 text-sky-300">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 text-xl font-semibold text-white">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{feature.description}</p>
              </article>
            );
          })}
        </section>

        <section className="platform-card rounded-[32px] p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Interview readiness loop</p>
              <h3 className="mt-3 text-2xl font-semibold text-white">
                From your first question to your final report, every response becomes a growth signal.
              </h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <div className="flex items-center gap-2 text-white">
                  <FiClock />
                  <span className="font-semibold">Timed practice</span>
                </div>
                <p className="mt-2 text-sm text-slate-400">Measure your pace and improve under pressure.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <div className="flex items-center gap-2 text-white">
                  <FiBookOpen />
                  <span className="font-semibold">Skill building</span>
                </div>
                <p className="mt-2 text-sm text-slate-400">Turn feedback into a targeted learning plan.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
