# Study-a-thon RWE Brasil 2026 — Time 24 (`24 socorra!`)

Repositório oficial de pesquisa, engenharia de dados, análise estatística, dashboard interativo e pôster científico do **Time 24 (`24 socorra!`)** no **Study-a-thon Dasa 2026** (saúde cardiovascular/cardiometabólica com dados públicos do DATASUS).

---

## Prazos e Entregas

- **Entrega Fase 1 (Segunda, 07/12/2026 até 17h00):**
  1. **Pôster científico (PDF):** formato A0 retrato (`84,1 x 118,9 cm`), limite máximo de **3.500 caracteres com espaços** no corpo das seções (sem contar título, autores, referências e legendas).
  2. **Vídeo de até 1 minuto:** demonstração do dashboard e seus principais insights/interatividade.
- **Fase Final (Terça, 08/12/2026 às 19h00):** apresentação do pôster + demonstração **ao vivo** do dashboard (até 20 equipes finalistas).
- **Premiação Presencial (Quarta, 09/12/2026, São Paulo/SP):** presença obrigatória de ao menos 1 integrante da equipe finalista.

---

## Critérios de Pontuação — Fase 1 (70 pontos)

| Critério | Pontuação | Ordem de Desempate |
| --- | :---: | :---: |
| **Dados e método** | 20 pts | **1º** |
| **Dashboard** *(inclui o vídeo de 1 min)* | 20 pts | **2º** |
| **Achados** | 15 pts | **3º** |
| **Pergunta de pesquisa (PICOT)** | 10 pts | **4º** |
| **Equipe** | 5 pts | **5º** |

---

## Escopo Obrigatório de CID-10 (14 Grupos Permitidos)

A doença focal (população ou desfecho) deve obrigatoriamente pertencer a um ou mais dos 14 grupos abaixo:

- `E10–E14`: Diabetes mellitus
- `E65–E68`: Obesidade e outras formas de hiperalimentação
- `K76.0`: Esteatose hepática não classificada em outra parte
- `K75.8`: Esteato-hepatite não alcoólica (NASH)
- `E28.2`: Síndrome dos ovários policísticos
- `I00–I02`: Febre reumática aguda
- `I05–I09`: Doenças reumáticas crônicas do coração
- `I10–I15`: Doenças hipertensivas
- `I20–I25`: Doenças isquêmicas do coração
- `I30–I52`: Outras formas de doença do coração
- `I60–I69`: Doenças cerebrovasculares
- `I70–I79`: Doenças das artérias, das arteríolas e dos capilares
- `I80–I89`: Doenças das veias, dos vasos linfáticos e dos gânglios linfáticos
- `I95–I99`: Outros transtornos do aparelho circulatório

---

## Cuidados Metodológicos Obrigatórios (Base Nexus Cardiometabólico)

1. **Cobertura assistencial:** cobre apenas **atenção ambulatorial de alta complexidade (SIA) + internações hospitalares (SIH)**. Atenção básica está ausente — **não** estimar incidência ou prevalência populacional geral.
2. **Codificação de CID-10:** reflete faturamento/autorização; **~36% dos registros não têm CID** (ausência de CID ≠ ausência de doença). Comorbidades secundárias no SIH são subnotificadas: reportar sempre como **"comorbidade registrada"** após medir completude.
3. **Granularidade temporal no SIA:** datas ambulatoriais são mensais (sempre dia `01`). Medir intervalos ambulatoriais em **meses**, nunca em dias.
4. **Múltiplas linhas por internação no SIH:** uma internação gera múltiplas linhas — contar `atendimento_id` distintos e **nunca somar `val_tot_internacao` linha a linha**.
5. **Peso e altura (APAC):** vêm como texto, com duplicatas, zeros e valores fora de faixa — aplicar regras explícitas de limpeza antes de calcular IMC.
6. **Privacidade e citação:** publicar apenas dados agregados, **suprimir células com `< 10` indivíduos** e citar a fonte metodológica (Oliveira et al., *Pharmacoepidemiology and Drug Safety*, 2026; `doi:10.1002/pds.70391`).

---

## Estrutura do Repositório

```text
STUDY-A-THON/
├── docs/referencias/       # Guias, artigos, template de pôster e dicionários
├── data/
│   ├── raw/                # Parquets originais (ignorados no git)
│   └── processed/          # Coortes analíticas e DuckDB (ignorados no git)
├── src/
│   ├── etl/                # Ingestão, limpeza e construção de coorte
│   ├── analysis/           # Modelos estatísticos, regressões, sobrevivência
│   └── viz/                # Figuras de publicação e exports para o dashboard
├── outputs/
│   ├── figures/            # Gráficos (PNG/SVG) para pôster e relatório
│   ├── tables/             # Tabelas descritivas e resultados de modelos
│   └── dashboard_data/     # JSON/CSV agregados (células >= 10) para o dashboard
├── poster/                 # Fontes e PDF final do pôster A0
├── dashboard/              # Aplicação interativa do dashboard (Entrega B)
└── video/                  # Roteiro e gravação do vídeo de 1 min
```
