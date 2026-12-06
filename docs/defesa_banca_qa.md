# Guia de Arguição — Banca Final de PhDs (Terça, 08/12/2026 às 19h00)

**Equipe:** Time 24 (`24 socorra!`) — **Cássio Oliveira Cardoso** (FMUSP, 5º ano) & **Evandro Rorato Maciel Neubern Souza** (FAMEMA, 3º ano)  
**Tema:** Cenário A — *Do Infarto Prematuro ao Abismo Pós-Stent em 90 Dias no SUS (Nexus Cardiometabólico, 2022–2025)*  
**Formato de Treino:** **14 perguntas de alta dificuldade** cobrindo Cardiologia, Endocrinologia, Saúde Pública, Epidemiologia Causal, Economia da Saúde e IA/Ciência de Dados, cada uma com **resposta falada cirúrgica de 20–30 segundos (~65–90 palavras)** e atalho exato das teclas **`1`–`5`** do Dashboard **Radar Pós-IAM Brasil**.  
**Status:** **Wave 2 — 100% Sincronizado** com `outputs/analise_estatistica_completa.md` e `outputs/dashboard_data/dashboard_data.json`.

---

## Coreografia da Dupla na Arguição ao Vivo

- **Cássio (FMUSP — Clínica, Cardiologia/Endocrinologia & Linha de Cuidado):** Responde prioritariamente perguntas clínicas, diretrizes pós-SCA/stent, cortes etários, obesidade grave/variáveis ausentes, transferências para hemodinâmica e aplicabilidade imediata no SUS.
- **Evandro (FAMEMA — Epidemiologia Causal, RWE/Nexus & ML/Dashboard):** Responde prioritariamente perguntas sobre colisor Nexus, Overlap Weighting (ATO), tempo imortal, E-value, controle negativo `S00–T98`, ausência de SIM, calibração/LORO do modelo preditivo e opera ao vivo os atalhos `1`–`5` no dashboard durante a resposta.
- **Regra dos 3 passos (20–30 s):** **(1) Validar a pertinência da crítica** → **(2) Mostrar a prova empírica já executada com 1–2 números exatos** → **(3) Concluir com o impacto na interpretação clínica ou gerencial**.

---

## As 14 Perguntas Mais Difíceis da Banca e Respostas Cirúrgicas (20–30 s)

### Q1. Ausência do CBAF (Sinvastatina, AAS, Betabloqueador, IECA/BRA) e Farmácia Popular
- **Avaliador:** Saúde Pública / Farmacoepidemiologia  
- **O que a banca testa:** Se vocês acham que "0 pilares" = "sem remédio algum" ou dominam a fronteira entre CBAF (APS) e CEAF (`sia_am`).  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (25 s):**  
  > *"Perfeita observação — por isso nunca chamamos '0 pilares' de 'sem medicação', mas de ausência de prevenção secundária especializada no SIA/CEAF. Restringimos a análise principal ao subgrupo **Pós-Stent Classe IA** (`n = 17.429`), onde **Clopidogrel 75 mg** e **Atorvastatina 40/80 mg** são ofertados no SUS **exclusivamente pelo CEAF**, sem substituto equivalente no CBAF. Além disso, eventual uso de sinvastatina na APS ou compra privada no grupo '0 pilares' **atenua o efeito para o nulo** — e o contraste brutal entre estados vizinhos (`46,9%` 0-pilar em SP vs. `87,6%` no RJ e `>96%` no Norte) confirma subtratamento estrutural real."*
- **Prova ao vivo no Dashboard:** Tecla **`2`** (*Mapa da Desigualdade*) → clicar em SP vs. RJ vs. PA.

---

### Q2. Ausência de Linkage com o SIM (Mortalidade Extra-Hospitalar e Risco Competitivo)
- **Avaliador:** Epidemiologia / Saúde Pública  
- **O que a banca testa:** Consciência sobre risco competitivo de morte domiciliar não capturada no SIH e transparência sobre dados externos.  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (28 s):**  
  > *"Sem linkage individual com o SIM — e sendo transparentes de que a API pública do OpenDATASUS retornou erro HTTP 403 durante a coleta — tratamos o óbito extra-hospitalar diretamente como **risco competitivo**. Primeiro, enquadramos o desfecho rigorosamente como reinternação CV ou óbito **intra-hospitalar**. Segundo, rodamos a sensibilidade de **Sobrevida Comprovada >365 dias** (`contact_after_365`), onde a proteção se manteve idêntica (`aOR = 0,499`, `p < 0,001`). Terceiro, no stress-test pré-qualificado (`n = 1.391`), tratados tiveram **2,85× a 3,54× maior chance de sobrevida/permanência verificada >365d no SUS** (`p = 0,007` e `p < 0,001`), provando justamente o papel do risco competitivo de morte fora do hospital."*
