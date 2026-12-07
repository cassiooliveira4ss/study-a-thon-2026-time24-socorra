import { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { cn } from '../../utils/formatters';

export type GlossaryTermKey =
  | 'aOR'
  | 'aHR'
  | 'IPTW'
  | 'ATO'
  | 'NNT'
  | 'E-value'
  | 'SMD'
  | 'LORO'
  | 'CEAF'
  | 'Landmark'
  | 'AUROC'
  | 'Brier Score';

export const TERM_GLOSSARY: Record<
  GlossaryTermKey,
  { fullName: string; description: string }
> = {
  aOR: {
    fullName: 'Odds Ratio ajustada (razão de chances)',
    description:
      'Mede a força da associação após controlar idade, sexo, região e comorbidades; valores < 1 indicam menor chance associada e > 1 maior chance.',
  },
  aHR: {
    fullName: 'Hazard Ratio ajustada (razão de taxas ao longo do tempo)',
    description:
      'Compara a velocidade de ocorrência de eventos entre grupos ajustados; por exemplo, 0,50 indica metade da taxa observada no período.',
  },
  IPTW: {
    fullName: 'Ponderação pelo Inverso da Probabilidade de Tratamento',
    description:
      'Técnica estatística que repondera os pacientes para tornar os grupos comparados semelhantes nas características basais.',
  },
  ATO: {
    fullName: 'Overlap Weighting (peso por sobreposição)',
    description:
      'Variante do IPTW que concentra a comparação nos pacientes clinicamente comparáveis entre os grupos, evitando distorções extremas.',
  },
  NNT: {
    fullName: 'Número Necessário para Tratar (estimativa observacional)',
    description:
      'Estimativa de quantos pacientes precisariam estar no grupo tratado para corresponder a 1 evento a menos em 1 ano, caso a associação fosse causal.',
  },
  'E-value': {
    fullName: 'Valor-E de sensibilidade',
    description:
      'Indica quão forte um fator não medido precisaria ser para anular completamente a associação observada (quanto maior, mais robusta a associação).',
  },
  SMD: {
    fullName: 'Diferença Média Padronizada',
    description:
      'Mede o equilíbrio entre os grupos comparados; valores abaixo de 0,10 (e idealmente < 0,01) indicam excelente balanceamento das variáveis medidas.',
  },
  LORO: {
    fullName: 'Validação Leave-One-Region-Out',
    description:
      'Testa o modelo preditivo em cada macrorregião deixada de fora do treino para avaliar estabilidade geográfica.',
  },
  CEAF: {
    fullName: 'Componente Especializado da Assistência Farmacêutica',
    description:
      'Farmácia de alto custo do SUS que fornece medicamentos especializados como atorvastatina 40/80 mg e clopidogrel 75 mg mediante APAC/LME.',
  },
  Landmark: {
    fullName: 'Análise de marco temporal (Dia 91)',
    description:
      'Inicia a contagem de desfechos apenas após a janela de exposição (0–90d) para evitar viés de tempo imortal.',
  },
  AUROC: {
    fullName: 'Área sob a curva ROC',
    description:
      'Mede a capacidade de ordenação de risco do escore (0,50 = acaso; 1,00 = separação perfeita).',
  },
  'Brier Score': {
    fullName: 'Escore de Brier',
    description:
      'Mede o erro médio entre probabilidades previstas e desfechos observados (quanto menor, melhor a calibração).',
  },
};

interface TermTooltipProps {
  term: GlossaryTermKey;
  label?: string;
  className?: string;
  align?: 'center' | 'left' | 'right';
}

export function TermTooltip({
  term,
  label,
  className,
  align = 'center',
}: TermTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const entry = TERM_GLOSSARY[term];

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  const alignClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';

  return (
    <span
      ref={containerRef}
      className={cn('relative inline-flex items-baseline', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={`${term}: ${entry.fullName}. ${entry.description}`}
        aria-expanded={open}
        className="inline-flex cursor-help items-center gap-1 border-b border-dotted border-[#3dd6f5]/80 font-inherit text-inherit transition-colors hover:text-[#3dd6f5] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#3dd6f5]"
      >
        <span>{label ?? term}</span>
        <HelpCircle className="inline h-3 w-3 shrink-0 self-center text-[#3dd6f5]/85" />
      </button>

      {open && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute bottom-full z-50 mb-2 w-64 rounded-xl border border-[#7084ff]/45 bg-[#141418]/98 px-3.5 py-2.5 text-left text-xs font-normal leading-relaxed text-[#e4e6eb] shadow-[0_12px_32px_rgba(0,0,0,0.8),0_0_20px_rgba(64,91,255,0.22)] backdrop-blur-md',
            alignClass
          )}
        >
          <span className="block font-semibold text-[#3dd6f5]">{entry.fullName}</span>
          <span className="mt-1 block text-[11.5px] leading-snug text-[#e4e6eb]">
            {entry.description}
          </span>
        </span>
      )}
    </span>
  );
}
