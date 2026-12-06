import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BrainCircuit,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { DashboardData, SimulatorRegionParam } from '../../types/dashboard';
import {
  cn,
  formatBrl,
  formatBrlFromReais,
  formatDecimal,
  formatInteger,
  formatPercent,
  toPercentScale,
  toProportion,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';

interface SimulatorTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type CohortScopeMode = 'post_stent' | 'all_iam';
type CausalPremiseMode = 'rwe' | 'conservative';
type MlChartMode = 'geo' | 'calibration' | 'importance';
type RegionChoice = 'Sudeste' | 'Sul' | 'Nordeste' | 'Centro-Oeste' | 'Norte';

/**
 * Exact 1-to-1 clinical state mapped to the 22 real raw-scale coefficients of
 * predictive_ml.discharge_calculator.coefficients:
 * idade, is_female, raca_negra, reg_nordeste, reg_norte, reg_sul, reg_centro_oeste,
 * has_stent, has_des, has_uti, has_cabg, had_transfer_0_7d, los_gt7d,
 * pre_dm, pre_has, pre_dic, pre_ic, pre_avc, pre_dap, pre_drc, pre_sih_any, pre_2022_any
 */
interface ClinicalPatientState {
  idade: number;
  is_female: boolean;
  raca_negra: boolean;
  regiao: RegionChoice;
  has_stent: boolean;
  has_des: boolean;
  has_uti: boolean;
  has_cabg: boolean;
  had_transfer_0_7d: boolean;
  los_gt7d: boolean;
  pre_dm: boolean;
  pre_has: boolean;
  pre_dic: boolean;
  pre_ic: boolean;
  pre_avc: boolean;
  pre_dap: boolean;
  pre_drc: boolean;
  pre_sih_any: boolean;
  pre_2022_any: boolean;
}

const REGIONS_LIST: RegionChoice[] = [
  'Sudeste',
  'Sul',
  'Nordeste',
  'Centro-Oeste',
  'Norte',
];

const CLINICAL_PRESETS: Array<{
  label: string;
  state: ClinicalPatientState;
}> = [
  {
    label: 'Baixo · Jovem 42a DES',
    state: {
      idade: 42,
      is_female: false,
      raca_negra: false,
      regiao: 'Nordeste',
      has_stent: true,
      has_des: true,
      has_uti: false,
      has_cabg: false,
      had_transfer_0_7d: false,
      los_gt7d: false,
      pre_dm: false,
      pre_has: false,
      pre_dic: false,
      pre_ic: false,
      pre_avc: false,
      pre_dap: false,
      pre_drc: false,
      pre_sih_any: false,
      pre_2022_any: false,
    },
  },
  {
    label: 'Moderado · 60a UTI >7d',
    state: {
      idade: 60,
      is_female: false,
      raca_negra: true,
      regiao: 'Sudeste',
      has_stent: true,
      has_des: false,
      has_uti: true,
      has_cabg: false,
      had_transfer_0_7d: true,
      los_gt7d: true,
      pre_dm: false,
      pre_has: false,
      pre_dic: false,
      pre_ic: false,
      pre_avc: false,
      pre_dap: false,
      pre_drc: false,
      pre_sih_any: false,
      pre_2022_any: false,
    },
  },
  {
    label: 'Alto · 70a IC+DRC+SIH',
    state: {
      idade: 70,
      is_female: false,
      raca_negra: true,
      regiao: 'Sul',
      has_stent: false,
      has_des: false,
      has_uti: true,
      has_cabg: false,
      had_transfer_0_7d: false,
      los_gt7d: true,
      pre_dm: false,
      pre_has: false,
      pre_dic: false,
      pre_ic: true,
      pre_avc: false,
      pre_dap: false,
      pre_drc: true,
      pre_sih_any: true,
      pre_2022_any: true,
    },
  },
];

function buildFeatureVector(state: ClinicalPatientState): Record<string, number> {
  return {
    idade: state.idade,
    is_female: state.is_female ? 1 : 0,
    raca_negra: state.raca_negra ? 1 : 0,
    reg_nordeste: state.regiao === 'Nordeste' ? 1 : 0,
    reg_norte: state.regiao === 'Norte' ? 1 : 0,
    reg_sul: state.regiao === 'Sul' ? 1 : 0,
    reg_centro_oeste: state.regiao === 'Centro-Oeste' ? 1 : 0,
    has_stent: state.has_stent ? 1 : 0,
    has_des: state.has_stent && state.has_des ? 1 : 0,
    has_uti: state.has_uti ? 1 : 0,
    has_cabg: state.has_cabg ? 1 : 0,
    had_transfer_0_7d: state.had_transfer_0_7d ? 1 : 0,
    los_gt7d: state.los_gt7d ? 1 : 0,
    pre_dm: state.pre_dm ? 1 : 0,
    pre_has: state.pre_has ? 1 : 0,
    pre_dic: state.pre_dic ? 1 : 0,
    pre_ic: state.pre_ic ? 1 : 0,
    pre_avc: state.pre_avc ? 1 : 0,
    pre_dap: state.pre_dap ? 1 : 0,
    pre_drc: state.pre_drc ? 1 : 0,
    pre_sih_any: state.pre_sih_any ? 1 : 0,
    pre_2022_any: state.pre_2022_any ? 1 : 0,
  };
}

const FEATURE_LABELS: Record<string, string> = {
  idade: 'Idade (anos)',
  is_female: 'Sexo Feminino',
  raca_negra: 'Raça/Cor Preta ou Parda',
  reg_nordeste: 'Região Nordeste',
  reg_norte: 'Região Norte',
  reg_sul: 'Região Sul',
  reg_centro_oeste: 'Região Centro-Oeste',
  has_stent: 'Implante de Stent',
  has_des: 'Stent Farmacológico (DES)',
  has_uti: 'Passagem por UTI',
  has_cabg: 'Revascularização Cirúrgica (CABG)',
  had_transfer_0_7d: 'Transferência Aguda (0–7d)',
  los_gt7d: 'Permanência > 7 dias',
  pre_dm: 'Diabetes Pré-IAM',
  pre_has: 'Hipertensão Pré-IAM',
  pre_dic: 'DIC Prévia (I20–I25)',
  pre_ic: 'Insuficiência Cardíaca Prévia',
  pre_avc: 'AVC Prévio',
  pre_dap: 'Doença Arterial Periférica',
  pre_drc: 'Doença Renal Crônica',
  pre_sih_any: 'Internação Prévia (2022–25)',
  pre_2022_any: 'Histórico Crônico Pré-2022',
};

export function SimulatorTab({
  data,
  presentationMode,
  onToggleMode,
}: SimulatorTabProps) {
  const { simulator_params: simParams, predictive_ml: ml } = data;

  // --- LEFT PANEL STATE: SUS Counterfactual Simulator ---
  const [selectedScope, setSelectedScope] = useState<string>(
    () => simParams.regions[0]?.scope ?? 'Brasil'
  );
  const [cohortScope, setCohortScope] = useState<CohortScopeMode>('post_stent');
  const [causalPremise, setCausalPremise] = useState<CausalPremiseMode>('rwe');
  const [monthlyCeafCost, setMonthlyCeafCost] = useState<number>(
    () => simParams.default_monthly_ceaf_cost_brl || 32
  );

  const activeRegion: SimulatorRegionParam = useMemo(() => {
    return (
      simParams.regions.find((r) => r.scope === selectedScope) ??
      simParams.regions[0] ?? {
        scope: 'Brasil',
        annual_post_stent_survivors: 0,
        annual_all_iam_survivors: 0,
        current_dual_pct: 14.87,
        current_zero_drug_pct: 69.94,
        baseline_cv_readm_0drug: 17.66,
        baseline_hf_0drug: 3.42,
        baseline_death_0drug: 2.22,
        mean_readm_cost_brl: 7530,
      }
    );
  }, [simParams.regions, selectedScope]);

  const currentDualPctClean = Number(activeRegion.current_dual_pct.toFixed(1));
  const minTargetPct = Math.min(85, Math.ceil(currentDualPctClean));

  const [targetDualPct, setTargetDualPct] = useState<number>(() =>
    Math.min(85, Math.max(minTargetPct + 25, 65))
  );

  useEffect(() => {
    setTargetDualPct((prev) => Math.max(minTargetPct, Math.min(85, prev)));
  }, [minTargetPct]);

  const simResults = useMemo(() => {
    const survivors =
      cohortScope === 'post_stent'
        ? activeRegion.annual_post_stent_survivors
        : activeRegion.annual_all_iam_survivors;

    const currentProp = activeRegion.current_dual_pct / 100;
    const targetProp = Math.max(currentProp, targetDualPct / 100);
    const deltaProp = Math.max(0, targetProp - currentProp);
    const newlyTreated = survivors * deltaProp;

    const baseCv = toProportion(activeRegion.baseline_cv_readm_0drug);
    const baseHf = toProportion(activeRegion.baseline_hf_0drug);
    const baseDeath = toProportion(activeRegion.baseline_death_0drug);

    const rrObserved = simParams.rr_observed_prequal_dual;
    const rrConservative = simParams.rr_conservative_rct_dual;
    const activeRrCv = causalPremise === 'rwe' ? rrObserved : rrConservative;

    const obsReduction = Math.max(0.01, 1 - rrObserved);
    const consReduction = Math.max(0.01, 1 - rrConservative);
    const attenuation =
      causalPremise === 'conservative'
        ? Math.min(1, consReduction / obsReduction)
        : 1;

    const activeRrHf = 1 - Math.max(0, 1 - simParams.rr_hf_dual) * attenuation;
    const activeRrDeath = 1 - Math.max(0, 1 - simParams.rr_death_dual) * attenuation;

    const cvAvoided = newlyTreated * baseCv * Math.max(0, 1 - activeRrCv);
    const hfAvoided = newlyTreated * baseHf * Math.max(0, 1 - activeRrHf);
    const deathsAvoided = newlyTreated * baseDeath * Math.max(0, 1 - activeRrDeath);

    const currentAnnualCv =
      survivors * baseCv * ((1 - currentProp) + currentProp * activeRrCv);
    const simulatedAnnualCv = Math.max(0, currentAnnualCv - cvAvoided);

    const grossSavingsReais = cvAvoided * activeRegion.mean_readm_cost_brl;
    const ceafCostReais =
      newlyTreated * monthlyCeafCost * (simParams.treatment_months || 12);
    const netSavingsReais = grossSavingsReais - ceafCostReais;
    const roi = ceafCostReais > 0 ? grossSavingsReais / ceafCostReais : 0;

    const currentCostM = (currentAnnualCv * activeRegion.mean_readm_cost_brl) / 1_000_000;
    const simulatedCostM =
      (simulatedAnnualCv * activeRegion.mean_readm_cost_brl) / 1_000_000;

    return {
      survivors,
      newlyTreated,
      activeRrCv,
      activeRrHf,
      activeRrDeath,
      cvAvoided,
      hfAvoided,
      deathsAvoided,
      currentAnnualCv,
      simulatedAnnualCv,
      grossSavingsReais,
      ceafCostReais,
      netSavingsReais,
      roi,
      comparisonChartData: [
        {
          scenario: 'Cenário Atual',
          reinternacoes: Math.round(currentAnnualCv),
          custoMi: Number(currentCostM.toFixed(2)),
        },
        {
          scenario: `Meta ${targetDualPct}% CEAF`,
          reinternacoes: Math.round(simulatedAnnualCv),
          custoMi: Number(simulatedCostM.toFixed(2)),
        },
      ],
    };
  }, [
    activeRegion,
    cohortScope,
    causalPremise,
    targetDualPct,
    monthlyCeafCost,
    simParams,
  ]);

  // --- RIGHT PANEL STATE: Exact 22-Feature Clinical Discharge Risk Calculator ---
  const [patient, setPatient] = useState<ClinicalPatientState>(CLINICAL_PRESETS[1].state);
  const [showEquation, setShowEquation] = useState(false);
  const [mlChartMode, setMlChartMode] = useState<MlChartMode>('geo');

  const calcSpec = ml.discharge_calculator;

  const { riskProbabilityPct, riskTier, linearPredictor, equationTerms, lowMaxPct, modMaxPct } =
    useMemo(() => {
      const featureVec = buildFeatureVector(patient);
      const entries = Object.entries(calcSpec.coefficients ?? {});
      let eta = calcSpec.intercept ?? 0;

      const terms = entries.map(([key, beta]) => {
        const x = featureVec[key] ?? 0;
        const contrib = beta * x;
        eta += contrib;
        return {
          key,
          label: FEATURE_LABELS[key] ?? key,
          beta,
          x,
          contribution: contrib,
        };
      });

      const probPct = (1 / (1 + Math.exp(-eta))) * 100;
      const lowMax = toPercentScale(calcSpec.risk_thresholds?.low_max ?? 15.5);
      const modMax = toPercentScale(calcSpec.risk_thresholds?.moderate_max ?? 20.8);

      let tier: 'low' | 'moderate' | 'high' = 'moderate';
      if (probPct <= lowMax) tier = 'low';
      else if (probPct > modMax) tier = 'high';

      return {
        riskProbabilityPct: probPct,
        riskTier: tier,
        linearPredictor: eta,
        equationTerms: terms,
        lowMaxPct: lowMax,
        modMaxPct: modMax,
      };
    }, [calcSpec, patient]);

  const tierDisplay = {
    low: {
      label: `Baixo Risco (≤ ${formatPercent(lowMaxPct, 1)})`,
      badgeClass: 'bg-teal-50 text-[#0F766E] border-teal-200',
      barClass: 'bg-[#0F766E]',
      textClass: 'text-[#0F766E]',
      checklist: [
        'Garantir LME de Atorvastatina 40/80 mg + Clopidogrel 75 mg já preenchida na alta hospitalar.',
        'Agendar retorno ambulatorial em cardiologia ou APS matriciada em até 30 dias.',
        'Orientar adesão contínua à dupla antiagregação e sinais de alerta.',
      ],
    },
    moderate: {
      label: `Risco Moderado (${formatPercent(lowMaxPct, 1)}–${formatPercent(modMaxPct, 1)})`,
      badgeClass: 'bg-amber-50 text-[#B45309] border-amber-200',
      barClass: 'bg-[#B45309]',
      textClass: 'text-[#B45309]',
      checklist: [
        'Alta assistida com dispensação ponte (14–30d) + processo CEAF protocolado antes da saída.',
        'Consulta cardiológica prioritária em ≤ 21 dias com reconciliação medicamentosa.',
        'Rastreamento metabólico intensivo (LDL, HbA1c, peso/IMC e pressão arterial).',
      ],
    },
    high: {
      label: `Alto Risco (> ${formatPercent(modMaxPct, 1)}) · Prioridade Máxima`,
      badgeClass: 'bg-red-50 text-[#B91C1C] border-red-200',
      barClass: 'bg-[#B91C1C]',
      textClass: 'text-[#B91C1C]',
      checklist: [
        'Acionar navegação ativa pós-IAM (busca ativa telefônica em 7d + confirmação de retirada CEAF).',
        'Dispensação intra-hospitalar inicial de Atorvastatina + Clopidogrel para eliminar janela descoberta.',
        'Consulta cardiológica expressa em ≤ 14 dias e monitoramento intensivo de IC / função renal.',
      ],
    },
  }[riskTier];

  const calibrationData = useMemo(() => {
    return (ml.calibration_deciles ?? []).map((d) => ({
      decile: `D${d.decile}`,
      previsto: Number(toPercentScale(d.pred_mean).toFixed(2)),
      observado: Number(toPercentScale(d.obs_rate).toFixed(2)),
      n: d.n,
    }));
  }, [ml.calibration_deciles]);

  const topFeatures = useMemo(() => {
    return (ml.feature_importance ?? [])
      .slice()
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 8);
  }, [ml.feature_importance]);

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Fechamento · Solução Acionável para o SUS"
        headline="Ampliar a dupla terapia pós-stent de 14,9% para 70% evita 139 a 160 reinternações/ano de forma custo-neutra já no Ano 1 — e a calculadora identifica quem tem maior risco na alta."
        highlights={[
          { label: 'Meta 70% (Conservador)', value: '139–160 reint./ano' },
          { label: 'ROI no Ano 1', value: 'Custo-neutro a lucro' },
          { label: 'Lift Top 10% Risco', value: '1,69× (28,2% risco)' },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* LEFT GRAND FINALE PANEL: SUS Counterfactual Simulator */}
      <EditorialCard
        accent="teal"
        className="xl:col-span-6"
        kicker="Política Pública Baseada em Evidência · Simulador Contrafactual"
        title="Simulador de Impacto SUS — Expansão da Dupla Terapia CEAF"
        subtitle="Estime eventos evitados, economia líquida e retorno sobre investimento (ROI) ao fechar a lacuna pós-alta."
        action={
          <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#0F766E]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Tempo real
          </span>
        }
      >
        {/* Controls Block */}
        <div className="space-y-4 rounded-xl border border-slate-200/90 bg-slate-50/75 p-4">
          {/* Row 1: Region + Cohort Scope */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sim-region"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600"
              >
                Território / Macrorregião
              </label>
              <select
                id="sim-region"
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#0B2545] focus:outline-none"
              >
                {simParams.regions.map((r) => (
                  <option key={r.scope} value={r.scope}>
                    {r.scope} (Atual: {formatPercent(r.current_dual_pct)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Coorte-Alvo Anual
              </span>
              <div className="grid grid-cols-2 rounded-lg border border-slate-300 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCohortScope('post_stent')}
                  className={cn(
                    'rounded-md py-1.5 font-semibold transition-all',
                    cohortScope === 'post_stent'
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  Pós-Stent IA
                </button>
                <button
                  type="button"
                  onClick={() => setCohortScope('all_iam')}
                  className={cn(
                    'rounded-md py-1.5 font-semibold transition-all',
                    cohortScope === 'all_iam'
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  Todos IAM
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Causal Premise Toggle */}
          <div>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Premissa Causal de Efetividade (Análise de Sensibilidade)
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setCausalPremise('rwe')}
                className={cn(
                  'rounded-lg border px-3 py-2 text-left text-xs transition-all',
                  causalPremise === 'rwe'
                    ? 'border-[#0F766E] bg-teal-50/90 text-[#0F766E] ring-1 ring-[#0F766E]/25'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                )}
              >
                <p className="font-bold">RWE Pré-Qualificado Observado</p>
                <p className="mt-0.5 font-mono text-[11px] opacity-90">
                  RR Reint. CV = {formatDecimal(simParams.rr_observed_prequal_dual, 3)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setCausalPremise('conservative')}
                className={cn(
                  'rounded-lg border px-3 py-2 text-left text-xs transition-all',
                  causalPremise === 'conservative'
                    ? 'border-[#1D4ED8] bg-blue-50/90 text-[#1D4ED8] ring-1 ring-[#1D4ED8]/25'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                )}
              >
                <p className="font-bold">Conservador Ancorado em ECR</p>
                <p className="mt-0.5 font-mono text-[11px] opacity-90">
                  RR Reint. CV = {formatDecimal(simParams.rr_conservative_rct_dual, 2)}
                </p>
              </button>
            </div>
          </div>

          {/* Slider 1: Target Dual CEAF Coverage */}
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="sim-target-cov"
                className="text-xs font-bold text-slate-800"
              >
                Meta de Cobertura de Dupla Terapia CEAF
              </label>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-slate-500">
                  Atual: {formatPercent(activeRegion.current_dual_pct)}
                </span>
                <span className="rounded bg-[#0B2545] px-2 py-0.5 font-bold text-white tabular-nums">
                  Meta: {targetDualPct}%
                </span>
              </div>
            </div>
            <input
              id="sim-target-cov"
              type="range"
              className="editorial-slider"
              min={minTargetPct}
              max={85}
              step={1}
              value={targetDualPct}
              onChange={(e) => setTargetDualPct(Number(e.target.value))}
            />
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="font-mono text-slate-500">
                +{formatInteger(simResults.newlyTreated)} novos pacientes/ano tratados (de{' '}
                {formatInteger(simResults.survivors)} elegíveis)
              </span>
              <div className="flex gap-1">
                {[50, 70, 85]
                  .filter((preset) => preset >= minTargetPct)
                  .map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetDualPct(preset)}
                      className={cn(
                        'rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold transition-colors',
                        targetDualPct === preset
                          ? 'border-[#0B2545] bg-[#0B2545] text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                      )}
                    >
                      {preset}%
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Slider 2: Monthly CEAF Drug Cost */}
          <div className="space-y-1.5 border-t border-slate-200/70 pt-3">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="sim-ceaf-cost"
                className="text-xs font-bold text-slate-800"
              >
                Custo Mensal Dupla CEAF (Atorvastatina + Clopidogrel)
              </label>
              <span className="font-mono text-xs font-bold tabular-nums text-[#0B2545]">
                {formatBrl(monthlyCeafCost)}/mês{' '}
                <span className="font-normal text-slate-500">
                  ({formatBrl(monthlyCeafCost * (simParams.treatment_months || 12))}/
                  {simParams.treatment_months || 12}m)
                </span>
              </span>
            </div>
            <input
              id="sim-ceaf-cost"
              type="range"
              className="editorial-slider"
              min={10}
              max={150}
              step={1}
              value={monthlyCeafCost}
              onChange={(e) => setMonthlyCeafCost(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Clinical Impact Hero Row */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <ImpactTile
            label="Reinternações CV Evitadas/ano"
            value={formatInteger(simResults.cvAvoided)}
            tone="teal"
            icon={<HeartPulse className="h-3.5 w-3.5" />}
          />
          <ImpactTile
            label="Casos de IC Evitados/ano"
            value={formatInteger(simResults.hfAvoided)}
            tone="cobalt"
          />
          <ImpactTile
            label="Óbitos Hosp. Evitados/ano"
            value={formatInteger(simResults.deathsAvoided)}
            tone="navy"
          />
        </div>

        {/* Economic & ROI Hero Row */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              Economia Bruta SUS
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#0F766E]">
              {formatBrlFromReais(simResults.grossSavingsReais)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              Custo Adic. CEAF
            </p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-800">
              {formatBrlFromReais(simResults.ceafCostReais)}
            </p>
          </div>
          <div
            className={cn(
              'rounded-lg border p-3',
              simResults.netSavingsReais >= 0
                ? 'border-teal-200 bg-teal-50/60'
                : 'border-amber-200 bg-amber-50/60'
            )}
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-600">
              Economia Líquida
            </p>
            <p
              className={cn(
                'mt-1 font-mono text-base font-bold tabular-nums',
                simResults.netSavingsReais >= 0 ? 'text-[#0F766E]' : 'text-[#B45309]'
              )}
            >
              {simResults.netSavingsReais >= 0 ? '+' : ''}
              {formatBrlFromReais(simResults.netSavingsReais)}
            </p>
          </div>
          <div className="rounded-lg border border-[#0B2545] bg-[#0B2545] p-3 text-white">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-300">
                ROI SUS
              </p>
              <Wallet className="h-3.5 w-3.5 text-teal-300" />
            </div>
            <p className="mt-1 font-mono text-base font-bold tabular-nums text-teal-300">
              R$ {formatDecimal(simResults.roi, 2)}
            </p>
            <p className="text-[10px] text-slate-300">por R$ 1,00 em CEAF</p>
          </div>
        </div>

        {/* Before vs After Bar Chart */}
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Cenário Atual vs Cenário Simulado — Reinternações CV Anuais &amp; Gasto Hospitalar (R$ mi)
          </p>
          <div className="h-[225px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={simResults.comparisonChartData}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                barGap={10}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="scenario"
                  tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v: number) => `R$ ${v}m`}
                  tick={{ fill: '#0F766E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: unknown, name: string) => {
                    if (typeof val !== 'number') return ['—', name];
                    return name.includes('Custo')
                      ? [`R$ ${formatDecimal(val, 2)} mi`, name]
                      : [formatInteger(val), name];
                  }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="reinternacoes"
                  name="Reinternações CV / ano"
                  fill="#0B2545"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
                <Bar
                  yAxisId="right"
                  dataKey="custoMi"
                  name="Custo Hospitalar (R$ mi)"
                  fill="#0F766E"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Custo médio por reinternação usado: {formatBrl(activeRegion.mean_readm_cost_brl)} ·
            RR aplicados: CV {formatDecimal(simResults.activeRrCv, 3)}, IC{' '}
            {formatDecimal(simResults.activeRrHf, 3)}, Óbito{' '}
            {formatDecimal(simResults.activeRrDeath, 3)}.
          </p>
        </div>
      </EditorialCard>

      {/* RIGHT GRAND FINALE PANEL: Exact 22-Feature Clinical Discharge Risk Calculator + ML Validation */}
      <EditorialCard
        accent="cobalt"
        className="xl:col-span-6"
        kicker="Inteligência Artificial Validada Temporal & Geograficamente · 22 Preditores Basais"
        title="Calculadora Clínica de Risco na Alta (Reinternação CV 91–365d)"
        subtitle="Escore logístico calibrado com os 22 coeficientes reais em escala bruta — sem vazamento temporal."
        action={
          <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#1D4ED8]">
            <Calculator className="h-3.5 w-3.5" />
            22 variáveis βᵢ
          </span>
        }
      >
        {/* Quick Clinical Presets for Live Demo */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
            Perfis clínicos:
          </span>
          {CLINICAL_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setPatient(preset.state)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-[#0B2545] hover:text-[#0B2545]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Exact 22-Feature Clinical Inputs Form */}
        <div className="space-y-3.5 rounded-xl border border-slate-200/90 bg-slate-50/75 p-4">
          {/* Demography & Region */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <label
                  htmlFor="calc-age"
                  className="text-[11.5px] font-bold text-slate-700"
                >
                  Idade no 1º IAM
                </label>
                <span className="font-mono text-xs font-bold text-[#0B2545]">
                  {patient.idade} anos
                </span>
              </div>
              <input
                id="calc-age"
                type="range"
                className="editorial-slider"
                min={18}
                max={95}
                step={1}
                value={patient.idade}
                onChange={(e) =>
                  setPatient((p) => ({ ...p, idade: Number(e.target.value) }))
                }
              />
            </div>

            <div>
              <label
                htmlFor="calc-region"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600"
              >
                Região (Ref: Sudeste)
              </label>
              <select
                id="calc-region"
                value={patient.regiao}
                onChange={(e) =>
                  setPatient((p) => ({
                    ...p,
                    regiao: e.target.value as RegionChoice,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B2545] focus:outline-none"
              >
                {REGIONS_LIST.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                    {reg === 'Sudeste' ? ' (Referência)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="grid grid-cols-2 rounded-lg border border-slate-300 bg-white p-0.5 text-[11.5px]">
              <button
                type="button"
                onClick={() => setPatient((p) => ({ ...p, is_female: false }))}
                className={cn(
                  'rounded-md py-1.5 font-semibold',
                  !patient.is_female ? 'bg-[#0B2545] text-white' : 'text-slate-600'
                )}
              >
                Masculino
              </button>
              <button
                type="button"
                onClick={() => setPatient((p) => ({ ...p, is_female: true }))}
                className={cn(
                  'rounded-md py-1.5 font-semibold',
                  patient.is_female ? 'bg-[#B91C1C] text-white' : 'text-slate-600'
                )}
              >
                Feminino
              </button>
            </div>

            <ClinicalToggle
              label="Raça/Cor Negra (Preta/Parda)"
              checked={patient.raca_negra}
              onChange={(v) => setPatient((p) => ({ ...p, raca_negra: v }))}
            />
          </div>

          {/* Index Hospitalization & Procedures */}
          <div>
            <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Internação Índice &amp; Intervenção Aguda
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              <ClinicalToggle
                label="Stent Coronário"
                checked={patient.has_stent}
                onChange={(v) =>
                  setPatient((p) => ({
                    ...p,
                    has_stent: v,
                    has_des: v ? p.has_des : false,
                  }))
                }
              />
              <ClinicalToggle
                label="Stent DES"
                checked={patient.has_stent && patient.has_des}
                disabled={!patient.has_stent}
                onChange={(v) => setPatient((p) => ({ ...p, has_des: v }))}
              />
              <ClinicalToggle
                label="Internação em UTI"
                checked={patient.has_uti}
                onChange={(v) => setPatient((p) => ({ ...p, has_uti: v }))}
              />
              <ClinicalToggle
                label="Cirurgia CABG"
                checked={patient.has_cabg}
                onChange={(v) => setPatient((p) => ({ ...p, has_cabg: v }))}
              />
              <ClinicalToggle
                label="Transf. Aguda 0–7d"
                checked={patient.had_transfer_0_7d}
                onChange={(v) => setPatient((p) => ({ ...p, had_transfer_0_7d: v }))}
              />
              <ClinicalToggle
                label="Permanência > 7d"
                checked={patient.los_gt7d}
                onChange={(v) => setPatient((p) => ({ ...p, los_gt7d: v }))}
              />
            </div>
          </div>

          {/* Strictly Pre-IAM Comorbidities & Prior History */}
          <div>
            <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Comorbidades &amp; Histórico Estritamente Pré-IAM
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <ClinicalToggle
                label="DM pré-IAM"
                checked={patient.pre_dm}
                onChange={(v) => setPatient((p) => ({ ...p, pre_dm: v }))}
              />
              <ClinicalToggle
                label="HAS pré-IAM"
                checked={patient.pre_has}
                onChange={(v) => setPatient((p) => ({ ...p, pre_has: v }))}
              />
              <ClinicalToggle
                label="DIC (I20–I25)"
                checked={patient.pre_dic}
                onChange={(v) => setPatient((p) => ({ ...p, pre_dic: v }))}
              />
              <ClinicalToggle
                label="IC prévia (I50)"
                checked={patient.pre_ic}
                onChange={(v) => setPatient((p) => ({ ...p, pre_ic: v }))}
              />
              <ClinicalToggle
                label="AVC prévio"
                checked={patient.pre_avc}
                onChange={(v) => setPatient((p) => ({ ...p, pre_avc: v }))}
              />
              <ClinicalToggle
                label="DAP prévia"
                checked={patient.pre_dap}
                onChange={(v) => setPatient((p) => ({ ...p, pre_dap: v }))}
              />
              <ClinicalToggle
                label="DRC prévia"
                checked={patient.pre_drc}
                onChange={(v) => setPatient((p) => ({ ...p, pre_drc: v }))}
              />
              <ClinicalToggle
                label="SIH prévio 22–25"
                checked={patient.pre_sih_any}
                onChange={(v) => setPatient((p) => ({ ...p, pre_sih_any: v }))}
              />
              <ClinicalToggle
                label="Crônico pré-2022"
                checked={patient.pre_2022_any}
                onChange={(v) => setPatient((p) => ({ ...p, pre_2022_any: v }))}
              />
            </div>
          </div>
        </div>

        {/* Dynamic Risk Output & Actionable Discharge Checklist */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Probabilidade Estimada de Evento CV (Dias 91–365)
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span
                  className={cn(
                    'font-mono text-3xl font-extrabold tracking-tight tabular-nums',
                    tierDisplay.textClass
                  )}
                >
                  {formatPercent(riskProbabilityPct, 1)}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                    tierDisplay.badgeClass
                  )}
                >
                  {tierDisplay.label}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowEquation((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
            >
              Equação βᵢ ({equationTerms.length})
              {showEquation ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Visual risk gauge with threshold markers */}
          <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn('h-full rounded-full transition-all duration-300', tierDisplay.barClass)}
              style={{ width: `${Math.min(100, Math.max(3, riskProbabilityPct * 2))}%` }}
            />
          </div>

          {/* Collapsible Exact Logistic Equation Drawer */}
          {showEquation && (
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[10.5px] text-slate-700">
              <p className="mb-1.5 font-sans text-[11px] font-bold text-slate-800">
                P = 1 / (1 + e<sup>−η</sup>) · η = {formatDecimal(linearPredictor, 5)}{' '}
                (Intercepto = {formatDecimal(calcSpec.intercept, 5)})
              </p>
              <div className="grid max-h-36 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                {equationTerms.map((t) => (
                  <div
                    key={t.key}
                    className={cn(
                      'flex items-center justify-between rounded px-1.5 py-0.5',
                      t.x !== 0
                        ? 'bg-white font-semibold text-slate-900 ring-1 ring-slate-200/70'
                        : 'text-slate-400'
                    )}
                  >
                    <span className="truncate pr-2" title={t.label}>
                      {t.key}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {t.beta >= 0 ? '+' : ''}
                      {formatDecimal(t.beta, 4)} × {t.x}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actionable Clinical Checklist */}
          <div className="mt-3.5 border-t border-slate-100 pt-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <CheckSquare className="h-3.5 w-3.5 text-[#0B2545]" />
              Checklist Acionável na Alta Hospitalar
            </p>
            <ul className="space-y-1 text-xs leading-snug text-slate-700">
              {tierDisplay.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B2545]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Mini ML Validation Panel (Temporal + Geographic + Calibration/Lift) */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BrainCircuit className="h-4 w-4 text-[#0B2545]" />
              <p className="text-xs font-bold text-slate-900">
                Auditoria Preditiva (Validação Temporal &amp; Geográfica)
              </p>
            </div>
            <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[11px]">
              {(
                [
                  { id: 'geo', label: 'AUROC Geográfico' },
                  { id: 'calibration', label: 'Calibração & Lift' },
                  { id: 'importance', label: 'Variáveis' },
                ] as Array<{ id: MlChartMode; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMlChartMode(tab.id)}
                  className={cn(
                    'rounded px-2 py-0.5 font-semibold',
                    mlChartMode === tab.id
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Compact Validation KPIs */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono">
            <div className="rounded-lg border border-slate-200 bg-white px-2 py-2">
              <p className="font-sans text-[10px] font-semibold uppercase text-slate-500">
                AUROC Temporal
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#0B2545]">
                {formatDecimal(ml.temporal_validation.logistic_auroc, 3)}
              </p>
              <p className="text-[10px] text-slate-400">
                HGB: {formatDecimal(ml.temporal_validation.hgb_auroc, 3)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-2 py-2">
              <p className="font-sans text-[10px] font-semibold uppercase text-slate-500">
                Lift Top Decil
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#0F766E]">
                {formatDecimal(ml.temporal_validation.top_decile_lift, 2)}×
              </p>
              <p className="text-[10px] text-slate-400">
                {formatPercent(ml.temporal_validation.top_decile_event_capture_pct, 1)} eventos
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-2 py-2">
              <p className="font-sans text-[10px] font-semibold uppercase text-slate-500">
                Brier Score
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-800">
                {formatDecimal(ml.temporal_validation.logistic_brier, 4)}
              </p>
              <p className="text-[10px] text-slate-400">
                {ml.temporal_validation.test_period}
              </p>
            </div>
          </div>

          {/* Mini Diagnostic Chart */}
          <div className="mt-3 h-[175px]">
            {mlChartMode === 'geo' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ml.geographic_validation}
                  margin={{ top: 8, right: 10, left: -10, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="held_out_region"
                    tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0.5, 0.68]}
                    tickFormatter={(v: number) => formatDecimal(v, 2)}
                    tick={{ fill: '#64748B', fontSize: 10.5 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [
                      typeof val === 'number' ? formatDecimal(val, 4) : '—',
                      'AUROC (Leave-One-Region-Out)',
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                    }}
                  />
                  <Bar
                    dataKey="auroc"
                    name="AUROC LORO"
                    fill="#1D4ED8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}

            {mlChartMode === 'calibration' && (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={calibrationData}
                  margin={{ top: 8, right: 10, left: -12, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="decile"
                    tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fill: '#64748B', fontSize: 10.5 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown, name: string) => [
                      typeof val === 'number' ? formatPercent(val, 2) : '—',
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="observado"
                    name="Taxa Observada (%)"
                    fill="#0B2545"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="previsto"
                    name="Prob. Prevista (%)"
                    stroke="#0F766E"
                    strokeWidth={2.3}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}

            {mlChartMode === 'importance' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topFeatures}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 6, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#64748B', fontSize: 10.5 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={145}
                    tick={{ fill: '#334155', fontSize: 10, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [
                      typeof val === 'number' ? formatDecimal(val, 3) : '—',
                      'Importância (Permutação)',
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                    }}
                  />
                  <Bar
                    dataKey="importance"
                    name="Importância"
                    fill="#0F766E"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </EditorialCard>
    </div>
    </div>
  );
}

function ImpactTile({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: 'teal' | 'cobalt' | 'navy';
  icon?: React.ReactNode;
}) {
  const styles = {
    teal: 'border-teal-200 bg-teal-50/70 text-[#0F766E]',
    cobalt: 'border-blue-200 bg-blue-50/70 text-[#1D4ED8]',
    navy: 'border-slate-200 bg-slate-100/70 text-[#0B2545]',
  }[tone];

  return (
    <div className={cn('rounded-xl border p-3', styles)}>
      <div className="flex items-center justify-between gap-1">
        <p className="text-[10.5px] font-bold uppercase leading-tight tracking-wide opacity-85">
          {label}
        </p>
        {icon ?? <Sparkles className="h-3.5 w-3.5 opacity-60" />}
      </div>
      <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

function ClinicalToggle({
  label,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-center justify-between rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition-all',
        disabled
          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60'
          : checked
            ? 'border-[#0B2545] bg-[#0B2545] text-white shadow-sm'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      )}
    >
      <span className="truncate pr-1">{label}</span>
      <span
        className={cn(
          'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold',
          disabled
            ? 'bg-slate-200 text-slate-400'
            : checked
              ? 'bg-teal-400 text-[#0B2545]'
              : 'bg-slate-100 text-slate-400'
        )}
      >
        {checked && !disabled ? '✓' : ''}
      </span>
    </button>
  );
}
