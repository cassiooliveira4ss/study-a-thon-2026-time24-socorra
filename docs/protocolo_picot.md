# Protocolo Científico PICOT, Plano de Análise Estatística (SAP) e Arquitetura do Pôster A0

**Evento:** Study-a-thon Dasa Brasil 2026 — 1ª Edição (Saúde Cardiovascular e Cardiometabólica)  
**Equipe:** Time 24 (`24 socorra!`)  
**Cenário Analítico:** Cenário A — Infarto Agudo do Miocárdio Prematuro (`<55` e `18–44` anos vs. Clássico `≥55` anos) + O Abismo Assistencial Pós-IAM e Pós-Stent nos 90 Dias Críticos no SUS  
**Base de Dados:** Nexus Cardiometabólico v2026.11 (Linkage Determinístico SIH/SUS + SIA/SUS, DATASUS; Precision Data; Oliveira et al., *Pharmacoepidemiol Drug Saf* 2026;35(6):e70391)  
**Status do Documento:** **Wave 2 — Versão Final Auditada e 100% Sincronizada** com `outputs/analise_estatistica_completa.md` e `outputs/dashboard_data/dashboard_data.json` (0 violações de privacidade `<10`; reprodutibilidade completa com exit code 0).

---

## 1. Identificação do Estudo e Título Científico

### 1.1 Título Científico Principal (Protocolo e Relatório Completo)
> **Do Infarto Prematuro ao Abismo Pós-Alta: Disparidades Clínicas, Obesidade Grave e Lacunas na Prevenção Secundária Especializada após Infarto Agudo do Miocárdio e Implante de Stent no SUS (2022–2025)**

### 1.2 Versão Condensada para Cabeçalho do Pôster A0 (Arial 80 pt, máx. 2–3 linhas)
> **Infarto Prematuro e o Abismo Pós-Stent no SUS: Disparidades Clínicas e Prevenção Secundária em 90 Dias**

### 1.3 Subtítulo
> *Estudo de coorte retrospectiva nacional em evidência de mundo real (Nexus Cardiometabólico, SIH/SIA-DATASUS) avaliando perfil fenotípico e tripla iniquidade por idade/sexo, raça/cor e região, acesso aos pilares especializados Classe IA nos 90 dias pós-alta e triangulação causal de reinternação cardiovascular e óbito hospitalar em 1 ano.*

---

## 2. Equipe de Pesquisa e Complementaridade (Critério: Equipe — 5 pts)

**Time 24 — `24 socorra!`**

| Integrante | Formação / Instituição | Competências Complementares no Projeto |
| :--- | :--- | :--- |
| **Cássio Oliveira Cardoso** | Acadêmico de Medicina (5º ano / Internato) — **Faculdade de Medicina da Universidade de São Paulo (FMUSP)** | Vivência clínica direta no internato de hospital terciário de alta complexidade do SUS (HC-FMUSP / InCor — instituição de maior volume de internações na própria base Nexus, com 7.880 AIHs no InCor e 5.935 no HC); formulação da hipótese clínica cardiometabólica, definição de critérios diagnósticos/terapêuticos pós-SCA/stent (diretrizes SBC/ESC/ACC-AHA), interpretação fisiopatológica de disparidades (obesidade grave no adulto jovem, paradoxo feminino no acesso a DES) e tradução para linha de cuidado assistencial. |
| **Evandro Rorato Maciel Neubern Souza** | Acadêmico de Medicina (3º ano) — **Faculdade de Medicina de Marília (FAMEMA)** | Visão clínica integrada à rede regional/interior do SUS (onde ocorrem gargalos críticos de transferência para hemodinâmica e acesso ao CEAF); epidemiologia clínica, bioestatística aplicada e ciência de dados de mundo real (RWE/DATASUS); desenho de triangulação causal (análise Landmark, IPTW Overlap ATO, Cox tempo-dependente, auditoria de colisor e risco competitivo, E-value, controle negativo `S00–T98`), modelagem preditiva com validação temporal/geográfica e tradução em dashboard interativo. |

**Sinergia estratégica:** A dupla integra a perspectiva de um centro quaternário de cardiologia da capital paulista (FMUSP) à realidade assistencial da rede regional do interior (FAMEMA), unindo rigor clínico-fisiopatológico de beira-leito com engenharia analítica e epidemiologia causal sobre dados administrativos do SUS.

---

## 3. Aderência Estrita ao Escopo Obrigatório dos 14 Grupos de CID-10

A doença focal, os estratos de comorbidade registrada e os desfechos clínicos primários e secundários pertencem integralmente aos **14 grupos obrigatórios de CID-10** do Study-a-thon Dasa 2026:

| Papel no Estudo | Códigos CID-10 Utilizados | Grupo Obrigatório do Desafio |
| :--- | :--- | :--- |
| **Doença Focal (População Índice)** | `I21` (`I21.0`–`I21.9`: Infarto Agudo do Miocárdio) | **`I20–I25`** (Doenças isquêmicas do coração) |
| **Desfecho Composto Primário** | Reinternação por `I20–I25` (SCA/reinfarto/DAC), `I50*` (Insuficiência cardíaca ∈ `I30–I52`), `I60–I69` (Doenças cerebrovasculares) ou óbito intra-hospitalar (`morte = 'Com óbito'`) | **`I20–I25`**, **`I30–I52`**, **`I60–I69`** + Óbito Hospitalar |
| **Desfechos Componentes Secundários** | Reinfarto (`I21*`), Insuficiência cardíaca incidente (`I50*`), AVC (`I60–I69`), Óbito intra-hospitalar SIH, Sobrevida/retenção comprovada >365d no SUS, Custo direto SUS (`val_tot_internacao`) | **`I20–I25`**, **`I30–I52`**, **`I60–I69`** |
| **Comorbidades Registradas Pré-IAM (Ajuste e Retrato)** | `E10–E14` (Diabetes mellitus), `E65–E68` (Obesidade), `I10–I15` (Hipertensão), `I20–I25` (DIC prévia), `I30–I52` (IC/outras doenças do coração), `I60–I69` (Cerebrovasculares), `I70–I79` (DAP/aterosclerose) | Todos pertencentes aos **14 grupos obrigatórios** |
| **Controle Negativo (Falsificação Causal)** | `S00–T98` (Lesões, envenenamentos e causas externas — Capítulo XIX, biologicamente não prevenível por atorvastatina/clopidogrel) | Uso exclusivo como teste diagnóstico de *healthy adherer bias* (Lipsitch et al., 2010) |

