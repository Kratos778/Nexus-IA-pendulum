# NEXUS AI 2.0 — Pendulum / Cart-Pole Agent

Agente de aprendizagem por reforço que controla um pêndulo invertido (Cart-Pole) no navegador.

## Visão

O NEXUS AI não é apenas um agente que sobrevive. Ele:

- Observa o estado físico `[x, v, θ, ω]`
- Decide ações através de uma rede neural
- Recebe feedback estruturado (positivo / negativo / neutro)
- Guarda memória de falhas com contexto
- Adapta a política e reduz a probabilidade de repetir erros semelhantes
- Permite editar estado inicial e parâmetros físicos para testar generalização

## Arquitetura Integrada

```
Estado inicial → Física → Observação → Rede Neural → Ação → Resultado → Feedback → Memória → Atualização
```

### Módulos

| Módulo | Responsabilidade |
|--------|------------------|
| **A**  | Estado editável (x, v, θ, ω) + cenários |
| **B**  | Física configurável (massa, comprimento, gravidade, força, atrito, Δt) |
| **C**  | Feedback estruturado + avaliação de aprendizagem |
| **D**  | Memória de experiências e falhas com penalização contextual |

## Stack

- **Vanilla JS** (sem framework) — roda direto no navegador
- Canvas 2D para simulação
- Rede neural 4→24→16→2 (REINFORCE)
- IndexedDB para persistência local
- Preparado para Supabase (sincronização de checkpoints e memória)

## Como rodar

1. Clone o repositório
2. Abra `index.html` em qualquer navegador moderno (ou use um servidor local simples)
3. Clique em **Treinar**

```bash
# Opcional — servidor local
npx serve .
```

## Estrutura do código

```
js/
├── main.js                 # Loop principal de integração
├── config.js               # Constantes e defaults
├── physics/cartpole.js     # Motor físico (Módulo B)
├── brain/network.js        # Rede neural
├── brain/reinforce.js      # Algoritmo REINFORCE
├── memory/experience.js    # Buffer de experiências (Módulo C)
├── memory/failure-memory.js# Memória de falhas (Módulo D)
├── state/editable-state.js # Estado editável (Módulo A)
├── ui/                     # Interface
├── persistence/            # IndexedDB + Supabase ready
└── utils/
```

## Critério de “aprendizado”

O agente só é considerado competente quando:

- Média ≥ 180 passos nos últimos 50 episódios de validação
- Taxa de sucesso ≥ 90%
- Mantém desempenho em condições iniciais e parâmetros físicos novos

## Roadmap imediato

- [x] Estrutura modular integrada
- [ ] Motor físico completo + edição de estado
- [ ] Rede + REINFORCE funcional
- [ ] Feedback + memória de falhas
- [ ] UI responsiva completa
- [ ] Persistência IndexedDB
- [ ] Avaliação de generalização
- [ ] Integração Supabase (opcional)

---

**NEXUS AI 2.0** — *Não basta sobreviver. O NEXUS deve medir o que aprendeu, recordar por que falhou e demonstrar que consegue agir melhor em condições novas.*
