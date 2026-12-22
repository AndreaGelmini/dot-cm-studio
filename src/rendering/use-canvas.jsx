import { useEffect, useRef } from "react";
// React owns lifecycle, renderer owns drawing. Obsolete async draws cannot replace a newer scene.
export function useCanvas({ renderer, scene, vars, ids, actions, onError }) {
  const ref = useRef(null);
  const latest = useRef({ actions, onError });
  latest.current = { actions, onError };
  useEffect(() => {
    let dead = false,
      stage,
      sequence = 0;
    async function draw() {
      const ticket = ++sequence;
      try {
        const prepared = await renderer.prepare(scene, vars, {
          tolerant: true,
        });
        if (dead || ticket !== sequence) return;
        stage?.destroy();
        stage = renderer.mount(ref.current, scene, vars, prepared, ids, {
          pick: (...a) => latest.current.actions.pick(...a),
          move: (...a) => latest.current.actions.move(...a),
          transform: (...a) => latest.current.actions.transform(...a),
        });
        if (prepared.warnings.length)
          latest.current.onError(prepared.warnings.join(" · "));
      } catch (e) {
        if (!dead && ticket === sequence) latest.current.onError(e.message);
      }
    }
    const observer = new ResizeObserver(draw);
    observer.observe(ref.current);
    return () => {
      dead = true;
      observer.disconnect();
      stage?.destroy();
    };
  }, [renderer, scene, vars, ids]);
  return ref;
}
