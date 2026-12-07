export interface AuthorInfo {
  name: string;
  institution: string;
  role: string;
}

export interface DashboardMetadata {
  project_title: string;
  subtitle: string;
  team_name: string;
  authors: AuthorInfo[];
  cohort_window: string;
  administrative_censoring: string;
  landmark_days: number;
  suppression_threshold: number;
  citations: string[];
  generated_at: string;
}

export interface KpisHero {
  n_total_iam: number;
  n_premature_lt55: number;
  pct_premature_lt55: number;
  n_young_18_44: number;
  pct_young_18_44: number;
  index_cost_brl_m: number;
  n_post_stent_90d: number;
  post_stent_zero_pillar_pct: number;
  post_stent_three_pillar_pct: number;
  n_prequal_post_stent: number;
  prequal_dual_aor: number;
  prequal_dual_aor_ci: [number, number] | number[];
  prequal_dual_nnt: number;
  prequal_dual_evalue: number;
  iptw_post_stent_ahr: number;
  iptw_post_stent_ahr_ci: [number, number] | number[];
  landmark_readm_cost_total_m: number;
  landmark_zero_pillar_cost_share_pct: number;
  obesity_18_44_pct: number;
  obesity_65plus_pct: number;
  severe_obesity_18_44_pct: number;
  severe_obesity_65plus_pct: number;
  young_female_stent_gap_pp: number;
  black_brown_stent_gap_pp: number;
}

export interface MonthlyCompletenessRow {
  ym: string;
  sih_iam_aihs: number;
  sia_am_rows: number;
  censored_zone: boolean;
}

export interface TransferSplitRow {
  window: string;
  label: string;
  n_aihs: number;
  stent_pct: number;
  cost_brl_m: number;
  is_acute_transfer: boolean;
}

export interface AuditKeyCheck {
  check: string;
  finding: string;
  mitigation: string;
}

export interface DataQualityAudit {
  monthly_completeness: MonthlyCompletenessRow[];
  transfer_split: TransferSplitRow[];
  key_checks: AuditKeyCheck[];
}

export interface AgeSexProfileRow {
  faixa: string;
  sexo: string;
  n: number | null;
  stent_pct: number | null;
  des_pct: number | null;
  angio_prim_pct: number | null;
  uti_pct: number | null;
  bmi_cov_pct: number | null;
  bmi_median: number | null;
  obesity_pct: number | null;
  severe_obesity_pct: number | null;
  no_prior_record_pct: number | null;
  cost_median_brl: number | null;
  cost_total_m: number | null;
  zero_pillar_post_stent_pct: number | null;
  cv_readm_91_365_pct: number | null;
  reinfarct_91_365_pct: number | null;
  hf_91_365_pct: number | null;
  death_91_365_pct: number | null;
  suppressed?: boolean;
}

export interface RaceEquityRow {
  raca_cor: string;
  n: number | null;
  pct_lt55: number | null;
  pct_18_44: number | null;
  stent_pct: number | null;
  zero_pillar_post_stent_pct: number | null;
  dual_ceaf_post_stent_pct: number | null;
  cv_readm_91_365_pct: number | null;
  suppressed: boolean;
}

export interface GeoRegionRow {
  regiao: string;
  n_iam: number;
  pct_lt55: number;
  stent_pct: number;
  n_post_stent_90d: number;
  atorva_90d_pct: number | null;
  clopi_90d_pct: number | null;
  cardio_90d_pct: number | null;
  zero_pillar_pct: number | null;
  dual_ceaf_pct: number | null;
  cv_readm_91_365_pct: number | null;
  hf_91_365_pct: number | null;
  death_91_365_pct: number | null;
  readm_cost_m: number | null;
}

export interface GeoUfRow {
  uf: string;
  uf_name: string;
  regiao: string;
  n_iam: number | null;
  pct_lt55: number | null;
  stent_pct: number | null;
  n_post_stent_90d: number | null;
  zero_pillar_pct: number | null;
  dual_ceaf_pct: number | null;
  atorva_90d_pct: number | null;
  clopi_90d_pct: number | null;
  cardio_90d_pct: number | null;
  cv_readm_91_365_pct: number | null;
  readm_cost_m: number | null;
  suppressed: boolean;
}

export interface CareCascadeStep {
  stage: string;
  n: number;
  pct: number;
  detail: string;
}

export interface PostStentPillarRow {
  group: string;
  n: number;
  pct_cohort: number;
  cv_readm_pct: number | null;
  reinfarct_pct: number | null;
  hf_pct: number | null;
  death_pct: number | null;
  mean_cost_brl: number | null;
  total_cost_m: number | null;
}

