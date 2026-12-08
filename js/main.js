/**
 * NEXUS AI 2.0 — Loop principal de integração
 *
 * Ciclo:
 * Estado → Física → Observação → Rede → Ação → Resultado → Feedback → Memória → Atualização
 */

import { CartPole } from './physics/cartpole.js';
import { EditableState } from './state/editable-state.js';
import { PolicyNetwork } from './brain/network.js';
import { ReinforceTrainer } from './brain/reinforce.js';
import { ExperienceBuffer } from './memory/experience.js';
import { FailureMemory } from './memory/failure-memory.js';
import { SimulatorRenderer } from './ui/renderer.js';
import { saveCheckpoint, loadCheckpoint, saveMemory, loadMemory } from './persistence/storage.js';
import { DEFAULT_PHYSICS } from './config.js';

// ─── Instâncias ───
const env = new CartPole();
const editable = new EditableState();
const network = new PolicyNetwork();
const trainer = new ReinforceTrainer(network);
const experiences = new ExperienceBuffer();
const failureMem = new FailureMemory();

const canvas = document.getElementById('sim-canvas');
const renderer = new SimulatorRenderer(canvas);

// ─── Estado da aplicação ───
let running = false;
let paused = false;
let episode = 0;
let totalSteps = 0;
let animationId = null;

// ─── Helpers de UI ───
function setStatus(text) {
  document.getElementById('status').textContent = text;
}

function updateUI(state, probs, outcome = null) {
  document.getElementById('prob-left').textContent = `${(probs[0] * 100).toFixed(1)}%`;
  document.getElementById('prob-right').textContent = `${(probs[1] * 100).toFixed(1)}%`;
  document.getElementById('ep-count').textContent = episode;
  document.getElementById('step-count').textContent = env.steps;

  const stats = experiences.getEpisodeStats(50);
  document.getElementById('avg-steps').textContent = stats.avg;
  document.getElementById('success-rate').textContent = `${stats.successRate}%`;
  document.getElementById('failure-count').textContent = `Falhas memorizadas: ${failureMem.size}`;

  if (outcome) {
    const el = document.getElementById('last-outcome');
    el.textContent = outcome.outcome + (outcome.reason ? ` (${outcome.reason})` : '');
    el.className = 'outcome ' + outcome.outcome.toLowerCase();
  }

  // Log recente
  const log = document.getElementById('recent-experiences');
  const recent = experiences.recent(6);
  log.innerHTML = recent
    .map(e => `<div>[${e.outcome}] ação=${e.action === 0 ? 'E' : 'D'} r=${e.reward}</div>`)
    .join('');
}

function physicsHash(params) {
  return `${params.gravity}_${params.massCart}_${params.massPole}_${params.length}_${params.forceMag}`;
}

// ─── Loop de um episódio ───
async function runEpisode() {
  const initial = editable.readFromUI();
  // Se o utilizador não mexeu nos valores, usa reset aleatório leve
  const useCustom = Math.abs(initial.x) > 0.001 || Math.abs(initial.theta) > 0.001;
  let state = useCustom ? env.reset(initial) : env.reset();

  trainer.reset();
  let episodeReward = 0;
  const pHash = physicsHash(env.params);

  while (!env.done && running) {
    if (paused) {
      await new Promise(r => setTimeout(r, 50));
      continue;
    }

    // 1. Observação + forward
    const { probs: rawProbs, cache } = network.forward(state);

    // 2. Memória de falhas ajusta as probabilidades (Módulo D)
    const probs = failureMem.adjustProbabilities(state, rawProbs, pHash);

    // 3. Seleção de ação
    const action = trainer.selectAction(probs);

    // 4. Ambiente dá um passo (Módulo B)
    const { nextState, reward, done, info } = env.step(action);

    // 5. Guarda para REINFORCE
    trainer.store(state, action, reward, cache);

    // 6. Feedback estruturado (Módulo C)
    const exp = experiences.add({
      state,
      action,
      reward,
      nextState,
      done,
      info,
      policyVersion: network.version,
      physicsHash: pHash
    });

    // 7. Se foi falha, memoriza (Módulo D)
    if (exp.outcome === 'NEGATIVO') {
      failureMem.remember({
        state,
        action,
        reason: info.reason,
        physicsHash: pHash,
        policyVersion: network.version
      });
    }

    episodeReward += reward;
    state = nextState;
    totalSteps++;

    // Render + UI
    renderer.draw(state, env.params);
    updateUI(state, probs, exp);

    // Pequeno delay para visualização (pode ser 0 em treino rápido)
    await new Promise(r => setTimeout(r, 8));
  }

  // Fim do episódio → atualiza a política
  trainer.finishEpisode();
  experiences.recordEpisodeReward(episodeReward);
  episode++;

  // Persistência periódica
  if (episode % 10 === 0) {
    await persistAll();
  }

  setStatus(`Episódio ${episode} terminado — ${env.steps} passos`);
}

