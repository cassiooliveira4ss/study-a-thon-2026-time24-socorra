# Texto Oficial Validado do Pôster Científico A0 — Time 24 (`24 socorra!`)

**Formato do Template Oficial:** A0 retrato (`84,1 × 118,9 cm`, 1 slide — `docs/referencias/Study-a-thon_2026_-_Template_de_poster.pptx`)  
**Regra Oficial de Limite de Caracteres:** Máximo de **3.500 caracteres com espaços** no corpo das seções (excluindo Título, Autores/Instituições, Referências e Legendas de Figuras).  
**Integração do Feedback da Mentoria:** Inclui explicitamente variáveis definidas, 5 regiões + 27 UFs, comorbidades pré-IAM, rede de urgência/emergência (**SOCORRA!** — UPA, classificação de risco, troponina/ECG, transferências `0–7d`), perfil comparativo **Angioplastia (ICP) vs. Clopidogrel**, diferença de custo hospitalar em 12 meses e valor público direto para o SUS.

---

## Blocos Fora da Cota de 3.500 Caracteres (Cabeçalho, Título e Autores)

### Rótulo do Time (`[1]`, Arial 28 pt)
```text
STUDY-A-THON 2026  ·  TIME 24 — 24 SOCORRA!
```

### Título (`[2]`, Arial 80 pt — otimizado para 2–3 linhas)
```text
Da Urgência ao Abismo Pós-IAM no SUS: Infarto Prematuro, Acesso a Angioplastia vs. Clopidogrel e Custos em 12 Meses
```

### Autores e Instituições (`[3]`, Arial 34 pt / 26 pt)
```text
Cássio Oliveira Cardoso¹ · Evandro Rorato Maciel Neubern Souza²
¹Faculdade de Medicina da Universidade de São Paulo (FMUSP — 5º ano) · ²Faculdade de Medicina de Marília (FAMEMA — 3º ano)
```

---

## Corpo Validado do Pôster (CONTA NO LIMITE DE 3.500 CARACTERES)

### Mensagem Principal (`[7]`, Cartão `!`, Arial 30–40 pt)
<!-- POSTER_BODY_START: Mensagem Principal -->
No SUS, 23,2% dos infartos ocorrem <55a (2,6× obesidade grave), transferências de urgência dobram a angioplastia (aOR 2,06), mas 59,9% dos pós-stent ficam sem CEAF em 90d — e unir ICP+Clopidogrel corta o custo pós-alta em 52% (custo-neutro em 12m).
<!-- POSTER_BODY_END: Mensagem Principal -->

### 1. Contexto (`[12]`, `21,6 × 12,4 cm`)
<!-- POSTER_BODY_START: 1. Contexto -->
O infarto agudo do miocárdio (IAM; CID-10 I21 ∈ I20–I25) lidera internações de alto custo no SUS. A ascensão do IAM prematuro (<55a) coexiste com gargalos da rede de urgência (UPA/transferências) e falhas na transição hospital–CEAF (atorvastatina 40/80 mg, clopidogrel 75 mg e cardiologista em 90d).
<!-- POSTER_BODY_END: 1. Contexto -->

### 2. Pergunta de pesquisa (`[17]`, `21,6 × 12,4 cm`)
<!-- POSTER_BODY_START: 2. Pergunta de pesquisa -->
P: Adultos ≥18a com 1º IAM (Nexus, N=37.198; <55 vs ≥55a; 5 regiões/27 UFs; comorbidades pré-IAM). I: Via pré-hospitalar (UPA/troponina/transferência 0–7d), ICP e pilares CEAF 0–90d (atorvastatina 40/80, clopidogrel, cardiologista). C: 0 pilares, Só ICP vs Só Clopidogrel e comparador ativo (2 vs 1). O: ICP/DES, reinternação CV (I20–I25, I50, I60–I69), óbito SIH e custos 12m. T: 2022–ago/2025; Landmark 91–365d.
<!-- POSTER_BODY_END: 2. Pergunta de pesquisa -->