---

## 4. Pergunta de Pesquisa Estruturada no Formato PICOT (Critério: 10 pts)

### 4.1 Pergunta Principal Integrada (Arco Único)
> **Entre adultos (≥18 anos) internados no SUS pelo primeiro Infarto Agudo do Miocárdio (`CID-10 I21` ∈ `I20–I25`) na coorte nacional longitudinal de alta complexidade (Nexus Cardiometabólico, jan/2022–ago/2025; `N = 37.198`), como diferem o fenótipo cardiometabólico (obesidade grave e ausência de histórico prévio) e o acesso agudo a stent coronário/DES entre o IAM prematuro (`<55` e `18–44` anos) e o IAM clássico (`≥55` anos) segundo sexo, raça/cor e região, e qual o impacto do acesso nos primeiros 90 dias pós-alta aos pilares de prevenção secundária especializada Classe IA mensuráveis no SUS (atorvastatina 40/80 mg, clopidogrel 75 mg e consulta cardiológica) — em comparação ao abismo de `0 pilares` (e ao comparador ativo `2 vs 1` droga CEAF) — sobre a incidência de reinternação cardiovascular (`I20–I25`, `I50` ∈ `I30–I52`, `I60–I69`) ou óbito intra-hospitalar entre os dias 91 e 365 pós-alta?**

### 4.2 Decomposição Formal P-I-C-O-T (Com Populações e Métricas Auditadas)

| Elemento | Especificação Operacional Rigorosa e Números Reais Verificados |
| :--- | :--- |
| **P — População** | Adultos (`18–115 anos`) internados pelo 1º IAM (`cidpri LIKE 'I21%'` em `sih_sp`) entre `01/01/2022` e `31/08/2025` na base Nexus Cardiometabólico (**`N = 37.198`**). Estratos-chave: **(1) IAM Prematuro `<55 anos` (`n = 8.621`; `23,18%`)**, subdividido em **Adultos Muito Jovens `18–44 anos` (`n = 2.173`; `5,84%`)** e `45–54 anos` (`n = 6.448`) vs. **IAM Clássico `≥55 anos` (`n = 28.577`; `76,82%`)** (`55–64`: `12.159`; `≥65`: `16.418`); **(2) Sobreviventes Pós-Stent Classe IA elegíveis aos 90d (`n = 17.429`)** e ao **Landmark 1 ano (`n = 13.584`; `26.718` em Todos IAM)**; **(3) Subcoorte Crônica Pré-2022 Pós-Stent (`n = 3.461`; `7.565` Todos IAM)** e **Stress-Test Estrito Pré-Qualificado em 2022–2025 (`n = 1.391` Pós-Stent; `3.024` Todos IAM)**; e **(4) Sobreviventes Dia 8+ para Cox Tempo-Dependente (`N = 35.710`; `18.362` Pós-Stent)**. |
| **I — Intervenção / Exposição** | **Eixo 1 (Fenotípico e Equidade):** Idade prematura (`<55` / `18–44 anos`), sexo feminino, raça/cor preta/parda, macrorregião de residência e obesidade/obesidade grave (`IMC ≥30` e `≥35 kg/m²` via `peso_altura` limpo).<br>**Eixo 2 (Prevenção Secundária Especializada Classe IA em 0–90d pós-alta):** Registro no SIA/SUS dos **3 pilares especializados mensuráveis**: (i) **Atorvastatina de alta intensidade** (`40 mg` `0604360037` ou `80 mg` `0604360045`, CEAF `sia_am`); (ii) **Clopidogrel `75 mg`** (`0604330022`, CEAF `sia_am`); e (iii) **Consulta ou Teleconsulta estrita com Médico Cardiologista** (`0301010072`/`0301010307` + `nm_cboprof = 'Médico cardiologista'`, `sia_bi`/`sia_ad`). Avaliada por contagem de pilares (`0`, `1`, `2`, `3`) e por **Terapia Dupla CEAF (`Atorvastatina 40/80 mg + Clopidogrel 75 mg`)**. |
| **C — Comparador** | **Eixo 1:** IAM clássico (`≥55` / `≥65 anos`), sexo masculino, raça/cor branca e Região Sudeste.<br>**Eixo 2:** Ausência de pilares especializados mensuráveis no SIA em 0–90d (**`0 pilares` — Abismo Terapêutico**), balanceados via **IPTW Overlap Weighting (ATO; `max |SMD| = 0,0069`)**, acrescido de desenho de **Comparador Ativo (`2 drogas CEAF vs. 1 droga CEAF`)** — mesma porta de entrada administrativa no SIA-AM (`n = 3.907` Pós-Stent; `n = 6.278` Todos IAM). |
| **O — Desfechos (*Outcomes*)** | **Primário (Landmark `91–365d`):** Reinternação cardiovascular composta (`CID-10 principal I20–I25`, `I50*` ∈ `I30–I52`, ou `I60–I69`) ou óbito intra-hospitalar SIH por qualquer causa, excluídas transferências agudas `≤7d`.<br>**Secundários:** (a) Componentes isolados: reinfarto (`I21*`), insuficiência cardíaca incidente (`I50*`), óbito intra-hospitalar; (b) Acesso agudo a stent e DES no episódio índice consolidado (`0–7d`); (c) Sobrevida/retenção comprovada >365d no SUS (`contact_after_365`); (d) Custo direto hospitalar deduplicado pago pelo SUS (`val_tot_internacao`); (e) Desempenho de escore preditivo na alta sem vazamento temporal; (f) Controle negativo de trauma (`S00–T98`). |
| **T — Tempo (*Time*)** | Coorte índice de `01/01/2022` até **censura administrativa comprovada em `31/08/2025`** (sensibilidade até `31/12/2025`, `N = 38.892`). Elegibilidade 90d: altas ≤ `02/06/2025`; Landmark `91–365d`: altas ≤ `31/08/2024`; Cox tempo-dependente: **Dia 8 pós-alta até `31/08/2025`** (`53.207` intervalos *counting-process*). |

