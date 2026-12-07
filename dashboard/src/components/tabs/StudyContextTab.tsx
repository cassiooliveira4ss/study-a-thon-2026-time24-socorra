import {
  Activity,
  Ambulance,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Compass,
  Database,
  FileCheck2,
  Flag,
  FlaskConical,
  GitMerge,
  HeartPulse,
  Layers,
  Map,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { DashboardData, DashboardTabId } from '../../types/dashboard';
import { cn, formatBrlMillions, formatInteger, formatPercent } from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StudyScrollHero } from '../ui/StudyScrollHero';
import { TermTooltip } from '../ui/TermTooltip';

interface StudyContextTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
  onNavigateTab: (tab: DashboardTabId) => void;
}

interface PicotItem {
  letter: 'P' | 'I' | 'C' | 'O' | 'T';
  title: string;
  accentClass: string;
  badgeClass: string;
  headline: string;
  bullets: string[];
  technical: string;
}

interface CohortFunnelStep {
  step: string;
  title: string;
  metric: string;
  sublabel: string;
  detailSimple: string;
  detailTech: string;
  accentColor: string;
}

interface JourneyGuideItem {
  tab: DashboardTabId;
  actNumber: string;
  title: string;
  question: string;
  keyMetric: string;
  icon: typeof Activity;
  borderHover: string;
  badgeBg: string;
}