### 3. Dados e métodos (`[22]`, `21,6 × 26,2 cm`)
<!-- POSTER_BODY_START: 3. Dados e métodos -->
Coorte longitudinal na Base Nexus (Precision Data; SIH/SIA DATASUS; Oliveira et al., 2026) em Python (DuckDB, Polars, Statsmodels, Lifelines, Scikit-learn). Rigor: censura 31/08/2025 (-39,3% APAC pós-ago/2025); deduplicação SIH por atendimento_id (27,2×); transferências 0–7d consolidadas (12.912 AIHs; R$93,8M); comorbidades e UPA/ECG pré-IAM sem vazamento (cidsec=0000); IMC limpo; supressão <10 na fonte. Modelos: logística HC1 (ICP vs Clopidogrel), Landmark 90d, IPTW Overlap ATO (max |SMD|=0,0069), Cox Dia 8+, Pré-2022, Controle Negativo (S00–T98), E-value e Logística L2 temporal/LORO (zero leakage).
<!-- POSTER_BODY_END: 3. Dados e métodos -->

### 4. Resultados (`[27]`, Coluna Central `21,6 × 68,9 cm` — acoplar Figs. 2, 3, 4 e 6)
<!-- POSTER_BODY_START: 4. Resultados -->
Urgência & Perfil ICP vs Clopidogrel (n=33.774): Transferência 0–7d (aOR 2,06) e UPA no mês (aOR 1,26) elevam ICP, enquanto IC/DRC prévias (aOR 0,53/0,73), sexo feminino (0,90), Pretos/Pardos (0,85) e Norte (0,62) reduzem; Clopidogrel cai 99% no Norte (aOR 0,01) e 86% no NE (0,14). Só ICP (39,6%) tem mais UPA/transferência e comorbidades (31,1%) que ICP+Clopi (14,2%; 14,9%). Pós-stent 90d (n=17.429): 59,9% 0 pilares (>96% Norte). IPTW ATO aHR 0,50 (IC95% 0,42–0,59; NNT 12,1; E-value 2,61; KM 90,9% vs 82,9%); Cox Dia 8+ 0,43; Pré-2022 0,66; S00–T98 nulo (aOR 1,04; p=0,902). Custos 12m: ICP+Clopi corta gasto pós-90d em 52% (R$595 vs R$1.232; p<0,001) e fecha 12m mais barato (R$10,9k vs R$11,0k Só ICP e R$11,1k Só Clopi). ML: AUROC 0,622; Lift 1,69×.
<!-- POSTER_BODY_END: 4. Resultados -->

### 5. Retrato da afecção (`[32]`, `21,6 × 22,1 cm` — acoplar Fig. 1)
<!-- POSTER_BODY_START: 5. Retrato da afecção -->
Dos 37.198 adultos (mediana 63a), 23,2% (8.621) têm <55a e 5,8% (2.173) 18–44a. Em 18–44a, obesidade é 36,1% (vs 19,9% em 65+) e grave 13,6% (2,6×; 16,7% mulheres jovens); 40,2% dos homens 18–44 não tinham registro prévio no SUS. Tripla iniquidade no stent: mulheres 18–44 (-8,4 pp DES; aOR 0,78), Pretos/Pardos (-8,7 pp; aOR 0,84) e Norte 36,4% vs Sul 64,8%. Reinfarto 91–365d iguala idosos (5,4% vs 5,3%; p=0,955).
<!-- POSTER_BODY_END: 5. Retrato da afecção -->

### 6. Discussão e limitações (`[37]`, `21,6 × 10,4 cm`)
<!-- POSTER_BODY_START: 6. Discussão e limitações -->
Demonstramos o colisor de entrada da Nexus (letalidade AIH 2,1% global vs 8,4% pré-qualificada) e o risco competitivo pela ausência do SIM (retenção >365d aOR 2,85–3,54). Limitações: sem APS/CBAF, Farmácia Popular, FEVE, troponina quantitativa ou tabagismo; achados aplicam-se à alta complexidade SUS, blindados por controle negativo e benchmark RCT (RR 0,72).
<!-- POSTER_BODY_END: 6. Discussão e limitações -->

### 7. Conclusão (`[42]`, `21,6 × 5,3 cm`)
<!-- POSTER_BODY_START: 7. Conclusão -->
Protocolo SOCORRA! no SUS — transferência ágil + alta assistida pós-ICP com LME/APAC de dupla CEAF e telecardiologia priorizada pelo Top 10% de risco — evita ~139–160 reinternações/ano com valor público custo-neutro no Ano 1.
<!-- POSTER_BODY_END: 7. Conclusão -->

---

## Blocos Fora da Cota de 3.500 Caracteres (Referências e Legendas das Figuras)

