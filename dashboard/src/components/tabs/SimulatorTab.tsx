import { useMemo, useState } from 'react';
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
  AlertTriangle,
  BrainCircuit,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { DashboardData, FeatureImportanceRow } from '../../types/dashboard';
import {
  cn,
  formatDecimal,
  formatPercent,
  toPercentScale,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';
import { TermTooltip } from '../ui/TermTooltip';

interface SimulatorTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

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
  const { predictive_ml: ml } = data;

  // --- LEFT PANEL STATE: Exact 22-Feature Clinical Discharge Risk Calculator ---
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
      badgeClass: 'bg-[#3dd6f5]/15 text-[#3dd6f5] border-[#3dd6f5]/35',
      barClass: 'bg-[#3dd6f5]',
      textClass: 'text-[#3dd6f5]',
      checklist: [
        'Garantir LME de Atorvastatina 40/80 mg + Clopidogrel 75 mg já preenchida na alta hospitalar.',
        'Agendar retorno ambulatorial em cardiologia ou APS matriciada em até 30 dias.',
        'Orientar adesão contínua à dupla antiagregação e sinais de alerta.',
      ],
    },
    moderate: {
      label: `Risco Moderado (${formatPercent(lowMaxPct, 1)}–${formatPercent(modMaxPct, 1)})`,
      badgeClass: 'bg-amber-500/15 text-[#fbbf24] border-amber-400/35',
      barClass: 'bg-[#fbbf24]',
      textClass: 'text-[#fbbf24]',
      checklist: [
        'Alta assistida com dispensação ponte (14–30d) + processo CEAF protocolado antes da saída.',
        'Consulta cardiológica prioritária em ≤ 21 dias com reconciliação medicamentosa.',
        'Rastreamento metabólico intensivo (LDL, HbA1c, peso/IMC e pressão arterial).',
      ],
    },
    high: {
      label: `Alto Risco (> ${formatPercent(modMaxPct, 1)}) · Prioridade Máxima`,
      badgeClass: 'bg-rose-500/15 text-[#fb7185] border-rose-400/35',
      barClass: 'bg-[#fb7185]',
      textClass: 'text-[#fb7185]',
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
        actLabel={
          presentationMode
            ? 'Ato 6 · Priorização Clínica na Alta'
            : 'Ato 6 · Estratificação de Risco na Alta'
        }
        headline={
          presentationMode
            ? 'A calculadora usa 22 dados da internação para estimar, já na alta hospitalar, quem tem maior chance de reinternação em 1 ano — ajudando a priorizar o acompanhamento.'
            : 'Calculadora clínica calibrada com 22 preditores basais identifica na alta hospitalar os pacientes com maior risco de reinternação cardiovascular (91–365 dias) — sem vazamento temporal.'
        }
        highlights={
          presentationMode
            ? [
                {
                  label: 'Top 10% de Maior Risco',
                  value: `${formatDecimal(ml.temporal_validation.top_decile_lift, 2)}× mais reinternações`,
                },
                {
                  label: 'Validada no Brasil',
                  value: '5 regiões · coorte 2024',
                },
                {
                  label: 'Dados Usados na Alta',
                  value: '22 características clínicas',
                },
              ]
            : [
                {
                  label: 'AUROC Temporal',
                  value: formatDecimal(ml.temporal_validation.logistic_auroc, 3),
                },
                {
                  label: 'Lift Top 10% Risco',
                  value: `${formatDecimal(ml.temporal_validation.top_decile_lift, 2)}× (${formatPercent(ml.temporal_validation.top_decile_event_capture_pct, 1)} eventos)`,
                },
                {
                  label: 'Brier Score',
                  value: formatDecimal(ml.temporal_validation.logistic_brier, 4),
                },
              ]
        }
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* LEFT PANEL: Exact 22-Feature Clinical Discharge Risk Calculator */}
      <EditorialCard
        accent="cobalt"
        className="xl:col-span-7"
        kicker={
          presentationMode
            ? 'Modelo Exploratório · 22 Dados da Alta'
            : 'Escore Exploratório Validado Temporal & Geograficamente · 22 Preditores Basais'
        }
        title="Calculadora Exploratória de Risco na Alta (Reinternação CV 91–365d)"
        subtitle={
          presentationMode
            ? 'Ferramenta exploratória para simular perfis na alta e ilustrar fatores associados ao risco em 1 ano.'
            : 'Escore logístico exploratório calibrado com os 22 coeficientes reais em escala bruta — sem vazamento temporal.'
        }
        action={
          <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#7084ff]/35 bg-[#405bff]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#9aa8ff]">
            <Calculator className="h-3.5 w-3.5" />
            {presentationMode ? '22 dados clínicos' : '22 variáveis βᵢ'}
          </span>
        }
      >
        {/* Exploratory & Clinical Limitations Notice */}
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-[#e2e4e9]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
          <div>
            <p className="font-semibold text-[#fbbf24]">
              Caráter Exploratório · Não substitui julgamento clínico individual
            </p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-[#e2e4e9]">
              Este escore tem finalidade exclusivamente acadêmica e exploratória, baseado em dados
              administrativos do SUS (SIH/SIA). Não inclui exames laboratoriais, fração de ejeção,
              ECG ou medicações da atenção básica — não devendo orientar decisões clínicas
              individuais sem validação prospectiva.
            </p>
          </div>
        </div>
        {/* Quick Clinical Presets for Live Demo */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]">
            Perfis clínicos:
          </span>
          {CLINICAL_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setPatient(preset.state)}
              className="rounded-[30px] border border-white/15 bg-[#131316] px-3 py-1 text-[11px] font-medium text-[#d1d3d4] transition-colors hover:border-[#7084ff] hover:text-white"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Exact 22-Feature Clinical Inputs Form */}
        <div className="space-y-3.5 rounded-3xl border border-white/10 bg-[#131316] p-4">
          {/* Demography & Region */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <label
                  htmlFor="calc-age"
                  className="text-[12.5px] font-semibold text-[#d1d3d4]"
                >
                  Idade no 1º IAM
                </label>
                <span className="font-mono text-xs font-bold text-[#7084ff]">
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
                className="mb-1 block font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]"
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
                className="w-full rounded-xl border border-white/15 bg-[#191919] px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#7084ff] focus:outline-none"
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
            <div className="grid grid-cols-2 rounded-[30px] border border-white/10 bg-[#0e0e0e] p-1 text-[12.5px]">
              <button
                type="button"
                onClick={() => setPatient((p) => ({ ...p, is_female: false }))}
                className={cn(
                  'rounded-[30px] py-1.5 font-medium transition-all',
                  !patient.is_female
                    ? 'bg-[#405bff] text-white shadow-[0_0_12px_rgba(64,91,255,0.4)]'
                    : 'text-[#c4c7ce] hover:text-white'
                )}
              >
                Masculino
              </button>
              <button
                type="button"
                onClick={() => setPatient((p) => ({ ...p, is_female: true }))}
                className={cn(
                  'rounded-[30px] py-1.5 font-medium transition-all',
                  patient.is_female
                    ? 'bg-rose-500/80 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                    : 'text-[#c4c7ce] hover:text-white'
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
            <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#c4c7ce]">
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
            <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-[#c4c7ce]">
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
        <div className="mt-4 rounded-3xl border border-white/10 bg-[#131316] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]">
                Probabilidade Estimada de Evento CV (Dias 91–365)
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span
                  className={cn(
                    'font-mono text-3xl font-bold tracking-tight tabular-nums',
                    tierDisplay.textClass
                  )}
                >
                  {formatPercent(riskProbabilityPct, 1)}
                </span>
                <span
                  className={cn(
                    'inline-flex items-center rounded-[30px] border px-3 py-0.5 text-[11px] font-semibold',
                    tierDisplay.badgeClass
                  )}
                >
                  {tierDisplay.label}
                </span>
              </div>
            </div>

            {!presentationMode && (
              <button
                type="button"
                onClick={() => setShowEquation((v) => !v)}
                className="inline-flex items-center gap-1 rounded-[30px] border border-white/15 bg-[#191919] px-3 py-1 text-[11px] font-medium text-[#d1d3d4] hover:border-[#7084ff]/45 hover:text-white"
              >
                Equação βᵢ ({equationTerms.length})
                {showEquation ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>

          {/* Visual risk gauge with threshold markers */}
          <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#2c2c2c]">
            <div
              className={cn('h-full rounded-full transition-all duration-300', tierDisplay.barClass)}
              style={{ width: `${Math.min(100, Math.max(3, riskProbabilityPct * 2))}%` }}
            />
          </div>

          {/* Collapsible Exact Logistic Equation Drawer (Technical Mode only) */}
          {!presentationMode && showEquation && (
            <div className="mt-3 rounded-2xl border border-white/10 bg-[#0e0e0e] p-3 font-mono text-[11.5px] text-[#d1d3d4]">
              <p className="mb-1.5 font-sans text-[11px] font-semibold text-white">
                P = 1 / (1 + e<sup>−η</sup>) · η = {formatDecimal(linearPredictor, 5)}{' '}
                (Intercepto = {formatDecimal(calcSpec.intercept, 5)})
              </p>
              <div className="grid max-h-36 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                {equationTerms.map((t) => (
                  <div
                    key={t.key}
                    className={cn(
                      'flex items-center justify-between rounded-lg px-2 py-0.5',
                      t.x !== 0
                        ? 'border border-[#7084ff]/35 bg-[#405bff]/15 font-semibold text-white'
                        : 'text-[#9ca0a8]'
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
          <div className="mt-3.5 border-t border-white/[0.08] pt-3">
            <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-wider text-[#7084ff]">
              <CheckSquare className="h-3.5 w-3.5 text-[#7084ff]" />
              Checklist Acionável na Alta Hospitalar
            </p>
            <ul className="space-y-1 text-xs leading-snug text-[#d1d3d4]">
              {tierDisplay.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3dd6f5]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </EditorialCard>

      {/* RIGHT PANEL: Plain-Language Summary (Presentation Mode) or Full Validation (Technical Mode) */}
      <EditorialCard
        accent="teal"
        className="xl:col-span-5"
        kicker={
          presentationMode
            ? 'Como confiar nesta calculadora?'
            : 'Validação Externa · Sem Vazamento Temporal'
        }
        title={
          presentationMode
            ? 'O que mais pesa no risco de reinternação'
            : 'Auditoria Preditiva (Validação Temporal & Geográfica)'
        }
        subtitle={
          presentationMode
            ? 'Resumo prático de como o escore foi validado em pacientes reais do SUS e quais fatores clínicos mais influenciam o resultado.'
            : 'Desempenho do modelo logístico de 22 variáveis na coorte de teste temporal e validação leave-one-region-out.'
        }
        action={
          presentationMode ? (
            <button
              type="button"
              onClick={onToggleMode}
              className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/35 bg-[#3dd6f5]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#3dd6f5] transition-colors hover:bg-[#3dd6f5]/25"
            >
              <BrainCircuit className="h-3.5 w-3.5" />
              Validação técnica · P
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/35 bg-[#3dd6f5]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#3dd6f5]">
              <BrainCircuit className="h-3.5 w-3.5" />
              LORO + Temporal
            </span>
          )
        }
      >
        {presentationMode ? (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-white/[0.08] bg-[#131316] p-3.5">
                <p className="text-xs font-semibold text-[#3dd6f5]">
                  Prioriza quem mais precisa
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#d1d3d4]">
                  Nos 10% de pacientes classificados como maior risco, ocorrem{' '}
                  <span className="font-semibold text-white">
                    {formatDecimal(ml.temporal_validation.top_decile_lift, 2)}×
                  </span>{' '}
                  mais reinternações (
                  {formatPercent(ml.temporal_validation.top_decile_event_capture_pct, 1)} de todos
                  os retornos ao hospital).
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#131316] p-3.5">
                <p className="text-xs font-semibold text-[#7084ff]">
                  Testada em pacientes novos e nas 5 regiões
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#d1d3d4]">
                  A ferramenta foi testada em internações mais recentes (
                  {ml.temporal_validation.test_period}) e separadamente em cada região do Brasil
                  para confirmar estabilidade.
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#131316] p-3.5">
                <p className="text-xs font-semibold text-white">
                  Usa apenas dados disponíveis na alta
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#d1d3d4]">
                  Considera somente idade, histórico prévio e gravidade da internação atual — sem
                  depender de informações futuras.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#131316] p-3.5">
              <p className="mb-2 text-xs font-semibold text-white">
                Principais fatores que mais aumentam o risco
              </p>
              <div className="h-[270px]">
                <FeatureImportanceChart
                  data={topFeatures}
                  tooltipLabel="Peso relativo no escore"
                />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#c4c7ce]">
                Quanto maior a barra, maior o impacto daquele fator clínico na estimativa de risco.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-[30px] border border-white/10 bg-[#0e0e0e] p-1 text-[11px]">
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
                      'rounded-[30px] px-2.5 py-0.5 font-medium transition-all',
                      mlChartMode === tab.id
                        ? 'bg-[#405bff] text-white'
                        : 'text-[#c4c7ce] hover:text-white'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Compact Validation KPIs with plain-Portuguese explanation */}
            <div className="grid grid-cols-3 gap-2 text-center font-mono">
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#131316] px-2.5 py-2.5">
                <p className="font-sans text-[11px] font-medium uppercase text-[#c4c7ce]">
                  <TermTooltip term="AUROC" /> Temporal
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#8ea0ff]">
                  {formatDecimal(ml.temporal_validation.logistic_auroc, 3)}
                </p>
                <p className="text-[11px] text-[#c4c7ce]">
                  HGB: {formatDecimal(ml.temporal_validation.hgb_auroc, 3)}
                </p>
                <p className="mt-1 font-sans text-[11.5px] leading-tight text-[#b4b8c2]">
                  Separação de risco (0,50 = acaso)
                </p>
              </div>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#131316] px-2.5 py-2.5">
                <p className="font-sans text-[11px] font-medium uppercase text-[#c4c7ce]">
                  Lift Top Decil
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#3dd6f5]">
                  {formatDecimal(ml.temporal_validation.top_decile_lift, 2)}×
                </p>
                <p className="text-[11px] text-[#c4c7ce]">
                  {formatPercent(ml.temporal_validation.top_decile_event_capture_pct, 1)} eventos
                </p>
                <p className="mt-1 font-sans text-[11.5px] leading-tight text-[#b4b8c2]">
                  Concentração nos 10% de maior risco
                </p>
              </div>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#131316] px-2.5 py-2.5">
                <p className="font-sans text-[11px] font-medium uppercase text-[#c4c7ce]">
                  <TermTooltip term="Brier Score" align="right" />
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  {formatDecimal(ml.temporal_validation.logistic_brier, 4)}
                </p>
                <p className="text-[11px] text-[#c4c7ce]">
                  {ml.temporal_validation.test_period}
                </p>
                <p className="mt-1 font-sans text-[11.5px] leading-tight text-[#b4b8c2]">
                  Erro das probabilidades (menor = melhor)
                </p>
              </div>
            </div>

            {/* Diagnostic Chart */}
            <div className="h-[300px] rounded-3xl border border-white/10 bg-[#131316] p-3">
              {mlChartMode === 'geo' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={ml.geographic_validation}
                    margin={{ top: 8, right: 10, left: -10, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                    <XAxis
                      dataKey="held_out_region"
                      tick={{ fill: '#e2e4e9', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: '#414042' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0.5, 0.68]}
                      tickFormatter={(v: number) => formatDecimal(v, 2)}
                      tick={{ fill: '#c4c7ce', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [
                        typeof val === 'number' ? formatDecimal(val, 4) : '—',
                        'AUROC (Leave-One-Region-Out)',
                      ]}
                      contentStyle={{
                        backgroundColor: '#141418',
                        borderColor: '#414042',
                        borderRadius: '14px',
                        color: '#ffffff',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.7), 0 0 20px rgba(64,91,255,0.22)',
                        fontSize: '11.5px',
                      }}
                      itemStyle={{ color: '#e4e4e7' }}
                      labelStyle={{ color: '#ffffff', fontWeight: 600 }}
                    />
                    <Bar
                      dataKey="auroc"
                      name="AUROC LORO"
                      fill="#7084ff"
                      radius={[6, 6, 0, 0]}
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
                    <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                    <XAxis
                      dataKey="decile"
                      tick={{ fill: '#e2e4e9', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: '#414042' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `${v}%`}
                      tick={{ fill: '#c4c7ce', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: unknown, name: string) => [
                        typeof val === 'number' ? formatPercent(val, 2) : '—',
                        name,
                      ]}
                      contentStyle={{
                        backgroundColor: '#141418',
                        borderColor: '#414042',
                        borderRadius: '14px',
                        color: '#ffffff',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.7), 0 0 20px rgba(64,91,255,0.22)',
                        fontSize: '11.5px',
                      }}
                      itemStyle={{ color: '#e4e4e7' }}
                      labelStyle={{ color: '#ffffff', fontWeight: 600 }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12.5px', color: '#e2e4e9' }} />
                    <Bar
                      dataKey="observado"
                      name="Taxa Observada (%)"
                      fill="#7084ff"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                    <Line
                      type="monotone"
                      dataKey="previsto"
                      name="Prob. Prevista (%)"
                      stroke="#3dd6f5"
                      strokeWidth={2.3}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}

              {mlChartMode === 'importance' && (
                <FeatureImportanceChart
                  data={topFeatures}
                  tooltipLabel="Importância (Permutação)"
                />
              )}
            </div>

            {/* Plain-Portuguese explanation of the active chart */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#131316] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#d1d3d4]">
              {mlChartMode === 'geo' && (
                <span>
                  <strong className="text-white">Como ler:</strong> cada barra mostra a capacidade
                  do escore de distinguir quem reinterna quando é treinado em 4 regiões e testado na
                  região indicada. Valores acima de 0,50 mostram desempenho consistente em todo o
                  país.
                </span>
              )}
              {mlChartMode === 'calibration' && (
                <span>
                  <strong className="text-white">Como ler:</strong> divide os pacientes em 10
                  grupos de risco crescente (D1 a D10). Quanto mais próxima a linha azul (previsto)
                  está das barras (observado), mais confiável é a porcentagem exibida na alta.
                </span>
              )}
              {mlChartMode === 'importance' && (
                <span>
                  <strong className="text-white">Como ler:</strong> lista as características clínicas
                  que mais influenciam o aumento do risco estimado de reinternação em 91–365 dias.
                </span>
              )}
            </div>
          </div>
        )}
      </EditorialCard>
    </div>
    </div>
  );
}

function FeatureImportanceChart({
  data,
  tooltipLabel,
}: {
  data: FeatureImportanceRow[];
  tooltipLabel: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 2 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: '#c4c7ce', fontSize: 12 }}
          axisLine={{ stroke: '#414042' }}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={145}
          tick={{ fill: '#e2e4e9', fontSize: 11.5, fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(val: unknown) => [
            typeof val === 'number' ? formatDecimal(val, 3) : '—',
            tooltipLabel,
          ]}
          contentStyle={{
            backgroundColor: '#141418',
            borderColor: '#414042',
            borderRadius: '14px',
            color: '#ffffff',
            boxShadow: '0 8px 30px rgba(0,0,0,0.7), 0 0 20px rgba(64,91,255,0.22)',
            fontSize: '11.5px',
          }}
          itemStyle={{ color: '#e4e4e7' }}
          labelStyle={{ color: '#ffffff', fontWeight: 600 }}
        />
        <Bar
          dataKey="importance"
          name="Peso no risco"
          fill="#3dd6f5"
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        />
      </BarChart>
    </ResponsiveContainer>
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
        'flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition-all',
        disabled
          ? 'cursor-not-allowed border-white/[0.06] bg-[#0e0e0e]/40 text-[#58595b] opacity-60'
          : checked
            ? 'border-[#7084ff] bg-[#405bff]/25 text-white shadow-[0_0_12px_rgba(64,91,255,0.28)]'
            : 'border-white/10 bg-[#191919] text-[#d1d3d4] hover:border-white/25'
      )}
    >
      <span className="truncate pr-1">{label}</span>
      <span
        className={cn(
          'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[11px] font-bold',
          disabled
            ? 'bg-[#1e1e24] text-[#58595b]'
            : checked
              ? 'bg-[#3dd6f5] text-[#0e0e0e]'
              : 'bg-[#0e0e0e] text-[#9ca0a8]'
        )}
      >
        {checked && !disabled ? '✓' : ''}
      </span>
    </button>
  );
}