### 4.3 Sub-Perguntas Secundárias (Respostas Auditadas)
1. **SP1 — Fenótipo Prematuro & Tripla Iniquidade Aguda:** Quase 1 em 4 infartos ocorre `<55` anos (`23,18%`, `n = 8.621`; `5,84%` em `18–44`). A obesidade (`36,06%` vs `19,91%`) e obesidade grave (`13,58%` vs `5,19%`, **2,6× maior**; `16,67%` em mulheres `18–44`) dominam o IAM jovem, com `40,18%` dos homens `18–44` sem registro prévio no SUS. Há **tripla iniquidade** no acesso a stent: mulheres `18–44` recebem `-8,40 pp` menos DES (`aOR = 0,778, p = 0,011`), Pretos/Pardos `-8,68 pp` menos stent (`aOR = 0,842, p < 0,001`), e Norte (`36,38%`, `aOR = 0,710`) vs. Sul (`64,81%`, `aOR = 2,086`). E jovens `<55` têm taxa de reinfarto 91–365d **idêntica** à de `≥55` (`5,4%` vs `5,3%`, `p = 0,955`).
2. **SP2 — Cascata Pós-Stent 0–90d & Abismo Territorial:** Entre `17.429` sobreviventes Pós-Stent Classe IA, **`59,88%` (`10.437`) ficam com ZERO pilares** em 90d, **`14,87%` (`2.592`)** recebem dupla terapia CEAF e apenas **`1,31%` (`228`)** alcançam os **3 pilares completos** — atingindo `>96%` de 0 pilares no Norte (`0,0%` Clopidogrel CEAF), `85,90%` no Centro-Oeste e `81,59%` no Nordeste vs. `54,50%` no Sudeste.
3. **SP3 — Triangulação Causal, Controle Negativo & Descoberta de Colisor/Risco Competitivo:** A proteção da dupla terapia CEAF pós-stent é consistente em IPTW Overlap ATO (`max |SMD| = 0,0069`, `aHR = 0,499 [0,421–0,591]`, `NNT = 12,1`, `E-value = 2,61`), Cox tempo-dependente Dia 8+ (`aHR = 0,429`), sobrevida comprovada (`aOR = 0,499`), subcoorte crônica pré-2022 (`aOR = 0,613, aHR = 0,662, RR = 0,678, NNT = 14,8`) e comparador ativo `2 vs 1` droga (`aHR = 0,820, p = 0,059`), com **controle negativo de trauma `S00–T98` rigorosamente nulo (`aOR = 1,039, p = 0,902`)**. O stress-test estrito de colisor (`n = 1.391`) prova a dualidade estrutural da base Nexus: atenuação em reinternação SIH (`aOR = 1,364`) acoplada a ganho expressivo de **sobrevida/retenção verificada >365d no SUS (`aOR = 2,853, p = 0,007` pós-stent; `aOR = 3,535, p < 0,001` Todos IAM)** — evidência direta de risco competitivo de morte extra-hospitalar na ausência do SIM.
4. **SP4 — Escore Preditivo na Alta & Simulador Conservador SUS:** Regressão Logística L2 com 22 preditores pré-alta (zero vazamento) atinge `AUROC = 0,6220`, `Brier = 0,1356`, **Lift 1,69× no Top 10%** (`28,15%` vs `16,70%` basal) e estabilidade geográfica LORO (`0,571–0,620`). No simulador ancorado de forma conservadora em `RR = 0,72` (RCT) e `0,678` (crônico pré-2022), ampliar dupla terapia CEAF de `14,9%` para `70%` evita `~139–160` reinternações CV/ano (`R$ 1,05–1,20M` poupados vs `R$ 1,08M` investidos no CEAF — custo-neutro a economia líquida já no Ano 1).

---

## 5. Definições Operacionais Exatas (CID-10, SIGTAP e Regras Executadas no ETL)

Todas as regras abaixo foram implementadas e auditadas programaticamente em `src/etl/01_build_cohort.py` sobre a base **Nexus Cardiometabólico v2026.11** (`519.015` pacientes; `49.942.292` linhas em `eventos_2022..2025`; `9.227.471` linhas em `peso_altura`).