### 8. Referências (`[47]`, `21,6 × 4,3 cm` — Estilo Vancouver condensado; isento da cota)
```text
1. Oliveira JCB et al. Nexus: deterministic linkage framework in Brazil's SUS. Pharmacoepidemiol Drug Saf. 2026;35(6):e70391. doi:10.1002/pds.70391.
2. Fletcher RH, Fletcher SW, Fletcher GS. Epidemiologia Clínica. 5ª ed. Artmed; 2014.
3. Dancey CP, Reidy J. Estatística sem Matemática. 3ª ed. Artmed; 2006.
4. Louzada F, Ferreira PH, Ramos PL. Estatística Básica com Suporte Computacional. 2026.
5. Li F, Morgan KL, Zaslavsky AM. Balancing covariates via propensity score weighting. JASA. 2018;113:390-400.
6. VanderWeele TJ, Ding P. Sensitivity analysis: E-value. Ann Intern Med. 2017;167:268-274.
7. Byrne RA et al. 2023 ESC ACS Guidelines. Eur Heart J. 2023;44:3720-3826; Rao SV et al. 2025 ACC/AHA ACS. Circulation. 2025;151:e771-e862; D'Onofrio G et al. VIRGO. Circulation. 2015;131:1324-1332.
```

### Legendas das Figuras Científicas (`outputs/figures/`, 300 DPI — isentas da cota)
- **Figura 1 (`fig1_premature_mi_equity.png` — Cartão 5 `Retrato da afecção`):** *Perfil fenotípico e iniquidades agudas no 1º IAM (N=37.198, Nexus/DATASUS 2022–ago/2025).* Obesidade grave 2,6× maior em 18–44a (13,6% vs 5,2%), hiato de DES em mulheres 18–44 (-8,4 pp; aOR 0,78) e iniquidade racial (-8,7 pp em Pretos/Pardos; aOR 0,84). Células <10 suprimidas.
- **Figura 2 (`fig2_regional_chasm.png` — Cartão 4 `Resultados`):** *Dupla iniquidade territorial (5 regiões/27 UFs; Pós-Stent 0–90d, n=17.429).* Contraste entre stent agudo (36,4% Norte vs 64,8% Sul) e abismo de 0 pilares (>96% Norte, 85,9% CO, 81,6% NE vs 54,5% SE).
- **Figura 3 (`fig3_km_iptw_landmark.png` — Cartão 4 `Resultados`):** *Sobrevida livre de evento CV (IPTW Overlap ATO) e Love plot (max |SMD| = 0,0069 em 30 covariáveis).* Sobrevida Dia 365: 90,9% (2 drogas CEAF) vs 82,9% (0 drogas; aHR 0,50, NNT 12,1, Log-rank p<0,001).
- **Figura 4 (`fig4_forest_sensitivity.png` — Cartão 4 `Resultados`):** *Triangulação causal e controle negativo.* Consistência entre IPTW ATO (0,50), Cox Dia 8+ (0,43), Pré-2022 (0,66), Comparador Ativo (0,82) e controle negativo de trauma S00–T98 nulo (aOR 1,04, p=0,902).
- **Figura 6 (`fig6_mentor_prehospital_angio_vs_clopi_costs.png` — Cartão 4 `Resultados`):** *Linha de Cuidado SOCORRA! — Determinantes pré-hospitalares (Angioplastia vs. Clopidogrel) e diferença de custo hospitalar em 12 meses (N=26.718).* Transferência 0–7d (aOR 2,06) e UPA (1,26) impulsionam ICP; ICP+Clopidogrel corta o custo pós-90d em 52% (R$595 vs R$1.232) e encerra 12 meses com menor custo total (R$10,9k vs R$11,0k–11,1k).

---

## Auditoria Oficial da Contagem de Caracteres (Validada via Python)

| Seção do Corpo do Pôster | Caracteres (com espaços) | % da Cota (3.500) | Status |
| :--- | :---: | :---: | :---: |
| **Mensagem Principal** *(contada conservadoramente)* | **248** | 7,1% | OK |
| **1. Contexto** | **299** | 8,5% | OK |
| **2. Pergunta de pesquisa** | **413** | 11,8% | OK |
| **3. Dados e métodos** | **607** | 17,3% | OK |
| **4. Resultados** | **757** | 21,6% | OK |
| **5. Retrato da afecção** | **416** | 11,9% | OK |
| **6. Discussão e limitações** | **360** | 10,3% | OK |
| **7. Conclusão** | **225** | 6,4% | OK |
| **TOTAL CONSERVADOR (Mensagem Principal + Seções 1–7)** | **3.325** | **95,0%** | **APROVADO (folga = 175 chars)** |
| *Subtotal estrito (Seções 1–7 apenas)* | *3.077* | *87,9%* | *APROVADO (folga = 423 chars)* |
