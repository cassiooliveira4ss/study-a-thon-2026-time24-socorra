# Roteiro Oficial do Vídeo de 1 Minuto — Dashboard "Radar Pós-IAM Brasil"

**Equipe:** Time 24 — `24 socorra!` (Cássio Oliveira Cardoso · FMUSP | Evandro Rorato Maciel Neubern Souza · FAMEMA)  
**Duração Alvo:** **56 segundos** *(folga segura de 4s abaixo do teto de 60s — critério Dashboard = 20 pts, 2º desempate!)*  
**Ritmo:** ~140 palavras (~2,5 palavras/segundo — claro, seguro e sem correria)  
**Setup de Gravação:** Chrome em tela cheia (`1920×1080`, zoom `100%`), dashboard aberto em `http://localhost:5173` (ou preview), microfone limpo, transição instantânea pelas **teclas `1`, `2`, `3`, `4`, `5`** do teclado!

---

## Cronograma Segundo a Segundo & Coreografia no Dashboard

### CENA 1 (`00s – 11s`) · Aba `1` (`Retrato & IAM Prematuro`) — O Gancho
- **Ação na tela:** Começar já na **Aba 1**, passando o mouse nos 4 KPI cards e clicando no alternador **Obesidade IMC ≥30 / ≥35** e **Reinfarto 91–365d**.
- **Narração (Cássio):**  
  > *"O infarto no SUS não é só do idoso: **23% ocorrem antes dos 55 anos**, com **2,6 vezes mais obesidade grave** em jovens, **menos stent farmacológico em mulheres jovens e pretos ou pardos** — e jovens **reinfartam tanto quanto idosos** em 1 ano."*

### CENA 2 (`11s – 23s`) · Tecla `2` (`Mapa da Desigualdade · 27 UFs`) — O Abismo Territorial
- **Ação na tela:** Apertar tecla **`2`**. Mostrar o mapa coroplético do Brasil em **Abismo 0-Pilar Pós-Stent**, passar o mouse em um estado do **Norte** (`>96%`) e comparar com **São Paulo/Sul**, alternando rapidamente para **Taxa de Stent no IAM**.
- **Narração (Evandro):**  
  > *"No mapa das 27 UFs, a iniquidade é dupla: enquanto o Sul coloca stent em **65%** dos infartos contra **36%** no Norte, **60% dos pacientes pós-stent** saem sem nenhum pilar especializado em 90 dias — chegando a **mais de 96% no Norte**."*

### CENA 3 (`23s – 36s`) · Tecla `3` (`Urgência, ICP × Clopidogrel & Custos · SOCORRA!`) — Urgência & Custos
- **Ação na tela:** Apertar tecla **`3`**. Mostrar o gráfico empilhado de **Custos Hospitalares em 12 Meses** (`ICP+Clopi` R$ 10,9k vs `Só ICP` R$ 11,0k e `Só Clopi` R$ 11,1k) e alternar os determinantes **Angioplastia (ICP)** → **Clopidogrel CEAF**.
- **Narração (Cássio):**  
  > *"Na linha de urgência **SOCORRA!**, transferência aguda e passagem por UPA dobram a chance de angioplastia — mas **40% fazem angioplastia sem Clopidogrel**. Unir os dois corta o custo de reinternação em **52%** e fecha o ano **mais barato** para o SUS."*

### CENA 4 (`36s – 45s`) · Tecla `4` (`Evidência RWE & Sobrevida`) — Rigor Estatístico
- **Ação na tela:** Apertar tecla **`4`**. Mostrar as curvas **Kaplan-Meier IPTW Overlap** (`90,9%` vs `82,9%`), descer 1 segundo até o **Forest Plot** destacando o **Controle Negativo de Trauma S00–T98 nulo (`p = 0,90`)** e **Love Plot (`max |SMD| = 0,007`)**.
- **Narração (Evandro):**  
  > *"Com ponderação IPTW Overlap de balanço quase exato, dupla terapia CEAF reduz eventos cardiovasculares pela metade (**aHR 0,50; NNT 12**) — com controle negativo de trauma estritamente nulo."*

### CENA 5 (`45s – 57s`) · Tecla `5` (`Simulador SUS & Risco na Alta`) — Valor Público Acionável
- **Ação na tela:** Apertar tecla **`5`**. Arrastar o **slider da Meta de Dupla Terapia CEAF** para **`70%`** (mostrando `~139–160` reinternações evitadas e ROI custo-neutro/economia líquida no Ano 1!) e clicar no preset **Alto Risco** da **Calculadora Clínica de Alta** (22 variáveis validadas).
- **Narração (Cássio):**  
  > *"No nosso **Simulador SUS**, elevar a dupla terapia para **70%** evita **140 a 160 reinternações por ano** de forma custo-neutra já no Ano 1 — e a **Calculadora de Alta** prioriza quem mais precisa. **Time 24 — 24 socorra!**: salvando o coração do Brasil antes, durante e depois do infarto."*

---

## Checklist Técnico Pré-Gravação
- [ ] Iniciar servidor local fora da sandbox (`npm run dev --prefix dashboard` ou `npm run preview --prefix dashboard`) e abrir em `1920×1080` sem barra de favoritos.
- [ ] Testar as teclas **`1 → 2 → 3 → 4 → 5`** uma vez antes de gravar para confirmar fluidez zero-lag.
- [ ] Conferir que o arquivo final `.mp4` tem **≤ 60 segundos** (ideal: `55–58s`), áudio limpo sem ruído de fundo e legendas/gráficos legíveis mesmo em tela pequena.
