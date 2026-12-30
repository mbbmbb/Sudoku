(function () {
  'use strict';
  const isIndex = i => Number.isInteger(i) && i >= 0 && i < 81;
  const isDigit = d => Number.isInteger(d) && d >= 1 && d <= 9;
  const isTime = ms => Number.isFinite(ms) && ms >= 0 && ms <= Number.MAX_SAFE_INTEGER;
  const box = i => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3);
  const sharesUnit = (i, j) =>
    Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 || box(i) === box(j);
  const indices = Array.from({ length: 81 }, (_, i) => i);
  const peers = indices.map(i => indices.filter(j => i !== j && sharesUnit(i, j)));

  // Only 511 nonempty subsets exist. Group them by length and sum so a
  // partial cage can be checked even when the remaining digits have gaps.
  const combinations = Array.from({ length: 10 }, () =>
    Array.from({ length: 46 }, () => []));
  for (let mask = 2; mask < 1024; mask += 2) {
    let count = 0;
    let sum = 0;
    for (let d = 1; d <= 9; d++) {
      if (mask & (1 << d)) {
        count++;
        sum += d;
      }
    }
    combinations[count][sum].push(mask);
  }

  function possible(cage, values) {
    let mask = 0;
    for (const i of cage.cells) {
      if (!values[i]) continue;
      const bit = 1 << values[i];
      if (mask & bit) return false;
      mask |= bit;
    }
    return combinations[cage.cells.length][cage.sum].some(set => (set & mask) === mask);
  }

  class Game {
    constructor(puzzle, nowFn = () => performance.now()) {
      this.puzzle = puzzle;
      this.values = Array.from(puzzle.givens, Number);
      this.notes = Array(81).fill(0);
      this.paused = false;
      this.finished = false;
      this._undo = [];
      this._cages = Array(81).fill(null);
      for (const cage of puzzle.cages) {
        for (const i of cage.cells) this._cages[i] = cage;
      }
      this._now = nowFn;
      this._spent = 0;
      this._start = this._now();
    }

    get elapsed() {
      const live = this.paused || this.finished ? 0 : Math.max(0, this._now() - this._start);
      return Math.floor(this._spent + live);
    }

    get canUndo() {
      return !this.finished && !this.paused && this._undo.length > 0;
    }

    pause() {
      if (this.finished || this.paused) return;
      this._spent = this.elapsed;
      this.paused = true;
    }

    resume() {
      if (this.finished || !this.paused) return;
      this._start = this._now();
      this.paused = false;
    }

    _editable(i) {
      return !this.paused && !this.finished && isIndex(i) && this.puzzle.givens[i] === '0';
    }

    _saveMove() {
      if (this._undo.length >= 200) this._undo.shift();
      this._undo.push({ values: this.values.slice(), notes: this.notes.slice() });
    }

    input(i, digit, noteMode = false) {
      if (!this._editable(i) || !isDigit(digit)) return false;
      const bit = 1 << digit;
      if (noteMode) {
        if (this.values[i]) return false;
        this._saveMove();
        this.notes[i] ^= bit;
        return true;
      }
      if (this.values[i] === digit) return false;
      this._saveMove();
      this.values[i] = digit;
      this.notes[i] = 0;
      for (const j of peers[i]) this.notes[j] &= ~bit;
      const cage = this._cages[i];
      if (cage) for (const j of cage.cells) this.notes[j] &= ~bit;
      if (this.values.join('') === this.puzzle.solution) {
        this._spent = this.elapsed;
        this.finished = true;
        this._undo.length = 0;
      }
      return true;
    }

    erase(i) {
      if (!this._editable(i) || !(this.values[i] || this.notes[i])) return false;
      this._saveMove();
      this.values[i] = this.notes[i] = 0;
      return true;
    }

    undo() {
      if (!this.canUndo) return false;
      const prior = this._undo.pop();
      this.values = prior.values;
      this.notes = prior.notes;
      return true;
    }

    hint(i) {
      if (this.paused || this.finished) return -1;
      const needsHint = j => this.values[j] !== Number(this.puzzle.solution[j]);
      if (!isIndex(i) || !needsHint(i)) i = this.values.findIndex((_, j) => needsHint(j));
      return this.input(i, Number(this.puzzle.solution[i])) ? i : -1;
    }

    conflict(i) {
      if (!isIndex(i) || !this.values[i]) return false;
      if (peers[i].some(j => this.values[i] === this.values[j])) return true;
      const cage = this._cages[i];
      return !!cage && !possible(cage, this.values);
    }

    snapshot() {
      return { values: this.values.slice(), notes: this.notes.slice(), elapsed: this.elapsed };
    }

    static restore(puzzle, state, nowFn) {
      const { values, notes, elapsed } = state || {};
      if (!Array.isArray(values) || !Array.isArray(notes) || !isTime(elapsed) ||
          values.length !== 81 || notes.length !== 81 || indices.some(i =>
            (values[i] !== 0 && !isDigit(values[i])) ||
            (puzzle.givens[i] !== '0' && Number(puzzle.givens[i]) !== values[i]) ||
            !Number.isInteger(notes[i]) || notes[i] < 0 || notes[i] > 1022 ||
            notes[i] % 2 || (values[i] && notes[i]))) {
        throw new TypeError('Invalid Sudoku save');
      }
      const game = new Game(puzzle, nowFn);
      game.values = values.slice();
      game.notes = notes.slice();
      game._spent = elapsed;
      game.finished = game.values.join('') === puzzle.solution;
      game.paused = !game.finished;
      return game;
    }
  }

  function rank(records, ms) {
    if (!isTime(ms)) throw new RangeError('Invalid finishing time');
    const top = (Array.isArray(records) ? records : []).filter(isTime).sort((a, b) => a - b).slice(0, 3);
    const pos = top.filter(t => t <= ms).length;
    if (pos < 3) top.splice(pos, 0, ms);
    return { records: top.slice(0, 3), best: pos === 0, place: pos < 3 ? pos + 1 : 0 };
  }

  function formatTime(ms) {
    const seconds = Math.floor(isTime(ms) ? ms / 1000 : 0);
    const hours = Math.floor(seconds / 3600);
    const pad = n => String(n).padStart(2, '0');
    return (hours ? hours + ':' : '') + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60);
  }

  const api = { Game, rank, formatTime };
  if (typeof window !== 'undefined') window.Sudoku = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