async function trainLoop() {
  while (running) {
    await runEpisode();
  }
}

// ─── Persistência ───
async function persistAll() {
  await saveCheckpoint('policy', network.toJSON());
  await saveMemory('experiences', experiences.toJSON());
  await saveMemory('failures', failureMem.toJSON());
}

async function restoreAll() {
  const policy = await loadCheckpoint('policy');
  if (policy) {
    network.fromJSON(policy);
    console.log('Política restaurada, versão', network.version);
  }
  const exp = await loadMemory('experiences');
  if (exp) experiences.fromJSON(exp);
  const fails = await loadMemory('failures');
  if (fails) failureMem.fromJSON(fails);
}

// ─── Controles da UI ───
document.getElementById('btn-train').addEventListener('click', () => {
  if (running) return;
  running = true;
  paused = false;
  setStatus('Treinando...');
  trainLoop();
});

document.getElementById('btn-pause').addEventListener('click', () => {
  paused = !paused;
  setStatus(paused ? 'Pausado' : 'Treinando...');
});

document.getElementById('btn-step').addEventListener('click', async () => {
  if (running) return;
  // Um único passo manual
  const state = env.getState();
  const { probs: raw, cache } = network.forward(state);
  const probs = failureMem.adjustProbabilities(state, raw, physicsHash(env.params));
  const action = trainer.selectAction(probs);
  const result = env.step(action);
  trainer.store(state, action, result.reward, cache);
  const exp = experiences.add({
    state,
    action,
    reward: result.reward,
    nextState: result.nextState,
    done: result.done,
    info: result.info,
    policyVersion: network.version,
    physicsHash: physicsHash(env.params)
  });
  if (exp.outcome === 'NEGATIVO') {
    failureMem.remember({
      state,
      action,
      reason: result.info.reason,
      physicsHash: physicsHash(env.params),
      policyVersion: network.version
    });
  }
  renderer.draw(result.nextState, env.params);
  updateUI(result.nextState, probs, exp);
  if (result.done) {
    trainer.finishEpisode();
    experiences.recordEpisodeReward(env.steps);
    episode++;
  }
});

document.getElementById('btn-reset').addEventListener('click', () => {
  running = false;
  paused = false;
  env.reset();
  trainer.reset();
  renderer.draw(env.getState(), env.params);
  setStatus('Reiniciado');
});

document.getElementById('btn-apply-state').addEventListener('click', () => {
  if (running && !paused) {
    alert('Pause o treino antes de aplicar um novo estado.');
    return;
  }
  const s = editable.readFromUI();
  env.reset(s);
  renderer.draw(env.getState(), env.params);
  setStatus('Estado aplicado');
});

document.getElementById('btn-save-scenario').addEventListener('click', () => {
  const name = prompt('Nome do cenário:') || `cenario_${Date.now()}`;
  const s = editable.readFromUI();
  editable.saveScenario(name, s, env.params);
  setStatus(`Cenário "${name}" salvo`);
});

document.getElementById('btn-apply-physics').addEventListener('click', () => {
  if (running && !paused) {
    alert('Pause o treino antes de alterar a física.');
    return;
  }
  const newParams = {
    gravity: parseFloat(document.getElementById('phys-g').value),
    massCart: parseFloat(document.getElementById('phys-mc').value),
    massPole: parseFloat(document.getElementById('phys-mp').value),
    length: parseFloat(document.getElementById('phys-l').value),
    forceMag: parseFloat(document.getElementById('phys-force').value),
    friction: parseFloat(document.getElementById('phys-friction').value),
    dt: parseFloat(document.getElementById('phys-dt').value)
  };
  env.setParams(newParams);
  setStatus('Física atualizada');
});

// ─── Bootstrap ───
(async function init() {
  await restoreAll();
  renderer.draw(env.getState(), env.params);
  updateUI(env.getState(), [0.5, 0.5]);
  setStatus('Pronto — clique em Treinar');
  console.log('NEXUS AI 2.0 inicializado');
})();
