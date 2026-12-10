import { useEffect, useState } from 'react';

/** Shrinks or enlarges the shop so it fits wide screens. Narrow upright screens stay at 1. */
function shopScale(): number {
  const { innerWidth: w, innerHeight: h } = window;
  const wide = w >= 1024 || (w >= 640 && w > h);
  if (!wide) return 1;
  return Math.min(1.6, Math.max(0.65, Math.min(w / 1280, h / 900)));
}

export function useShopScale(): number {
  const [scale, setScale] = useState(shopScale);
  useEffect(() => {
    const update = () => setScale(shopScale());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
}