- **Prova ao vivo no Dashboard:** Tecla **`3`** (*Evidência RWE & Sobrevida*) → Forest Plot (linhas *Sobrevida Comprovada* e *Retenção >365d Pré-Qualif.*) + Tecla **`5`** (*Auditoria & Viés*).

---

### Q3. Mortalidade Índice Baixa (`2,08%` / `2,73%`) e Viés de Seleção / Colisor da Base Nexus
- **Avaliador:** Epidemiologia Clínica / Cardiologia  
- **O que a banca testa:** Se vocês detectaram por que a letalidade do IAM na Nexus é `2,08%` (e não os 8–12% históricos do SUS) e sabem quantificar o **viés de colisor** ($E \to S \leftarrow Y$).  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (30 s):**  
  > *"Essa é nossa principal contribuição metodológica. Como a coorte Nexus exige `≥2` registros cardiometabólicos separados por `≥3 meses`, quem morre no 1º IAM raramente entra na tabela — explicando a letalidade bruta de `2,08%` na AIH (`2,73%` no episódio) — e quem não retira APAC muitas vezes só entra na base porque reinternou, abrindo um **viés de colisor**. Quando restringimos à subcoorte **estritamente pré-qualificada antes do IAM** (`n = 4.556`), a letalidade salta imediatamente para **`8,36%` (`10,93%` no episódio)**, batendo a taxa real do SUS! Para reconciliar a efetividade sem colisor, triangulamos **Subcoorte Crônica Pré-2022 (`aOR = 0,613`, `aHR = 0,662`, `NNT = 14,8`)** e **Comparador Ativo `2 vs 1` droga CEAF (`IPTW ATO aHR = 0,820`)**, e ancoramos nosso simulador de forma conservadora em `RR = 0,72` de ensaios clínicos."*
- **Prova ao vivo no Dashboard:** Tecla **`3`** (*Evidência RWE*) → Forest Plot (bloco *Mitigação de Colisor*) + Tecla **`5`** (*Auditoria & Viés*).

---

### Q4. *Healthy Adherer Bias* (Viés do Usuário Saudável e Falha de Positividade no IPTW)
- **Avaliador:** Epidemiologia / Farmacoepidemiologia  
- **O que a banca testa:** Se a proteção observada de dupla terapia CEAF é apenas *healthy adherer bias* e se vocês checaram equilíbrio real de covariáveis no IPTW.  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (28 s):**  
  > *"Enfrentamos isso em quatro camadas. Primeiro, detectamos que o IPTW ATE clássico violava positividade (`max |SMD| = 0,3529`) porque Norte e Centro-Oeste têm acesso quase zero ao CEAF; migramos para **Overlap Weighting (ATO — Li, Morgan & Zaslavsky, *JASA* 2018)** e atingimos **`max |SMD| = 0,0069` (<0,01)** em todas as 30 covariáveis. Segundo, nosso **controle negativo de trauma (`S00–T98`)** foi estritamente nulo (`aOR = 1,039`, `p = 0,902`), refutando *healthy adherer bias* expressivo. Terceiro, o **Comparador Ativo (`2 vs 1` droga CEAF)** mantém o mesmo perfil de usuário do SIA-AM (`aHR = 0,820`). E quarto, o simulador usa o benchmark conservador de ECR (`RR = 0,72`)."*
- **Prova ao vivo no Dashboard:** Tecla **`3`** (*Evidência RWE*) → Love Plot (`max |SMD| = 0,0069`) + Controle Negativo no Forest Plot.

---