export interface YearlyTrendPostStentRow {
  year: number;
  n: number;
  zero_pillar_pct: number;
  atorva_pct: number;
  clopi_pct: number;
  cardio_pct: number;
}

export interface CareCascade {
  steps_all_iam: CareCascadeStep[];
  post_stent_pillars: PostStentPillarRow[];
  yearly_trend_post_stent: YearlyTrendPostStentRow[];
}

export interface SurvivalKmPoint {
  day: number;
  surv_0drug?: number;
  ci_low_0drug?: number;
  ci_high_0drug?: number;
  at_risk_0drug?: number;
  surv_1drug?: number;
  ci_low_1drug?: number;
  ci_high_1drug?: number;
  at_risk_1drug?: number;
  surv_2drugs?: number;
  ci_low_2drugs?: number;
  ci_high_2drugs?: number;
  at_risk_2drugs?: number;
  [key: string]: string | number | null | undefined;
}

export interface SurvivalKmData {
  all_iam_iptw: SurvivalKmPoint[];
  post_stent_iptw: SurvivalKmPoint[];
  prequal_post_stent_unadj: SurvivalKmPoint[];
  logrank_p: {
    all_iam: string;
    post_stent: string;
    prequal_post_stent: string;
  };
}

export interface ForestModelRow {
  id: string;
  category: string;
  label: string;
  exposure: string;
  outcome: string;
  n: number;
  metric: string;
  estimate: number;
  ci_low: number;
  ci_high: number;
  p_value: string;
  rar_pp: number | null;
  nnt: number | null;
  e_value_point: number | null;
  e_value_ci: number | null;
  is_negative_control: boolean;
}

export interface IptwBalanceRow {
  covariate: string;
  smd_unweighted: number;
  smd_weighted: number;
}

export interface TemporalValidation {
  train_period: string;
  test_period: string;
  n_train: number;
  n_test: number;
  logistic_auroc: number;
  logistic_pr_auc: number;
  logistic_brier: number;
  hgb_auroc: number;
  hgb_pr_auc: number;
  hgb_brier: number;
  base_rate: number;
  top_decile_rate: number;
  top_decile_lift: number;
  top_decile_event_capture_pct: number;
}

export interface GeographicValidationRow {
  held_out_region: string;
  n_test: number;
  auroc: number;
  pr_auc: number;
  brier: number;
}

export interface CalibrationDecileRow {
  decile: number;
  pred_mean: number;
  obs_rate: number;
  n: number;
}

export interface FeatureImportanceRow {
  feature: string;
  label: string;
  importance: number;
}

export interface DischargeCalculatorSpec {
  intercept: number;
  coefficients: Record<string, number>;
  risk_thresholds: {
    low_max: number;
    moderate_max: number;
  };
}

export interface PredictiveMl {
  temporal_validation: TemporalValidation;
  geographic_validation: GeographicValidationRow[];
  calibration_deciles: CalibrationDecileRow[];
  feature_importance: FeatureImportanceRow[];
  discharge_calculator: DischargeCalculatorSpec;
}

export interface SimulatorRegionParam {
  scope: string;
  annual_post_stent_survivors: number;
  annual_all_iam_survivors: number;
  current_dual_pct: number;
  current_zero_drug_pct: number;
  baseline_cv_readm_0drug: number;
  baseline_hf_0drug: number;
  baseline_death_0drug: number;
  mean_readm_cost_brl: number;
}

export interface SimulatorParams {
  default_monthly_ceaf_cost_brl: number;
  treatment_months: number;
  rr_observed_prequal_dual: number;
  rr_conservative_rct_dual: number;
  rr_hf_dual: number;
  rr_death_dual: number;
  regions: SimulatorRegionParam[];
}

export interface SimMortalityByAgeRow {
  faixa: string;
  deaths: number;
  pct_deaths: number;
  out_of_hospital_pct: number;
  apvp_total: number;
  apvp_share_pct: number;
}

export interface SimMortalityModule {
  available: boolean;
  source_note: string;
  years: string;
  total_i21_deaths: number | null;
  by_age: SimMortalityByAgeRow[];
}