### 5.1 Internação Índice por IAM (`I21`) e Deduplicação do SIH
- **Auditoria de multiplicidade SIH:** `1.466.992` linhas brutas de `sih_sp` com `cidpri LIKE 'I21%'` correspondem a **`53.987` AIHs únicas** (razão **27,2 linhas/AIH**), com **zero divergência** em `val_tot_internacao` intra-AIH (`assert n_div_val == 0`). Toda contagem e soma financeira deduplica rigorosamente por `atendimento_id`.
- **Caso índice:** Primeira AIH distinta do `patient_id` com `cidpri LIKE 'I21%'`, idade válida **`18 ≤ nu_idade ≤ 115`** e `dt_atend` entre `2022-01-01` e `2025-08-31` (**`N = 37.198`** adultos; sensibilidade até `2025-12-31`: `N = 38.892`).
- **Estratificação etária:** `18–44` (`n = 2.173`), `45–54` (`n = 6.448`), `55–64` (`n = 12.159`), `65+` (`n = 16.418`), agregados em **Prematuro `<55` (`n = 8.621`; `23,18%`)** vs. **Clássico `≥55` (`n = 28.577`; `76,82%`)**.

### 5.2 Consolidação de Transferências Agudas (`≤7 dias`) vs. Reinternações Verdadeiras (`8–365d` / `91–365d`)
- **Achado empírico da auditoria (`audit_transfer_split.csv`):** Identificamos **`12.912` AIHs subsequentes nos dias `≤7`** (incluindo `1.921` sobrepostas) exibindo **`51,31%` de implante de stent**, **`86,81%` de CID cardiovascular** e custo total de **R$ 93,81 milhões** — contrastando fortemente com `15,73%` de stent nas AIHs de `91–365 dias` (`12.688` AIHs; `R$ 59,08M` todas causas; `R$ 35,26M` CV).
- **Regra executada:** Todas as AIHs com `dt_atend ≤ dt_saida_idx + 7 dias` são consolidadas no **episódio agudo índice**, capturando **`+3.705` pacientes** submetidos a implante de stent após transferência para hospital com hemodinâmica (elevando stent agudo de `40,52%` na AIH inicial para **`50,48%`**, `n = 18.777`, no episódio consolidado) e atualizando óbito do episódio agudo (`2,08%` na AIH inicial → `2,73%`, `n = 1.015`, no episódio consolidado) e `dt_saida` efetiva. Reinternações verdadeiras são medidas exclusivamente a partir do **Dia 8** (`8–30d`: `4.376` AIHs; `31–90d`: `5.704` AIHs; **Landmark `91–365d`**: `12.688` AIHs).

### 5.3 Subgrupo Pós-Stent Coronariano (Códigos SIGTAP Exatos — Indicação Classe IA)
Definido pela presença no episódio agudo consolidado (`0–7d`) de qualquer um dos seguintes códigos SIGTAP exatos em `proc_id` ou `sp_procrea`:
- **OPM Stent Farmacológico (DES):** `0702040614` (`has_des`: `n = 17.241`, `46,35%`).
- **OPM Stent Convencional (BMS):** `0702040533` (`has_bms`).
- **Procedimentos de Angioplastia com Stent:** `0406030030` (1 stent), `0406030022` (2 stents), `0406030073` (stent em enxerto/correlato). Total `has_stent = 18.777` (`50,48%`), dos quais **`17.429`** sobreviventes elegíveis à janela 90d e **`13.584`** elegíveis ao Landmark 1 ano.
- *(Mapeados adicionalmente para retrato/ajuste: Angioplastia primária `0406030049` [`20,14%`]; outras ICP `0406030014`/`0406030065`; e CRM `0406010927`, `0406010935`, `0406010943`, `0406010951`, `0406011206`, `0406010811`, `0406010706` [`7,75%`]).*

### 5.4 Pilares de Prevenção Secundária Especializada (`0–90 dias` pós-alta) e Granularidade Mensal SIA
Respeitando a data fixa no dia `01` do mês no SIA (`e.dt_atend >= date_trunc('month', dt_saida)` e `e.dt_atend <= dt_saida + INTERVAL 90 DAY` para Landmark 90d; e **último dia do mês de competência** como ativação conservadora no Cox Tempo-Dependente para zerar causalidade reversa intra-mês):
1. **Pilar 1 — Estatina de Alta Intensidade (`sia_am` / CEAF):** `0604360037` (*Atorvastatina 40 mg*) ou `0604360045` (*Atorvastatina 80 mg*).
2. **Pilar 2 — Antiagregante P2Y12 (`sia_am` / CEAF):** `0604330022` (*Clopidogrel 75 mg*).
3. **Pilar 3 — Consulta ou Teleconsulta Estrita com Cardiologista (`sia_bi`/`sia_ad`):** `0301010072` (*Consulta especializada*) ou `0301010307` (*Teleconsulta especializada*) **restritos a `nm_cboprof = 'Médico cardiologista'`**.
- **Regra anti-vazamento para comorbidades basais:** Como `cidsec == '0000'` em **100%** das AIHs de 2022–2025 e os flags `teve_*` de `pacientes.parquet` agregam eventos futuros (*look-ahead*), todas as comorbidades basais (`pre_dm`, `pre_has`, `pre_dic`, `pre_ic`, `pre_avc`, `pre_dap`, `pre_drc`, `pre_atorva`, `pre_clopi`) foram construídas **estritamente** a partir de eventos anteriores (`dt_atend < dt_adm_idx` no SIH; `dt_atend < date_trunc('month', dt_adm_idx)` no SIA).

