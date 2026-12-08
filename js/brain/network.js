/**
 * Rede neural 4 → 24 → 16 → 2
 * Ativação tanh nas ocultas, softmax na saída.
 * Implementação pura em JS (sem dependências).
 */

import { NETWORK } from '../config.js';

function randomWeight() {
  // Inicialização Xavier simples
  return (Math.random() * 2 - 1) * Math.sqrt(1 / 4);
}

export class PolicyNetwork {
  constructor() {
    this.sizes = [
      NETWORK.inputSize,
      NETWORK.hidden1,
      NETWORK.hidden2,
      NETWORK.outputSize
    ];

    // Pesos e biases
    this.w1 = this._randMatrix(this.sizes[0], this.sizes[1]);
    this.b1 = new Array(this.sizes[1]).fill(0);
    this.w2 = this._randMatrix(this.sizes[1], this.sizes[2]);
    this.b2 = new Array(this.sizes[2]).fill(0);
    this.w3 = this._randMatrix(this.sizes[2], this.sizes[3]);
    this.b3 = new Array(this.sizes[3]).fill(0);

    this.version = 0;
  }

  _randMatrix(rows, cols) {
    const m = [];
    for (let i = 0; i < rows; i++) {
      const row = [];
      for (let j = 0; j < cols; j++) {
        row.push(randomWeight());
      }
      m.push(row);
    }
    return m;
  }

  /**
   * Forward pass. Retorna probabilidades [pLeft, pRight] e cache para backprop.
   */
  forward(state) {
    // Normalização simples do estado (ajuda estabilidade)
    const x = [
      state[0] / 2.4,
      state[1] / 3.0,
      state[2] / 0.3,
      state[3] / 3.0
    ];

    // Camada 1
    const z1 = this._affine(x, this.w1, this.b1);
    const a1 = z1.map(Math.tanh);

    // Camada 2
    const z2 = this._affine(a1, this.w2, this.b2);
    const a2 = z2.map(Math.tanh);

    // Saída
    const z3 = this._affine(a2, this.w3, this.b3);
    const probs = this._softmax(z3);

    return {
      probs,
      cache: { x, a1, a2, z3 }
    };
  }

  _affine(input, weights, bias) {
    const out = new Array(bias.length).fill(0);
    for (let j = 0; j < bias.length; j++) {
      let sum = bias[j];
      for (let i = 0; i < input.length; i++) {
        sum += input[i] * weights[i][j];
      }
      out[j] = sum;
    }
    return out;
  }

  _softmax(logits) {
    const max = Math.max(...logits);
    const exps = logits.map(l => Math.exp(l - max));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map(e => e / sum);
  }

  /**
   * Atualiza pesos com gradiente de política (REINFORCE).
   * gradient = ∇log π(a|s) * advantage
   */
  update(cache, action, advantage, lr = NETWORK.learningRate) {
    const { x, a1, a2, z3 } = cache;
    const probs = this._softmax(z3);

    // Gradiente da log-probabilidade da ação escolhida
    const dLogits = probs.map((p, i) => (i === action ? 1 - p : -p));
    // Multiplica pelo advantage
    for (let i = 0; i < dLogits.length; i++) dLogits[i] *= advantage;

    // Backprop camada 3
    const dW3 = this._outer(a2, dLogits);
    const dB3 = dLogits;
    const dA2 = this._matVecMulT(this.w3, dLogits);

    // Backprop camada 2 (tanh')
    const dZ2 = dA2.map((v, i) => v * (1 - a2[i] * a2[i]));
    const dW2 = this._outer(a1, dZ2);
    const dB2 = dZ2;
    const dA1 = this._matVecMulT(this.w2, dZ2);

    // Backprop camada 1
    const dZ1 = dA1.map((v, i) => v * (1 - a1[i] * a1[i]));
    const dW1 = this._outer(x, dZ1);
    const dB1 = dZ1;

    // Atualização
    this._applyGrad(this.w3, dW3, lr);
    this._applyGradBias(this.b3, dB3, lr);
    this._applyGrad(this.w2, dW2, lr);
    this._applyGradBias(this.b2, dB2, lr);
    this._applyGrad(this.w1, dW1, lr);
    this._applyGradBias(this.b1, dB1, lr);

    this.version++;
  }

  _outer(a, b) {
    const m = [];
    for (let i = 0; i < a.length; i++) {
      const row = [];
      for (let j = 0; j < b.length; j++) {
        row.push(a[i] * b[j]);
      }
      m.push(row);
    }
    return m;
  }

  _matVecMulT(weights, vec) {
    // weights é [in][out], queremos weights^T * vec
    const out = new Array(weights.length).fill(0);
    for (let i = 0; i < weights.length; i++) {
      for (let j = 0; j < vec.length; j++) {
        out[i] += weights[i][j] * vec[j];
      }
    }
    return out;
  }

  _applyGrad(weights, grad, lr) {
    for (let i = 0; i < weights.length; i++) {
      for (let j = 0; j < weights[i].length; j++) {
        weights[i][j] += lr * grad[i][j];
      }
    }
  }

  _applyGradBias(bias, grad, lr) {
    for (let i = 0; i < bias.length; i++) {
      bias[i] += lr * grad[i];
    }
  }

  /**
   * Serializa os pesos para persistência.
   */
  toJSON() {
    return {
      w1: this.w1,
      b1: this.b1,
      w2: this.w2,
      b2: this.b2,
      w3: this.w3,
      b3: this.b3,
      version: this.version
    };
  }

  fromJSON(data) {
    this.w1 = data.w1;
    this.b1 = data.b1;
    this.w2 = data.w2;
    this.b2 = data.b2;
    this.w3 = data.w3;
    this.b3 = data.b3;
    this.version = data.version || 0;
  }
}
