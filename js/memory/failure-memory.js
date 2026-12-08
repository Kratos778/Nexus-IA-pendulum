/**
 * Módulo D — Memória de falhas com penalização contextual
 *
 * Quando uma ação leva a resultado NEGATIVO, regista o contexto.
 * Em estados semelhantes futuros, reduz a probabilidade dessa ação.
 */

import { MEMORY } from '../config.js';

export class FailureMemory {
  constructor() {
    this.failures = [];
  }

  /**
   * Regista uma falha.
   */
  remember({ state, action, reason, physicsHash, policyVersion }) {
    const entry = {
      state: this._normalize(state),
      action,
      reason,
      physicsHash: physicsHash || 'default',
      policyVersion,
      count: 1,
      lastSeen: Date.now()
    };

    // Tenta encontrar falha semelhante já existente
    const similar = this._findSimilar(entry.state, entry.action, entry.physicsHash);
    if (similar) {
      similar.count += 1;
      similar.lastSeen = Date.now();
    } else {
      this.failures.push(entry);
      if (this.failures.length > MEMORY.maxFailures) {
        this.failures.shift();
      }
    }
  }

  /**
   * Dado um estado atual e as probabilidades brutas da rede,
   * aplica penalização contextual e devolve novas probabilidades.
   */
  adjustProbabilities(state, rawProbs, physicsHash = 'default') {
    const norm = this._normalize(state);
    let probs = [...rawProbs];

    for (const fail of this.failures) {
      if (fail.physicsHash !== physicsHash) continue;

      const dist = this._distance(norm, fail.state);
      if (dist < MEMORY.similarityThreshold) {
        // Quanto mais semelhante e mais frequente, maior a penalização
        const strength = MEMORY.penaltyStrength * Math.min(1, fail.count / 5);
        const factor = 1 - strength * (1 - dist / MEMORY.similarityThreshold);

        probs[fail.action] *= Math.max(0.05, factor);
      }
    }

    // Renormaliza
    const sum = probs[0] + probs[1];
    if (sum > 0) {
      probs[0] /= sum;
      probs[1] /= sum;
    } else {
      probs = [0.5, 0.5];
    }

    return probs;
  }

  _normalize(state) {
    // Mesma escala usada na rede
    return [
      state[0] / 2.4,
      state[1] / 3.0,
      state[2] / 0.3,
      state[3] / 3.0
    ];
  }

  _distance(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      const d = a[i] - b[i];
      sum += d * d;
    }
    return Math.sqrt(sum);
  }

  _findSimilar(normState, action, physicsHash) {
    for (const f of this.failures) {
      if (f.action !== action) continue;
      if (f.physicsHash !== physicsHash) continue;
      if (this._distance(normState, f.state) < MEMORY.similarityThreshold * 0.6) {
        return f;
      }
    }
    return null;
  }

  get size() {
    return this.failures.length;
  }

  clear() {
    this.failures = [];
  }

  toJSON() {
    return { failures: this.failures };
  }

  fromJSON(data) {
    if (data.failures) this.failures = data.failures;
  }
}
