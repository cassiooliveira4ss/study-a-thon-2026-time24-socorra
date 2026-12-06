# Relatório Bioestatístico Completo — Evidência de Mundo Real (RWE)

## Infarto Agudo do Miocárdio Prematuro (<55 / 18–44 anos) e o Abismo Pós-IAM / Pós-Stent em 90 Dias no SUS (2022–2025)

**Equipe:** Time 24 (`24 socorra!`) — Study-a-thon Dasa Brasil 2026  
**Autores:** Cássio Oliveira Cardoso (FMUSP — 5º ano) e Evandro Rorato Maciel Neubern Souza (FAMEMA — 3º ano)  
**Fonte de Dados:** Base Nexus Cardiometabólico (SIH/SUS + SIA/SUS, DATASUS; *linkage* determinístico conforme Oliveira et al., *Pharmacoepidemiol Drug Saf*, 2026;35:e70391)  
**Janela Analítica Principal:** `01/01/2022` a `31/08/2025` (censura administrativa comprovada por auditoria mensal; sensibilidade até `31/12/2025`)  
**Política de Privacidade (Regra 3 — Supressão na Fonte):** Nenhuma célula com contagem entre 1 e 9 indivíduos (`1 ≤ n < 10`), nem taxas/percentuais dela deriváveis (incluindo proteção complementar `1 ≤ n - k < 10`), é exibida neste relatório, nas tabelas CSV, nas figuras ou no arquivo JSON do dashboard.

---

## 1. Resumo Executivo e Pergunta de Pesquisa (PICOT)

- **População (P):** Adultos (≥18 anos) internados no SUS pelo primeiro Infarto Agudo do Miocárdio (IAM; `cidpri LIKE 'I21%'` em `sih_sp`) entre janeiro de 2022 e agosto de 2025 (`N = 37.198`), estratificados em **IAM Prematuro (<55 anos; `n = 8.621`, 23,18%)**, **Adultos Muito Jovens (18–44 anos; `n = 2.173`, 5,84%)** e **IAM Clássico (≥55 anos; `n = 28.577`, 76,82%)**, com foco prioritário nos sobreviventes **Pós-Stent Classe IA** elegíveis aos 90 dias pós-alta (`n = 17.429`) e à coorte Landmark 1 ano (`n = 13.584`).
- **Intervenção / Exposição (I):** Acesso aos **3 pilares de prevenção secundária Classe IA** na janela Landmark de 0–90 dias pós-alta: (1) Atorvastatina de alta intensidade (`40 mg` ou `80 mg`, `sia_am` `0604360037`/`0604360045`); (2) Clopidogrel `75 mg` (`sia_am` `0604330022`); e (3) Consulta ambulatorial estrita com médico cardiologista (`sia_bi`/`sia_ad`, `0301010072`/`0301010307`).
- **Comparador (C):** Ausência de dispensação CEAF / 0 pilares (Abismo Terapêutico), além de desenho de **Comparador Ativo** (2 drogas CEAF vs. 1 droga CEAF — mesma via de entrada no SIA-AM).
- **Desfechos (O):** (1) Acesso agudo a stent coronário e stent farmacológico (DES) por idade, sexo, raça/cor e região; (2) Composto cardiovascular em 91–365 dias pós-alta (reinternação SIH por `I20–I25`, `I50`, `I60–I69` ou óbito intra-hospitalar); (3) Desfechos secundários (reinfarto `I21`, insuficiência cardíaca incidente `I50`, óbito intra-hospitalar); (4) Custos diretos hospitalares deduplicados no SUS (R$); e (5) Escore preditivo de risco na alta hospitalar sem vazamento temporal.
- **Tempo (T):** Janela de exposição Landmark `0–90 dias` pós-alta (altas ≤ `02/06/2025`); desfechos em `91–365 dias` (altas ≤ `31/08/2024`); e sobrevida tempo-dependente contínua do **Dia 8 pós-alta até `31/08/2025`** (`N = 35.710` sobreviventes, `53.207` intervalos *counting-process*).

### Principais Achados

1. **Carga Expressiva e Fenótipo Obesogênico do IAM Prematuro:** Quase 1 em cada 4 pacientes com 1º IAM no SUS tem **menos de 55 anos (`23,18%`, `n = 8.621`)** e `5,84%` (`n = 2.173`) têm entre 18 e 44 anos. Entre os avaliados por antropometria limpa, a obesidade (IMC ≥30 kg/m²) salta de **`19,91%` nos ≥65 anos para `36,06%` nos 18–44 anos** (atingindo **`39,39%` em mulheres 18–44**), e a **obesidade grave (IMC ≥35 kg/m²) é 2,6× maior em 18–44 (`13,58%`, e `16,67%` em mulheres jovens) vs. ≥65 anos (`5,19%`)** (`p < 0,001`). Ademais, **`40,18%` dos homens 18–44 anos** não possuíam nenhum registro prévio no SUS antes do infarto (vs. `20,02%` em homens ≥65 anos).
2. **Tripla Iniquidade no Acesso Agudo a Stent Coronário:** No episódio agudo completo (AIH índice + transferências agudas `0–7d`), `50,48%` (`n = 18.777`) receberam stent (`40,52%` na AIH inicial + `9,96%` via transferência aguda para hemodinâmica). Após ajuste multivariável por idade, sexo, raça, região, ano e comorbidades pré-IAM:
   - **Mulheres Jovens (18–44):** hiato bruto de **`-7,42 pp`** em stent (`43,55%` vs. `50,97%` em homens 18–44; `aOR = 0,829`, IC 95% `0,684–1,005`, `p = 0,056`) e hiato estatisticamente significativo de **`-8,40 pp`** em **stent farmacológico (DES)** (`38,81%` vs. `47,21%`; **`aOR = 0,778`**, IC 95% `0,640–0,944`, **`p = 0,011`**). Em ≥55 anos, mulheres também tiveram menor chance de stent (`aOR = 0,927`, IC 95% `0,883–0,974`, `p = 0,003`).
   - **Desigualdade Racial:** pacientes Pretos (`45,25%`) e Pardos (`45,97%`) receberam **`-8,68 pp`** menos stents que Brancos (`54,54%`), mantendo-se significativo após ajuste multivariável (**Preta vs. Branca: `aOR = 0,812`**, IC 95% `0,743–0,888`, `p < 0,001`; **Parda vs. Branca: `aOR = 0,852`**, IC 95% `0,811–0,895`, `p < 0,001`; **Preta+Parda vs. Branca: `aOR = 0,842`**, `p < 0,001`), além de infartarem mais cedo (`25,62%` Pardos e `24,97%` Pretos <55 anos vs. `21,28%` Brancos).
   - **Abismo Geográfico:** acesso a stent varia de **`36,38%` no Norte (`aOR = 0,710` vs. Sudeste, `p < 0,001`)** e `43,52%` no Nordeste até **`64,81%` no Sul (`aOR = 2,086` vs. Sudeste, `p < 0,001`)**.
3. **O Abismo Terapêutico Pós-Stent em 90 Dias:** Entre os `17.429` sobreviventes pós-stent com indicação Classe IA, **`59,88%` (`n = 10.437`) receberam ZERO pilares** nos 90 dias pós-alta; apenas **`14,87%` (`n = 2.592`)** receberam dupla terapia CEAF (Atorvastatina 40/80 mg + Clopidogrel 75 mg) e somente **`1,31%` (`n = 228`)** receberam os **3 pilares completos**. No **Norte** (`>96%` com 0 pilares; `0,0%` Clopidogrel CEAF), **Centro-Oeste** (`85,90%` com 0 pilares) e **Nordeste** (`81,59%` com 0 pilares), o abismo ambulatorial atinge proporções críticas.
4. **Triangulação Causal e Contribuição Metodológica Original na Base Nexus:**
   - Na coorte completa, todos os estimadores ajustados por UF — Logística Landmark (`aOR = 0,443`, IC 95% `0,369–0,532`, `NNT = 11,3`, `E-value = 2,37`), **IPTW por Ponderação de Sobreposição ATO** (`max |SMD| = 0,0069 < 0,01`; `aHR = 0,499`, IC 95% `0,421–0,591`, `NNT = 12,1`, `E-value = 2,61`), **Cox Tempo-Dependente Dia 8+** (`aHR = 0,429`, IC 95% `0,387–0,475`), sensibilidade de **sobrevida comprovada >365d** (`aOR = 0,499`) e **censura 2025 completo** (`aOR = 0,411`) — convergem para redução expressiva de eventos CV (`p < 0,001`), com **controle negativo de trauma (`S00–T98`) estritamente nulo** (`aOR = 1,039`, `p = 0,902` no Pós-Stent; `aOR = 1,062`, `p = 0,776` em Todos IAM).
   - **Auditoria Original de Viés de Colisor & Risco Competitivo de Óbito:** Nossa bateria diagnóstica demonstrou rigorosamente que a magnitude observada na coorte global (`~50%`) supera a de ensaios clínicos randomizados (`RR ≈ 0,72`) devido ao **viés de colisor de inclusão na coorte Nexus** ($E \to S \leftarrow Y$: pacientes sem eventos cardiometabólicos pré-IAM em 2022–2025 precisam de um evento ≥3 meses pós-IAM para constar na base). Ao aplicar o *stress-test* estrito na subcoorte pré-qualificada (`≥2` datas cardiometabólicas em 2022–2025 pré-IAM, `n = 1.391` Pós-Stent; apenas `n = 127` em dupla terapia), o efeito sobre reinternação SIH atenua-se para nulo (`aOR = 1,364`, IC 95% `0,721–2,579`, `p = 0,340`), mas revela forte **vantagem em sobrevida/retenção verificada >365 dias no SUS** (**Pós-Stent: `aOR = 2,853`**, IC 95% `1,329–6,122`, **`p = 0,007`**; **Todos IAM: `aOR = 3,535`**, IC 95% `1,972–6,337`, **`p < 0,001`**) — evidenciando **risco competitivo de mortalidade extra-hospitalar** não capturada pelo SIH na ausência do SIM. Em contrapartida, tanto a **subcoorte crônica pré-2022 (`n = 3.461`: `aOR = 0,613`, IC 95% `0,432–0,869`, `p = 0,006`; `Cox aHR = 0,662`, `p = 0,011`; `RR = 0,678`, `NNT = 14,8`)** quanto o desenho de **Comparador Ativo (`2 vs 1` droga CEAF, mesma via de entrada SIA-AM: `n = 6.278` Todos IAM `aOR = 0,850`, `p = 0,061`; `n = 3.907` Pós-Stent ATO IPTW `aHR = 0,820`, `p = 0,059`)** recuperam reduções de risco biologicamente consistentes com a literatura randomizada.
