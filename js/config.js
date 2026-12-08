/**
 * NEXUS AI 2.0 — Configuração central
 */

export const DEFAULT_PHYSICS = {
  gravity: 9.8,
  massCart: 1.0,
  massPole: 0.1,
  length: 0.5,          // metade do comprimento real da haste
  forceMag: 10.0,
  friction: 0.0,
  dt: 0.02,
  xThreshold: 2.4,
  thetaThreshold: 0.21, // rad (~12°) — modo base
  thetaThresholdAdv: 0.30,
  maxSteps: 500
};

export const NETWORK = {
  inputSize: 4,
  hidden1: 24,
  hidden2: 16,
  outputSize: 2,
  learningRate: 0.001,
  gamma: 0.99
};

export const EVAL = {
  windowSize: 50,
  successSteps: 180,
  successRateTarget: 0.90
};

export const MEMORY = {
  maxExperiences: 5000,
  maxFailures: 2000,
  similarityThreshold: 0.35, // distância euclidiana normalizada
  penaltyStrength: 0.6       // quanto reduzir a probabilidade da ação ruim
};