### Q5. Interpretação Prática do E-value (VanderWeele & Ding, 2017)
- **Avaliador:** Bioestatística / Epidemiologia  
- **O que a banca testa:** Se vocês interpretam o E-value corretamente (limiar quantitativo de confundimento não medido, sem alegar prova causal).  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (25 s):**  
  > *"O E-value não prova causalidade — ele mede a 'força' mínima que um confundidor não mensurado, como fração de ejeção ou renda, precisaria ter para anular o resultado. No nosso **IPTW Overlap ATO Pós-Stent** (`aHR = 0,499`), o E-value é **`2,61`** (`2,23` no limite do IC95%); na **subcoorte crônica pré-2022** (`aOR = 0,613`), é **`1,87`** (`1,35` no IC95%), aplicando inclusive conversão conservadora de escala quando a incidência excede 15%. Ou seja, um confundidor não medido precisaria associar-se **simultaneamente** a exposição e desfecho por ~`1,9×` a `2,6×`, **além** das 30 covariáveis já equilibradas com `|SMD| < 0,01`."*
- **Prova ao vivo no Dashboard:** Tecla **`3`** (*Evidência RWE*) → tabela interativa do Forest Plot (coluna `E-value`).

---

### Q6. Escolha e Interpretação do Controle Negativo (`CID-10 S00–T98` — Causas Externas / Traumas)
- **Avaliador:** Epidemiologia Causal  
- **O que a banca testa:** Domínio da lógica de falsificação de Lipsitch et al. (2010).  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (22 s):**  
  > *"Escolhemos internação por causas externas e traumas (`S00–T98`) porque atorvastatina e clopidogrel não previnem fraturas ou acidentes, mas compartilham a mesma estrutura potencial de viés comportamental e de captura no SIH. O resultado foi um nulo cirúrgico: **`aOR = 1,039` (`IC 95%: 0,561–1,927`, `p = 0,902`) no Pós-Stent** e **`aOR = 1,062` (`p = 0,776`) em Todos IAM** — contrastando com a redução de ~35–50% nos eventos cardiovasculares e fortalecendo a especificidade biológica do sinal."*
- **Prova ao vivo no Dashboard:** Tecla **`3`** (*Evidência RWE*) → linha destacada `Controle Negativo: Trauma S00–T98` no Forest Plot.

---

### Q7. Transferências Agudas (`0–7 dias`) vs. Reinternações Verdadeiras (`8–365` / `91–365 dias`)
- **Avaliador:** Cardiologia Intervencionista / Gestão Hospitalar  
- **O que a banca testa:** Conhecimento real do faturamento SIH/SUS em transferências inter-hospitalares para hemodinâmica.  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (25 s):**  
  > *"Nossa auditoria no SIH revelou um erro clássico que evitamos: nas **`12.912` AIHs ocorridas nos dias `0–7`** após a alta inicial (custo de **R$ 93,81 milhões**), **`51,31%` envolveram implante de stent** — contra apenas `15,73%` nas internações de `91–365 dias`! Eram transferências agudas de hospitais sem hemodinâmica para centros terciários. Consolidamos `0–7 dias` como **episódio agudo único** — recuperando **`+3.705` pacientes pós-stent** (elevando a taxa real de stent de `40,5%` para `50,5%`) — e medimos reinternações verdadeiras apenas a partir do **Dia 8** e no **Landmark 91–365d**."*
- **Prova ao vivo no Dashboard:** Tecla **`5`** (*Auditoria, Vieses & Governança*) → gráfico `Transferências 0–7d vs Reinternações`.

---

### Q8. Escolha dos Cortes Etários `<55` + `18–44` vs. Cortes Sexo-Específicos (`<55` H / `<65` M)
- **Avaliador:** Cardiologia / Endocrinologia  
- **O que a banca testa:** Coerência com a literatura (VIRGO) e evidência clínica de que o IAM prematuro não é benigno.  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (25 s):**  
  > *"Adotamos `<55 anos` para ambos os sexos alinhados ao estudo **VIRGO** (D'Onofrio/Lichtman, *Circulation*) justamente para comparar homens e mulheres na mesma faixa jovem e expor sem viés etário o paradoxo feminino: mulheres `18–44` tiveram **`-8,40 pp` menos stent farmacológico DES** (`aOR = 0,778`, `p = 0,011`). Paralelamente, desagregamos `18–44` (`5,84%`, `n = 2.173`), `45–54`, `55–64` e `65+` — revelando dois alertas clínicos: **obesidade grave 2,6× maior nos 18–44** e **taxa de reinfarto em 91–365d estatisticamente idêntica** entre `<55` e `≥55` (`5,4%` vs. `5,3%`, `p = 0,955`)."*
