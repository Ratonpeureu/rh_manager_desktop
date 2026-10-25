import { useEffect, useRef, useState } from 'react';
import type { AraForce, Facing, Mood, Perch } from '../types/mascot';

export type AraMove = {
  x: number | number[];
  y: number | number[];
  rotate?: number[];
  duration: number;
  times?: number[];
  ease?: 'linear' | 'easeInOut' | 'easeOut';
};

export type AraBrainOptions = {
  minX: number;
  maxX: number;
  maxY: number;
  perch?: Perch;
  force?: AraForce;
  night?: boolean;
  lines?: string[];
  /** false = cerveau gelé (fenêtre masquée / inactive) : aucun timer, aucune animation JS */
  active?: boolean;
  /** true = mode discret : jamais de vol libre ni de looping (reste sur son perchoir / au sol) */
  calm?: boolean;
};

const last = (v: number | number[]) => Array.isArray(v) ? v[v.length - 1] : v;

/** Le "cerveau" de l'ara : sautille, vole, se perche, danse, parle… */
export function useAraBrain(opts: AraBrainOptions) {
  const { minX, maxX, force = null, night = false, active = true, calm = false } = opts;
  const init = useRef(Math.round(minX + (maxX - minX) * 0.4)).current;

  const [move, setMove] = useState<AraMove>({ x: init, y: 0, duration: 0 });
  const [pose, setPose] = useState<Mood>('idle');
  const [face, setFace] = useState<Facing>('l');
  const [say, setSay] = useState<string | null>(null);
  const [poke, setPoke] = useState(0);

  const pos = useRef({ x: init, y: 0 });
  const faceRef = useRef<Facing>('l');
  const handled = useRef(0);
  const nightDone = useRef(false);
  const sayTimer = useRef<number>();
  const cfg = useRef(opts);
  cfg.current = opts;

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  useEffect(() => {
    if (!active) return; // gelé : aucun timer n'est créé

    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((res) => {timers.push(window.setTimeout(res, ms));});
    const c = () => cfg.current;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const clampX = (v: number) => Math.max(c().minX, Math.min(c().maxX, v));

    const speak = (t: string, ms = 2200) => {
      setSay(t);
      window.clearTimeout(sayTimer.current);
      sayTimer.current = window.setTimeout(() => setSay(null), ms);
    };
    const turn = (f: Facing) => {faceRef.current = f;setFace(f);};
    const go = async (m: AraMove) => {
      setMove(m);
      pos.current = { x: last(m.x), y: last(m.y) };
      await wait(m.duration);
    };
    const perched = () => {
      const p = c().perch;
      return !!p && pos.current.y > 0 && Math.abs(pos.current.y - p.y) < 2 && Math.abs(pos.current.x - p.x) < 2;
    };

    /* ── Déplacements ── */
    const hopTo = async (target: number) => {
      const tx = clampX(target);
      let guard = 0;
      while (Math.abs(tx - pos.current.x) > 3 && guard++ < 24) {
        const cx = pos.current.x;
        const step = Math.sign(tx - cx) * Math.min(26, Math.abs(tx - cx));
        turn(step < 0 ? 'l' : 'r');
        setPose('hop');
        await go({ x: [cx, cx + step / 2, cx + step], y: [0, 10, 0], times: [0, 0.5, 1], duration: 280, ease: 'easeOut' });
      }
      setPose('idle');
    };

    const flyTo = async (tx: number, ty: number, land = true) => {
      const { x: x0, y: y0 } = pos.current;
      if (Math.hypot(tx - x0, ty - y0) < 4) return;
      if (Math.abs(tx - x0) > 4) turn(tx < x0 ? 'l' : 'r');
      setPose('fly');
      const peak = Math.min(c().maxY, Math.max(y0, ty) + rnd(28, 56));
      const d = Math.round(Math.min(1700, Math.max(650, Math.hypot(tx - x0, ty - y0) / 190 * 1000 + 350)));
      await go({ x: [x0, (x0 + tx) / 2, tx], y: [y0, peak, ty], times: [0, 0.5, 1], duration: d, ease: 'easeInOut' });
      setPose('hover');
      if (land) {
        await wait(220);
        setPose('idle');
      }
    };

    const loopTheLoop = async () => {
      const r = 32;
      if (c().maxY < r * 2 + 40) {
        setPose('happy');
        await wait(1400);
        setPose('idle');
        return;
      }
      let dir = faceRef.current === 'l' ? -1 : 1;
      if (pos.current.x + dir * r < c().minX || pos.current.x + dir * r > c().maxX) dir = -dir;
      turn(dir < 0 ? 'l' : 'r');
      await flyTo(clampX(pos.current.x + dir * 30), 40, false);
      const { x: x0, y: y0 } = pos.current;
      const n = 16;
      const xs: number[] = [];
      const ys: number[] = [];
      const rot: number[] = [];
      const times: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = Math.PI * 2 * t;
        xs.push(x0 + dir * r * Math.sin(a));
        ys.push(y0 + r * (1 - Math.cos(a)));
        rot.push(-dir * 360 * t);
        times.push(t);
      }
      setPose('fly');
      await go({ x: xs, y: ys, rotate: rot, times, duration: 1000, ease: 'linear' });
      await flyTo(clampX(x0 + dir * rnd(40, 90)), 0);
    };

    const perchUp = async () => {
      const p = c().perch;
      if (!p || perched()) return;
      await flyTo(p.x, p.y);
      turn('l');
      setPose('idle');
    };

    const leavePerch = async () => {
      await flyTo(clampX(rnd(c().minX, c().maxX)), 0);
    };

    /** Reprise après gel : si l'oiseau était en l'air (hors perchoir), il se pose d'abord. */
    const settle = async () => {
      if (!perched() && pos.current.y > 0) await flyTo(pos.current.x, 0);
    };

    /* ── Petites actions ── */
    const talk = async () => {
      setPose('talk');
      speak(pick(c().lines?.length ? c().lines! : ['Rrraa !']));
      await wait(1700);
      setPose('idle');
    };
    const dance = async () => {setPose('dance');await wait(2800);setPose('idle');};
    const ruffle = async () => {setPose('ruffle');await wait(800);setPose('idle');};
    const look = async () => {setPose('look');await wait(1900);setPose('idle');};
    const wave = async () => {turn('l');setPose('wave');await wait(1600);setPose('idle');};
    const sleep = async (ms: number) => {
      setPose('sleep');
      await wait(ms);
      await ruffle();
    };

    const hangOut = async (total: number) => {
      let t = 0;
      while (t < total) {
        const d = rnd(1400, 2800);
        await wait(d);
        t += d;
        const act = pick([talk, dance, look, ruffle, wave, look]);
        await act();
      }
    };

    const stroll = async () => {
      const cur = pos.current.x;
      await hopTo(cur + (Math.random() < 0.5 ? -1 : 1) * rnd(40, 120));
      await wait(rnd(400, 1200));
    };

    const hoverAround = async () => {
      await flyTo(clampX(rnd(c().minX, c().maxX)), rnd(50, Math.max(60, c().maxY - 20)), false);
      if (Math.random() < 0.5 && c().lines?.length) speak(pick(c().lines!));
      await wait(rnd(900, 1800));
      await flyTo(clampX(rnd(c().minX, c().maxX)), 0);
    };

    const tickle = async () => {
      speak(pick(['Rrraa !', 'Hé !', 'Ça chatouille !', 'Youhou !']), 1500);
      if (perched() || c().calm) {
        setPose('happy');
        await wait(1400);
        setPose('idle');
      } else {
        await loopTheLoop();
      }
    };

    /* ── États forcés ── */
    const forced = async () => {
      const p = c().perch;
      if (force === 'greet') {
        speak('Salut !', 1800);
        if (p) await perchUp();
        for (;;) {
          await wave();
          setPose('talk');
          await wait(800);
          setPose('idle');
          await wait(1500);
        }
      }
      if (force === 'alert') {
        if (p) await perchUp();
        speak('Nouveau message !', 3200);
        setPose('alert');
        await wait(1e9);
      }
      if (force === 'think') {
        speak('Hmm…', 1800);
        for (;;) {
          setPose('think');
          await wait(rnd(1600, 2600));
          if (!perched()) await hopTo(pos.current.x + rnd(-60, 60));
        }
      }
      if (force === 'happy') {
        setPose('happy');
        speak(pick(['Voilà !', 'Tadam !', 'Et hop !']), 2000);
        await wait(2000);
        if (!perched() && !c().calm) await loopTheLoop();else
        setPose('idle');
      }
      if (force === 'error') {
        setPose('error');
        speak('Oups…', 2200);
        await wait(2400);
        setPose('idle');
      }
    };

    /* ── Vie quotidienne : mode libre ── */
    const wpick = (arr: [() => Promise<void>, number][]) => {
      const tot = arr.reduce((s, a) => s + a[1], 0);
      let r = Math.random() * tot;
      for (const [f, w] of arr) {
        r -= w;
        if (r <= 0) return f;
      }
      return arr[0][0];
    };

    const life = async () => {
      if (c().night && c().perch && !nightDone.current) {
        nightDone.current = true;
        await perchUp();
        await sleep(rnd(9000, 15000));
      }
      for (;;) {
        if (perched()) {
          const r = Math.random();
          if (r < 0.6) await hangOut(rnd(4000, 8000));else
          if (r < (c().night ? 0.9 : 0.7)) await sleep(rnd(7000, 12000));else
          await leavePerch();
          continue;
        }
        const w: [() => Promise<void>, number][] = [
        [stroll, 3], [hoverAround, 1.6], [loopTheLoop, 0.9], [dance, 1.2],
        [talk, 1.4], [ruffle, 1], [look, 1.2]];

        if (c().perch) w.push([async () => {await perchUp();await hangOut(rnd(3000, 6000));}, 2.4]);
        await wpick(w)();
      }
    };

    /* ── Vie quotidienne : mode discret (aucun vol libre) ── */
    const calmLife = async () => {
      if (c().perch) {
        await perchUp();
        for (;;) {
          const r = Math.random();
          if (r < 0.55) await hangOut(rnd(5000, 9000));else
          if (r < (c().night ? 0.95 : 0.8)) await sleep(rnd(8000, 14000));else
          await look();
        }
      }
      for (;;) {
        await pick([stroll, look, ruffle, talk, stroll])();
        await wait(rnd(2500, 6000));
      }
    };

    const run = async () => {
      await settle();
      if (poke !== handled.current) {
        handled.current = poke;
        await tickle();
      }
      if (force) await forced();
      await (c().calm ? calmLife() : life());
    };
    run();

    return () => {timers.forEach((t) => window.clearTimeout(t));};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [force, night, poke, active, calm]);

  return { move, pose, face, say, poke: () => setPoke((p) => p + 1) };
}