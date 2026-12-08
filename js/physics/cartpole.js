/**
 * Módulo B — Motor físico do Cart-Pole
 * Implementa a dinâmica clássica do pêndulo invertido sobre um carrinho.
 */

import { DEFAULT_PHYSICS } from '../config.js';

export class CartPole {
  constructor(params = {}) {
    this.params = { ...DEFAULT_PHYSICS, ...params };
    this.reset();
  }

  /**
   * Define novos parâmetros físicos (Módulo B)
   */
  setParams(newParams) {
    this.params = { ...this.params, ...newParams };
  }

  /**
   * Reseta o ambiente para um estado inicial.
   * @param {Object} initial - { x, v, theta, omega } (theta em radianos)
   */
  reset(initial = null) {
    if (initial) {
      this.x = initial.x ?? 0;
      this.v = initial.v ?? 0;
      this.theta = initial.theta ?? 0;
      this.omega = initial.omega ?? 0;
    } else {
      // Pequena perturbação aleatória (comportamento clássico Gym)
      this.x = (Math.random() - 0.5) * 0.1;
      this.v = (Math.random() - 0.5) * 0.1;
      this.theta = (Math.random() - 0.5) * 0.1;
      this.omega = (Math.random() - 0.5) * 0.1;
    }
    this.steps = 0;
    this.done = false;
    this.reason = null;
    return this.getState();
  }

  /**
   * Retorna o estado atual [x, v, theta, omega]
   */
  getState() {
    return [this.x, this.v, this.theta, this.omega];
  }

  /**
   * Aplica uma ação e avança um passo de simulação.
   * @param {number} action - 0 = esquerda, 1 = direita
   * @returns {{ nextState, reward, done, info }}
   */
  step(action) {
    if (this.done) {
      return {
        nextState: this.getState(),
        reward: 0,
        done: true,
        info: { reason: this.reason }
      };
    }

    const {
      gravity: g,
      massCart: mc,
      massPole: mp,
      length: l,
      forceMag,
      friction,
      dt,
      xThreshold,
      thetaThreshold,
      maxSteps
    } = this.params;

    const force = action === 1 ? forceMag : -forceMag;
    const totalMass = mc + mp;
    const cosTheta = Math.cos(this.theta);
    const sinTheta = Math.sin(this.theta);

    // Equações de movimento (CartPole clássico)
    const temp = (force + mp * l * this.omega * this.omega * sinTheta) / totalMass;
    const thetaAcc =
      (g * sinTheta - cosTheta * temp) /
      (l * (4.0 / 3.0 - (mp * cosTheta * cosTheta) / totalMass));
    const xAcc = temp - (mp * l * thetaAcc * cosTheta) / totalMass;

    // Integração Euler (simples e suficiente para este ambiente)
    this.v += (xAcc - friction * this.v) * dt;
    this.x += this.v * dt;
    this.omega += thetaAcc * dt;
    this.theta += this.omega * dt;

    this.steps += 1;

    // Condições de término
    let done = false;
    let reason = null;

    if (Math.abs(this.x) > xThreshold) {
      done = true;
      reason = 'limite_pista';
    } else if (Math.abs(this.theta) > thetaThreshold) {
      done = true;
      reason = 'queda';
    } else if (this.steps >= maxSteps) {
      done = true;
      reason = 'max_steps';
    }

    this.done = done;
    this.reason = reason;

    // Recompensa base: +1 por sobreviver
    // (o Módulo C pode enriquecer este sinal depois)
    const reward = done && reason !== 'max_steps' ? 0 : 1;

    return {
      nextState: this.getState(),
      reward,
      done,
      info: {
        reason,
        steps: this.steps,
        params: { ...this.params }
      }
    };
  }
}
