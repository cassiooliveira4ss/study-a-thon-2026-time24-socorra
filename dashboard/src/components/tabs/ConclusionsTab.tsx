import {
  Activity,
  AlertCircle,
  Ambulance,
  ArrowRight,
  BookOpen,
  Compass,
  FileCheck2,
  HeartPulse,
  MapPin,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import type { DashboardData, DashboardTabId } from '../../types/dashboard';
import { formatBrl, formatDecimal, formatInteger, formatPercent } from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';
import { TermTooltip } from '../ui/TermTooltip';

interface ConclusionsTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
  onNavigateTab: (tab: DashboardTabId) => void;
}

export function ConclusionsTab({
  data,
  presentationMode,
  onToggleMode,
  onNavigateTab,
}: ConclusionsTabProps) {
  const { kpis_hero: kpis, mentor_prehospital_module } = data;
  const trajectories = mentor_prehospital_module?.trajectories_4g ?? [];
  const dualTrajectory = trajectories[0];
  const icpOnlyTrajectory = trajectories[1];
  const ratioSevereObesity =
    kpis.severe_obesity_65plus_pct > 0
      ? kpis.severe_obesity_18_44_pct / kpis.severe_obesity_65plus_pct
      : 2.6;

  const dualPostCost = dualTrajectory?.custo_reint_cv_91_365_media_brl ?? 595;
  const icpOnlyPostCost = icpOnlyTrajectory?.custo_reint_cv_91_365_media_brl ?? 1232;
  const dualTotalCost = dualTrajectory?.custo_total_cv_12m_media_brl ?? 10863;
  const primaryIptwModel = data.models_forest.find((m) => m.id === 'iptw_cox_stent_dual');
  const iptwNnt = primaryIptwModel?.nnt ?? 12.1;
  const iptwEvalue = primaryIptwModel?.e_value_point ?? 2.61;

  const keyFindings = [
    {
      number: '01',
      tag: 'IAM Prematuro',
      accentClass: 'border-[#7084ff]/35 bg-[#405bff]/[0.08]',
      tagClass: 'text-[#9aa8ff]',
      icon: HeartPulse,
      title: `${formatPercent(kpis.pct_premature_lt55, 1)} dos infartos ocorrem antes dos 55 anos`,
      body: (
        <>
          São <strong className="text-white">{formatInteger(kpis.n_premature_lt55)}</strong> adultos
          em idade produtiva (<strong className="text-white">5,8%</strong> entre 18–44a). Em jovens,
          a obesidade grave é{' '}
          <strong className="text-[#3dd6f5]">{formatDecimal(ratioSevereObesity, 1)}×</strong> mais
          frequente (<span className="font-mono">13,6%</span> vs.{' '}
          <span className="font-mono">5,2%</span>) e <span className="font-mono">40,2%</span> dos
          homens de 18–44 anos não tinham registro prévio no SUS.
        </>
      ),
      actionLabel: 'Ver Ato 2 · IAM Prematuro',
      targetTab: 'overview' as DashboardTabId,
    },
    {
      number: '02',
      tag: 'Equidade Aguda',
      accentClass: 'border-[#fb7185]/35 bg-[#fb7185]/[0.07]',
      tagClass: 'text-[#fb7185]',
      icon: Activity,
      title: 'Tripla iniquidade no acesso a stent e DES',
      body: (
        <>
          Observou-se menor acesso em mulheres de 18–44 anos (
          <strong className="text-white">
            -{formatDecimal(Math.abs(kpis.young_female_stent_gap_pp), 1)} pp
          </strong>{' '}
          em DES; <TermTooltip term="aOR" /> <span className="font-mono">0,78</span>), Pretos/Pardos (
          <strong className="text-white">
            -{formatDecimal(Math.abs(kpis.black_brown_stent_gap_pp), 1)} pp
          </strong>{' '}
          stent; <TermTooltip term="aOR" /> <span className="font-mono">0,84</span>) e Norte (
          <span className="font-mono">36,4%</span>) vs. Sul (<span className="font-mono">64,8%</span>).
        </>
      ),
      actionLabel: 'Ver Ato 2 & 3',
      targetTab: 'overview' as DashboardTabId,
    },
    {
      number: '03',
      tag: 'Abismo Pós-Alta',
      accentClass: 'border-[#fbbf24]/35 bg-[#fbbf24]/[0.07]',
      tagClass: 'text-[#fbbf24]',
      icon: MapPin,
      title: `${formatPercent(kpis.post_stent_zero_pillar_pct, 1)} pós-stent ficam sem prevenção em 90 dias`,
      body: (
        <>
          Entre <span className="font-mono">{formatInteger(kpis.n_post_stent_90d)}</span>{' '}
          sobreviventes pós-stent, quase 6 em 10 saem sem os 3 pilares especializados no{' '}
          <TermTooltip term="CEAF" /> — chegando a{' '}
          <strong className="text-[#fbbf24]">&gt;96%</strong> no Norte e{' '}
          <strong className="text-white">81,6%</strong> no Nordeste. Apenas{' '}
          <span className="font-mono">{formatPercent(kpis.post_stent_three_pillar_pct, 1)}</span>{' '}
          recebem os 3 pilares.
        </>
      ),
      actionLabel: 'Ver Ato 3 · Mapa Brasil',
      targetTab: 'geography' as DashboardTabId,
    },
    {
      number: '04',
      tag: 'Urgência & Custos',
      accentClass: 'border-[#3dd6f5]/35 bg-[#3dd6f5]/[0.07]',
      tagClass: 'text-[#3dd6f5]',
      icon: Ambulance,
      title: 'ICP + Clopidogrel associa-se a custo pós-90d 52% menor',
      body: (
        <>
          Transferências 0–7d dobram a chance de angioplastia (<TermTooltip term="aOR" />{' '}
          <span className="font-mono">2,06</span>). Unir ICP + Clopidogrel associou-se a gasto
          pós-alta CV de <strong className="text-[#3dd6f5]">{formatBrl(dualPostCost)}</strong>{' '}
          (vs. <span className="font-mono">{formatBrl(icpOnlyPostCost)}</span> só ICP) e menor
          custo total em 12 meses (<span className="font-mono">{formatBrl(dualTotalCost)}</span>).
        </>
      ),
      actionLabel: 'Ver Ato 4 · Custos SUS',
      targetTab: 'urgency' as DashboardTabId,
    },
    {
      number: '05',
      tag: 'Associação em 1 Ano',
      accentClass: 'border-[#7084ff]/35 bg-[#405bff]/[0.08]',
      tagClass: 'text-[#8ea0ff]',
      icon: TrendingUp,
      title: 'Metade da taxa de reinternação ou óbito no grupo com dupla terapia',
      body: (
        <>
          Após balanceamento (<TermTooltip term="IPTW" /> <TermTooltip term="ATO" />, max |
          <TermTooltip term="SMD" />| = 0,0069) e marco temporal (<TermTooltip term="Landmark" />),
          a dupla terapia associou-se a <TermTooltip term="aHR" />{' '}
          <strong className="text-[#3dd6f5]">
            {formatDecimal(kpis.iptw_post_stent_ahr, 2)}
          </strong>{' '}
          (<TermTooltip term="NNT" /> <span className="font-mono">{formatDecimal(iptwNnt, 1)}</span>;{' '}
          <TermTooltip term="E-value" />{' '}
          <span className="font-mono">{formatDecimal(iptwEvalue, 2)}</span>) e controle negativo
          de trauma nulo (<span className="font-mono">p = 0,902</span>).
        </>
      ),
      actionLabel: 'Ver Ato 5 · Desfechos',
      targetTab: 'evidence' as DashboardTabId,
    },
    {
      number: '06',
      tag: 'Escore Exploratório',
      accentClass: 'border-white/15 bg-white/[0.04]',
      tagClass: 'text-[#e2e4e9]',
      icon: Compass,
      title: 'Decil superior concentra 1,69× mais reinternações',
      body: (
        <>
          Modelo logístico exploratório pré-alta (22 variáveis sem vazamento temporal) atingiu{' '}
          <TermTooltip term="AUROC" /> <span className="font-mono">0,622</span> com estabilidade
          geográfica (<TermTooltip term="LORO" /> <span className="font-mono">0,57–0,62</span>),
          útil para priorização populacional mediante validação clínica prospectiva.
        </>
      ),
      actionLabel: 'Ver Ato 6 · Risco na Alta',
      targetTab: 'simulator' as DashboardTabId,
    },
  ];

  const susImplications = [
    {
      icon: Stethoscope,
      title: '1. Alta Hospitalar Assistida (Protocolo SOCORRA!)',
      badge: 'Transição Hospital → CEAF',
      description:
        'Protocolar a solicitação (LME/APAC) de Atorvastatina 40/80 mg e Clopidogrel 75 mg ainda durante a internação pós-stent, reduzindo o hiato entre a alta e a dispensação na farmácia especializada.',
    },
    {
      icon: MapPin,
      title: '2. Descentralização Regional do Acesso ao CEAF',
      badge: 'Equidade Territorial',
      description:
        'Priorizar pontos de dispensação, regulação digital e logística no Norte, Nordeste e Centro-Oeste, onde mais de 80% a 96% dos pacientes pós-stent não registram acesso nos primeiros 90 dias.',
    },
    {
      icon: Ambulance,
      title: '3. Monitoramento de Equidade na Rede de Urgência',
      badge: 'Linha de Cuidado Aguda',
      description:
        'Acompanhar indicadores de transferência inter-hospitalar (0–7d) e acesso a stent farmacológico (DES) por sexo, idade e raça/cor para mitigar disparidades regionais e demográficas.',
    },
    {
      icon: ShieldCheck,
      title: '4. Telecardiologia & Prevenção no Adulto Jovem',
      badge: 'Atenção Integrada',
      description:
        'Ampliar teleconsulta cardiológica pós-alta e rastreamento metabólico (obesidade grave) na atenção primária e especializada, com foco em adultos <55 anos sem acompanhamento prévio no SUS.',
    },
  ];

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Ato 7 · Conclusões & Principais Achados"
        headline="Os achados observacionais da coorte nacional Nexus apontam uma oportunidade imediata para o SUS: conectar o salvamento agudo no hospital à prevenção secundária especializada nos primeiros 90 dias."
        highlights={[
          {
            label: 'Abismo Pós-Stent 90d',
            value: `${formatPercent(kpis.post_stent_zero_pillar_pct, 1)} sem pilares`,
          },
          {
            label: 'Associação em 1 Ano',
            value: `aHR ${formatDecimal(kpis.iptw_post_stent_ahr, 2)} · NNT ${formatDecimal(iptwNnt, 1)}`,
          },
          {
            label: 'Custo Pós-90d (ICP+Clopi)',
            value: `${formatBrl(dualPostCost)} vs ${formatBrl(icpOnlyPostCost)}`,
          },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

      {/* Principais Achados em Tópicos Curtos */}
      <EditorialCard
        accent="cobalt"
        kicker="Síntese dos Resultados · Evidência de Mundo Real (N = 37.198)"
        title="Principais Achados do Estudo"
        subtitle="Destaques objetivos integrando fenótipo prematuro, iniquidades territoriais, custos assistenciais e associações observadas em 1 ano."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {keyFindings.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.number}
                className={`flex h-full flex-col justify-between rounded-[22px] border p-5 ${item.accentClass}`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] ${item.tagClass}`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.number} · {item.tag}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-semibold leading-snug text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#e2e4e9]">{item.body}</p>
                </div>

                <div className="mt-4 border-t border-white/[0.08] pt-3">
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#3dd6f5] transition-colors hover:text-white"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </EditorialCard>

      {/* Implicações Práticas para o SUS */}
      <EditorialCard
        accent="teal"
        kicker="Tradução para Políticas Públicas · Valor para o SUS"
        title="Implicações Práticas e Recomendações Assistenciais"
        subtitle="Caminhos concretos para transformar os achados observacionais em redução de reinternações evitáveis e melhor alocação de recursos."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {susImplications.map((rec) => {
            const Icon = rec.icon;
            return (
              <div
                key={rec.title}
                className="flex h-full flex-col justify-between rounded-[22px] border border-white/10 bg-[#0e0e0e]/75 p-5"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#3dd6f5]/30 bg-[#3dd6f5]/10 text-[#3dd6f5]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-white">{rec.title}</h3>
                    </div>
                    <span className="rounded-full border border-[#7084ff]/35 bg-[#405bff]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#b4c0ff]">
                      {rec.badge}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#e2e4e9]">{rec.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nota de Natureza Observacional & Limitações */}
        <div className="mt-5 flex flex-col gap-4 rounded-[22px] border border-amber-400/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#fbbf24]" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#fbbf24]">
                Escopo e Natureza Observacional dos Resultados
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#e2e4e9]">
                Esta análise utiliza dados administrativos longitudinais da média e alta complexidade
                do SUS (SIH/SIA — Base Nexus), sem dados individuais de atenção básica/Farmácia
                Popular ou óbitos extra-hospitalares (SIM). As estimativas refletem{' '}
                <strong className="text-white">associações estatísticas ajustadas</strong> e
                consistentes em análises de sensibilidade, não substituindo ensaios clínicos
                randomizados.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('study')}
              className="inline-flex items-center gap-1.5 rounded-[30px] border border-white/15 bg-[#0e0e0e]/85 px-3.5 py-2 text-xs font-semibold text-[#e2e4e9] transition-colors hover:border-[#7084ff] hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#7084ff]" />
              1 · Visão Geral
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('audit')}
              className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/40 bg-[#3dd6f5]/15 px-3.5 py-2 text-xs font-semibold text-[#3dd6f5] transition-colors hover:bg-[#3dd6f5]/25"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              8 · Auditoria
            </button>
          </div>
        </div>
      </EditorialCard>
    </div>
  );
}