### 5.5 Auditoria de Colisor Nexus (`is_prequal_strict3m` vs. Crônico Pré-2022 vs. Comparador Ativo)
- **Mecanismo comprovado empiricamente na coorte Nexus:** A regra de elegibilidade da base (`≥2` registros cardiometabólicos separados por `≥3 meses` em 2022–2025) cria viés de colisor ($E \to S \leftarrow Y$) nos `82,8%` de pacientes sem pré-qualificação pré-IAM: quem morre no 1º IAM raramente entra na tabela, rebaixando a letalidade bruta da AIH inicial para **`2,08%`** (`2,73%` no episódio consolidado). Quando restringimos à **subcoorte estritamente pré-qualificada** (`is_prequal_strict3m`: `≥2` datas cardiometabólicas separadas por `≥3 meses` estritamente antes do IAM em 2022–2025, `n = 4.556`), a letalidade intra-hospitalar salta imediatamente para **`8,36%` na AIH inicial e `10,93%` no episódio consolidado** — reproduzindo fielmente a letalidade real histórica do IAM no SUS (8–12%)!
- **Triangulação em 3 camadas anti-colisor:**
  1. **Subcoorte Crônica Pré-2022 (`pre_2022_any`, `n = 3.461` Pós-Stent Landmark; `n = 7.565` Todos IAM):** pacientes já vinculados à alta complexidade antes de 2022 (`aOR = 0,613`, `Cox aHR = 0,662`, `RR = 0,678`, `NNT = 14,8`).
  2. **Comparador Ativo (`2 drogas CEAF vs. 1 droga CEAF`, `n = 3.907` Pós-Stent; `n = 6.278` Todos IAM):** ambos os braços compartilham a mesma via de entrada/retenção administrativa no SIA-AM (`IPTW ATO aHR = 0,820, p = 0,059`; `Todos IAM aOR = 0,850, p = 0,061`).
  3. **Stress-Test Estrito Pré-Qualificado 2022–2025 (`n = 1.391` Pós-Stent Landmark; apenas `n = 127` em dupla terapia; `24,5%` com IC prévia):** desmascara o **risco competitivo de morte extra-hospitalar** na ausência do SIM — enquanto reinternação SIH atenua (`aOR = 1,364, p = 0,340`), a chance de **sobrevida/permanência verificada >365d no SUS** é drasticamente superior nos tratados (**Pós-Stent `aOR = 2,853 [1,329–6,122], p = 0,007`, `+11,2 pp`**; **Todos IAM `aOR = 3,535 [1,972–6,337], p < 0,001`, `+13,9 pp`**).

### 5.6 Limpeza Determinística de `peso_altura` (SIA-AM) e IMC
- **Regra executada:** Parse numérico rigoroso descartando zeros e valores não numéricos; filtro estrito de plausibilidade (**peso `25–300 kg`**, **altura `120–230 cm`**, **IMC `12–75 kg/m²`**); seleção da medição válida mais próxima do IAM índice para retrato fenotípico (`bmi_closest`, cobertura `47,2%`, `n = 17.558`: `50,2%` em `18–44`, `43,8%` em `65+`); e uso exclusivo de **`bmi_pre_only` (`competencia ≤ mês do IAM`)** no modelo preditivo de alta para garantir zero vazamento temporal.

### 5.7 Censura Administrativa Auditada (`2025-08-31`)
- A auditoria mensal (`audit_monthly_completeness.csv`) comprovou pico de `sia_am` em **`2025-08` (`258.506` linhas)** seguido de queda abrupta de **`-39,3%`** até `2025-12` (`156.922`), acompanhada de queda de **`-31,2%`** nas AIHs de IAM (`921 → 634`). Por isso, fixamos **censura administrativa principal em `2025-08-31`** (altas ≤ `2025-06-02` para adesão 90d; altas ≤ `2024-08-31` para Landmark `91–365d`), com sensibilidade na base completa até `2025-12-31` (`N = 38.892`; Pós-Stent Landmark `n = 15.354`, `aOR = 0,411 [0,346–0,489]`).

---

## 6. Plano de Análise Estatística (SAP) e Matriz Formal de Vieses

### 6.1 Fundamentação Metodológica e Stack Computacional Reprodutível
- **Pilar Epidemiológico:** **Fletcher, Fletcher & Fletcher (2014)** — hierarquia de acaso, vieses (seleção/colisor, aferição, tempo imortal) e confundimento; medidas absolutas de relevância clínica (**`RAR`** via *G-computation* marginal e **`NNT`**); riscos competitivos.
- **Pilar Bioestatístico Aplicado:** **Dancey & Reidy (2006/2019)** — separação rigorosa entre *p*-valor (trivialmente `<0,001` em `N = 37.198`) e tamanho de efeito (**`SMD`**, **`aOR`**, **`aHR`**, **`RAR`**, **`NNT`**); variáveis contínuas assimétricas (idade, IMC, custos AIH, permanência) descritas como **mediana [IIQ]** e testadas por Kruskal-Wallis / Mann-Whitney U.
- **Pilar Estatístico-Computacional:** **Louzada, Ferreira & Ramos (2026)** — reprodutibilidade integral em Python (`DuckDB`, `Polars`, `Statsmodels`, `Lifelines`, `Scikit-learn`), variância robusta sanduíche (HC3 / Lin-Wei), validação preditiva **temporal futura** + **geográfica LORO**, calibração e Brier score.
- **Pilar de Causalidade & Linkage:** **Oliveira et al. (*Pharmacoepidemiol Drug Saf* 2026;35(6):e70391)**; **Li, Morgan & Zaslavsky (*JASA* 2018)** e **Li & Li (*Biometrics* 2019)** para **IPTW Overlap Weighting (ATO)**; **Dafni (2011)** para Landmark; **VanderWeele & Ding (2017)** para **E-value**; **Lipsitch et al. (2010)** para controle negativo.

