/**
 * Treinador REINFORCE
 * Mantém o histórico do episódio e atualiza a política no final.
 */

import { NETWORK } from '../config.js';

export class ReinforceTrainer {
  constructor(network) {
    this.network = network;
    this.trajectory = []; // { state, action, reward, cache }
  }

  /**
   * Escolhe uma ação a partir das probabilidades (com amostragem).
   */
  selectAction(probs) {
    const r = Math.random();
    return r < probs[0] ? 0 : 1;
  }

  /**
   * Guarda o passo atual no trajeto do episódio.
   */
  store(state, action, reward, cache) {
    this.trajectory.push({ state, action, reward, cache });
  }

  /**
   * No final do episódio, calcula retornos descontados e atualiza a rede.
   */
  finishEpisode() {
    if (this.trajectory.length === 0) return;

    const gamma = NETWORK.gamma;
    const returns = new Array(this.trajectory.length);
    let G = 0;

    // Calcula retornos de trás para a frente
    for (let t = this.trajectory.length - 1; t >= 0; t--) {
      G = this.trajectory[t].reward + gamma * G;
      returns[t] = G;
    }

    // Baseline simples: média dos retornos (reduz variância)
    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;

    for (let t = 0; t < this.trajectory.length; t++) {
      const advantage = returns[t] - mean;
      const { cache, action } = this.trajectory[t];
      this.network.update(cache, action, advantage);
    }

    this.trajectory = [];
  }

  reset() {
    this.trajectory = [];
  }
}
