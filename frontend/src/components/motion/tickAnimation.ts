// A Lottie animation drawn for Lumora: a green disc pops in, a ring bursts out and the tick draws itself.
// Built as data so the circle can be left out for the small tick inside the Pay button.

const ease = (n: number) => ({ i: { x: Array(n).fill(0.25), y: Array(n).fill(1) }, o: { x: Array(n).fill(0.55), y: Array(n).fill(0) } })
const kf = (t: number, s: number[], last = false) => (last ? { t, s } : { t, s, ...ease(s.length) })
const tr = () => ({ ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } })
const GREEN = [31 / 255, 157 / 255, 99 / 255, 1]
const WHITE = [1, 1, 1, 1]

function layer(ind: number, nm: string, shapes: unknown[], ks: Record<string, unknown> = {}) {
  return {
    ddd: 0,
    ind,
    ty: 4,
    nm,
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: { a: 0, k: [60, 60, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
      ...ks,
    },
    ao: 0,
    shapes,
    ip: 0,
    op: 48,
    st: 0,
    bm: 0,
  }
}

export function tickAnimation({ disc }: { disc: boolean }) {
  const tick = layer(1, 'tick', [
    {
      ty: 'gr',
      it: [
        { ty: 'sh', ks: { a: 0, k: { i: [[0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0]], v: disc ? [[-19, 2], [-6, 15], [20, -13]] : [[-34, 4], [-11, 27], [36, -24]], c: false } } },
        { ty: 'st', c: { a: 0, k: WHITE }, o: { a: 0, k: 100 }, w: { a: 0, k: disc ? 9 : 14 }, lc: 2, lj: 2 },
        tr(),
      ],
    },
    { ty: 'tm', s: { a: 0, k: 0 }, e: { a: 1, k: [kf(disc ? 12 : 0, [0]), kf(disc ? 28 : 16, [100], true)] }, o: { a: 0, k: 0 }, m: 1 },
  ])
  const layers: unknown[] = [tick]
  if (disc) {
    layers.push(
      layer(
        2,
        'disc',
        [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] } }, { ty: 'fl', c: { a: 0, k: GREEN }, o: { a: 0, k: 100 }, r: 1 }, tr()] }],
        { s: { a: 1, k: [kf(0, [0, 0, 100]), kf(14, [112, 112, 100]), kf(22, [100, 100, 100], true)] } },
      ),
      layer(
        3,
        'ring',
        [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] } }, { ty: 'st', c: { a: 0, k: GREEN }, o: { a: 0, k: 100 }, w: { a: 0, k: 3 }, lc: 2, lj: 2 }, tr()] }],
        {
          s: { a: 1, k: [kf(10, [100, 100, 100]), kf(40, [168, 168, 100], true)] },
          o: { a: 1, k: [kf(10, [80]), kf(40, [0], true)] },
        },
      ),
    )
  }
  return { v: '5.7.4', fr: 60, ip: 0, op: 48, w: 120, h: 120, nm: 'Lumora tick', ddd: 0, assets: [], layers }
}