### 6.2 Inovação Causal Crítica — Por que IPTW Overlap Weighting (ATO) Superou o ATE Tradicional
- Antes da ponderação, o desequilíbrio entre tratados (2 drogas CEAF) e não tratados (0 drogas) no Pós-Stent era grave (`max |SMD| = 0,4058`, puxado por Centro-Oeste `0,4058`, Atorvastatina prévia `0,3677`, Nordeste `0,3545`, Raça Parda `0,3205`).
- O **IPTW ATE tradicional (truncado 1–99º)** falhou por violação estrutural de positividade (`max |SMD| = 0,3529`), pois no Norte (`0,0%` dupla CEAF) e Centro-Oeste (`<10`) quase nenhum paciente tem acesso à dupla terapia CEAF.
- Ao migrar para **Overlap Weighting (ATO: $w_1 = 1 - \hat{e}(X)$, $w_0 = \hat{e}(X)$)** — e sua extensão multinomial nas curvas Kaplan-Meier de 3 braços — alcançamos equilíbrio quase exato (**`max |SMD| = 0,0069 < 0,01` em 100% das 30 covariáveis basais**, 14× melhor que o limiar clássico `<0,10`), obtendo `aHR = 0,499 (IC 95%: 0,421–0,591; NNT = 12,1; E-value = 2,61)` e sobrevida livre de evento CV no Dia 365 de **`90,88%` vs. `82,88%`** (`Log-rank p < 0,001`, proporcionalidade Cox PH confirmada: `p_PH = 0,483`).

### 6.3 Matriz Formal de Vieses e Mitigações (Auditoria Completa)

| # | Viés / Ameaça à Validade | Achado Quantitativo Real na Base Nexus | Mitigação Executada e Resultado Verificado |
| :-: | :--- | :--- | :--- |
| **1** | **Seleção / Colisor Nexus** (`≥2` eventos sep. `≥3m`) | Letalidade AIH inicial bruta de `2,08%` (`2,73%` episódio) vs. **`8,36%` (`10,93%`)** na subcoorte estritamente pré-qualificada; superestimação na coorte global (`aOR = 0,443`) vs. RCT (`RR ≈ 0,72`). | **Triangulação em 3 camadas:** (i) Subcoorte Crônica Pré-2022 (`aOR = 0,613, aHR = 0,662, RR = 0,678, NNT = 14,8`); (ii) Comparador Ativo `2 vs 1` CEAF (`IPTW ATO aHR = 0,820, p = 0,059`); (iii) Stress-Test Estrito (`n = 1.391`) + ancoragem conservadora do simulador no **benchmark RCT (`RR = 0,72`)**. |
| **2** | **Tempo Imortal** (*Immortal Time Bias*) | Sobreviver até retirar APAC nos 90d gera viés pró-tratamento se alocado no basal. | **Landmark 90d** (`relógio inicia no Dia 91`, `aHR = 0,499`) + **Cox Tempo-Dependente Dia 8+** (`35.710` pacientes, `53.207` intervalos, ativação no fim do mês SIA, **`aHR = 0,429 [0,387–0,475]`**). |
| **3** | **Violação de Positividade Regional (IPTW)** | Dupla CEAF `0,0%` no Norte e `<10` no Centro-Oeste fez o ATE clássico falhar (`max |SMD| = 0,3529`). | **IPTW Overlap Weighting (ATO; Li et al., 2018):** reduziu **`max |SMD|` de `0,4058` para `0,0069` (<0,01)** em todas as 30 covariáveis. |
| **4** | **Transferências Agudas (`0–7d`)** | `12.912` AIHs em `≤7d` com `51,31%` de stent e `R$ 93,81M`. | Consolidação no episódio índice (`+3.705` stents recuperados); reinternações medidas apenas a partir do Dia 8 / Landmark `91–365d`. |
| **5** | **`cidsec` Vazio (`100%`) e Vazamento de `teve_*`** | `cidsec == '0000'` em 100% das AIHs 2022–2025; `teve_*` contém eventos futuros. | Comorbidades basais extraídas **estritamente pré-IAM** (`dt_atend < dt_adm_idx` SIH; `< mês IAM` SIA); sempre reportadas como **comorbidades registradas na alta complexidade**. |
| **6** | **Lag de Faturamento (Fim de 2025) & SIA Dia `01`** | Queda de `-39,3%` em `sia_am` e `-31,2%` em AIHs IAM após ago/2025. | **Censura administrativa em `2025-08-31`** + sensibilidade 2025 completo (`aOR = 0,411`); SIA tratado em meses de competência. |
| **7** | **Ausência do CBAF / Farmácia Popular** | AAS, Sinvastatina e compras privadas não constam no SIA-AM. | Exposição enquadrada como **prevenção especializada CEAF/SIA**; foco no subgrupo **Pós-Stent Classe IA** (onde Clopidogrel 75 mg e Atorvastatina 40/80 mg são exclusivos do CEAF); contaminação do grupo `0 pilares` tende ao nulo. |
| **8** | ***Healthy Adherer Bias* & Confundimento Não Mensurado** | Ausência de FEVE, troponina, LDL, tabagismo e renda. | **Controle Negativo Trauma (`S00–T98`) estritamente nulo** (**Pós-Stent `aOR = 1,039, p = 0,902`**; Todos IAM `aOR = 1,062, p = 0,776`) + **E-value** (`2,61` IPTW ATO; `1,87` Crônico Pré-2022). |
| **9** | **Ausência do SIM (Morte Extra-Hospitalar) & Privacidade** | Sem linkage com SIM (API OpenDATASUS retornou HTTP 403); células raras em UFs pequenas e raça indígena. | **Sobrevida Comprovada >365d (`aOR = 0,499`)** + prova direta de vantagem de retenção/sobrevida no Pré-Qualificado (**`aOR = 2,853–3,535`**) + **supressão `<10` e complementar na fonte** (0 violações auditadas). |