- **Prova ao vivo no Dashboard:** Tecla **`1`** (*Retrato & IAM Prematuro*) → gráfico `Idade × Sexo` e tabela de reinfarto.

---

### Q9. Ausência de Variáveis Clínicas Chave (FEVE, Troponina, IAMCSST/IAMSSST, LDL, Tabagismo, Esteroides Anabolizantes)
- **Avaliador:** Cardiologia / Endocrinologia  
- **O que a banca testa:** Humildade clínica frente a dados administrativos e reconhecimento de etiologias próprias do IAM jovem.  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (28 s):**  
  > *"Reconhecemos abertamente essa fronteira de toda base de faturamento DATASUS: não dispomos de fração de ejeção, troponina, supradesnível de ST, LDL basal, tabagismo, cocaína ou uso crescente de esteroides anabolizantes em adultos jovens — e `cidsec` está vazio em 100% do SIH. Ajustamos pelas proxies objetivas mais fortes disponíveis — **angioplastia primária (`0406030049`), tipo de stent (DES/BMS), CRM, UTI (`51,5%`), permanência e comorbidades estritamente pré-IAM** (sem usar `teve_*` futuros) — e calibramos confundimento não medido via **E-value (`1,87–2,61`)** e **controle negativo nulo (`p = 0,902`)**."*
- **Prova ao vivo no Dashboard:** Tecla **`5`** (*Auditoria & Viés*) → painel de auditoria `cidsec` + Tecla **`3`** → lista das 30 covariáveis no Love Plot.

---

### Q10. Qualidade do IMC (`peso_altura`) e Viés de Cobertura da Tabela APAC (`sia_am`)
- **Avaliador:** Endocrinologia / Ciência de Dados  
- **O que a banca testa:** Se a limpeza de `peso_altura` foi rigorosa e se há consciência de que a cobertura antropométrica vem do SIA-AM.  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (25 s):**  
  > *"Aplicamos filtro determinístico estrito sobre os 9,2 milhões de registros de `peso_altura`: peso **`25–300 kg`**, altura **`120–230 cm`** e **IMC `12–75 kg/m²`**, eliminando zeros, textos inválidos e inversões, além de usar exclusivamente `bmi_pre_only` no modelo preditivo para evitar vazamento. Reportamos transparentemente a **cobertura de IMC por estrato** (`47,2%` global; `50,2%` em `18–44` vs. `43,8%` em `65+`), reconhecendo a origem em APAC — e ainda assim o gradiente de obesidade grave (`13,58%` em `18–44`, `16,67%` em mulheres jovens vs. `5,19%` em `65+`, **2,6×**) é marcante e consistente com a clínica."*
- **Prova ao vivo no Dashboard:** Tecla **`1`** (*Retrato & IAM Prematuro*) → barras de obesidade e obesidade grave + nota de cobertura.

---

### Q11. Viés de Tempo Imortal (*Immortal Time Bias*), Causalidade Reversa Intra-Mês e Censura `2025-08-31`
- **Avaliador:** Epidemiologia / Bioestatística  
- **O que a banca testa:** Rigor contra os três erros temporais clássicos no SIA/SIH: tempo imortal, dia `01` do SIA e lag de faturamento no fim de 2025.  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (28 s):**  
  > *"Eliminamos os três erros temporais na arquitetura do ETL. Primeiro, auditamos o volume mensal e comprovamos queda abrupta de **`-39,3%` nas APACs** após agosto/2025 — fixando **censura administrativa em `31/08/2025`** (com sensibilidade até dez/2025, `aOR = 0,411`). Segundo, contra **tempo imortal**, combinamos **Landmark aos 90 dias** (`aHR = 0,499`, `p_PH = 0,483`) com **Cox Tempo-Dependente desde o Dia 8** (`35.710` sobreviventes, `53.207` intervalos, **`aHR = 0,429`**). Terceiro, como o SIA carimba dia `01`, ativamos a exposição no Cox apenas no **último dia do mês de competência**, zerando causalidade reversa intra-mês."*