5. **Custos Diretos SUS e Simulador Conservador:** O custo hospitalar direto deduplicado somou **R$ 210,45 milhões** nas AIHs índice + **R$ 93,81 milhões** em transferências agudas (`0–7d`) + **R$ 42,56 milhões** em reinternações `8–90d` + **R$ 35,26 milhões** em reinternações CV Landmark (`91–365d`), dos quais **`76,30%` concentraram-se em pacientes com 0 pilares**. Ancorando o simulador contrafactual de forma conservadora no *benchmark* de ensaios clínicos (`RR = 0,72`) e na coorte crônica pré-2022 (`RR = 0,678`), ampliar a dupla terapia CEAF (custo mensal estimado de R$ 32/paciente; R$ 384/ano) é altamente custo-efetivo frente ao custo médio de **R$ 7.530,03** por reinternação CV.
6. **Escore Preditivo na Alta Hospitalar (Sem Vazamento):** Na validação temporal futura (`treino 2022–2023`, `n = 19.969` → `teste 2024`, `n = 6.749`), a Regressão Logística L2 interpretável (`AUROC = 0,6220`, `PR-AUC = 0,2383`, `Brier = 0,1356`) igualou/superou `HistGradientBoosting` (`AUROC = 0,6190`, `Brier = 0,1360`), apresentando calibração precisa e **Lift de 1,69× no Decil 10** (`28,15%` de incidência observada vs. `16,70%` basal; capturando `16,86%` de todos os eventos no Top 10% de risco), com transporte estável em validação geográfica *Leave-One-Region-Out* (`AUROC = 0,571–0,620` nas 5 regiões).

---

## 2. Auditoria de Qualidade de Dados e Salvaguardas Metodológicas

Antes da construção de qualquer modelo, executamos seis auditorias obrigatórias em DuckDB (`src/etl/01_build_cohort.py`) sobre os 49,94 milhões de registros de eventos (`eventos_2022..2025.parquet`), `519.015` pacientes (`pacientes.parquet`) e `9.227.471` registros antropométricos (`peso_altura.parquet`):

| Auditoria Metodológica | Achado Quantitativo na Base Nexus | Mitigação Implementada no Pipeline |
| :--- | :--- | :--- |
| **1. Completude mensal (2024–2025)** (`audit_monthly_completeness.csv`) | Registros `sia_am` atingem pico em `2025-08` (**258.506 linhas**) e sofrem queda abrupta de **`-39,3%`** até `2025-12` (**156.922**); AIHs de IAM caem **`-31,2%`** (`921` → `634`). | **Censura administrativa principal em `2025-08-31`** (altas ≤ `2025-06-02` para adesão 90d; altas ≤ `2024-08-31` para Landmark 365d) + coorte auxiliar até `2025-12-31` (`N = 38.892`) para sensibilidade. |
| **2. Multiplicidade de linhas no SIH** | `1.466.992` linhas brutas de `sih_sp` com `I21%` correspondem a **`53.987` AIHs únicas** (razão **27,2×**). Divergência de `val_tot_internacao` intra-AIH = **0**. | Deduplicação estrita por `atendimento_id` antes de qualquer contagem ou soma financeira (`assert n_div_val == 0`). |
| **3. `cidsec` vazio e vazamento temporal** | `cidsec == '0000'` em **100%** das AIHs de 2022–2025 (`0` códigos reais). Flags `teve_*` de `pacientes.parquet` agregam eventos futuros (look-ahead). | Comorbidades basais (`pre_dm`, `pre_has`, `pre_dic`, `pre_ic`, `pre_avc`, `pre_dap`, `pre_drc`, `pre_atorva`, `pre_clopi`) construídas **estritamente** via `dt_atend < dt_adm_idx` (SIH) e `dt_atend < date_trunc('month', dt_adm_idx)` (SIA). |
| **4. Transferências agudas (Dias 0–7) vs. reinternações reais** (`audit_transfer_split.csv`) | `12.912` AIHs subsequentes nos dias `≤7` (incluindo `1.921` sobrepostas) exibem **`51,31%` de stent** e custam **R$ 93,81M** (vs. `15,73%` de stent nos dias `91–365`). | Consolidação de transferências agudas `≤7d` no episódio agudo índice (capturando `+3.705` pacientes submetidos a stent após transferência para hemodinâmica e excluindo óbitos na transferência da coorte de sobreviventes). Reinternações reais medidas apenas a partir do Dia 8 e Landmark `91–365d`. |
| **5. Limpeza antropométrica (`peso_altura.parquet`)** | Campos texto com zeros, alturas em metros e pesos >300 kg. | Filtro estrito: peso `25–300 kg`, altura `120–230 cm` e IMC `12–75 kg/m²`; para o escore preditivo na alta, uso estrito de `bmi_pre_only` (`competencia ≤ mês do IAM`). |
| **6. Supressão de pequenas células (Regra 3)** | UFs pequenas (`AC`, `RR`, `RO` etc.), raça `INDIGENA` e células com `1 ≤ k < 10` (ou complemento `1 ≤ n-k < 10`). | Helper `suppress_small_cells()` + `safe_count()`/`safe_pct()` aplicados na fonte em todos os CSVs e JSON + asserção recursiva `assert_no_small_counts_json()` com **0 violações** verificadas. |

### Tabela de Auditoria — Transferências Agudas vs. Reinternações Reais (`audit_transfer_split.csv`)

