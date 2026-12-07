import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Eye,
  HeartPulse,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DashboardData, DashboardTabId } from '../../types/dashboard';
import { cn, formatInteger, formatPercent } from '../../utils/formatters';

interface StudyScrollHeroProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
  onNavigateTab: (tab: DashboardTabId) => void;
}

type WordAccent = 'normal' | 'cyan' | 'violet';

interface NarrativeToken {
  text: string;
  accent: WordAccent;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildNarrativeTokens(nTotalFormatted: string): NarrativeToken[] {
  const segments: Array<{ phrase: string; accent: WordAccent }> = [
    { phrase: 'No SUS,', accent: 'normal' },
    { phrase: 'quase 1 em cada 4 infartos acontece antes dos 55 anos', accent: 'cyan' },
    { phrase: '— mas sobreviver à internação não basta: analisamos', accent: 'normal' },
    { phrase: `${nTotalFormatted} adultos`, accent: 'violet' },
    { phrase: 'na coorte nacional Nexus para mapear', accent: 'normal' },
    { phrase: 'por que o cuidado se rompe após a alta', accent: 'cyan' },
    { phrase: 'e', accent: 'normal' },
    { phrase: 'o que muda esse desfecho em 1 ano.', accent: 'violet' },
  ];

  const tokens: NarrativeToken[] = [];
  for (const seg of segments) {
    const words = seg.phrase.trim().split(/\s+/);
    for (const w of words) {
      tokens.push({ text: w, accent: seg.accent });
    }
  }
  return tokens;
}

export function StudyScrollHero({
  data,
  presentationMode,
  onToggleMode,
  onNavigateTab,
}: StudyScrollHeroProps) {
  const { kpis_hero: kpis, metadata } = data;
  const suppression = metadata.suppression_threshold || 10;

  const narrativeRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef<HTMLDivElement | null>(null);

  const [heroFade, setHeroFade] = useState<number>(1);
  const [heroShiftY, setHeroShiftY] = useState<number>(0);
  const [revealProgress, setRevealProgress] = useState<number>(0);
  const [cardsProgress, setCardsProgress] = useState<number>(0.25);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const tokens = useMemo(
    () => buildNarrativeTokens(formatInteger(kpis.n_total_iam)),
    [kpis.n_total_iam]
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setReducedMotion(true);
      setHeroFade(1);
      setHeroShiftY(0);
      setRevealProgress(1);
      setCardsProgress(1);
      return;
    }

    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const scrollY = window.scrollY || 0;
      const vh = window.innerHeight || 800;

      // Gentle dim & slight upward drift on the opening hero as user scrolls down
      const fadeRatio = clamp(scrollY / 380, 0, 1);
      setHeroFade(1 - fadeRatio * 0.72);
      setHeroShiftY(fadeRatio * -20);

      // Word-by-word highlight reveal ONLY starts once the sentence is pinned dead-center
      if (narrativeRef.current) {
        const rect = narrativeRef.current.getBoundingClientRect();
        const scrollable = Math.max(1, rect.height - vh);
        if (rect.top > 0) {
          setRevealProgress(0);
        } else {
          const scrolled = -rect.top;
          const startOffset = scrollable * 0.05;
          const endOffset = scrollable * 0.88;
          const raw = (scrolled - startOffset) / Math.max(1, endOffset - startOffset);
          setRevealProgress(clamp(raw, 0, 1));
        }
      }

      // Smooth staggered lift for the 3 tall metric cards
      if (cardsRef.current) {
        const rect = cardsRef.current.getBoundingClientRect();
        const startY = vh * 0.96;
        const endY = vh * 0.45;
        const raw = (startY - rect.top) / Math.max(1, startY - endY);
        setCardsProgress(clamp(raw, 0.2, 1));
      }
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    updateOnScroll();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-4">
      {/* BLOCK 1: Centered Minimalist Hero Stage (dims smoothly on scroll) */}
      <section
        className="relative flex min-h-[58vh] flex-col items-center justify-center px-2 py-10 text-center transition-[opacity,transform] duration-150 ease-out sm:min-h-[64vh] sm:py-16"
        style={{
          opacity: heroFade,
          transform: `translate3d(0, ${heroShiftY}px, 0)`,
        }}
      >
        <p className="mb-4 font-mono text-[11px] font-normal uppercase tracking-[0.18em] text-[#a7a9ac]">
          STUDY-A-THON DASA 2026 · TIME 24 — PROJETO SOCORRA! · COORTE NEXUS
        </p>

        <h1 className="mx-auto max-w-[18ch] text-[36px] font-medium leading-[1.06] tracking-[-0.035em] sm:text-[54px] lg:text-[66px]">
          <span className="block text-white">Salvos na urgência do SUS.</span>
          <span className="mt-1 block bg-gradient-to-r from-[#7084ff] via-[#8ea0ff] to-[#3dd6f5] bg-clip-text text-transparent">
            Perdidos no abismo pós-alta.
          </span>
        </h1>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <span className="inline-flex items-center rounded-[30px] border border-white/10 bg-[#191919]/90 px-4 py-1.5 font-mono text-[11px] text-[#d1d3d4]">
            Cássio O. Cardoso · FMUSP &nbsp;|&nbsp; Evandro R. M. N. Souza · FAMEMA
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/30 bg-[#3dd6f5]/10 px-4 py-1.5 font-mono text-[11px] text-[#3dd6f5]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Censura {metadata.administrative_censoring || '2025-08-31'} · Células &lt;
            {suppression} suprimidas
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('overview')}
            className="inline-flex items-center gap-2 rounded-[30px] bg-[#405bff] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(64,91,255,0.45)] transition-all hover:bg-[#546dff]"
          >
            Ir direto aos resultados
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('narrativa-scroll')}
            className="inline-flex items-center gap-2 rounded-[30px] border border-white/15 bg-[#191919]/80 px-4 py-2.5 text-xs font-medium text-[#d1d3d4] transition-colors hover:border-[#3dd6f5]/50 hover:text-white"
          >
            Role para acompanhar a história
            <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#3dd6f5]" />
          </button>
        </div>
      </section>