export interface MentorTrajectoryRow {
  trajetoria: string;
  n_90d: number | null;
  pct_coorte_90d: number;
  idade_mediana: number | null;
  idade_iqr: string;
  pct_lt55: number | null;
  pct_18_44: number | null;
  pct_feminino: number | null;
  pct_preta_parda: number | null;
  pct_obesidade_30: number | null;
  pct_comorb_any: number | null;
  pct_pre_dm: number | null;
  pct_pre_has: number | null;
  pct_pre_dic: number | null;
  pct_pre_ic: number | null;
  pct_pre_avc: number | null;
  pct_pre_drc: number | null;
  pct_pre_2022: number | null;
  pct_urg_same_month: number | null;
  pct_upa_same_month: number | null;
  pct_tropo_ecg_same_month: number | null;
  pct_pre12m_urg: number | null;
  pct_pre12m_cate: number | null;
  pct_pre_cardio: number | null;
  pct_transfer_0_7d: number | null;
  pct_uti: number | null;
  pct_atorva_high_90d: number | null;
  pct_cardio_90d: number | null;
  permanencia_mediana_d: number | null;
  permanencia_iqr: string;
  n_landmark_12m: number | null;
  custo_ep_mediana_brl: number | null;
  custo_ep_iqr_brl: string;
  custo_ep_media_brl: number | null;
  custo_ep_total_m: number | null;
  custo_reint_8_90_media_brl: number | null;
  custo_reint_cv_91_365_media_brl: number | null;
  custo_reint_cv_91_365_total_m: number | null;
  custo_pos_alta_cv_12m_media_brl: number | null;
  custo_total_cv_12m_mediana_brl: number | null;
  custo_total_cv_12m_iqr_brl: string;
  custo_total_cv_12m_media_brl: number | null;
  custo_total_cv_12m_total_m: number | null;
  custo_total_todas_causas_12m_media_brl: number | null;
  cv_readm_91_365_pct: number | null;
  reinfarct_91_365_pct: number | null;
  inc_hf_91_365_pct: number | null;
  death_91_365_pct: number | null;
}

export interface MentorDeterminantRow {
  model_id: string;
  model_label: string;
  n: number;
  events: number;
  predictor: string;
  predictor_label: string;
  aor: number;
  ci_low: number;
  ci_high: number;
  p_value: string;
  significant: boolean;
}

export interface MentorGeoTrajectoryRow {
  scope_type: string;
  code: string;
  name: string;
  regiao: string;
  n_90d: number | null;
  pct_icp_clopi: number | null;
  pct_so_icp: number | null;
  pct_so_clopi: number | null;
  pct_nenhum: number | null;
  pct_urg_same_month: number | null;
  pct_transfer_0_7d: number | null;
  custo_ep_icp_brl: number | null;
  custo_ep_clinico_brl: number | null;
  custo_pos_alta_so_icp_brl?: number | null;
  custo_pos_alta_icp_clopi_brl?: number | null;
  suppressed: boolean;
}

export interface MentorPrehospitalModule {
  title: string;
  clinical_note: string;
  urgency_summary: {
    n_total_iam: number;
    urg_same_month_pct: number | null;
    upa_same_month_pct: number | null;
    tropo_ecg_same_month_pct: number | null;
    pre12m_urg_pct: number | null;
    pre12m_cate_pct: number | null;
    transfer_0_7d_pct: number | null;
    pci_rate_with_transfer_pct: number | null;
    pci_rate_without_transfer_pct: number | null;
    transfer_extra_cost_m: number | null;
    kw_p_ep_cost: string;
    kw_p_post_cv_cost: string;
    kw_p_tot12_cost: string;
    mw_p_comb_vs_so_icp_post_cost: string;
    mw_p_so_icp_vs_so_clopi_tot12: string;
  };
  trajectories_4g: MentorTrajectoryRow[];
  determinants_angioplastia: MentorDeterminantRow[];
  determinants_clopidogrel: MentorDeterminantRow[];
  determinants_h2h_icp_vs_clopi: MentorDeterminantRow[];
  geo_region_trajectories: MentorGeoTrajectoryRow[];
  geo_uf_trajectories: MentorGeoTrajectoryRow[];
}

export interface DashboardData {
  metadata: DashboardMetadata;
  kpis_hero: KpisHero;
  data_quality_audit: DataQualityAudit;
  age_sex_profile: AgeSexProfileRow[];
  race_equity: RaceEquityRow[];
  geo_region: GeoRegionRow[];
  geo_uf: GeoUfRow[];
  care_cascade: CareCascade;
  survival_km: SurvivalKmData;
  models_forest: ForestModelRow[];
  iptw_balance: IptwBalanceRow[];
  predictive_ml: PredictiveMl;
  simulator_params: SimulatorParams;
  sim_mortality_module: SimMortalityModule;
  mentor_prehospital_module?: MentorPrehospitalModule;
}

export type DashboardTabId =
  | 'study'
  | 'overview'
  | 'geography'
  | 'urgency'
  | 'evidence'
  | 'simulator'
  | 'conclusions'
  | 'audit';