---

## 7. Arquitetura do Pôster A0 (9 Seções Oficiais) e Contagem Validada

O texto completo e validado programaticamente via Python encontra-se em `poster/texto_poster_validado.md`, rigorosamente enquadrado na geometria do template oficial (`84,1 × 118,9 cm`) e abaixo do limite de **3.500 caracteres com espaços** no corpo das seções (excluindo Título, Autores, Referências e Legendas):

| # | Bloco do Template Oficial | Conta nos 3.500? | Orçamento-Alvo | Figuras Acopladas (`outputs/figures/`, 300 DPI) |
| :-: | :--- | :---: | :---: | :--- |
| **0** | **Mensagem Principal** (`[7]`) | **Sim (conservador)** | ≤ 230 chars | Destaque tipográfico no topo (`!`) |
| **1** | **1. Contexto** (`[12]`) | **Sim** | ≤ 360 chars | — |
| **2** | **2. Pergunta de pesquisa** (`[17]`) | **Sim** | ≤ 430 chars | Estrutura explícita **P-I-C-O-T** |
| **3** | **3. Dados e métodos** (`[22]`) | **Sim** | ≤ 690 chars | Fluxo resumido da coorte (`N = 37.198 → 17.429 → 13.584`) |
| **4** | **4. Resultados** (`[27]`, coluna central `68,9 cm`) | **Sim** | ≤ 760 chars | **`fig2_regional_chasm`**, **`fig3_km_iptw_landmark`**, **`fig4_forest_sensitivity`**, **`fig5_ml_calibration_lift`** |
| **5** | **5. Retrato da afecção** (`[32]`, `22,1 cm`) | **Sim** | ≤ 410 chars | **`fig1_premature_mi_equity`** (Obesidade, Sexo×Idade, Raça) |
| **6** | **6. Discussão e limitações** (`[37]`) | **Sim** | ≤ 350 chars | — |
| **7** | **7. Conclusão** (`[42]`) | **Sim** | ≤ 210 chars | QR Code para Dashboard *Radar Pós-IAM Brasil* |
| **8** | **8. Referências** (`[47]`) | **NÃO (isento)** | Isento | 6 referências condensadas Vancouver |

*(Contagem exata validada em Python registrada na tabela de auditoria de `poster/texto_poster_validado.md`.)*

---

## 8. Referências Bibliográficas (Estilo Vancouver)

1. Oliveira JCB, Sarmento TTR, Rocha DMUP, Açakura EK, Ishibe GN, Castro CT, et al. Nexus: A Deterministic Linkage Framework for Constructing Longitudinal Real-World Data in Brazil's Public Health System. *Pharmacoepidemiol Drug Saf*. 2026;35(6):e70391. doi:10.1002/pds.70391.
2. Fletcher RH, Fletcher SW, Fletcher GS. *Epidemiologia Clínica: Elementos Essenciais*. 5ª ed. Porto Alegre: Artmed; 2014.
3. Dancey CP, Reidy J. *Estatística sem Matemática para Psicologia: Usando SPSS para Windows*. 3ª ed. Porto Alegre: Artmed; 2006. *(7ª ed. Porto Alegre: Penso; 2019).*
4. Louzada F, Ferreira PH, Ramos PL. *Estatística Básica com Suporte Computacional*. São Carlos: Ed. dos Autores; 2026. ISBN 978-65-02-13968-4.
5. Li F, Morgan KL, Zaslavsky AM. Balancing Covariates via Propensity Score Weighting. *J Am Stat Assoc*. 2018;113(521):390-400. doi:10.1080/01621459.2016.1260466.
6. Li F, Li F. Propensity score weighting for causal inference with multiple treatments. *Ann Appl Stat*. 2019;13(4):2389-2415. doi:10.1214/19-AOAS1282.
7. Dafni U. Landmark analysis at the 25-year landmark point. *Circ Cardiovasc Qual Outcomes*. 2011;4(3):363-371. doi:10.1161/CIRCOUTCOMES.110.957951.
8. VanderWeele TJ, Ding P. Sensitivity Analysis in Observational Research: Introducing the E-Value. *Ann Intern Med*. 2017;167(4):268-274. doi:10.7326/M16-2607.
9. Suissa S. Immortal time bias in pharmaco-epidemiology. *Am J Epidemiol*. 2008;167(4):492-499. doi:10.1093/aje/kwm324.
10. Lipsitch M, Tchetgen Tchetgen E, Cohen T. Negative controls: a tool for detecting confounding and bias in observational studies. *Epidemiology*. 2010;21(3):383-388. doi:10.1097/EDE.0b013e3181d61eeb.
11. Nicolau JC, Feitosa Filho GS, Petriz JL, Furtado RHM, Précoma DB, Lemke W, et al. Diretrizes da Sociedade Brasileira de Cardiologia sobre Angina Instável e Infarto Agudo do Miocárdio sem Supradesnível do Segmento ST – 2021. *Arq Bras Cardiol*. 2021;117(1):181-264. doi:10.36660/abc.20210180.
12. Piegas LS, Timerman A, Feitosa GS, Nicolau JC, Mattos LAP, Andrade MD, et al. V Diretriz da Sociedade Brasileira de Cardiologia sobre Tratamento do Infarto Agudo do Miocárdio com Supradesnível do Segmento ST. *Arq Bras Cardiol*. 2015;105(2 Supl 1):1-105. doi:10.5935/abc.20150107.
13. Byrne RA, Rossello X, Coughlan JJ, Barbato E, Berry C, Chieffo A, et al.; ESC Scientific Document Group. 2023 ESC Guidelines for the management of acute coronary syndromes. *Eur Heart J*. 2023;44(38):3720-3826. doi:10.1093/eurheartj/ehad191.
14. Rao SV, O'Donoghue ML, Ruel M, Rab T, Tamis-Holland JE, Alexander JH, et al. 2025 ACC/AHA/ACEP/NAEMSP/SCAI Guideline for the Management of Patients With Acute Coronary Syndromes. *Circulation*. 2025;151(13):e771-e862. doi:10.1161/CIR.0000000000001309.
15. Vaccarino V, Parsons L, Every NR, Barron HV, Krumholz HM. Sex-based differences in early mortality after myocardial infarction. *N Engl J Med*. 1999;341(4):217-225. doi:10.1056/NEJM199907223410401.
16. D'Onofrio G, Safdar B, Lichtman JH, Strait KM, Dreyer RP, Geda M, et al. Sex Differences in Reperfusion in Young Patients With ST-Segment-Elevation Myocardial Infarction: Results From the VIRGO Study. *Circulation*. 2015;131(15):1324-1332. doi:10.1161/CIRCULATIONAHA.114.012293.
17. Lichtman JH, Leifheit EC, Safdar B, Bao H, Krumholz HM, Lorenze NP, et al. Sex Differences in the Presentation and Perception of Symptoms Among Young Patients With Myocardial Infarction: Evidence from the VIRGO Study. *Circulation*. 2018;137(8):781-790. doi:10.1161/CIRCULATIONAHA.117.031650.
18. Yusuf S, Zhao F, Mehta SR, Chrolavicius S, Tognoni G, Fox KK; CURE Trial Investigators. Effects of clopidogrel in addition to aspirin in patients with acute coronary syndromes without ST-segment elevation. *N Engl J Med*. 2001;345(7):494-502. doi:10.1056/NEJMoa010746.
19. Cannon CP, Braunwald E, McCabe CH, Rader DJ, Rouleau JL, Belder R, et al. Intensive versus moderate lipid lowering with statins after acute coronary syndromes (PROVE IT–TIMI 22). *N Engl J Med*. 2004;350(15):1495-1504. doi:10.1056/NEJMoa040583.
20. Brasil. Ministério da Saúde. Protocolo Clínico e Diretrizes Terapêuticas (PCDT) da Dislipidemia e Diretrizes para Síndrome Coronariana Aguda — Componente Especializado da Assistência Farmacêutica (CEAF). Brasília: Ministério da Saúde / CONITEC; 2019–2024.