      {/* BLOCK 2: Centered Sticky Scroll-Reveal Word-by-Word Highlight Narrative */}
      <section
        id="narrativa-scroll"
        ref={narrativeRef}
        className={cn('relative', reducedMotion ? 'py-16' : 'min-h-[220vh]')}
      >
        <div
          className={cn(
            'mx-auto flex max-w-4xl flex-col items-center justify-center px-2 pt-16 pb-10 text-center',
            !reducedMotion && 'sticky top-0 min-h-screen'
          )}
        >
          <span className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-[#405bff]/20 px-3.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#b4c0ff] ring-1 ring-inset ring-[#7084ff]/45">
            <Sparkles className="h-3 w-3 text-[#3dd6f5]" />
            Ato 1 · Por Que &amp; Como Fizemos Este Estudo
          </span>

          <p className="mx-auto max-w-[30ch] text-center text-[24px] font-medium leading-[1.3] tracking-[-0.025em] sm:text-[34px] lg:text-[42px]">
            {tokens.map((tok, idx) => {
              const spanWindow = 3.2;
              const lit =
                revealProgress <= 0
                  ? 0
                  : clamp(
                      (revealProgress * (tokens.length + spanWindow) - idx) / spanWindow,
                      0,
                      1
                    );

              let color = '#ffffff';
              if (lit <= 0.45) {
                color = '#7a7d85';
              } else if (tok.accent === 'cyan') {
                color = '#3dd6f5';
              } else if (tok.accent === 'violet') {
                color = '#8ea0ff';
              }

              const textShadow =
                lit > 0.72 && tok.accent === 'cyan'
                  ? '0 0 24px rgba(61, 214, 245, 0.30)'
                  : lit > 0.72 && tok.accent === 'violet'
                    ? '0 0 24px rgba(112, 132, 255, 0.35)'
                    : 'none';

              return (
                <span
                  key={`${tok.text}-${idx}`}
                  className="inline-block transition-[opacity,color,text-shadow] duration-150 ease-out"
                  style={{
                    opacity: 0.22 + lit * 0.78,
                    color,
                    textShadow,
                  }}
                >
                  {tok.text}
                  {idx < tokens.length - 1 ? '\u00A0' : ''}
                </span>
              );
            })}
          </p>

          {/* Subtle scroll-reveal progress hairline & mode switch */}
          <div className="mt-8 flex flex-col items-center gap-4">
            <div className="h-[2px] w-44 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#405bff] via-[#7084ff] to-[#3dd6f5] transition-[width] duration-150 ease-out"
                style={{ width: `${Math.round(revealProgress * 100)}%` }}
              />
            </div>

            <button
              type="button"
              onClick={onToggleMode}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[30px] px-4 py-1.5 text-xs font-semibold transition-all duration-200',
                presentationMode
                  ? 'border border-[#7084ff]/50 bg-[#405bff]/10 text-[#b4c0ff] hover:bg-[#405bff]/25 hover:text-white'
                  : 'bg-[#405bff] text-white shadow-[0_0_18px_rgba(64,91,255,0.4)] hover:bg-[#546dff]'
              )}
              title="Alternar entre Modo Apresentação e Modo Técnico (tecla P)"
            >
              {presentationMode ? (
                <>
                  <Layers className="h-3.5 w-3.5 text-[#3dd6f5]" />
                  Ver detalhes técnicos · P
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#3dd6f5]" />
                  Voltar ao modo apresentação · P
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* BLOCK 3: 3 Tall Vertically Staggered Dark-Cockpit Metric Cards with Clear Story Framing */}
      <section ref={cardsRef} className="pb-8 pt-2">
        <div className="mb-8 text-center">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#7084ff]">
            RESUMO EXECUTIVO · O PROBLEMA EM 3 ETAPAS
          </p>
          <h2 className="mt-2 text-xl font-medium tracking-[-0.02em] text-white sm:text-2xl">
            O que os dados do SUS revelam logo na largada
          </h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-xs leading-relaxed text-[#a7a9ac] sm:text-sm">
            Três números conectados que mostram o tamanho da amostra nacional, quem está infartando
            mais cedo e onde o acompanhamento se rompe após a alta.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3 md:items-start">
          {/* Card 1 (01 · A Escala) */}
          <button
            type="button"
            onClick={() => scrollToSection('secao-contexto')}
            className="cockpit-card group flex min-h-[295px] cursor-pointer flex-col justify-between p-6 text-left sm:min-h-[320px] sm:p-7"
            style={{
              opacity: 0.45 + cardsProgress * 0.55,
              transform: `translate3d(0, ${(1 - cardsProgress) * 18}px, 0)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0e0e0e] text-[#7084ff]">
                  <Users className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#b4c0ff]">
                  01 · A Escala
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#a7a9ac] transition-colors group-hover:text-white">
                Ver contexto
                <ArrowDown className="h-3 w-3" />
              </span>
            </div>

            <div className="my-5 flex flex-wrap items-baseline gap-2.5">
              <p className="text-[44px] font-medium leading-none tracking-[-0.04em] text-white tabular-nums sm:text-[54px]">
                {formatInteger(kpis.n_total_iam)}
              </p>
              <span className="rounded-full border border-white/10 bg-[#0e0e0e]/80 px-2.5 py-0.5 font-mono text-[10.5px] text-[#d1d3d4]">
                Brasil · 27 UFs
              </span>
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <p className="text-sm font-semibold text-white">
                Adultos internados pelo 1º infarto no SUS
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#a7a9ac]">
                Pacientes de todo o país acompanhados na alta complexidade (base Nexus,
                jan/2022–ago/2025) — retrato real da jornada hospitalar e pós-alta.
              </p>
            </div>
          </button>

          {/* Card 2 (02 · O Perfil — stepped down like Rivio center card) */}
          <button
            type="button"
            onClick={() => onNavigateTab('overview')}
            className="cockpit-card group flex min-h-[295px] cursor-pointer flex-col justify-between p-6 text-left sm:min-h-[320px] sm:p-7 md:mt-12"
            style={{
              opacity: 0.45 + cardsProgress * 0.55,
              transform: `translate3d(0, ${(1 - cardsProgress) * 28}px, 0)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3dd6f5]/25 bg-[#0e0e0e] text-[#3dd6f5]">
                  <HeartPulse className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#3dd6f5]">
                  02 · O Perfil
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#a7a9ac] transition-colors group-hover:text-[#3dd6f5]">
                Explorar Ato 2
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>

            <div className="my-5 flex flex-wrap items-baseline gap-2.5">
              <p className="text-[44px] font-medium leading-none tracking-[-0.04em] text-[#3dd6f5] tabular-nums sm:text-[54px]">
                {formatPercent(kpis.pct_premature_lt55, 1)}
              </p>
              <span className="rounded-full border border-[#3dd6f5]/30 bg-[#3dd6f5]/10 px-2.5 py-0.5 font-mono text-[10.5px] text-[#3dd6f5]">
                ≈ 1 em cada 4
              </span>
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <p className="text-sm font-semibold text-white">
                Acontecem antes dos 55 anos (infarto prematuro)
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#a7a9ac]">
                São {formatInteger(kpis.n_premature_lt55)} adultos em idade produtiva — grupo onde
                a obesidade grave é 2,6× mais frequente do que em idosos (65+).
              </p>
            </div>
          </button>

          {/* Card 3 (03 · A Lacuna — intermediate offset like Rivio right card) */}
          <button
            type="button"
            onClick={() => onNavigateTab('geography')}
            className="cockpit-card group flex min-h-[295px] cursor-pointer flex-col justify-between p-6 text-left sm:min-h-[320px] sm:p-7 md:mt-5"
            style={{
              opacity: 0.45 + cardsProgress * 0.55,
              transform: `translate3d(0, ${(1 - cardsProgress) * 22}px, 0)`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#7084ff]/30 bg-[#0e0e0e] text-[#8ea0ff]">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8ea0ff]">
                  03 · A Lacuna
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#a7a9ac] transition-colors group-hover:text-[#8ea0ff]">
                Explorar Ato 3
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>

            <div className="my-5 flex flex-wrap items-baseline gap-2.5">
              <p className="bg-gradient-to-r from-[#7084ff] via-[#8ea0ff] to-[#3dd6f5] bg-clip-text text-[44px] font-medium leading-none tracking-[-0.04em] text-transparent tabular-nums sm:text-[54px]">
                {formatPercent(kpis.post_stent_zero_pillar_pct, 1)}
              </p>
              <span className="rounded-full border border-[#7084ff]/35 bg-[#405bff]/15 px-2.5 py-0.5 font-mono text-[10.5px] text-[#b4c0ff]">
                ≈ 6 em cada 10
              </span>
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <p className="text-sm font-semibold text-white">
                Saem após stent sem prevenção especializada
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#a7a9ac]">
                Nos 90 dias críticos pós-alta, 6 em cada 10 não têm registro de atorvastatina
                40/80 mg, clopidogrel 75 mg ou consulta com cardiologista no SUS.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