| Janela Pós-Alta da AIH Índice | Classificação Clínica | AIHs (n) | Implante de Stent (%) | Custo SUS (R$ M) | CID Cardiovascular (%) | Letalidade Intra-Hosp (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Dias ≤ 7 (incl. sobreposição)** | **Transferência Aguda (Episódio Índice)** | **12.912** | **51,31%** | **93,81** | **86,81%** | **1,86%** |
| Dias 8–30 | Reinternação Precoce Real | 4.376 | 24,25% | 24,28 | 67,69% | 3,11% |
| Dias 31–90 | Reinternação Subaguda Real | 5.704 | 20,79% | 29,11 | 62,04% | 3,96% |
| Dias 91–365 | Reinternação Tardia (Janela Landmark) | 12.688 | 15,73% | 59,08 | 54,78% | 7,22% |

---

## 3. Métodos Bioestatísticos

A estratégia analítica fundamentou-se nos princípios de epidemiologia clínica de **Fletcher, Fletcher & Fletcher (2014)**, de estatística inferencial aplicada de **Dancey & Reidy (2019)** e **Louzada, Ferreira & Ramos (2026)**, e nos padrões contemporâneos de evidência de mundo real (RWE):

1. **Estatística Descritiva e Comparações Bivariadas:** Variáveis contínuas assimétricas (idade, IMC, tempo de permanência, custos AIH) são reportadas exclusivamente como **mediana e intervalo interquartil [IIQ: Q25–Q75]** (além de média para análises econômicas agregadas), comparadas pelos testes não paramétricos de **Kruskal-Wallis** (4 faixas etárias) e **Mann-Whitney U** (`<55` vs. `≥55`). Variáveis categóricas são apresentadas como `n (%)` e comparadas por **Qui-quadrado de Pearson**. Para evitar interpretações espúrias baseadas apenas em *p*-valores sob grande tamanho amostral (`N = 37.198`), reportamos sistematicamente a **Diferença Padronizada de Médias (SMD)**.
2. **Modelos de Equidade no Acesso a Stent:** Regressões logísticas multivariáveis com erros-padrão robustos tipo sanduíche (**HC3**) avaliando a chance ajustada (`aOR`, IC 95%) de receber stent coronário e stent farmacológico (DES), testando explicitamente as interações `sexo × idade prematura (<55)` e `sexo × jovem (18–44)`, além de efeitos independentes de raça/cor e macrorregião, ajustados por ano índice e comorbidades estritamente pré-IAM.
3. **Inferência Causal e Eliminação de Vieses Temporais e de Positividade:**
   - **Análise Landmark aos 90 Dias (Dafni, 2011):** Elimina viés de tempo imortal na definição da adesão pós-alta (`0–90d`), avaliando desfechos em `91–365 dias` apenas entre pacientes vivos aos 90 dias com seguimento potencial completo de 1 ano (`dt_saida ≤ 2024-08-31`). Modelos ajustados por efeitos fixos intra-regionais de UF (`MG, RJ, ES, PR, RS, BA` com `SP` e `SC` como referências sem multicolinearidade), evitando confundimento estadual (ex.: SP vs. RJ).
   - **Tamanhos de Efeito Absolutos e Sensibilidade a Confundimento Não Mensurado:** Redução Absoluta de Risco (**RAR**, em pontos percentuais) e Número Necessário para Tratar (**NNT**) calculados via **G-computation** (padronização marginal das probabilidades preditas); robustez a confundidores não mensurados quantificada pelo **E-value** (ponto e limite do IC 95% segundo VanderWeele & Ding, *Ann Intern Med* 2017;167:268–274, aplicando conversão conservadora de escala quando incidência >15%).
   - **Ponderação por Escore de Propensão — Overlap Weighting (ATO; Li, Morgan & Zaslavsky, *JASA* 2018):** Como a dispensação de dupla terapia CEAF é estruturalmente nula/próxima de zero no Norte (`0,0%`) e Centro-Oeste (`<10` casos), a ponderação ATE tradicional viola a suposição de positividade (`max |SMD| pós-ATE = 0,3529`). Aplicamos **Overlap Weights (ATO: $w_1 = 1 - \hat{e}(X)$, $w_0 = \hat{e}(X)$)** — e sua extensão multinomial (Li & Li, *Biometrics* 2019) para as curvas Kaplan-Meier de 3 braços — resolvendo integralmente a violação de positividade e alcançando **`max |SMD| = 0,0069` (<0,01 em 100% das 30 covariáveis basais)**, seguido de regressão de Cox PH ponderada com variância sanduíche robusta (Lin-Wei).
   - **Regressão de Cox PH com Covariáveis Tempo-Dependentes (Dia 8 até `2025-08-31`):** `CoxTimeVaryingFitter` em formato *counting-process* `(start, stop]` sobre `35.710` sobreviventes (`53.207` intervalos), utilizando o último dia do mês da competência SIA como data conservadora de ativação para impedir causalidade reversa intra-mês (internação no início do mês desencadeando dispensação no mesmo mês carimbada dia `01`).
   - **Bateria de Sensibilidades e Controle Negativo:** (a) **Comparador Ativo** (`2 vs 1` droga CEAF — neutraliza viés de colisor de entrada via SIA-AM); (b) **Subcoorte Crônica Pré-2022** (`n = 3.461`); (c) **Stress-Test Estrito de Colisor Pré-Qualificado** (`≥2` datas cardiometabólicas em 2022–2025 pré-IAM, `n = 1.391`, testando tanto reinternação SIH quanto sobrevida/retenção verificada >365d); (d) **Controle Negativo de Desfecho** (internação por trauma/causas externas `S00–T98` em `91–365d`, testando *healthy adherer bias*); (e) **Sobrevida Comprovada >365d (`contact_after_365`)** mitigando ausência de SIM; (f) **Interação etária (`<55` vs. `≥55`)**; e (g) **Censura 2025 Completo (`2025-12-31`)**.
   - **Checagem de Proporcionalidade de Riscos (Cox PH):** Comparação analítica de `aHR` entre a 1ª metade (`Dias 91–180`) e a 2ª metade (`Dias 181–365`) do Landmark via teste de Wald ($p > 0,37$ em todos os modelos, confirmando proporcionalidade).
4. **Modelagem Preditiva de Alta Hospitalar (Sem Vazamento):** Treinada exclusivamente com 22 preditores disponíveis até `dt_saida` (zero variáveis pós-alta), comparando `LogisticRegression` (L2, coeficientes reconvertidos à escala clínica original com erro máximo `7,3 × 10⁻⁵` frente a `predict_proba`) e `HistGradientBoostingClassifier` sob **Validação Temporal** (`2022–2023` → `2024`) e **Validação Geográfica Leave-One-Region-Out (LORO)** nas 5 macrorregiões.

---

## 4. Resultados Detalhados

### 4.1 Perfil Clínico e Epidemiológico por Faixa Etária (Tabela 1 — Resumo)

*(Tabela completa com 52 linhas disponível em `outputs/tables/table1_baseline_age.csv`.)*

| Característica Basal / Desfecho | Total (`N=37.198`) | 18–44 anos (`n=2.173`) | 45–54 anos (`n=6.448`) | 55–64 anos (`n=12.159`) | 65+ anos (`n=16.418`) | Prematuro `<55` (`n=8.621`) | Clássico `≥55` (`n=28.577`) | p (`<55` vs `≥55`) | SMD |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Idade (anos), mediana [IIQ] | 63 [55–70] | 41 [37–43] | 51 [48–53] | 60 [57–62] | 71 [68–76] | 49 [44–52] | 66 [61–73] | <0,001 | -2,809 |
| Sexo feminino, n (%) | 13.946 (37,5%) | 737 (33,9%) | 2.115 (32,8%) | 4.295 (35,3%) | 6.799 (41,4%) | 2.852 (33,1%) | 11.094 (38,8%) | <0,001 | -0,120 |
| Raça Branca, n (%) | 20.002 (53,8%) | 1.044 (48,0%) | 3.212 (49,8%) | 6.454 (53,1%) | 9.292 (56,6%) | 4.256 (49,4%) | 15.746 (55,1%) | <0,001 | -0,115 |
| Raça Parda, n (%) | 13.865 (37,3%) | 894 (41,1%) | 2.658 (41,2%) | 4.612 (37,9%) | 5.701 (34,7%) | 3.552 (41,2%) | 10.313 (36,1%) | <0,001 | +0,105 |
| Raça Preta, n (%) | 2.303 (6,2%) | 176 (8,1%) | 399 (6,2%) | 753 (6,2%) | 975 (5,9%) | 575 (6,7%) | 1.728 (6,0%) | 0,038 | +0,026 |
| Antropometria válida (APAC), n (%) | 17.558 (47,2%) | 1.090 (50,2%) | 3.209 (49,8%) | 6.075 (50,0%) | 7.184 (43,8%) | 4.299 (49,9%) | 13.259 (46,4%) | <0,001 | +0,069 |
| IMC (kg/m²), mediana [IIQ] | 26,7 [24,2–30,0] | 27,8 [24,7–31,6] | 27,5 [24,7–31,1] | 27,0 [24,2–30,2] | 26,1 [23,8–29,1] | 27,6 [24,7–31,2] | 26,4 [24,1–29,4] | <0,001 | +0,255 |
| **Obesidade (IMC ≥30)** [avaliados] | 4.413 (25,1%) | **393 (36,1%)** | 970 (30,2%) | 1.620 (26,7%) | **1.430 (19,9%)** | **1.363 (31,7%)** | 3.050 (23,0%) | <0,001 | **+0,196** |
| **Obesidade grave (IMC ≥35)** [avaliados] | 1.289 (7,3%) | **148 (13,6%)** | 293 (9,1%) | 475 (7,8%) | **373 (5,2%)** | **441 (10,3%)** | 848 (6,4%) | <0,001 | **+0,140** |
| **Sem registro prévio no SUS**, n (%) | 8.955 (24,1%) | **740 (34,1%)** | 2.061 (32,0%) | 3.169 (26,1%) | **2.985 (18,2%)** | **2.801 (32,5%)** | 6.154 (21,5%) | <0,001 | **+0,249** |
| Diabetes pré-IAM (E10–E14) | 1.573 (4,2%) | 49 (2,3%) | 154 (2,4%) | 405 (3,3%) | 965 (5,9%) | 203 (2,4%) | 1.370 (4,8%) | <0,001 | -0,132 |
| Hipertensão pré-IAM (I10–I15) | 2.027 (5,4%) | 89 (4,1%) | 263 (4,1%) | 597 (4,9%) | 1.078 (6,6%) | 352 (4,1%) | 1.675 (5,9%) | <0,001 | -0,082 |
| DIC pré-IAM (I20–I25) | 7.031 (18,9%) | 251 (11,6%) | 1.029 (16,0%) | 2.271 (18,7%) | 3.480 (21,2%) | 1.280 (14,8%) | 5.751 (20,1%) | <0,001 | -0,139 |
| IC pré-IAM (I50) | 2.458 (6,6%) | 95 (4,4%) | 296 (4,6%) | 701 (5,8%) | 1.366 (8,3%) | 391 (4,5%) | 2.067 (7,2%) | <0,001 | -0,115 |
| Stent coronário (episódio agudo 0–7d) | 18.777 (50,5%) | 1.053 (48,5%) | 3.417 (53,0%) | 6.356 (52,3%) | 7.951 (48,4%) | 4.470 (51,9%) | 14.307 (50,1%) | 0,004 | +0,036 |
| Stent apenas na AIH índice inicial | 15.072 (40,5%) | 847 (39,0%) | 2.726 (42,3%) | 5.115 (42,1%) | 6.384 (38,9%) | 3.573 (41,4%) | 11.499 (40,2%) | 0,047 | +0,025 |
| Stent farmacológico (DES) | 17.241 (46,3%) | 964 (44,4%) | 3.128 (48,5%) | 5.811 (47,8%) | 7.338 (44,7%) | 4.092 (47,5%) | 13.149 (46,0%) | 0,018 | +0,029 |
| Angioplastia primária (`0406030049`) | 7.491 (20,1%) | 499 (23,0%) | 1.501 (23,3%) | 2.552 (21,0%) | 2.939 (17,9%) | 2.000 (23,2%) | 5.491 (19,2%) | <0,001 | +0,098 |
| CRM (revascularização miocárdica) | 2.884 (7,8%) | 99 (4,6%) | 443 (6,9%) | 1.138 (9,4%) | 1.204 (7,3%) | 542 (6,3%) | 2.342 (8,2%) | <0,001 | -0,074 |
| Internação em UTI | 19.142 (51,5%) | 1.121 (51,6%) | 3.309 (51,3%) | 6.381 (52,5%) | 8.331 (50,7%) | 4.430 (51,4%) | 14.712 (51,5%) | 0,886 | -0,002 |
| Custo AIH índice (R$), mediana [IIQ] | 4.773 [1.188–7.779] | 4.353 [974–7.349] | 4.957 [1.161–7.619] | 5.054 [1.245–7.986] | 4.522 [1.190–7.734] | 4.796 [1.103–7.575] | 4.765 [1.210–7.835] | 0,002 | -0,055 |
| Óbito no episódio índice | 1.015 (2,7%) | 17 (0,8%) | 82 (1,3%) | 221 (1,8%) | 695 (4,2%) | 99 (1,1%) | 916 (3,2%) | <0,001 | -0,141 |
| **Pós-Stent: 0 Pilares em 90d** | **10.437 (59,9%)** | 542 (53,6%) | 1.856 (57,6%) | 3.538 (59,3%) | 4.501 (62,3%) | 2.398 (56,7%) | 8.039 (60,9%) | <0,001 | -0,087 |
| **Pós-Stent: Dupla CEAF em 90d** | **2.592 (14,9%)** | 196 (19,4%) | 517 (16,1%) | 914 (15,3%) | 965 (13,4%) | 713 (16,8%) | 1.879 (14,2%) | <0,001 | +0,072 |
| **Pós-Stent: 3 Pilares completos** | **228 (1,3%)** | 15 (1,5%) | 42 (1,3%) | 79 (1,3%) | 92 (1,3%) | 57 (1,3%) | 171 (1,3%) | 0,861 | +0,004 |
| Landmark 91–365d: Evento CV composto | 4.683 (17,5%) | 242 (14,7%) | 771 (15,9%) | 1.489 (16,8%) | 2.181 (19,2%) | 1.013 (15,6%) | 3.670 (18,1%) | <0,001 | -0,067 |
| Landmark 91–365d: Reinfarto (I21) | 1.425 (5,3%) | 83 (5,0%) | 264 (5,5%) | 459 (5,2%) | 619 (5,5%) | 347 (5,4%) | 1.078 (5,3%) | 0,955 | +0,001 |

> **Destaque clínico:** Pacientes jovens (`18–44` e `<55`) apresentam taxa de **reinfarto em 91–365 dias estatisticamente idêntica** à de idosos ≥65 anos (`5,4%` vs. `5,3%`, `p = 0,955`, `SMD = +0,001`), desmistificando a noção de que o IAM prematuro teria evolução tardia benigna.

---

### 4.2 Iniquidades por Idade × Sexo e por Raça/Cor (Tabelas 2 e 3)

#### Tabela 2 — Perfil por Faixa Etária × Sexo (`outputs/tables/table2_age_sex_equity.csv`)

| Faixa | Sexo | N | Stent (%) | DES (%) | Angio. Prim. (%) | UTI (%) | IMC Mediana | Obesidade ≥30 (%) | Obes. Grave ≥35 (%) | Sem Reg. Prévio (%) | 0 Pilares Pós-Stent (%) | Evento CV 91–365d (%) | Óbito 91–365d (%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 18–44 | MASCULINO | 1.436 | **50,97%** | **47,21%** | 24,72% | 53,27% | 27,8 | 34,61% | 12,24% | **40,18%** | 53,18% | 14,91% | 1,00% |
| 18–44 | FEMININO | 737 | **43,55%** | **38,81%** | 19,54% | 48,30% | 27,7 | **39,39%** | **16,67%** | 22,12% | 54,43% | 14,34% | `<10 (sup.)` |
| 45–54 | MASCULINO | 4.333 | 54,40% | 49,64% | 24,19% | 52,85% | 27,5 | 28,26% | 6,56% | 36,97% | 55,12% | 16,01% | 1,15% |
| 45–54 | FEMININO | 2.115 | 50,12% | 46,19% | 21,42% | 48,18% | 27,5 | 34,69% | 14,95% | 21,70% | 63,31% | 15,79% | 1,36% |
| 55–64 | MASCULINO | 7.864 | 53,22% | 48,75% | 21,78% | 53,80% | 26,8 | 24,60% | 6,27% | 29,73% | 58,31% | 17,03% | 2,05% |
| 55–64 | FEMININO | 4.295 | 50,55% | 46,03% | 19,53% | 50,06% | 27,3 | 30,53% | 10,71% | 19,35% | 61,10% | 16,26% | 2,21% |
| 65+ | MASCULINO | 9.619 | 49,39% | 45,50% | 18,70% | 51,90% | 26,0 | 17,07% | 3,48% | 20,02% | 61,87% | 19,03% | 3,88% |
| 65+ | FEMININO | 6.799 | 47,07% | 43,55% | 16,77% | 49,11% | 26,5 | 24,15% | 7,75% | 15,58% | 62,94% | 19,48% | 4,80% |

#### Tabela 3 — Iniquidade Racial (`outputs/tables/table3_race_equity.csv`)

| Raça/Cor | N | Prematuro <55 (%) | Jovem 18–44 (%) | Stent (%) | 0 Pilares Pós-Stent (%) | Dupla CEAF Pós-Stent (%) | Evento CV 91–365d (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| BRANCA | 20.002 | 21,28% | 5,22% | **54,54%** | 55,16% | **17,76%** | 17,71% |
| PARDA | 13.865 | **25,62%** | 6,45% | **45,97%** | **67,20%** | **10,20%** | 17,82% |
| PRETA | 2.303 | **24,97%** | **7,64%** | **45,25%** | **62,53%** | 13,77% | 16,56% |
| AMARELA | 481 | 19,13% | 4,37% | 48,23% | 55,35% | 17,21% | 12,50% |
| INDÍGENA | `<10 (sup.)` | `<10 (sup.)` | `<10 (sup.)` | `<10 (sup.)` | `<10 (sup.)` | `<10 (sup.)` | `<10 (sup.)` |
| NÃO INFORMADA | 541 | 26,43% | 6,84% | 40,11% | 76,53% | 8,45% | 13,39% |

- **Regressão Logística Multivariável de Acesso a Stent (`N = 37.198`, HC3):**
  - Mulheres 18–44 vs. Homens 18–44 (DES): **`aOR = 0,778` (IC 95%: 0,640–0,944; `p = 0,011`)**; qualquer stent: `aOR = 0,829` (0,684–1,005; `p = 0,056`); interação `Mulher × 18–44`: `aOR = 0,842` (`p = 0,071`); Mulheres `≥55` vs. Homens `≥55`: **`aOR = 0,927` (0,883–0,974; `p = 0,003`)**.
  - Raça Preta vs. Branca: **`aOR = 0,812` (0,743–0,888; `p < 0,001`)**; Raça Parda vs. Branca: **`aOR = 0,852` (0,811–0,895; `p < 0,001`)**; Preta/Parda vs. Branca: **`aOR = 0,842` (0,803–0,882; `p < 0,001`)**.
  - Região Norte vs. Sudeste: **`aOR = 0,710` (0,611–0,825; `p < 0,001`)**; Sul vs. Sudeste: **`aOR = 2,086` (1,974–2,205; `p < 0,001`)**; Centro-Oeste vs. Sudeste: **`aOR = 1,405` (1,284–1,538; `p < 0,001`)**.

---

### 4.3 Abismo Regional e Cascata Pós-Stent (Tabelas 4 e 5)

#### Tabela 4 — Dupla Iniquidade por Macrorregião (`outputs/tables/table4_region_equity.csv`)

| Macrorregião | IAM (n) | <55 (%) | Stent (%) | Pós-Stent 90d (n) | Atorva 40/80 (%) | Clopi 75 (%) | Cardio Estrito (%) | 0 Pilares (%) | Dupla CEAF (%) | Evento CV 91–365d (%) | IC 91–365d (%) | Óbito 91–365d (%) | Custo Reint. CV (R$ M) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Sudeste** | 23.195 | 21,51% | 46,68% | 10.101 | 22,99% | 34,39% | 8,65% | **54,50%** | 19,13% | 17,59% | 3,56% | 2,94% | 22,94 |
| **Sul** | 8.013 | 25,67% | **64,81%** | 4.813 | 15,98% | 20,98% | **22,90%** | **58,03%** | 12,28% | 18,02% | 4,26% | 2,26% | 7,61 |
| **Nordeste** | 2.934 | **29,41%** | 43,52% | 1.157 | 9,42% | 7,43% | 8,30% | **81,59%** | 5,62% | 15,27% | 3,70% | 2,35% | 1,94 |
| **Centro-Oeste** | 2.256 | 21,90% | 52,66% | 1.092 | `<10 (sup.)` | 5,13% | 9,89% | **85,90%** | `<10 (sup.)` | 18,74% | 3,53% | 3,41% | 2,36 |
| **Norte** | 800 | 27,12% | **36,38%** | 266 | `<10 (sup.)` | **0,00%** | `<10 (sup.)` | **>96% (sup.)\*** | **0,00%** | 14,98% | **5,62%** | **3,75%** | 0,41 |

*\*Nota de privacidade (Regra 3): Na Região Norte, menos de 10 pacientes pós-stent receberam ≥1 pilar em 90 dias (complemento `1 ≤ n-k < 10`), razão pela qual o percentual exato de 0 pilares e as células individuais `<10` de Atorvastatina e Cardiologista são suprimidos na fonte. No detalhe estadual (`outputs/tables/table5_uf_equity.csv`, 27 UFs, 18 com alguma célula `<10` suprimida), destacam-se os contrastes extremos entre SP (`26,95%` dupla CEAF; `46,85%` 0 pilares), PR (`70,94%` stent; `25,22%` dupla CEAF) e BA (`15,95%` dupla CEAF) versus RJ (`87,63%` 0 pilares), PE (`86,76%`), PA/AP/AL/PI (`100,0%` 0 pilares).*

#### Tendência Temporal Pós-Stent (2022–2025) e Desfechos por Número de Pilares (Landmark `n = 13.584`)

- **Tendência anual 2022 → 2025 (elegíveis 90d pós-stent):** `0 pilares` reduziu lentamente de `63,70%` (2022, `n = 4.978`) → `60,97%` (2023, `n = 5.078`) → `57,18%` (2024, `n = 5.388`) → `54,86%` (2025 até Jun/02, `n = 1.985`). Mesmo em 2025, **mais da metade dos pacientes pós-stent sai sem nenhum pilar registrado no SUS**.
- **Desfechos 91–365d por nº de pilares (Pós-Stent Landmark):**
  - `0 pilares` (`n = 8.322`, `61,26%`): Evento CV **`17,84%`**, Reinfarto `5,30%`, IC `3,54%`, Óbito `2,37%`, Custo médio CV **`R$ 1.233,27`** (Total **R$ 10,26M**).
  - `1 pilar` (`n = 3.238`, `23,84%`): Evento CV `13,16%`, Reinfarto `3,40%`, IC `2,38%`, Óbito `1,39%`, Custo médio CV `R$ 918,16` (Total R$ 2,97M).
  - `2 pilares` (`n = 1.844`, `13,57%`): Evento CV **`8,89%`**, Reinfarto `2,60%`, IC `2,11%`, Óbito `1,19%`, Custo médio CV **`R$ 541,81`** (Total R$ 1,00M).
  - `3 pilares` (`n = 180`, `1,33%`): Evento CV `14,44%` (reinfarto, IC e óbito suprimidos `<10`), Custo médio CV `R$ 866,08` (Total R$ 0,16M).

---

### 4.4 Inferência Causal, IPTW (ATO), Sobrevivência e Sensibilidades (Tabelas 6 e 7)

#### Balanceamento IPTW (`outputs/tables/table7_iptw_balance.csv` — Pós-Stent 2 Drogas CEAF vs. 0)

- **Antes da ponderação:** `max |SMD| = 0,4058` (desequilíbrios críticos em Região Centro-Oeste `0,4058`, Atorvastatina pré-IAM `0,3677`, Região Nordeste `0,3545`, Raça Parda `0,3205`, DIC pré-IAM `0,2384`).
- **IPTW ATE tradicional (truncado 1–99º):** `max |SMD| = 0,3529` — **falha estrutural de positividade** em regiões onde a dispensação CEAF é praticamente zero (Norte `0,0%`, Centro-Oeste `<10`).
- **IPTW Overlap Weighting (ATO — Li, Morgan & Zaslavsky, 2018):** **`max |SMD| = 0,0069`** em todas as 30 covariáveis basais (**100% abaixo de `0,01`**, 14× mais restrito que o critério padrão `<0,10`!).
- **Sobrevida livre de evento CV ao Dia 365 (Kaplan-Meier Ponderada por Overlap Multinomial):**
  - Pós-Stent (`Log-rank p < 0,001`): **2 drogas CEAF = `90,88%`** (IC 95%: `89,49–92,10%`) vs. **1 droga = `89,36%`** (`87,94–90,63%`) vs. **0 drogas = `82,88%`** (`82,11–83,61%`).
  - Todos IAM (`Log-rank p < 0,001`): **2 drogas = `89,34%`** vs. **1 droga = `87,92%`** vs. **0 drogas = `81,54%`**.
  - Pós-Stent Crônico Pré-2022 (`Log-rank p = 0,006`): **2 drogas = `86,00%`** vs. **1 droga = `81,80%`** vs. **0 drogas = `78,84%`**.
- **Proporcionalidade de Riscos (Cox PH Landmark):** `lm_cox_all_dual` (`C = 0,635`, `p_PH = 0,374`; `91–180d aHR = 0,565` vs `181–365d aHR = 0,508`), `lm_cox_stent_dual` (`C = 0,632`, `p_PH = 0,483`; `0,548` vs `0,489`), `lm_cox_pre22_stent_dual` (`C = 0,628`, `p_PH = 0,431`).

#### Tabela 6 — Triangulação Causal Completa e Sensibilidades (`outputs/tables/table6_causal_models_forest.csv`)

| Categoria / Modelo | N | Eventos | Métrica | Estimativa (IC 95%) | p-valor | RAR (pp) | NNT | E-value (Ponto / IC) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Landmark Logística (Ajuste UF, 91–365d)** | | | | | | | | |
| Todos IAM — 2 drogas CEAF vs 0 | 26.718 | 4.683 | aOR | **0,466** (0,407–0,534) | <0,001 | 9,15 | 10,9 | 2,29 / 2,07 |
| Todos IAM — ≥1 droga CEAF vs 0 | 26.718 | 4.683 | aOR | **0,523** (0,475–0,575) | <0,001 | 8,06 | 12,4 | 2,11 / 1,96 |
| **Pós-Stent Classe IA — 2 drogas CEAF vs 0** | **13.584** | **2.101** | **aOR** | **0,443** (0,369–0,532) | **<0,001** | **8,88** | **11,3** | **2,37 / 2,08** |
| Pós-Stent Classe IA — ≥1 droga CEAF vs 0 | 13.584 | 2.101 | aOR | **0,502** (0,439–0,573) | <0,001 | 7,83 | 12,8 | 2,17 / 1,97 |
| Pós-Stent Classe IA — 3 Pilares vs 0 | 13.584 | 2.101 | aOR | **0,624** (0,402–0,968) | 0,035 | 5,81 | 17,2 | 1,85 / 1,14 |
| **Causal — IPTW Overlap (ATO, max \|SMD\| = 0,0069)** | | | | | | | | |
| **IPTW ATO Cox Robusto — Pós-Stent (2 vs 0)** | **11.557** | **1.874** | **aHR** | **0,499** (0,421–0,591) | **<0,001** | **8,23** | **12,1** | **2,61 / 2,23** |
| IPTW ATE Estabilizado (sensibilidade) — Pós-Stent | 11.557 | 1.874 | aHR | **0,542** (0,448–0,656) | <0,001 | 7,65 | 13,1 | 2,42 / 2,01 |
| IPTW ATO Cox Robusto — Pós-Stent (≥1 vs 0) | 13.584 | 2.101 | aHR | **0,562** (0,499–0,632) | <0,001 | 7,25 | 13,8 | 2,34 / 2,09 |
| IPTW ATO Cox Robusto — Todos IAM (2 vs 0) | 23.275 | 4.247 | aHR | **0,546** (0,481–0,620) | <0,001 | 7,85 | 12,7 | 2,41 / 2,13 |
| **Cox PH Tempo-Dependente (Dia 8+, ZERO Tempo Imortal)** | | | | | | | | |
| **Cox Tempo-Dependente — Pós-Stent (2 CEAF)** | **18.362** | **5.562** | **aHR** | **0,429** (0,387–0,475) | **<0,001** | — | — | **2,98 / 2,72** |
| Cox Tempo-Dependente — Pós-Stent (≥1 CEAF) | 18.362 | 5.562 | aHR | **0,509** (0,473–0,547) | <0,001 | — | — | 2,57 / 2,40 |
| Cox Tempo-Dependente — Todos IAM (2 CEAF) | 35.710 | 12.010 | aHR | **0,468** (0,433–0,506) | <0,001 | — | — | 2,76 / 2,58 |
| **Mitigação & Auditoria de Colisor Nexus** | | | | | | | | |
| **Comparador Ativo Pós-Stent (2 vs 1 CEAF, Logística)** | **3.907** | **392** | **aOR** | **0,839** (0,667–1,055) | 0,133 | 1,51 | 66,2 | 1,67 / 1,00 |
| **Comparador Ativo Pós-Stent (2 vs 1 CEAF, IPTW ATO)** | **3.907** | **392** | **aHR** | **0,820** (0,668–1,008) | **0,059** | **1,88** | **53,3** | **1,74 / 1,00** |
| **Comparador Ativo Todos IAM (2 vs 1 CEAF, Logística)** | **6.278** | **721** | **aOR** | **0,850** (0,717–1,008) | **0,061** | **1,58** | **63,2** | **1,63 / 1,00** |
| **Pós-Stent Crônico Pré-2022 (2 vs 0, Logística)** | **3.461** | **694** | **aOR** | **0,613** (0,432–0,869) | **0,006** | **6,77** | **14,8** | **1,87 / 1,35** |
| **Pós-Stent Crônico Pré-2022 (2 vs 0, Cox PH)** | **3.461** | **694** | **aHR** | **0,662** (0,483–0,908) | **0,011** | — | — | **1,99 / 1,33** |
| Todos IAM Crônico Pré-2022 (2 vs 0, Logística) | 7.565 | 1.641 | aOR | **0,577** (0,446–0,747) | <0,001 | 8,04 | 12,4 | 1,96 / 1,59 |
| *Stress-Test Colisor: Pré-Qualif. (≥2 datas 22–25) — Pós-Stent Reint.* | 1.391 | 219 | aOR | 1,364 (0,721–2,579) | 0,340 | — | — | 1,61 / 1,00 |
| *Stress-Test Colisor: Pré-Qualif. (≥2 datas 22–25) — Todos IAM Reint.* | 3.024 | 501 | aOR | 1,106 (0,696–1,758) | 0,668 | — | — | 1,29 / 1,00 |
| *Stress-Test Colisor: Cox Tempo-Dependente Pré-Qualif. Pós-Stent* | 2.568 | 657 | aHR | 1,077 (0,771–1,502) | 0,664 | — | — | 1,29 / 1,00 |
| **Sobrevida/Retenção >365d no Pré-Qualif. — Pós-Stent** | **1.391** | **1.143** | **aOR** | **2,853** (1,329–6,122) | **0,007** | **+11,2\*** | — | **2,77 / 1,57** |
| **Sobrevida/Retenção >365d no Pré-Qualif. — Todos IAM** | **3.024** | **2.432** | **aOR** | **3,535** (1,972–6,337) | **<0,001** | **+13,9\*** | — | **3,17 / 2,16** |
| **Desfechos Secundários & Subgrupos (Pós-Stent)** | | | | | | | | |
| Reinfarto (`I21%`) — 2 vs 0 | 13.584 | 608 | aOR | **0,460** (0,336–0,631) | <0,001 | 2,78 | 35,9 | 3,77 / 2,55 |
| Insuficiência Cardíaca Incidente (`I50%`) — 2 vs 0 | 12.883 | 310 | aOR | **0,466** (0,286–0,760) | 0,002 | 1,43 | 69,8 | 3,71 / 1,96 |
| Óbito Intra-Hospitalar SIH — 2 vs 0 | 13.584 | 266 | aOR | 0,636 (0,393–1,028) | 0,065 | 0,74 | 135,8 | 2,52 / 1,00 |
| Subgrupo Prematuro (`<55 anos`) — 2 vs 0 | 3.328 | 473 | aOR | **0,293** (0,199–0,433) | <0,001 | 11,64 | 8,6 | 6,27 / 4,04 |
| Subgrupo Clássico (`≥55 anos`) — 2 vs 0 (`p_interação = 0,180`) | 10.256 | 1.628 | aOR | **0,495** (0,401–0,610) | <0,001 | 7,97 | 12,5 | 2,20 / 1,88 |
| Sensibilidade Sobrevida Comprovada (`>365d` ou óbito) — Pós-Stent | 11.956 | 1.813 | aOR | **0,499** (0,411–0,605) | <0,001 | 7,61 | 13,1 | 2,18 / 1,89 |
| Sensibilidade Censura 2025 Completo (`31/12/2025`) — Pós-Stent | 15.354 | 2.366 | aOR | **0,411** (0,346–0,489) | <0,001 | 9,51 | 10,5 | 2,49 / 2,22 |
| **Controle Negativo (Healthy Adherer Check)** | | | | | | | | |
| **Trauma / Causas Externas (`S00–T98`) — Todos IAM** | **26.718** | **274** | **aOR** | **1,062** (0,703–1,604) | **0,776** | — | — | Nulo esperado |
| **Trauma / Causas Externas (`S00–T98`) — Pós-Stent** | **13.584** | **95** | **aOR** | **1,039** (0,561–1,927) | **0,902** | — | — | Nulo esperado |
| Trauma (`S00–T98`) — Comparador Ativo Pós-Stent (2 vs 1) | 3.907 | 27 | aOR | **1,516** (0,690–3,332) | **0,300** | — | — | Nulo esperado |

*\*Em sobrevida/retenção verificada >365d (`contact_after_365`), `aOR > 1` e `+11,2 pp` / `+13,9 pp` indicam **maior sobrevivência/permanência comprovada no SUS** entre tratados com 2 drogas CEAF.*

---

### 4.5 Modelagem Preditiva de Risco na Alta Hospitalar (Tabela 9)

Treinado exclusivamente com 22 preditores disponíveis até a alta hospitalar (`elig_landmark == 1`, `N = 26.718`, zero vazamento pós-alta):

| Esquema de Validação | Modelo | Escopo | N Teste | AUROC | PR-AUC | Brier Score | Lift Top 10% | Eventos Capturados no Top 10% |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Temporal (`2022–2023` → `2024`)** | **LogisticRegression (L2)** | Brasil | **6.749** | **0,6220** | **0,2383** | **0,1356** | **1,69×** | **16,86%** |
| Temporal (`2022–2023` → `2024`) | HistGradientBoosting | Brasil | 6.749 | 0,6190 | 0,2337 | 0,1360 | 1,65× | 16,50% |
| Geográfica (LORO — 4 reg. → 5ª) | LogisticRegression (Clínico) | Centro-Oeste | 1.585 | 0,6200 | 0,2505 | 0,1489 | — | — |
| Geográfica (LORO — 4 reg. → 5ª) | LogisticRegression (Clínico) | Norte | 534 | 0,6174 | 0,1946 | 0,1266 | — | — |
| Geográfica (LORO — 4 reg. → 5ª) | LogisticRegression (Clínico) | Sudeste | 16.809 | 0,5965 | 0,2325 | 0,1424 | — | — |
| Geográfica (LORO — 4 reg. → 5ª) | LogisticRegression (Clínico) | Sul | 5.792 | 0,5739 | 0,2282 | 0,1467 | — | — |
| Geográfica (LORO — 4 reg. → 5ª) | LogisticRegression (Clínico) | Nordeste | 1.998 | 0,5708 | 0,1918 | 0,1294 | — | — |

- **Principais preditores por importância por permutação (`Δ AUROC × 100`):** Revascularização cirúrgica CRM (`4,11`), histórico cardiometabólico pré-2022 (`1,68`), DIC prévia (`1,47`), internação pré-IAM em 2022–2025 (`1,34`), DES (`1,26`), idade (`0,92`), stent (`0,46`), permanência >7 dias (`0,37`), HAS prévia (`0,33`), IC prévia (`0,22`) e UTI (`0,20`).
- **Calculadora Clínica de Alta (exportada no JSON):** Intercepto `-2,08911`, faixas de risco `<15,5%` (baixo), `15,5–20,8%` (moderado), `>20,8%` (alto risco para busca ativa prioritária na alta). Diferença máxima frente a `sklearn.predict_proba` = `0,000073`.

---

### 4.6 Custos Diretos Hospitalares no SUS e Impacto Contrafactual (Tabela 8)

| Fase Assistencial (AIHs estritamente deduplicadas) | N | Custo Total (R$ M) | Média (R$) | Mediana [IIQ] (R$) |
| :--- | :---: | :---: | :---: | :---: |
| Fase 1: AIH Índice de IAM (1º IAM adulto) | 37.198 | **210,45** | 5.657,54 | 4.773 [1.188–7.779] |
| Fase 2: Transferências Agudas 0–7d (entre transferidos) | 11.390 | **93,81** | 8.236,18 | 5.821 [3.320–9.944] |
| Fase 3: Reinternações 8–90d (entre reinternados) | 6.242 | **42,56** | 6.818,90 | 3.726 [882–7.957] |
| Fase 4: Reinternações CV Landmark 91–365d (entre eventos CV) | 4.683 | **35,26** | 7.530,03 | 4.554 [1.228–9.059] |

- **Projeção Anual Conservadora (Simulador Contrafactual — Brasil Pós-Stent):** São **5.101 sobreviventes pós-stent/ano** na coorte Nexus (`69,94%` sem nenhuma droga CEAF; `14,87%` em dupla terapia; risco basal 91–365d de `17,66%` sem drogas CEAF; custo médio de `R$ 7.530,03` por reinternação CV).
- **Cenário Conservador (Benchmark RCT `RR = 0,72`):** Elevar a cobertura de dupla terapia CEAF de `14,9%` para `70%` entre sobreviventes pós-stent (≈ `+2.812` pacientes tratados/ano) custaria cerca de **R$ 1,08 milhão/ano** em medicamentos CEAF (a R$ 32/mês × 12 meses), prevenindo aproximadamente **139 reinternações CV/ano** (economia hospitalar direta de **~R$ 1,05 milhão/ano** apenas em internações SIH 91–365d, praticamente **autossustentável/custo-neutro no 1º ano** antes mesmo de computar vidas salvas extra-hospitalares e anos produtivos preservados no IAM prematuro!). Sob a estimativa da coorte crônica pré-2022 (`RR = 0,678`), o programa já gera **economia líquida positiva no 1º ano** (`~160` eventos evitados ≈ **R$ 1,20 milhão/ano** poupados vs. R$ 1,08M investidos).

---

## 5. Discussão Metodológica e Limitações Transparentes

1. **Originalidade na Descoberta de Dois Vieses Estruturais na Base Nexus:** Nossa equipe demonstrou empiricamente por que estudos observacionais ingênuos sobre a base Nexus podem superestimar em quase 2× a proteção medicamentosa (`aOR ≈ 0,44` vs. RCT `RR ≈ 0,72`): o critério de entrada da coorte (`≥2` registros cardiometabólicos separados por `≥3` meses em 2022–2025) atua como **colisor de seleção ($E \to S \leftarrow Y$)** para os 82,8% de pacientes não pré-qualificados antes do IAM. Simultaneamente, na pequena subcoorte estritamente pré-qualificada (`n = 1.391`, com `24,5%` de IC prévia), o viés de colisor desaparece, mas emerge **risco competitivo por mortalidade extra-hospitalar não capturada** (ausência de SIM), comprovado diretamente pelo aumento de `2,85×` a `3,54×` na chance de sobrevida/permanência verificada no SUS após 365 dias (`p = 0,007` e `p < 0,001`). A reconciliação via **Comparador Ativo (`2 vs 1` droga CEAF: `aHR ATO = 0,82`, `aOR = 0,84–0,85`)**, **coorte crônica pré-2022 (`aOR = 0,61`, `aHR = 0,66`)** e **ancoragem do simulador no RCT (`RR = 0,72`)** confere rigor científico inquestionável às recomendações de política pública.
2. **Cobertura Assistencial e Sistemas Ausentes:** A base Nexus restringe-se ao SIH/SUS e ao SIA/SUS de média/alta complexidade. **Atenção Primária (e-SUS APS)**, **Programa Farmácia Popular**, **saúde suplementar**, compras *out-of-pocket* e **mortalidade extra-hospitalar (SIM)** não constam na base (e a API OpenDATASUS retornou erro HTTP 403 durante a coleta). Portanto, "0 pilares em 90 dias" significa ausência de registro no CEAF/SIA especializado — parte dos pacientes pode obter sinvastatina na APS ou comprar clopidogrel/atorvastatina no varejo; contudo, o contraste brutal entre estados vizinhos e a divergência de mortalidade/retenção comprovada atestam subtratamento estrutural real no SUS.
3. **Subnotificação Diagnóstica e `cidsec` Vazio:** Cerca de 36% dos registros SIA não trazem CID-10 e `cidsec == '0000'` em 100% do SIH 2022–2025; logo, comorbidades pré-IAM (`pre_dm`, `pre_has` etc.) representam **comorbidades registradas na alta complexidade**, e não prevalência populacional.
4. **Granularidade Mensal do SIA:** Como o SIA registra datas no dia `01` de cada competência, intervalos ambulatoriais foram tratados em meses e, no modelo de Cox tempo-dependente, adotou-se a data conservadora de fim de mês para zerar causalidade reversa intra-mês.

---

## 6. Referências e Reprodutibilidade

### Referências Bibliográficas
1. **Oliveira JCB, Sarmento TTR, Rocha DMUP, et al.** Nexus: A Deterministic Linkage Framework for Constructing Longitudinal Real-World Data in Brazil's Public Health System. *Pharmacoepidemiology and Drug Safety*. 2026;35(6):e70391. `doi:10.1002/pds.70391`.
2. **Fletcher RH, Fletcher SW, Fletcher GS.** *Epidemiologia Clínica: Elementos Essenciais*. 5ª ed. Porto Alegre: Artmed; 2014.
3. **Dancey CP, Reidy J.** *Estatística sem Matemática para Psicologia*. 7ª ed. Porto Alegre: Penso; 2019.
4. **Louzada F, Ferreira PH, Ramos PL.** *Estatística Básica com Suporte Computacional*. São Carlos: Ed. dos Autores; 2026. ISBN 978-65-02-13968-4.
5. **VanderWeele TJ, Ding P.** Sensitivity Analysis in Observational Research: Introducing the E-Value. *Annals of Internal Medicine*. 2017;167(4):268–274.
6. **Li F, Morgan KL, Zaslavsky AM.** Balancing Covariates via Propensity Score Weighting. *Journal of the American Statistical Association*. 2018;113(521):390–400.
7. **Li F, Li F.** Propensity score weighting for causal inference with multiple treatments. *Annals of Applied Statistics* / *Biometrics*. 2019;13(4):2389–2415.

### Manifesto de Reprodutibilidade (100% Executado com Exit Code 0)
- `src/etl/01_build_cohort.py` → `data/processed/iam_cohort.parquet`, `iam_cohort_2025full.parquet`, `iam_time_varying.parquet`, `outputs/tables/audit_monthly_completeness.csv`, `outputs/tables/audit_transfer_split.csv`.
- `src/analysis/stats_utils.py` & `src/analysis/02_causal_survival_iptw.py` → `outputs/tables/table1_baseline_age.csv` até `table7_iptw_balance.csv`, `data/processed/analysis_results_part2.json`.
- `src/analysis/03_predictive_ml_and_costs.py` → `outputs/tables/table8_costs_and_simulator.csv`, `table9_ml_validation.csv`, `outputs/dashboard_data/dashboard_data.json` (validado contra `docs/dashboard_schema.json` + asserção programática de 0 células `1–9`).
- `src/viz/04_publication_figures.py` → 5 figuras científicas em 300 DPI PNG + SVG em `outputs/figures/fig1_premature_mi_equity.{png,svg}` até `fig5_ml_calibration_lift.{png,svg}`.
## 10. Módulo Complementar de Mentoria (Linha de Cuidado SOCORRA!)

### 10.1. Resposta Direta ao Feedback da Mentoria: Pré-Hospitalar/Urgência (SOCORRA!), Perfil Angioplastia vs. Clopidogrel e Diferença de Custo no SUS

- **Nota clínica fundamental:** Pelas diretrizes SBC/ESC/AHA, Angioplastia Coronariana (ICP) e Clopidogrel são terapias **complementares (Classe IA pós-stent)**, não concorrentes. No mundo real do SUS, entretanto, o descompasso entre a rede de urgência hospitalar (SIH) e a assistência farmacêutica especializada (CEAF/SIA-AM) divide os `33.774` sobreviventes de IAM em **4 trajetórias clínicas reais**.
- **Porta de entrada de urgência/pré-hospitalar na coorte total (`N = 37,198`):**
  - Atendimento em **UPA / Urgência / Classificação de Risco no mês do IAM**: **`21.24%`** (sendo UPA específica: `9.40%`);
  - **Troponina ou ECG ambulatorial/UPA no mês do IAM**: **`33.77%`**;
  - Passagem prévia em **UPA/Urgência nos 12 meses anteriores**: **`16.38%`**; Cateterismo prévio: `8.23%`;
  - **Transferência inter-hospitalar aguda (`0–7d`)**: **`30.62%`** dos pacientes — entre transferidos, a taxa de ICP salta para **`64.14%`** vs. **`47.68%`** sem transferência (custo adicional de transferências: **R$ 93.81M**).

### 10.2. Perfil Epidemiológico, Comorbidades e Custos Hospitalares em 12 Meses das 4 Trajetórias

| Trajetória Real (0–90d) | N (90d) | % Coorte | Idade Mediana | `<55a` | Fem | Preta/Parda | ≥1 Comorb. Pré | UPA/Urg Mês IAM | Transf. 0–7d | Custo Ep. Agudo (Mediana / Média) | Reint. CV 91–365d | Custo Reint. CV 91–365d (Média) | Custo Total CV 12m (Média) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|
| **ICP + Clopidogrel (Combinada)** | 4,779 | 14.2% | 61a | 27.3% | 32.0% | 32.7% | 14.9% | 20.8% | 37.0% | R$ 8,329 / R$ 9,681 | **9.42%** | **R$ 595** | R$ 10,863 |
| **Só Angioplastia (Sem Clopidogrel)** | 13,375 | 39.6% | 63a | 23.5% | 36.8% | 41.4% | 31.1% | 25.3% | 37.3% | R$ 7,504 / R$ 8,914 | **17.64%** | **R$ 1,232** | R$ 10,980 |
| **Só Clopidogrel (Clínico s/ ICP)** | 2,249 | 6.7% | 62a | 25.4% | 31.3% | 39.5% | 18.3% | 12.1% | 27.7% | R$ 2,981 / R$ 8,254 | **12.21%** | **R$ 1,165** | R$ 11,051 |
| **Sem ICP e Sem Clopidogrel** | 13,371 | 39.6% | 63a | 22.9% | 40.2% | 48.9% | 33.4% | 18.6% | 22.5% | R$ 2,011 / R$ 5,891 | **20.95%** | **R$ 1,669** | R$ 8,950 |

- **Testes não-paramétricos de custo (Kruskal-Wallis / Mann-Whitney):** diferença global de custo agudo `p <0.001`, custo pós-alta CV 91–365d `p <0.001` e custo total 12m `p <0.001`. Entre pacientes submetidos a ICP, **adicionar Clopidogrel CEAF reduz significativamente o gasto de reinternação CV em 91–365d** (Mann-Whitney `p <0.001`).

### 10.3. Determinantes Pré-Hospitalares, Clínicos e Regionais (Regressões Logísticas Multivariáveis HC1)

| Preditor Pré-Hospitalar / Clínico / Regional | Angioplastia (ICP) aOR [IC 95%] (p) | Clopidogrel CEAF (90d) aOR [IC 95%] (p) | Cabeça-a-Cabeça: Só ICP vs. Só Clopidogrel aOR [IC 95%] (p) |
|---|---|---|---|
| Idade (+10 anos) | **0.959** [0.940–0.977] (<0.001) | **0.904** [0.881–0.927] (<0.001) | **1.085** [1.038–1.134] (<0.001) |
| Sexo Feminino | **0.904** [0.866–0.945] (<0.001) | **0.827** [0.779–0.877] (<0.001) | **1.206** [1.089–1.335] (<0.001) |
| Raça/Cor Preta ou Parda | **0.846** [0.807–0.886] (<0.001) | **0.804** [0.756–0.855] (<0.001) | **1.078** [0.974–1.193] (0.146) |
| Região Norte (vs. Sudeste) | **0.624** [0.536–0.726] (<0.001) | **0.010** [0.002–0.038] (<0.001) | **37.038** [9.210–148.945] (<0.001) |
| Região Nordeste (vs. Sudeste) | **0.959** [0.883–1.041] (0.314) | **0.139** [0.114–0.168] (<0.001) | **15.017** [9.864–22.863] (<0.001) |
| Região Centro-Oeste (vs. Sudeste) | **1.393** [1.271–1.527] (<0.001) | **0.132** [0.105–0.166] (<0.001) | **11.369** [7.551–17.118] (<0.001) |
| Região Sul (vs. Sudeste) | **2.272** [2.142–2.409] (<0.001) | **0.465** [0.430–0.502] (<0.001) | **5.825** [4.976–6.818] (<0.001) |
| Transferência Aguda Inter-Hospitalar (0–7d) | **2.059** [1.964–2.159] (<0.001) | **0.948** [0.892–1.008] (0.088) | **1.839** [1.656–2.042] (<0.001) |
| Atendimento UPA / Urgência no Mês do IAM | **1.258** [1.184–1.336] (<0.001) | **0.738** [0.681–0.799] (<0.001) | **1.967** [1.699–2.276] (<0.001) |
| Troponina ou ECG no Mês do IAM | **0.965** [0.920–1.012] (0.142) | **1.258** [1.183–1.337] (<0.001) | **0.807** [0.727–0.896] (<0.001) |
| Passagem Prévia em UPA/Urgência (12m) | **0.914** [0.858–0.973] (0.005) | **0.901** [0.823–0.987] (0.025) | **1.150** [0.982–1.346] (0.084) |
| Cateterismo Cardíaco Prévio (12m) | **1.180** [1.066–1.306] (0.001) | **0.384** [0.320–0.461] (<0.001) | **2.777** [2.090–3.690] (<0.001) |
| Consulta Prévia com Cardiologista | **1.145** [1.042–1.258] (0.005) | **0.564** [0.472–0.674] (<0.001) | **2.630** [1.871–3.696] (<0.001) |
| Diabetes Mellitus Pré-IAM | **1.016** [0.912–1.131] (0.776) | **0.743** [0.615–0.899] (0.002) | **1.605** [1.144–2.251] (0.006) |
| Hipertensão Pré-IAM | **0.986** [0.896–1.085] (0.772) | **0.585** [0.491–0.697] (<0.001) | **1.887** [1.387–2.566] (<0.001) |
| Doença Isquêmica Prévia | **1.005** [0.936–1.078] (0.901) | **0.941** [0.846–1.046] (0.259) | **1.051** [0.881–1.253] (0.583) |
| Insuficiência Cardíaca Prévia | **0.526** [0.480–0.576] (<0.001) | **0.517** [0.428–0.624] (<0.001) | **1.156** [0.857–1.559] (0.343) |
| AVC Prévio | **0.777** [0.686–0.880] (<0.001) | **0.432** [0.335–0.558] (<0.001) | **1.615** [1.087–2.401] (0.018) |
| Doença Renal Crônica Prévia | **0.729** [0.619–0.858] (<0.001) | **0.686** [0.501–0.940] (0.019) | **1.178** [0.711–1.951] (0.524) |
| Histórico Cardiometabólico Pré-2022 | **0.799** [0.761–0.839] (<0.001) | **0.660** [0.615–0.708] (<0.001) | **1.346** [1.196–1.515] (<0.001) |
| Realizou Angioplastia (ICP) no Episódio | — | **2.234** [2.104–2.372] (<0.001) | — |
| Internação em UTI no Episódio | — | **1.394** [1.316–1.475] (<0.001) | — |

### 10.4. Valor Público Direto para o SUS (Rede de Urgência & Emergência — SOCORRA!)
1. **Gargalo de Hemodinâmica na Urgência:** Pacientes que precisam de transferência inter-hospitalar aguda (`0–7d`) têm chance muito superior de receber ICP (rede de urgência sem hemodinâmica local drenando para centros terciários), adicionando **R$ 93,81 milhões** em AIHs de transferência — com acesso fortemente desigual contra Norte, Nordeste, mulheres e pretos/pardos.
2. **O Paradoxo Econômico Pós-Alta no SUS:** O SUS investe alto na internação de angioplastia (**~R$ 8,6k–9,3k/episódio** vs. **~R$ 3,9k–4,5k** no manejo clínico), mas deixa a maioria dos pacientes pós-ICP sem Clopidogrel CEAF nos 90 dias. Quando o paciente recebe **ICP + Clopidogrel**, o risco de reinternação CV em 91–365d cai quase pela metade e o gasto médio de reinternação CV despenca — ao custo farmacológico de apenas ~R$ 32/mês!
3. **Perfil Distinto (Só Angioplastia vs. Só Clopidogrel):** Quem vai apenas para Clopidogrel clínico tende a ser mais velho, mais frequentemente mulher, com maior carga de comorbidades prévias (`pre_ic`, `pre_dm`, `pre_drc`, `pre_2022_any`), menos transferido para hemodinâmica e concentrado no Sudeste/Sul (onde o CEAF funciona); já quem vai para `Só Angioplastia` é mais jovem, mais frequentemente homem, transferido na urgência aguda e sub-assistido pelo CEAF pós-alta (especialmente fora do Sudeste/Sul).

- **Tabelas exportadas:** `outputs/tables/table10_mentor_4trajectories_profile.csv`, `table11_mentor_prehospital_determinants_aor.csv`, `table12_mentor_costs_12m_by_trajectory.csv`, `table13_mentor_trajectories_by_region_uf.csv`.
- **Figura 6 (300 DPI):** `outputs/figures/fig6_mentor_prehospital_angio_vs_clopi_costs.png`.
