"use client";

import { useLang } from "@/lib/i18n";

export function FaqSection() {
  const { t } = useLang();

  return (
    <section id="faq" className="mx-auto mt-16 max-w-6xl px-4 pb-20 sm:px-6">
      <div className="mb-6 text-center">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
          {t.faqEyebrow}
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {t.faqHeading}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {t.faq.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-5 backdrop-blur"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-lg">
              {item.icon}
            </div>
            <h3 className="text-base font-bold text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
