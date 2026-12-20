// Dense solver for symmetric positive-definite systems (LDLᵀ, no pivoting).
// Every element is stamped as conductances plus current sources, so the nodal
// matrix is always SPD and pivoting is unnecessary.

export class SpdSolver {
  readonly n: number;
  readonly a: Float64Array;
  readonly b: Float64Array;
  readonly x: Float64Array;
  private readonly lastA: Float64Array;
  private readonly l: Float64Array;
  private readonly d: Float64Array;
  private factored = false;

  constructor(n: number) {
    this.n = n;
    this.a = new Float64Array(n * n);
    this.lastA = new Float64Array(n * n);
    this.l = new Float64Array(n * n);
    this.d = new Float64Array(n);
    this.b = new Float64Array(n);
    this.x = new Float64Array(n);
  }

  clear(leak: number) {
    this.a.fill(0);
    this.b.fill(0);
    for (let i = 0; i < this.n; i++) this.a[i * this.n + i] = leak;
  }

  solve(): Float64Array {
    const { n, l, d, b, x } = this;
    // Most steps only change the sources: reuse the previous factorization.
    if (!this.factored || !this.sameMatrix()) this.factor();
    for (let i = 0; i < n; i++) {
      let s = b[i];
      const row = i * n;
      for (let k = 0; k < i; k++) s -= l[row + k] * x[k];
      x[i] = s;
    }
    for (let i = 0; i < n; i++) x[i] /= d[i];
    for (let i = n - 1; i >= 0; i--) {
      let s = x[i];
      for (let k = i + 1; k < n; k++) s -= l[k * n + i] * x[k];
      x[i] = s;
    }
    return x;
  }

  private sameMatrix(): boolean {
    const { a, lastA } = this;
    for (let i = 0; i < a.length; i++) if (a[i] !== lastA[i]) return false;
    return true;
  }

  private factor() {
    const { n, a, l, d } = this;
    for (let j = 0; j < n; j++) {
      const rj = j * n;
      let dj = a[rj + j];
      for (let k = 0; k < j; k++) dj -= l[rj + k] * l[rj + k] * d[k];
      d[j] = dj > 1e-18 ? dj : 1e-18;
      for (let i = j + 1; i < n; i++) {
        const ri = i * n;
        let s = a[ri + j];
        for (let k = 0; k < j; k++) s -= l[ri + k] * l[rj + k] * d[k];
        l[ri + j] = s / d[j];
      }
    }
    this.lastA.set(a);
    this.factored = true;
  }
}
