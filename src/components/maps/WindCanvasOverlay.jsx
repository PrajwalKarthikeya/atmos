import { useEffect, useRef } from 'react';

/**
 * Lightweight HTML5 Canvas particle overlay rendering animated wind streamlines
 * interpolated from the Open-Meteo regional wind grid on top of MapLibre.
 */
export default function WindCanvasOverlay({ mapRef, gridPoints = [], active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const map = mapRef.current;
    if (!active || !canvas || !map || !gridPoints.length) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();

    // Seed particles evenly across the canvas
    const PARTICLE_COUNT = 95;
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      age: Math.floor(Math.random() * 60),
      maxAge: 50 + Math.floor(Math.random() * 45),
    }));

    // Inverse-distance-weighted wind lookup at screen coordinate (x, y)
    const sampleWind = (x, y) => {
      const lngLat = map.unproject([x, y]);
      let weightSum = 0;
      let uSum = 0;
      let vSum = 0;

      for (const pt of gridPoints) {
        const dLat = pt.latitude - lngLat.lat;
        const dLon = pt.longitude - lngLat.lng;
        const distSq = dLat * dLat + dLon * dLon + 0.05;
        const w = 1 / distSq;

        // Meteorological windDir = direction wind blows FROM; particle moves +180 deg
        const towardRad = (((pt.windDeg + 180) % 360) * Math.PI) / 180;
        const speed = Math.max(4, pt.windKmh || 8);
        uSum += Math.sin(towardRad) * speed * w;
        vSum += -Math.cos(towardRad) * speed * w;
        weightSum += w;
      }

      if (weightSum === 0) return { vx: 0.6, vy: -0.2, speed: 8 };
      const vx = uSum / weightSum;
      const vy = vSum / weightSum;
      return { vx, vy, speed: Math.hypot(vx, vy) };
    };

    const drawStaticVectors = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.72)';
      ctx.lineWidth = 1.6;

      for (const pt of gridPoints) {
        const projected = map.project([pt.longitude, pt.latitude]);
        if (
          projected.x < 0 ||
          projected.y < 0 ||
          projected.x > canvas.width ||
          projected.y > canvas.height
        ) {
          continue;
        }
        const towardRad = (((pt.windDeg + 180) % 360) * Math.PI) / 180;
        const len = Math.min(26, 8 + (pt.windKmh || 0) * 0.45);
        const dx = Math.sin(towardRad) * len;
        const dy = -Math.cos(towardRad) * len;

        ctx.beginPath();
        ctx.moveTo(projected.x, projected.y);
        ctx.lineTo(projected.x + dx, projected.y + dy);
        ctx.stroke();
      }
    };

    if (prefersReduced) {
      drawStaticVectors();
      map.on('move', drawStaticVectors);
      return () => map.off('move', drawStaticVectors);
    }

    const step = () => {
      // Fade previous trails slightly for smooth streamline effect
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';

      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';

      for (const p of particles) {
        const { vx, vy, speed } = sampleWind(p.x, p.y);
        const scale = 0.085;
        const nx = p.x + vx * scale;
        const ny = p.y + vy * scale;

        ctx.strokeStyle =
          speed >= 35
            ? 'rgba(224, 109, 83, 0.85)'
            : speed >= 18
              ? 'rgba(229, 169, 60, 0.82)'
              : 'rgba(116, 168, 137, 0.78)';

        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        p.x = nx;
        p.y = ny;
        p.age += 1;

        if (
          p.age >= p.maxAge ||
          p.x < 0 ||
          p.x > canvas.width ||
          p.y < 0 ||
          p.y > canvas.height
        ) {
          p.x = Math.random() * canvas.width;
          p.y = Math.random() * canvas.height;
          p.age = 0;
        }
      }

      animId = requestAnimationFrame(step);
    };

    const handleMoveStart = () => ctx.clearRect(0, 0, canvas.width, canvas.height);
    map.on('resize', resize);
    map.on('movestart', handleMoveStart);
    animId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animId);
      map.off('resize', resize);
      map.off('movestart', handleMoveStart);
    };
  }, [active, gridPoints, mapRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="atmos-wind-canvas"
      aria-hidden="true"
    />
  );
}