- **Prova ao vivo no Dashboard:** Tecla **`5`** (*Auditoria & Viés*) → série mensal `monthly_completeness` com zona censurada pós-ago/2025.

---

### Q12. Realismo Econômico do Simulador: Custo do CEAF vs. Economia Hospitalar (RCT vs. Pré-2022)
- **Avaliador:** Economia da Saúde / Gestão SUS  
- **O que a banca testa:** Se vocês inflaram a economia usando o `aHR = 0,50` da coorte global ou usaram premissas conservadoras defensáveis.  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (28 s):**  
  > *"Fomos deliberadamente conservadores: **jamais** usamos o `aHR = 0,50` bruto no simulador. Ancoramos o cálculo contrafactual em dois cenários transparentes: o **benchmark conservador de ECRs (`RR = 0,72`, CURE/PROVE-IT)** e nossa **subcoorte crônica pré-2022 (`RR = 0,678`)**. Entre `5.101` sobreviventes pós-stent/ano na coorte, elevar a dupla terapia CEAF de `14,9%` para `70%` (`+2.812` pacientes/ano) custa cerca de **R$ 1,08 milhão/ano** (`R$ 32/mês × 12`), evitando **`~139` a `160` reinternações CV/ano** a **R$ 7.530/AIH** — ou **R$ 1,05 a R$ 1,20 milhão/ano poupados**, tornando o programa **custo-neutro a autossustentável já no Ano 1**, sem sequer somar vidas e anos produtivos salvos nos jovens!"*
- **Prova ao vivo no Dashboard:** Tecla **`4`** (*Simulador SUS & Risco na Alta*) → arrastar slider para `70%` e alternar `Benchmark RCT (RR 0,72)` vs `Crônico Pré-2022 (RR 0,678)`.

---

### Q13. Desempenho, Calibração, Zero *Leakage* e Generalização Geográfica (LORO) do Modelo Preditivo
- **Avaliador:** Ciência de Dados / IA em Saúde  
- **O que a banca testa:** Por que `AUROC = 0,62` é honesto em dados administrativos sem vazamento, se a calibração e o Lift são úteis na prática, e se generaliza fora do Sudeste.  
- **Porta-voz:** Evandro  
- **Resposta cirúrgica (30 s):**  
  > *"Preferimos **honestidade com zero vazamento** a um AUROC inflado por *leakage*: usamos exclusivamente 22 preditores conhecidos até a alta hospitalar (nenhuma APAC futura, nenhuma flag `teve_*`). Na validação temporal futura (`2022–2023` → `2024`, `n = 6.749`), a **Regressão Logística L2** (`AUROC = 0,6220`, `PR-AUC = 0,2383`, `Brier = 0,1356`) igualou o `HistGradientBoosting` (`0,6190`), mas com **calibração precisa** e **Lift de 1,69× no Top 10%** (`28,15%` de risco observado vs. `16,70%` basal) — ideal para triagem de busca ativa. Na validação geográfica ***Leave-One-Region-Out***, transportou de forma estável fora do Sudeste (`AUROC = 0,571–0,620`, atingindo `0,620` no Centro-Oeste e `0,617` no Norte)."*
- **Prova ao vivo no Dashboard:** Tecla **`4`** (*Simulador & Risco na Alta*) → curva de calibração, Lift Top 10% e validação LORO + teste ao vivo da Calculadora de Alta.

---

### Q14. Aplicabilidade Imediata no SUS ("O que o Gestor Faz na Segunda-Feira de Manhã?")
- **Avaliador:** Saúde Pública / Gestão SUS / Banca Executiva Dasa  
- **O que a banca testa:** Tradução concreta em política pública executável usando instrumentos que o SUS já possui hoje.  
- **Porta-voz:** Cássio  
- **Resposta cirúrgica (28 s):**  
  > *"Nossa intervenção exige **zero lei nova e zero tecnologia cara** — usa mecanismos que o SUS já financia hoje. Primeiro, **Protocolo de Alta Assistida Pós-Stent**: o hospital terciário que implantou o stent (em um episódio que já custou **R$ 304M** somando AIH índice + transferências `0–7d`) emite o **LME/APAC pré-preenchido de Atorvastatina 40/80 mg + Clopidogrel 75 mg** na saída hospitalar, atacando diretamente o abismo de **`59,9%` sem pilares**. Segundo, rodar nossa **Calculadora de Alta** para priorizar o **Top 10% de risco (`28,2%` de evento)** para **telecardiologia SIGTAP (`0301010307`) em 30 dias**, começando pelos estados críticos no mapa — Norte (`>96%`), Centro-Oeste (`85,9%`) e Nordeste (`81,6%`)."*
