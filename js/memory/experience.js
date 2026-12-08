/**
 * Módulo C — Buffer de experiências + feedback estruturado
 */

import { MEMORY } from '../config.js';

export class ExperienceBuffer {
  constructor() {
    this.buffer = [];
    this.episodeRewards = [];
  }

  /**
   * Regista uma transição completa.
   */
  add({ state, action, reward, nextState, done, info, policyVersion, physicsHash }) {
    const outcome = this._classifyOutcome(reward, done, info?.reason);

    const exp = {
      state: [...state],
      action,
      reward,
      nextState: nextState ? [...nextState] : null,
      done,
      outcome,               // POSITIVO | NEGATIVO | NEUTRO
      reason: info?.reason || null,
      policyVersion,
      physicsHash: physicsHash || null,
      timestamp: Date.now()
    };

    this.buffer.push(exp);

    if (this.buffer.length > MEMORY.maxExperiences) {
      this.buffer.shift();
    }

    return exp;
  }

  _classifyOutcome(reward, done, reason) {
    if (!done) return 'NEUTRO';
    if (reason === 'max_steps') return 'POSITIVO';
    if (reason === 'queda' || reason === 'limite_pista') return 'NEGATIVO';
    return reward > 0 ? 'POSITIVO' : 'NEGATIVO';
  }

  /**
   * Retorna as últimas N experiências (para UI).
   */
  recent(n = 10) {
    return this.buffer.slice(-n).reverse();
  }

  /**
   * Estatísticas de uma janela de episódios.
   */
  getEpisodeStats(windowSize = 50) {
    const recent = this.episodeRewards.slice(-windowSize);
    if (recent.length === 0) {
      return { avg: 0, successRate: 0, count: 0 };
    }
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const success = recent.filter(r => r >= 180).length / recent.length;
    return {
      avg: Math.round(avg),
      successRate: Math.round(success * 100),
      count: recent.length
    };
  }

  recordEpisodeReward(totalReward) {
    this.episodeRewards.push(totalReward);
    if (this.episodeRewards.length > 500) {
      this.episodeRewards.shift();
    }
  }

  clear() {
    this.buffer = [];
    this.episodeRewards = [];
  }

  toJSON() {
    return {
      buffer: this.buffer.slice(-1000), // limita tamanho
      episodeRewards: this.episodeRewards.slice(-200)
    };
  }

  fromJSON(data) {
    if (data.buffer) this.buffer = data.buffer;
    if (data.episodeRewards) this.episodeRewards = data.episodeRewards;
  }
}
