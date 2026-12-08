/**
 * Módulo A — Estado editável + cenários
 */

export class EditableState {
  constructor() {
    this.scenarios = this._loadScenarios();
  }

  /**
   * Lê os valores atuais dos inputs da UI e devolve um objeto de estado.
   * θ é convertido de graus (UI) para radianos (física).
   */
  readFromUI() {
    const x = parseFloat(document.getElementById('state-x').value) || 0;
    const v = parseFloat(document.getElementById('state-v').value) || 0;
    const thetaDeg = parseFloat(document.getElementById('state-theta').value) || 0;
    const omega = parseFloat(document.getElementById('state-omega').value) || 0;

    return {
      x,
      v,
      theta: (thetaDeg * Math.PI) / 180,
      omega
    };
  }

  /**
   * Escreve um estado nos inputs da UI (θ em graus).
   */
  writeToUI(state) {
    document.getElementById('state-x').value = state.x.toFixed(3);
    document.getElementById('state-v').value = state.v.toFixed(3);
    document.getElementById('state-theta').value = ((state.theta * 180) / Math.PI).toFixed(1);
    document.getElementById('state-omega').value = state.omega.toFixed(3);
  }

  /**
   * Salva o estado atual como um cenário nomeado.
   */
  saveScenario(name, state, physicsParams = null) {
    const scenario = {
      name,
      state: { ...state },
      physics: physicsParams ? { ...physicsParams } : null,
      createdAt: new Date().toISOString()
    };
    this.scenarios.push(scenario);
    this._persistScenarios();
    return scenario;
  }

  getScenarios() {
    return [...this.scenarios];
  }

  deleteScenario(index) {
    this.scenarios.splice(index, 1);
    this._persistScenarios();
  }

  _loadScenarios() {
    try {
      const raw = localStorage.getItem('nexus_scenarios');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _persistScenarios() {
    localStorage.setItem('nexus_scenarios', JSON.stringify(this.scenarios));
  }
}