- **Prova ao vivo no Dashboard:** Tecla **`2`** (*Mapa 27 UFs*) → clicar em estado crítico → Tecla **`4`** (*Calculadora de Alta* + *Simulador*).

---

## Regras de Ouro e Blindagem Terminológica (Anti-Escorregões em Banca)

### 1. O que NUNCA dizer vs. Como dizer como PhD
| Nunca Dizer (Armadilha) | Sempre Dizer (Rigor de RWE / Fletcher & Fletcher) |
| :--- | :--- |
| *"Provamos causalmente que a dupla terapia reduz em 50% as reinternações..."* | *"Nos modelos globais IPTW ATO (`aHR 0,50`), a redução aparente é forte, mas nossa própria auditoria de colisor mostrou superestimação parcial; na triangulação conservadora (Pré-2022 `RR 0,68`, Comparador Ativo `aHR 0,82` e benchmark RCT `RR 0,72`), o ganho clínico permanece robusto e custo-efetivo."* |
| *"A incidência de IAM jovem no Brasil é de 23,2%..."* | *"Na coorte nacional de alta complexidade do SUS (Nexus Cardiometabólico, `N = 37.198`), `23,18%` das internações por 1º IAM ocorreram em adultos `<55 anos`."* |
| *"X% dos pacientes têm diabetes/hipertensão..."* | *"X% apresentam diabetes/hipertensão **registrada na alta complexidade pré-IAM** (lembrando que `cidsec` é 100% vazio e APS não integra a Nexus)."* |
| *"59,9% saíram sem nenhum medicamento..."* | *"`59,88%` dos pacientes pós-stent não tiveram dispensação dos **3 pilares especializados mensuráveis no SIA/CEAF** nos 90 dias pós-alta (onde Clopidogrel e Atorvastatina 40/80 mg são exclusivos do CEAF)."* |
| *"Temos dados do SIM no dashboard..."* | *"A Nexus não possui linkage com o SIM e a API OpenDATASUS retornou erro HTTP 403; mitigamos com sensibilidade de sobrevida comprovada (`contact_after_365`, `aOR = 0,499`) e prova direta de retenção >365d no stress-test pré-qualificado (`aOR = 2,85–3,54`)."* |

### 2. Cartão de Bolso — 6 Números-Âncora para Ter na Ponta da Língua
1. **Coorte & Prematuro:** **`37.198`** 1º IAM (`23,18%` `<55`; `5,84%` `18–44`); obesidade grave **`13,58%`** vs **`5,19%`** (**`2,6×`**); `40,18%` dos homens `18–44` sem registro prévio; reinfarto 91–365d **igual** (`5,4%` vs `5,3%`, `p = 0,955`).
2. **Tripla Iniquidade Aguda:** Mulheres `18–44` **`-8,40 pp`** DES (`aOR = 0,778, p = 0,011`); Pretos/Pardos **`-8,68 pp`** stent (`aOR = 0,842, p < 0,001`); Norte **`36,38%`** vs Sul **`64,81%`** (`aOR = 2,086`).
3. **Transferências & Abismo 90d:** `12.912` AIHs `≤7d` (`51,31%` stent, `R$ 93,81M`) → **`17.429`** pós-stent 90d: **`59,88%`** `0 pilares`, **`14,87%`** dupla CEAF, **`1,31%`** 3 pilares (`>96%` 0-pilar no Norte).
4. **Triangulação Causal:** IPTW Overlap ATO **`max |SMD| = 0,0069`**, `aHR = 0,499`, `NNT = 12,1`, `E-value = 2,61`, KM Dia 365 **`90,88%` vs `82,88%`**; Cox tempo-dependente **`aHR = 0,429`**; Controle Negativo Trauma `S00–T98` **`aOR = 1,039, p = 0,902`**; Crônico Pré-2022 **`aOR = 0,613 / aHR = 0,662 / NNT = 14,8`**; Comparador Ativo **`aHR = 0,820`**; Stress-Test Colisor sobrevida/retenção **`aOR = 2,853–3,535`**.
5. **Escore Preditivo (Zero Leakage):** Logística L2 Temporal **`AUROC = 0,6220`**, `Brier = 0,1356`, **Lift Top 10% `1,69×`** (`28,15%` vs `16,70%`), LORO Geográfico **`0,571–0,620`**.
6. **Custos & Simulador Conservador:** Índice `R$ 210,45M` + Transferências `R$ 93,81M` + Reinternações Landmark `R$ 35,26M` (`76,30%` em 0 pilares; `R$ 7.530`/AIH) → ampliar dupla CEAF para `70%` evita **`~139–160` reinternações/ano** (`R$ 1,05–1,20M` vs `R$ 1,08M` CEAF = custo-neutro/economia líquida já no Ano 1).