export function StudyContextTab({
  data,
  presentationMode,
  onToggleMode,
  onNavigateTab,
}: StudyContextTabProps) {
  const { kpis_hero: kpis, metadata } = data;
  const suppression = metadata.suppression_threshold || 10;

  const picotItems: PicotItem[] = [
    {
      letter: 'P',
      title: 'População',
      accentClass: 'border-[#7084ff]/30 bg-[#405bff]/[0.07]',
      badgeClass: 'bg-[#405bff] text-white shadow-[0_0_16px_rgba(64,91,255,0.45)]',
      headline: `${formatInteger(kpis.n_total_iam)} adultos com 1º IAM no SUS`,
      bullets: [
        `Prematuro (<55a): ${formatInteger(kpis.n_premature_lt55)} (${formatPercent(kpis.pct_premature_lt55, 1)})`,
        'Clássico (≥55a): 28.577 (76,8%)',
        `Pós-stent: ${formatInteger(kpis.n_post_stent_90d)} (90d) · 13.584 (1 ano)`,
      ],
      technical:
        "1ª AIH distinta por patient_id com cidpri LIKE 'I21%' em sih_sp, idade válida 18 ≤ nu_idade ≤ 115 (01/01/2022–31/08/2025; N = 37.198). Estratos: 18–44 (2.173; 5,84%), 45–54 (6.448), 55–64 (12.159), ≥65 (16.418). Subcoortes causais: Pós-Stent 90d (n = 17.429), Landmark 1 ano (n = 13.584 Pós-Stent / 26.718 Todos IAM), Crônica Pré-2022 (n = 3.461 / 7.565), Stress-Test Pré-Qualificado (n = 1.391 / 3.024) e Cox Dia 8+ (N = 35.710; 18.362 Pós-Stent).",
    },
    {
      letter: 'I',
      title: 'Intervenção / Exposição',
      accentClass: 'border-[#3dd6f5]/30 bg-[#3dd6f5]/[0.06]',
      badgeClass: 'bg-[#3dd6f5] text-[#0e0e0e] shadow-[0_0_16px_rgba(61,214,245,0.4)]',
      headline: 'Prevenção especializada em 0–90 dias',
      bullets: [
        'Atorvastatina 40/80 mg + Clopidogrel 75 mg (CEAF)',
        'Consulta ou teleconsulta com Cardiologista',
        'Disparidades: idade, sexo, raça/cor, região e IMC',
      ],
      technical:
        "Eixo 1: IMC limpo (peso_altura) e via pré-hospitalar (UPA 0301060096, Troponina 0202031209, ECG 0211020036, transferência 0–7d). Eixo 2 (SIA 0–90d pós-alta): (i) Atorvastatina 40/80 mg (0604360037 / 0604360045, sia_am/CEAF); (ii) Clopidogrel 75 mg (0604330022, sia_am/CEAF); (iii) Consulta/Teleconsulta estrita com Médico Cardiologista (0301010072 / 0301010307 + nm_cboprof = 'Médico cardiologista', sia_bi/sia_ad). Contagem 0–3 pilares e Dupla CEAF.",
    },
    {
      letter: 'C',
      title: 'Comparador',
      accentClass: 'border-white/15 bg-white/[0.03]',
      badgeClass: 'bg-[#2c2c2c] text-white ring-1 ring-white/25',
      headline: 'Nenhum pilar em 90 dias (0 pilares)',
      bullets: [
        'Pacientes equilibrados para perfis clínicos iguais',
        'Comparador ativo: 2 vs. 1 medicamento CEAF',
        'Referência: ≥55a, masculino, branca e Sudeste',
      ],
      technical:
        'Eixo 1: ≥55 / ≥65a, masculino, branca, Sudeste. Eixo 2: 0 pilares em 0–90d balanceados via IPTW Overlap Weighting (ATO; max |SMD| = 0,0069 em 30 covariáveis basais) + Comparador Ativo 2 drogas CEAF vs. 1 droga CEAF na mesma porta administrativa SIA-AM (n = 3.907 Pós-Stent; n = 6.278 Todos IAM) + comparação direta Só ICP vs. ICP+Clopidogrel vs. Só Clopidogrel.',
    },
    {
      letter: 'O',
      title: 'Desfechos',
      accentClass: 'border-[#fbbf24]/30 bg-[#fbbf24]/[0.05]',
      badgeClass: 'bg-[#fbbf24] text-[#0e0e0e]',
      headline: 'Reinternação CV ou óbito em 1 ano',
      bullets: [
        'Reinfarto, isquemia, IC, AVC ou óbito hospitalar',
        'Secundários: acesso a stent e custos SUS em 12m',
        'Controle negativo: internação por trauma',
      ],
      technical:
        'Primário Landmark 91–365d: reinternação CV composta (CID-10 principal I20–I25, I50* ∈ I30–I52, ou I60–I69) ou óbito intra-hospitalar SIH, excluídas transferências ≤7d. Secundários: reinfarto (I21*), IC incidente (I50*), óbito SIH, acesso a stent/DES, retenção/sobrevida >365d, custo direto deduplicado (val_tot_internacao), AUROC/Lift do escore na alta e controle negativo de trauma (S00–T98).',
    },
    {
      letter: 'T',
      title: 'Tempo',
      accentClass: 'border-[#fb7185]/30 bg-[#fb7185]/[0.05]',
      badgeClass: 'bg-[#fb7185] text-[#0e0e0e]',
      headline: '2022–ago/2025 · 1 ano de seguimento',
      bullets: [
        'Janela de prevenção pós-alta: dias 0–90',
        'Avaliação de desfechos: dias 91–365 (Landmark)',
        'Corte auditado em 31/08/2025 (sem atraso)',
      ],
      technical:
        'Janela índice: 01/01/2022–31/08/2025 (censura administrativa comprovada; sensibilidade 31/12/2025: N = 38.892). Elegibilidade 90d: altas ≤ 02/06/2025. Landmark 91–365d: altas ≤ 31/08/2024 (relógio inicia no Dia 91 para eliminar tempo imortal). Cox tempo-dependente: Dia 8 pós-alta até 31/08/2025 (53.207 intervalos counting-process, ativação conservadora no fim do mês SIA).',
    },
  ];

  const funnelSteps: CohortFunnelStep[] = [
    {
      step: '01',
      title: 'Base Longitudinal Nexus Cardiometabólico v2026.11',
      metric: '519.015 pacientes · 49,9M eventos',
      sublabel: '9,2M medidas antropométricas · Linkage SIH + SIA (2022–2025)',
      detailSimple:
        'Base nacional de alta complexidade do SUS construída com pareamento determinístico validado (Oliveira et al., 2026).',
      detailTech:
        'Linkage determinístico SIH/SUS + SIA/SUS (Precision Data; Oliveira et al., Pharmacoepidemiol Drug Saf 2026); 49.942.292 eventos clínicos e 9.227.471 registros em peso_altura.',
      accentColor: 'border-[#7084ff]/40 bg-[#405bff]/10 text-[#9aa8ff]',
    },
    {
      step: '02',
      title: 'Coorte Índice 1º IAM (CID-10 I21, Adultos ≥18a)',
      metric: `N = ${formatInteger(kpis.n_total_iam)}`,
      sublabel: `${formatInteger(kpis.n_premature_lt55)} prematuros <55a (${formatPercent(kpis.pct_premature_lt55, 1)}) · ${formatInteger(kpis.n_young_18_44)} de 18–44a (${formatPercent(kpis.pct_young_18_44, 1)}) vs. 28.577 clássicos ≥55a (76,8%)`,
      detailSimple:
        'Primeira internação hospitalar por infarto agudo em adultos após deduplicar múltiplas linhas de faturamento e cortar atrasos do fim de 2025.',
      detailTech:
        'Deduplicação SIH por atendimento_id (53.987 AIHs / 1.466.992 linhas = 27,2×, 0 divergências financeiras); censura administrativa em 31/08/2025 (-39,3% lag Q4/2025).',
      accentColor: 'border-[#3dd6f5]/40 bg-[#3dd6f5]/10 text-[#3dd6f5]',
    },
    {
      step: '03',
      title: 'Episódio Agudo Consolidado (0–7 dias)',
      metric: '18.777 com Stent (50,5%)',
      sublabel: '+3.705 stents recuperados em 12.912 AIHs de transferência ≤7d',
      detailSimple:
        'Unificamos transferências entre hospitais na primeira semana para não confundir transferência para cateterismo com reinternação.',
      detailTech:
        'Consolidação de AIHs com dt_atend ≤ dt_saida_idx + 7d (12.912 AIHs, R$ 93,81M, 51,3% stent); eleva stent de 40,5% para 50,5% (DES 0702040614: n = 17.241 / 46,4%).',
      accentColor: 'border-[#7084ff]/40 bg-[#405bff]/10 text-[#b4c0ff]',
    },
    {
      step: '04',
      title: 'Sobreviventes Elegíveis à Janela Crítica (0–90 dias)',
      metric: `n = ${formatInteger(kpis.n_post_stent_90d)} Pós-Stent`,
      sublabel: '33.774 sobreviventes em Todos IAM · 59,9% sem nenhum pilar pós-stent',
      detailSimple:
        'Pacientes que receberam alta vivos a tempo de completar pelo menos 90 dias de observação para retirada de remédios e consulta cardiológica.',
      detailTech:
        'Altas ≤ 02/06/2025 com sobrevida intra-episódio: n = 17.429 Pós-Stent Classe IA (10.437 com 0 pilares; 2.592 com dupla CEAF; 228 com 3 pilares) e n = 33.774 Todos IAM.',
      accentColor: 'border-[#fbbf24]/40 bg-[#fbbf24]/10 text-[#fbbf24]',
    },
    {
      step: '05',
      title: 'Landmark 1 Ano (91–365 dias) & Cox Dia 8+',
      metric: 'n = 13.584 Pós-Stent',
      sublabel: '26.718 em Todos IAM · 35.710 sobreviventes no Cox tempo-dependente Dia 8+',
      detailSimple:
        'Acompanhamento de 12 meses a partir do dia 91 para medir reinternações cardiovasculares, óbitos hospitalares e custos sem viés de tempo imortal.',
      detailTech:
        'Landmark 91–365d (altas ≤ 31/08/2024): n = 13.584 Pós-Stent e n = 26.718 Todos IAM. Cox tempo-dependente Dia 8+: 35.710 pacientes / 53.207 intervalos (18.362 Pós-Stent).',
      accentColor: 'border-[#3dd6f5]/40 bg-[#3dd6f5]/10 text-[#3dd6f5]',
    },
  ];

  const journeyCards: JourneyGuideItem[] = [
    {
      tab: 'overview',
      actNumber: '2 · IAM Prematuro',
      title: 'Retrato da Afecção & Iniquidades',
      question: 'Quem infarta cedo (<55a) e onde está a tripla iniquidade no acesso ao stent?',
      keyMetric: `${formatPercent(kpis.pct_premature_lt55, 1)} <55a · 2,6× obesidade grave`,
      icon: Activity,
      borderHover: 'hover:border-[#7084ff]/60',
      badgeBg: 'bg-[#405bff]/20 text-[#9aa8ff]',
    },
    {
      tab: 'geography',
      actNumber: '3 · Mapa Brasil',
      title: 'Desigualdade nos 27 Estados',
      question: 'Como o acesso ao stent e o abismo pós-stent variam nas 5 regiões e UFs?',
      keyMetric: '>96% 0-pilar no Norte vs 54,5% Sudeste',
      icon: Map,
      borderHover: 'hover:border-[#3dd6f5]/60',
      badgeBg: 'bg-[#3dd6f5]/15 text-[#3dd6f5]',
    },
    {
      tab: 'urgency',
      actNumber: '4 · Custos SUS',
      title: 'Urgência, ICP vs. Clopidogrel & Custos',
      question: 'Quanto o SUS gasta e como transferência/UPA definem ICP vs. Clopidogrel?',
      keyMetric: 'R$ 382,1M · -52% custo pós-alta c/ dupla',
      icon: Ambulance,
      borderHover: 'hover:border-[#fbbf24]/60',
      badgeBg: 'bg-[#fbbf24]/15 text-[#fbbf24]',
    },
    {
      tab: 'evidence',
      actNumber: '5 · Desfechos 1 Ano',
      title: 'Associação Ajustada em 12 Meses',
      question: 'Qual a associação entre a dupla terapia CEAF e reinternações ou óbito em 1 ano?',
      keyMetric: 'aHR 0,50 · NNT 12 · Trauma nulo (p=0,90)',
      icon: TrendingUp,
      borderHover: 'hover:border-[#3dd6f5]/60',
      badgeBg: 'bg-[#3dd6f5]/15 text-[#3dd6f5]',
    },
    {
      tab: 'simulator',
      actNumber: '6 · Risco na Alta',
      title: 'Calculadora Exploratória de Risco',
      question: 'Como estratificar o risco na alta com dados administrativos (uso exploratório)?',
      keyMetric: '22 dados da alta · 1,69× mais risco no Top 10%',
      icon: Calculator,
      borderHover: 'hover:border-[#fb7185]/60',
      badgeBg: 'bg-[#fb7185]/15 text-[#fb7185]',
    },
    {
      tab: 'conclusions',
      actNumber: '7 · Conclusões',
      title: 'Conclusões & Principais Achados',
      question: 'Quais são os destaques finais e as implicações práticas para o SUS?',
      keyMetric: '6 achados-chave · 4 ações práticas no SUS',
      icon: Flag,
      borderHover: 'hover:border-[#3dd6f5]/60',
      badgeBg: 'bg-[#3dd6f5]/15 text-[#3dd6f5]',
    },
  ];

  const cidGroups = [
    { code: 'I20–I25', role: 'Doença Focal (I21) & Desfecho Isquêmico + Comorbidade DIC' },
    { code: 'I30–I52', role: 'Desfecho IC Incidente (I50*) & Cardiopatias Prévias' },
    { code: 'I60–I69', role: 'Desfecho AVC & Doença Cerebrovascular Prévia' },
    { code: 'E10–E14', role: 'Comorbidade Pré-IAM: Diabetes Mellitus' },
    { code: 'E65–E68', role: 'Comorbidade & Fenótipo: Obesidade / Obesidade Grave' },
    { code: 'I10–I15', role: 'Comorbidade Pré-IAM: Hipertensão Arterial' },
    { code: 'I70–I79', role: 'Comorbidade Pré-IAM: Doença Arterial Periférica' },
  ];

  return (
    <div className="space-y-6">
      <StudyScrollHero
        data={data}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
        onNavigateTab={onNavigateTab}
      />

      {/* Seção 1: Contexto, Objetivos & Proposta do Estudo */}
      <div id="secao-contexto" className="scroll-mt-24">
      <EditorialCard
        accent="cobalt"
        kicker="Seção 1 · Contexto, Objetivos e Proposta Study-a-thon Dasa 2026"
        title="Por Que Este Estudo Importa: Lacuna Assistencial no SUS e Objetivos"
        subtitle="Do salvamento agudo na rede de urgência ao abismo na prevenção secundária especializada após a alta hospitalar."
      >
        <div className="space-y-6">
          {/* O Problema Clínico & de Saúde Pública */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex h-full flex-col justify-between rounded-[22px] border border-white/10 bg-[#0e0e0e]/75 p-5 lg:col-span-7">
              <div>
              <div className="mb-2.5 flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-[#7084ff]" />
                <h3 className="text-sm font-semibold text-white">
                  O Problema: Infarto mais jovem e desconexão entre hospital e farmácia de alto custo
                </h3>
              </div>
              <p className="text-[13px] leading-relaxed text-[#e2e4e9]">
                O Infarto Agudo do Miocárdio (<span className="font-mono text-white">CID-10 I21</span>)
                lidera as internações de alto custo no SUS (
                <span className="font-mono font-semibold text-[#3dd6f5]">
                  {formatBrlMillions(kpis.index_cost_brl_m, 1)}
                </span>{' '}
                só na internação índice). Ao mesmo tempo, quase 1 em cada 4 infartos (
                <span className="font-mono font-semibold text-white">
                  {formatPercent(kpis.pct_premature_lt55, 1)}
                </span>
                ; {formatInteger(kpis.n_premature_lt55)} adultos) já ocorre antes dos 55 anos,
                associado à obesidade grave e ausência de rastreio prévio. Embora a rede de
                urgência (<span className="text-white">UPA</span> e transferências{' '}
                <span className="font-mono text-white">0–7d</span>) consiga salvar e implantar
                stent em metade dos pacientes, a transição da alta para a prevenção secundária
                especializada no{' '}
                <span className="font-semibold text-white">
                  <TermTooltip term="CEAF" /> (Atorvastatina 40/80 mg, Clopidogrel 75 mg e Cardiologista em 90 dias)
                </span>{' '}
                falha drasticamente: <span className="font-mono font-semibold text-[#fb7185]">{formatPercent(kpis.post_stent_zero_pillar_pct, 1)}</span>{' '}
                dos sobreviventes pós-stent ficam sem nenhum desses três pilares nos primeiros 90 dias.
              </p>
              </div>

              {/* Linha do Cuidado no SUS (3 etapas visuais) */}
              <div className="mt-5">
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#c4c7ce]">
                  Linha do Cuidado Analisada no SUS (Projeto SOCORRA!)
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="relative flex h-full flex-col rounded-2xl border border-[#7084ff]/35 bg-[#405bff]/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#9aa8ff]">
                        Etapa 1 · SIH Agudo
                      </span>
                      <ArrowRight className="hidden h-3.5 w-3.5 text-[#7084ff] sm:block" />
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">
                      Rede de Urgência &amp; Internação Índice
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#e2e4e9]">
                      UPA, troponina/ECG, transferência 0–7d unificada e implante de stent (DES/BMS).
                    </p>
                  </div>

                  <div className="relative flex h-full flex-col rounded-2xl border border-[#fbbf24]/35 bg-[#fbbf24]/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#fbbf24]">
                        Etapa 2 · SIA 0–90d
                      </span>
                      <ArrowRight className="hidden h-3.5 w-3.5 text-[#fbbf24] sm:block" />
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white">
                      Janela Crítica Pós-Alta (CEAF/SIA)
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#e2e4e9]">
                      Atorvastatina 40/80 mg, Clopidogrel 75 mg e consulta/teleconsulta cardiológica.
                    </p>
                  </div>

                  <div className="flex h-full flex-col rounded-2xl border border-[#3dd6f5]/35 bg-[#3dd6f5]/10 p-3.5">
                    <span className="font-mono text-[11px] font-bold uppercase text-[#3dd6f5]">
                      Etapa 3 · 91–365d
                    </span>
                    <p className="mt-1 text-xs font-semibold text-white">
                      Desfechos &amp; Custos em 1 Ano
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[#e2e4e9]">
                      Reinternação CV, reinfarto, insuficiência cardíaca, óbito SIH e gasto total 12m.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Aderência aos 14 grupos CID-10 + Complementaridade da Equipe */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Aderência CID-10 */}
              <div className="rounded-[22px] border border-white/10 bg-[#0e0e0e]/75 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#3dd6f5]" />
                    <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                      Aderência aos 14 Grupos Obrigatórios de CID-10
                    </h3>
                  </div>
                  <span className="rounded-full border border-[#3dd6f5]/35 bg-[#3dd6f5]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#3dd6f5]">
                    100% no escopo
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {cidGroups.map((g) => (
                    <div
                      key={g.code}
                      className="rounded-xl border border-white/[0.07] bg-[#191919]/80 px-2.5 py-2"
                    >
                      <span className="font-mono text-xs font-bold text-[#3dd6f5]">
                        {g.code}
                      </span>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#e2e4e9]">{g.role}</p>
                    </div>
                  ))}
                  {!presentationMode && (
                    <div className="rounded-xl border border-[#fb7185]/30 bg-[#fb7185]/10 px-2.5 py-2">
                      <span className="font-mono text-xs font-bold text-[#fb7185]">
                        S00–T98
                      </span>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-[#e2e4e9]">
                        Uso exclusivo como Controle Negativo de Trauma (teste de especificidade da associação).
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Complementaridade da Equipe */}
              <div className="rounded-[22px] border border-[#7084ff]/30 bg-[linear-gradient(135deg,rgba(64,91,255,0.12)_0%,rgba(14,14,14,0.88)_100%)] p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#7084ff]" />
                  <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                    Complementaridade da Equipe · Time 24 (24 socorra!)
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/80 p-3">
                    <p className="text-xs font-semibold text-white">Cássio O. Cardoso</p>
                    <p className="font-mono text-[11px] text-[#8ea0ff]">
                      FMUSP · 5º ano (Internato)
                    </p>
                    <p className="mt-1.5 text-xs leading-snug text-[#e2e4e9]">
                      Vivência em centro quaternário SUS (HC-FMUSP/InCor), hipótese cardiometabólica,
                      critérios Classe IA (SBC/ESC/ACC) e linha de cuidado clínica.
                    </p>
                  </div>
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/80 p-3">
                    <p className="text-xs font-semibold text-white">Evandro R. M. N. Souza</p>
                    <p className="font-mono text-[11px] text-[#3dd6f5]">
                      FAMEMA · 3º ano
                    </p>
                    <p className="mt-1.5 text-xs leading-snug text-[#e2e4e9]">
                      Realidade da rede regional/interior do SUS, epidemiologia observacional RWE/DATASUS,
                      modelagem exploratória e arquitetura do painel.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Objetivos do Estudo (Geral + 3 Específicos) */}
          <div className="rounded-[22px] border border-[#3dd6f5]/25 bg-[#0e0e0e]/75 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#3dd6f5]" />
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-white">
                  Objetivos do Estudo
                </h3>
              </div>
              <span className="text-xs text-[#c4c7ce]">
                Objetivo geral e três objetivos específicos alinhados ao PICOT
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#7084ff]/35 bg-[#405bff]/10 p-3.5">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase text-[#9aa8ff]">
                    Objetivo Geral
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#e2e4e9]">
                    Avaliar a associação entre prevenção secundária especializada (0–90d) e desfechos em 1 ano após 1º IAM no SUS, além do perfil e equidade no IAM prematuro (&lt;55a).
                  </p>
                </div>
              </div>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#191919]/80 p-3.5">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase text-[#3dd6f5]">
                    Específico 1 · Perfil &amp; Equidade
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#e2e4e9]">
                    Comparar obesidade grave, comorbidades prévias e acesso a stent/DES entre jovens (&lt;55a) e clássicos (≥55a) por sexo, raça/cor e região.
                  </p>
                </div>
              </div>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#191919]/80 p-3.5">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase text-[#fbbf24]">
                    Específico 2 · Abismo &amp; Custos
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#e2e4e9]">
                    Mapear a cascata pós-stent nos 90 dias (0–3 pilares no <TermTooltip term="CEAF" />) nas 27 UFs e comparar custos hospitalares em 12 meses entre trajetórias.
                  </p>
                </div>
              </div>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#191919]/80 p-3.5">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase text-[#fb7185]">
                    Específico 3 · Associação &amp; Risco
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#e2e4e9]">
                    Estimar associações ajustadas em 1 ano com controle de vieses e desenvolver um escore exploratório de risco na alta hospitalar.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </EditorialCard>
      </div>

      {/* Seção 2: Pergunta de Pesquisa Estruturada (PICOT) */}
      <EditorialCard
        accent="teal"
        kicker="Seção 2 · Pergunta Científica Estruturada"
        title="Arquitetura P-I-C-O-T do Estudo"
        subtitle="Estrutura formal conectando o fenótipo prematuro na urgência à prevenção secundária em 90 dias e aos desfechos em 1 ano."
        action={
          <button
            type="button"
            onClick={onToggleMode}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[30px] px-3.5 py-1.5 text-xs font-semibold transition-all',
              presentationMode
                ? 'border border-[#7084ff] bg-transparent text-[#9aa8ff] hover:bg-[#405bff]/20 hover:text-white'
                : 'bg-[#405bff] text-white shadow-[0_0_16px_rgba(64,91,255,0.4)] hover:bg-[#546dff]'
            )}
            title="Atalho: tecla P"
          >
            <Layers className="h-3.5 w-3.5" />
            {presentationMode ? 'Ver detalhes técnicos · P' : 'Modo apresentação · P'}
          </button>
        }
      >
        <div className="space-y-5">
          {/* Caixa destacada da pergunta unificada */}
          <div className="rounded-[22px] border border-[#3dd6f5]/35 bg-[linear-gradient(135deg,rgba(61,214,245,0.12)_0%,rgba(14,14,14,0.92)_65%,rgba(64,91,255,0.12)_100%)] p-5">
            <div className="mb-1.5 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#3dd6f5]">
              <Compass className="h-3.5 w-3.5" />
              Pergunta de Pesquisa
            </div>
            {presentationMode ? (
              <p className="text-[16px] font-medium leading-[1.45] text-white sm:text-[18px]">
                Entre adultos internados no SUS pelo 1º infarto (
                <span className="font-mono text-[#3dd6f5]">
                  N = {formatInteger(kpis.n_total_iam)}
                </span>
                ),{' '}
                <strong className="font-semibold text-[#3dd6f5]">
                  qual o impacto de receber prevenção especializada nos primeiros 90 dias sobre
                  reinternação cardiovascular ou óbito em 1 ano
                </strong>{' '}
                e{' '}
                <strong className="font-semibold text-white">
                  como variam o perfil e o acesso a stent no infarto prematuro (&lt;55 anos)
                </strong>
                ?
              </p>
            ) : (
              <p className="text-[13.5px] font-medium leading-relaxed text-white sm:text-[15px]">
                Entre adultos (≥18 anos) internados no SUS pelo primeiro Infarto Agudo do Miocárdio
                (<span className="font-mono text-[#3dd6f5]">CID-10 I21 ∈ I20–I25</span>) na coorte
                nacional Nexus Cardiometabólico (jan/2022–ago/2025;{' '}
                <span className="font-mono text-white">N = {formatInteger(kpis.n_total_iam)}</span>),
                como diferem o fenótipo cardiometabólico (obesidade grave e ausência de histórico
                prévio) e o acesso agudo a stent coronário/DES entre o IAM prematuro (&lt;55 e
                18–44 anos) e o IAM clássico (≥55 anos) segundo sexo, raça/cor e região, e qual o
                impacto do acesso nos primeiros 90 dias pós-alta aos pilares especializados Classe IA
                mensuráveis no SUS (atorvastatina 40/80 mg, clopidogrel 75 mg e consulta
                cardiológica) — comparado ao abismo de 0 pilares e ao comparador ativo (2 vs. 1 droga
                CEAF) — sobre reinternação cardiovascular (
                <span className="font-mono text-[#9aa8ff]">I20–I25, I50, I60–I69</span>) ou óbito
                intra-hospitalar entre os dias 91 e 365?
              </p>
            )}
          </div>

          {/* 5 Cards P · I · C · O · T */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
            {picotItems.map((item) => (
              <div
                key={item.letter}
                className={cn(
                  'flex flex-col justify-between rounded-[22px] border p-4 transition-colors',
                  item.accentClass
                )}
              >
                <div>
                  <div className="mb-2.5 flex items-center gap-2.5">
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm font-bold',
                        item.badgeClass
                      )}
                    >
                      {item.letter}
                    </span>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  </div>

                  <p className="mb-2.5 text-[13px] font-semibold leading-snug text-white">
                    {item.headline}
                  </p>

                  {presentationMode ? (
                    <ul className="space-y-1.5 text-[11.5px] leading-snug text-[#d1d3d4]">
                      {item.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3dd6f5]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11.5px] leading-relaxed text-[#d1d3d4]">
                      {item.technical}
                    </p>
                  )}
                </div>

                {!presentationMode && (
                  <p className="mt-3 border-t border-white/10 pt-2 font-mono text-[10px] text-[#a7a9ac]">
                    Especificação auditada · SAP Wave 2
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </EditorialCard>

      {/* Seção 3: Material e Métodos & Fluxo da Coorte */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Esquerda: Fluxo Visual da Coorte */}
        <EditorialCard
          accent="navy"
          className="xl:col-span-6"
          kicker="Fluxo da Coorte · STROBE / RECORD-PE"
          title="Do Repositório Nacional ao Landmark de 1 Ano"
          subtitle="Rastreamento transparente de cada critério de elegibilidade, consolidação de transferências e horizonte de análise."
        >
          <div className="space-y-2.5">
            {funnelSteps.map((st, idx) => (
              <div key={st.step}>
                <div className="rounded-[20px] border border-white/10 bg-[#0e0e0e]/75 p-4 transition-colors hover:border-[#7084ff]/40">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-bold',
                          st.accentColor
                        )}
                      >
                        {st.step}
                      </span>
                      <h3 className="text-[13.5px] font-semibold text-white">{st.title}</h3>
                    </div>
                    <span className="rounded-[30px] border border-white/10 bg-[#191919] px-3 py-0.5 font-mono text-xs font-bold text-[#3dd6f5]">
                      {st.metric}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#9aa8ff]">{st.sublabel}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#d1d3d4]">
                    {presentationMode ? st.detailSimple : st.detailTech}
                  </p>
                </div>

                {idx < funnelSteps.length - 1 && (
                  <div className="flex justify-center py-0.5">
                    <ArrowDown className="h-4 w-4 text-[#7084ff]/70" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </EditorialCard>

        {/* Direita: Material, Definições & Rigor Estatístico */}
        <EditorialCard
          accent="amber"
          className="xl:col-span-6"
          kicker="Material, Definições & Plano Analítico"
          title="Como Construímos os Dados e Mitigamos Vieses"
          subtitle={
            presentationMode
              ? 'Engenharia de dados, os 3 pilares clínicos pós-alta e os testes que garantem comparações justas.'
              : 'Stack reprodutível, códigos SIGTAP/CID-10 exatos, IPTW Overlap ATO e controle observacional de vieses.'
          }
        >
          <div className="space-y-4">
            {/* 1. Fonte & Engenharia de Dados */}
            <div className="rounded-[20px] border border-white/10 bg-[#0e0e0e]/75 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Database className="h-4 w-4 text-[#fbbf24]" />
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                  Fonte, Limpeza &amp; Governança de Dados
                </h3>
              </div>
              {presentationMode ? (
                <ul className="space-y-1.5 text-xs leading-relaxed text-[#d1d3d4]">
                  <li>
                    • <strong className="text-white">Processamento reprodutível:</strong> Python
                    cruzando internações hospitalares (SIH) e procedimentos ambulatoriais/CEAF (SIA)
                    na base Nexus Cardiometabólico.
                  </li>
                  <li>
                    • <strong className="text-white">Zero duplicidade &amp; zero vazamento:</strong>{' '}
                    cada internação foi consolidada por atendimento único (27,2 linhas/AIH), com
                    comorbidades medidas estritamente antes do infarto e peso/altura limpos por
                    plausibilidade clínica.
                  </li>
                  <li>
                    • <strong className="text-white">Corte temporal &amp; LGPD:</strong> censura em{' '}
                    <span className="font-mono text-white">31/08/2025</span> para evitar sub-registro
                    tardio (-39,3% no Q4/2025) e supressão automática de células{' '}
                    <span className="font-mono text-[#fbbf24]">&lt;{suppression}</span> na fonte.
                  </li>
                </ul>
              ) : (
                <div className="space-y-1.5 text-xs leading-relaxed text-[#d1d3d4]">
                  <p>
                    <strong className="text-white">Stack:</strong>{' '}
                    <span className="font-mono text-[#3dd6f5]">
                      Python (DuckDB, Polars, Statsmodels, Lifelines, Scikit-learn)
                    </span>
                    .
                  </p>
                  <p>
                    <strong className="text-white">Auditoria SIH &amp; IMC:</strong> Deduplicação por{' '}
                    <code className="font-mono text-white">atendimento_id</code> (27,2 linhas/AIH;
                    zero divergência financeira). Limpeza determinística de IMC:{' '}
                    <span className="font-mono text-white">
                      25–300 kg · 120–230 cm · 12–75 kg/m²
                    </span>{' '}
                    (47,2% cobertura; <code className="font-mono text-white">bmi_pre_only</code> no
                    ML).
                  </p>
                  <p>
                    <strong className="text-white">Anti-vazamento &amp; Censura:</strong>{' '}
                    <code className="font-mono text-white">cidsec == '0000'</code> em 100% das AIHs
                    2022–2025 → comorbidades construídas estritamente pré-IAM (
                    <code className="font-mono text-white">dt_atend &lt; dt_adm_idx</code>). Censura
                    em <span className="font-mono text-white">31/08/2025</span> (-39,3% lag Q4/2025)
                    e supressão LGPD de células{' '}
                    <span className="font-mono text-[#fbbf24]">&lt;{suppression}</span> na fonte.
                  </p>
                </div>
              )}
            </div>

            {/* 2. 3 Pilares Especializados */}
            <div className="rounded-[20px] border border-white/10 bg-[#0e0e0e]/75 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-[#3dd6f5]" />
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                  3 Pilares Especializados Pós-Alta (0–90 dias · Classe IA)
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.08] bg-[#191919] p-2.5">
                  <p className="text-[11.5px] font-semibold text-white">
                    1. Atorvastatina 40/80 mg
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#a7a9ac]">
                    Estatina de alta intensidade via CEAF (SIA-AM).
                  </p>
                  {!presentationMode && (
                    <p className="mt-1 font-mono text-[10px] text-[#3dd6f5]">
                      0604360037 · 0604360045
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#191919] p-2.5">
                  <p className="text-[11.5px] font-semibold text-white">2. Clopidogrel 75 mg</p>
                  <p className="mt-0.5 text-[10.5px] text-[#a7a9ac]">
                    Antiagregante P2Y12 obrigatório pós-stent via CEAF.
                  </p>
                  {!presentationMode && (
                    <p className="mt-1 font-mono text-[10px] text-[#3dd6f5]">0604330022</p>
                  )}
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#191919] p-2.5">
                  <p className="text-[11.5px] font-semibold text-white">3. Cardiologista</p>
                  <p className="mt-0.5 text-[10.5px] text-[#a7a9ac]">
                    Consulta ou teleconsulta especializada no SIA.
                  </p>
                  {!presentationMode && (
                    <p className="mt-1 font-mono text-[10px] text-[#3dd6f5]">
                      0301010072 · 0301010307
                    </p>
                  )}
                </div>
              </div>

              {!presentationMode && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[10px] text-[#d1d3d4]">
                  <span className="rounded-full border border-white/10 bg-[#191919] px-2.5 py-0.5">
                    DES: 0702040614
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#191919] px-2.5 py-0.5">
                    BMS: 0702040533
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#191919] px-2.5 py-0.5">
                    UPA: 0301060096
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#191919] px-2.5 py-0.5">
                    Troponina: 0202031209
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#191919] px-2.5 py-0.5">
                    ECG: 0211020036
                  </span>
                </div>
              )}
            </div>

            {/* 3. Estratégia Analítica & Controle de Vieses */}
            <div className="rounded-[20px] border border-[#7084ff]/30 bg-[#405bff]/[0.07] p-4">
              <div className="mb-2 flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-[#7084ff]" />
                <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-white">
                  Estratégia Analítica &amp; Controle de Vieses
                </h3>
              </div>
              {presentationMode ? (
                <ul className="space-y-2 text-[13px] leading-relaxed text-[#e2e4e9]">
                  <li>
                    • <strong className="text-white">Comparação equilibrada (<TermTooltip term="IPTW" /> / <TermTooltip term="ATO" />):</strong> ajustamos
                    idade, sexo, região e comorbidades para comparar pacientes equivalentes com vs.
                    sem medicamentos após a alta.
                  </li>
                  <li>
                    • <strong className="text-white">Eliminação do "tempo imortal" (<TermTooltip term="Landmark" />):</strong> o
                    acompanhamento de 1 ano só começa após o 90º dia (e também testamos dia a dia
                    desde o Dia 8).
                  </li>
                  <li>
                    • <strong className="text-white">Teste de consistência (Controle Negativo):</strong>{' '}
                    testamos se os remédios do coração reduziriam internações por trauma/fratura —
                    a associação foi nula (<span className="font-mono text-[#3dd6f5]">p = 0,902</span>),
                    sugerindo que a associação cardiovascular não decorre apenas de viés de adesão saudável.
                  </li>
                  <li>
                    • <strong className="text-white">Predição exploratória sem viés futuro (<TermTooltip term="LORO" />):</strong> o escore
                    de risco da alta foi treinado em 2022–2023 e validado em pacientes futuros de
                    2024 e nas 5 macrorregiões.
                  </li>
                </ul>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/75 p-3 text-xs leading-snug text-[#e2e4e9]">
                    <span className="font-mono font-semibold text-[#3dd6f5]">
                      <TermTooltip term="IPTW" /> Overlap (<TermTooltip term="ATO" />)
                    </span>
                    <p className="mt-1">
                      Superou violação regional de positividade: max |<TermTooltip term="SMD" />| caiu de 0,4058 para{' '}
                      <strong className="text-white">0,0069</strong> em 30 covariáveis basais.
                    </p>
                  </div>
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/75 p-3 text-xs leading-snug text-[#e2e4e9]">
                    <span className="font-mono font-semibold text-[#9aa8ff]">
                      <TermTooltip term="Landmark" /> 91–365d &amp; Cox Dia 8+
                    </span>
                    <p className="mt-1">
                      Eliminam viés de tempo imortal; Cox counting-process com ativação no fim do
                      mês SIA (<TermTooltip term="aHR" /> = 0,429).
                    </p>
                  </div>
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/75 p-3 text-xs leading-snug text-[#e2e4e9]">
                    <span className="font-mono font-semibold text-[#fbbf24]">
                      Anti-Colisor &amp; Controle Negativo
                    </span>
                    <p className="mt-1">
                      Subcoorte Crônica Pré-2022 + Comparador Ativo (2 vs 1 <TermTooltip term="CEAF" />) + <TermTooltip term="E-value" /> (2,61) +
                      Trauma S00–T98 (<TermTooltip term="aOR" /> 1,039; p = 0,902).
                    </p>
                  </div>
                  <div className="flex h-full flex-col rounded-xl border border-white/10 bg-[#0e0e0e]/75 p-3 text-xs leading-snug text-[#e2e4e9]">
                    <span className="font-mono font-semibold text-[#fb7185]">
                      HC1 &amp; Logística L2 Temporal/<TermTooltip term="LORO" />
                    </span>
                    <p className="mt-1">
                      Determinantes pré-hospitalares (HC1) + escore exploratório pré-alta 22 variáveis com
                      validação futura 2024 e geográfica.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </EditorialCard>
      </div>

      {/* Seção 4: Guia Interativo da Jornada dos Resultados */}
      <EditorialCard
        accent="cobalt"
        kicker="Seção 4 · Navegação Guiada pelos Resultados"
        title="Continue a Jornada Analítica pelo Painel"
        subtitle="Cada aba responde a uma parte da pergunta PICOT. Clique em qualquer etapa para explorar os gráficos e conclusões."
        action={
          <button
            type="button"
            onClick={() => onNavigateTab('audit')}
            className="inline-flex items-center gap-1.5 rounded-[30px] border border-white/15 bg-[#0e0e0e]/80 px-3.5 py-1.5 text-xs font-medium text-[#e2e4e9] transition-colors hover:border-[#7084ff]/50 hover:text-white"
          >
            <FileCheck2 className="h-3.5 w-3.5 text-[#7084ff]" />
            8 · Auditoria &amp; Governança
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {journeyCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigateTab(card.tab)}
                className={cn(
                  'group flex h-full flex-col justify-between rounded-[22px] border border-white/10 bg-[#0e0e0e]/75 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#14141a]',
                  card.borderHover
                )}
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-[30px] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]',
                        card.badgeBg
                      )}
                    >
                      <Icon className="h-3 w-3" />
                      {card.actNumber}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#6d6e71] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-white">{card.title}</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#a7a9ac]">
                    {card.question}
                  </p>
                </div>

                <div className="mt-3 border-t border-white/[0.08] pt-2.5 font-mono text-[10.5px] font-semibold text-[#3dd6f5]">
                  {card.keyMetric}
                </div>
              </button>
            );
          })}
        </div>

        {/* Subtle reference bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#0e0e0e]/60 px-4 py-2.5 text-[11px] text-[#a7a9ac]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[#7084ff]" />
            <span>
              Protocolo aderente às diretrizes{' '}
              <strong className="text-white">SBC · ESC 2023 · ACC/AHA 2025</strong> e metodologia{' '}
              <strong className="text-white">Nexus (Oliveira et al., PDS 2026)</strong>.
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10.5px]">
            <span className="inline-flex items-center gap-1 text-[#3dd6f5]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Censura {metadata.administrative_censoring || '2025-08-31'}
            </span>
            <span className="inline-flex items-center gap-1 text-[#9aa8ff]">
              <GitMerge className="h-3.5 w-3.5" />
              Células &lt;{suppression} suprimidas
            </span>
            <span className="hidden items-center gap-1 text-[#d1d3d4] sm:inline-flex">
              <ClipboardList className="h-3.5 w-3.5" />
              Teclas 1–7 · P
            </span>
            <span className="hidden items-center gap-1 text-[#d1d3d4] md:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" />
              Ato 1 de 6
            </span>
          </div>
        </div>
      </EditorialCard>
    </div>
  );
}
