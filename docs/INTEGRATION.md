# Integração dos Módulos A + B + C + D

## Ciclo de execução (main.js)

```
1. Ler estado (editável ou aleatório)     ← Módulo A
2. Forward da rede neural
3. Ajustar probs com memória de falhas    ← Módulo D
4. Selecionar ação (amostragem)
5. Ambiente.step(action)                  ← Módulo B
6. Registar experiência + outcome         ← Módulo C
7. Se NEGATIVO → memorizar falha          ← Módulo D
8. No fim do episódio → REINFORCE update
9. Persistência periódica (IndexedDB)
```

## Como testar cada módulo

### Módulo A (Estado editável)
1. Pause o treino
2. Altere θ para 8° e x para 0.5
3. Clique em **Aplicar Estado**
4. A simulação deve começar exatamente nessa posição

### Módulo B (Física)
1. Pause
2. Mude a gravidade para 15 ou o comprimento para 0.8
3. Clique em **Aplicar Física**
4. O comportamento do pêndulo deve mudar imediatamente

### Módulo C (Feedback)
- Observe o painel "Memória & Feedback"
- Cada ação gera um outcome (POSITIVO / NEGATIVO / NEUTRO)
- A média de passos e taxa de sucesso são calculadas em janela de 50 episódios

### Módulo D (Memória de falhas)
- Depois de várias quedas, o contador de "Falhas memorizadas" sobe
- Em estados semelhantes, a probabilidade da ação que falhou é reduzida
- A penalização é proporcional à similaridade e à frequência da falha

## Critério de competência

O sistema só deve considerar a competência "aprendida provisoriamente" quando:

- Média ≥ 180 passos nos últimos 50 episódios
- Taxa de sucesso ≥ 90%
- O desempenho se mantém sob condições iniciais e parâmetros físicos novos