---

## Adendo de Mentoria — Perguntas Extras sobre Urgência/Pré-Hospitalar (SOCORRA!), Angioplastia vs. Clopidogrel e Custos SUS

### Q15. Quais fatores do pré-hospitalar determinam quem vai para Angioplastia vs. Clopidogrel, e qual o perfil clínico distinto desses pacientes?
- **Avaliador típico:** Mentor clínico / Cardiologista / Gestor de Rede de Urgência & Emergência (RUE/SUS).
- **Fala cirúrgica (25s — Cássio):** *"Primeiro, clinicamente ICP e Clopidogrel não são excludentes — pós-stent exige dupla antiagregação Classe IA. No SUS real, porém, emergem 4 trajetórias (`N = 33.774`): transferência aguda `0–7d` (`aOR 2,06`) e UPA/urgência no mês (`aOR 1,26`) impulsionam a angioplastia, enquanto IC (`aOR 0,53`), DRC (`0,73`), sexo feminino (`0,90`), Pretos/Pardos (`0,85`) e Norte (`0,62`) reduzem ICP. Já o Clopidogrel CEAF depende de diagnóstico rápido pré-hospitalar (troponina/ECG `aOR 1,26`), mas colapsa por geografia — cai 99% no Norte (`aOR 0,01`) e 86% no Nordeste (`0,14`). Assim, `Só Angioplastia` (`39,6%`) é mais transferido pela urgência e tem mais comorbidades (`31,1%`), mas perde o seguimento CEAF."*
- **Prova ao vivo no Dashboard:** **Aba `3` (`Urgência, ICP × Clopidogrel & Custos`)** — alternar entre os modelos `Angioplastia (ICP)`, `Clopidogrel CEAF` e `Só ICP vs Só Clopi` + Tabela de Perfil Epidemiológico.

### Q16. Qual a diferença real de custo hospitalar gerada por cada trajetória no SUS — e qual o valor público direto do projeto?
- **Avaliador típico:** Gestor SUS / Economia da Saúde / Dasa / Myralis.
- **Fala cirúrgica (25s — Evandro):** *"Na internação aguda, a mediana da estratégia clínica `Só Clopidogrel` é 2,5× menor que a angioplastia (`R$ 2.981` vs. `R$ 7.504–8.329`), mas em 12 meses o custo hospitalar médio total se iguala (`R$ 11.051` vs. `R$ 10.863`). O choque de valor público está nos **39,6% (`13.375` pacientes) que fazem Angioplastia SEM Clopidogrel**: o SUS investe `R$ 8.914` na ICP, mas paga `R$ 1.232/paciente` em reinternações pós-90d — mais que o dobro dos `R$ 595` de quem recebe `ICP + Clopidogrel` (`−52%; p < 0,001`). Ou seja, completar a linha **SOCORRA!** com alta assistida + LME/APAC pré-preenchida faz a estratégia combinada encerrar o ano **mais barata** no hospital com metade das reinternações!"*
- **Prova ao vivo no Dashboard:** **Aba `3` (Custos Empilhados 12m + Painel 5 Regiões / 27 UFs)** e **Aba `5` (Simulador SUS)**.
