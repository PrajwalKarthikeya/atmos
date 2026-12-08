import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Convert geographic latitude/longitude (degrees) to 3D Cartesian point on sphere of radius r.
 */
function latLonToVector3(lat, lon, radius = 1.64) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

/**
 * Generate a crisp procedural mineral Earth texture (basalt oceans, subtle landmasses, graticules)
 * so the 3D globe renders reliably without external image CORS dependencies.
 */
function createEarthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep obsidian-basalt ocean
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, '#131720');
  oceanGrad.addColorStop(0.5, '#0b0e14');
  oceanGrad.addColorStop(1, '#131720');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle latitude/longitude grid lines
  ctx.strokeStyle = 'rgba(243, 241, 236, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += canvas.width / 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += canvas.height / 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Stylized landmass silhouettes (equirectangular approximation)
  const drawLand = (points) => {
    ctx.beginPath();
    points.forEach(([lon, lat], i) => {
      const x = ((lon + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  ctx.fillStyle = '#252a34';
  ctx.strokeStyle = 'rgba(229, 169, 60, 0.25)';
  ctx.lineWidth = 1.5;

  // North America
  drawLand([[-165, 65], [-130, 70], [-65, 62], [-55, 48], [-82, 25], [-105, 18], [-125, 40], [-150, 58]]);
  // South America
  drawLand([[-80, 10], [-36, -6], [-40, -24], [-68, -54], [-76, -42], [-81, -4]]);
  // Europe
  drawLand([[-10, 36], [30, 38], [45, 58], [26, 70], [4, 62], [-9, 44]]);
  // Africa
  drawLand([[-17, 15], [-6, 35], [32, 31], [50, 11], [40, -18], [20, -34], [10, -5], [-14, 5]]);
  // Asia
  drawLand([[32, 38], [68, 72], [168, 66], [142, 44], [122, 24], [104, 2], [78, 8], [56, 24]]);
  // Australia
  drawLand([[114, -22], [130, -12], [153, -26], [146, -38], [116, -34]]);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generate a translucent procedural atmospheric cloud band texture.
 */
function createCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 95; i += 1) {
    const cx = ((i * 73) % 512);
    const cy = 24 + ((i * 41) % 208);
    const rx = 26 + (i % 5) * 14;
    const ry = 7 + (i % 3) * 5;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    grad.addColorStop(0, 'rgba(243, 241, 236, 0.38)');
    grad.addColorStop(1, 'rgba(243, 241, 236, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

function EarthScene({
  activeLocation,
  stations = [],
  gridPoints = [],
  showClouds = true,
  showOverlays = true,
  autoRotate = true,
  dragRotation,
}) {
  const globeGroupRef = useRef(null);
  const cloudsRef = useRef(null);

  const earthTexture = useMemo(() => createEarthTexture(), []);
  const cloudTexture = useMemo(() => createCloudTexture(), []);

  useEffect(() => {
    return () => {
      earthTexture.dispose();
      cloudTexture.dispose();
    };
  }, [earthTexture, cloudTexture]);

  useFrame((_, delta) => {
    if (globeGroupRef.current) {
      if (autoRotate && !dragRotation.current.dragging) {
        dragRotation.current.y += delta * 0.14;
      }
      globeGroupRef.current.rotation.y = dragRotation.current.y;
      globeGroupRef.current.rotation.x = dragRotation.current.x;
    }
    if (cloudsRef.current && showClouds) {
      cloudsRef.current.rotation.y += delta * 0.04;
    }
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 2.5, 4]} intensity={1.9} color="#f5e6c8" />
      <pointLight position={[-4, -2, -3]} intensity={0.65} color="#74a889" />

      <group ref={globeGroupRef}>
        {/* Core Earth Sphere */}
        <mesh>
          <sphereGeometry args={[1.6, 48, 48]} />
          <meshStandardMaterial
            map={earthTexture}
            roughness={0.82}
            metalness={0.12}
          />
        </mesh>

        {/* Optional Translucent Cloud Shell */}
        {showClouds && (
          <mesh ref={cloudsRef}>
            <sphereGeometry args={[1.63, 40, 40]} />
            <meshStandardMaterial
              map={cloudTexture}
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Atmospheric Limb Glow */}
        <mesh>
          <sphereGeometry args={[1.7, 40, 40]} />
          <meshBasicMaterial
            color="#e5a93c"
            transparent
            opacity={0.07}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>

        {/* Station Markers at Real Lat/Lon */}
        {stations.map((loc) => {
          const isActive = loc.id === activeLocation?.id;
          const pos = latLonToVector3(loc.latitude, loc.longitude, 1.65);
          return (
            <mesh key={loc.id} position={pos}>
              <sphereGeometry args={[isActive ? 0.048 : 0.032, 16, 16]} />
              <meshStandardMaterial
                color={isActive ? '#e5a93c' : '#74a889'}
                emissive={isActive ? '#e5a93c' : '#74a889'}
                emissiveIntensity={isActive ? 1.4 : 0.6}
              />
            </mesh>
          );
        })}

        {/* Optional Live Weather Grid Thermal Points */}
        {showOverlays &&
          gridPoints.map((pt, idx) => {
            const pos = latLonToVector3(pt.latitude, pt.longitude, 1.645);
            const color =
              (pt.tempC ?? 15) >= 25
                ? '#e06d53'
                : (pt.tempC ?? 15) >= 12
                  ? '#e5a93c'
                  : '#74a889';
            return (
              <mesh key={`${pt.latitude}-${pt.longitude}-${idx}`} position={pos}>
                <sphereGeometry args={[0.02, 10, 10]} />
                <meshBasicMaterial color={color} transparent opacity={0.75} />
              </mesh>
            );
          })}
      </group>
    </>
  );
}

/**
 * Three.js / React Three Fiber 3D Atmospheric Globe Canvas with pointer-drag rotation.
 */
export default function AtmosGlobe({
  activeLocation,
  stations = [],
  gridPoints = [],
  showClouds = true,
  showOverlays = true,
  autoRotate = true,
}) {
  // Orient globe initially near the active city's longitude
  const initialLonRad = -((activeLocation?.longitude || 0) * Math.PI) / 180 - Math.PI / 2;
  const dragRotation = useRef({
    x: 0.22,
    y: initialLonRad,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    dragRotation.current.y =
      -((activeLocation?.longitude || 0) * Math.PI) / 180 - Math.PI / 2;
  }, [activeLocation?.id, activeLocation?.longitude]);

  const handlePointerDown = (event) => {
    dragRotation.current.dragging = true;
    dragRotation.current.lastX = event.clientX;
    dragRotation.current.lastY = event.clientY;
  };

  const handlePointerMove = (event) => {
    if (!dragRotation.current.dragging) return;
    const dx = event.clientX - dragRotation.current.lastX;
    const dy = event.clientY - dragRotation.current.lastY;
    dragRotation.current.lastX = event.clientX;
    dragRotation.current.lastY = event.clientY;

    dragRotation.current.y += dx * 0.008;
    dragRotation.current.x = Math.max(
      -1.1,
      Math.min(1.1, dragRotation.current.x + dy * 0.006)
    );
  };

  const handlePointerUp = () => {
    dragRotation.current.dragging = false;
  };

  return (
    <div
      className="atmos-globe-canvas-wrap"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      role="img"
      aria-label={`Interactive 3D Atmospheric Globe centered near ${activeLocation?.name || 'Earth'}`}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.2, 4.35], fov: 42 }}
      >
        <EarthScene
          activeLocation={activeLocation}
          stations={stations}
          gridPoints={gridPoints}
          showClouds={showClouds}
          showOverlays={showOverlays}
          autoRotate={autoRotate}
          dragRotation={dragRotation}
        />
      </Canvas>
    </div>
  );
}