---

## Adendo de Mentoria — Linha de Cuidado SOCORRA! (Urgência/Pré-Hospitalar, Perfil Angioplastia vs. Clopidogrel e Diferença de Custos 12m)

Em resposta direta ao feedback da mentoria, adicionamos o módulo `src/analysis/05_mentor_prehospital_angio_vs_clopi.py`, incorporando explicitamente:
1. **Dicionário de Variáveis Pré-Hospitalares e de Urgência (`BPA-I` / `APAC`):** UPA (`0301060096`), Urgência com observação até 24h (`0301060029`), Urgência em atenção especializada (`0301060061`), Acolhimento com Classificação de Risco (`0301060118`), Troponina (`0202031209`), ECG (`0211020036`), Cateterismo ambulatorial (`0211020010`), Consulta prévia de Cardiologia e Transferência Inter-Hospitalar Aguda (`0–7d`).
2. **Estratificação Completa nas 5 Macrorregiões e 27 UFs** (`outputs/tables/table13_mentor_trajectories_by_region_uf.csv`, com supressão `<10` na fonte) e comorbidades basais sem vazamento (`pre_dm`, `pre_has`, `pre_dic`, `pre_ic`, `pre_avc`, `pre_dap`, `pre_drc`, `comorb_count`).
3. **Comparação das 4 Trajetórias Reais (`N = 33.774` em 90d; `N = 26.718` com custos 12 meses):**
   - **ICP + Clopidogrel (Combinada, `14,2%`):** custo agudo médio `R$ 9.681` (mediana `R$ 8.329`), custo pós-alta CV `91–365d` **`R$ 595`**, custo total CV 12m **`R$ 10.863`**, reinternação CV **`9,42%`**, óbito **`1,37%`**.
   - **Só Angioplastia sem Clopidogrel (`39,6%`):** custo agudo médio `R$ 8.914` (mediana `R$ 7.504`), custo pós-alta CV `91–365d` **`R$ 1.232` (+107%; `p < 0,001`)**, custo total CV 12m **`R$ 10.980`**, reinternação CV **`17,64%`**, óbito **`2,16%`**.
   - **Só Clopidogrel Clínico s/ ICP (`6,7%`):** mediana aguda **2,5× menor** (`R$ 2.981`, média `R$ 8.254`), custo pós-alta CV `R$ 1.165`, custo total CV 12m **`R$ 11.051`**, reinternação CV `12,21%`, óbito `2,35%`.
   - **Sem ICP e Sem Clopidogrel (`39,6%`):** mais feminino (`40,2%`) e comórbido (`33,4%`), custo pós-alta CV **`R$ 1.669` (2,8× maior)**, reinternação CV **`20,95%`**, óbito **`3,95%` (2,9× maior)**.
4. **Determinantes Pré-Hospitalares (Regressões Logísticas HC1):** Transferência aguda `0–7d` (`aOR = 2,059; p < 0,001`) e UPA/urgência no mês (`aOR = 1,258; p < 0,001`) impulsionam ICP; Troponina/ECG no mês (`aOR = 1,258; p < 0,001`) impulsiona Clopidogrel, enquanto a geografia do CEAF derruba Clopidogrel em 99% no Norte (`aOR = 0,010`) e 86% no Nordeste (`aOR = 0,139`).
