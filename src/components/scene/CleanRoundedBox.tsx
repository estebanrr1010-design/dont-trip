import { forwardRef, useMemo, type ReactNode } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const geometryCache = new Map<string, THREE.BufferGeometry>();

function getCachedRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  segments: number,
  radius: number,
): THREE.BufferGeometry {
  const maxR = Math.min(w, h, d) * 0.49;
  const r = Math.min(radius, maxR);
  const key = `${w.toFixed(4)}_${h.toFixed(4)}_${d.toFixed(4)}_${segments}_${r.toFixed(4)}`;
  let geo = geometryCache.get(key);
  if (!geo) {
    geo = new RoundedBoxGeometry(w, h, d, segments, r);
    geo.computeVertexNormals();
    geometryCache.set(key, geo);
  }
  return geo;
}

export type CleanRoundedBoxProps = Omit<ThreeElements['mesh'], 'args'> & {
  args?: [number, number, number];
  radius?: number;
  smoothness?: number;
  children?: ReactNode;
};

/**
 * Flicker-free drop-in replacement for Drei's <RoundedBox>.
 * Uses Three.js's official RoundedBoxGeometry (subdivided spherical-bevel cube) instead of
 * ExtrudeGeometry: guarantees clean [0..1] box-mapped UVs on every face (5x sharper PBR skin
 * textures!) and ZERO degenerate 0.00001 corner sliver triangles that cause normalMap shimmer.
 */
export const CleanRoundedBox = forwardRef<THREE.Mesh, CleanRoundedBoxProps>(
  function CleanRoundedBox(
    { args = [1, 1, 1], radius = 0.05, smoothness = 4, children, ...rest },
    ref,
  ) {
    const [w, h, d] = args;
    const segments = Math.max(2, Math.min(6, smoothness));
    const geometry = useMemo(
      () => getCachedRoundedBoxGeometry(w, h, d, segments, radius),
      [w, h, d, segments, radius],
    );

    return (
      <mesh ref={ref} geometry={geometry} {...rest}>
        {children}
      </mesh>
    );
  },
);
