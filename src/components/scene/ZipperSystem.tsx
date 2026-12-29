import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CleanRoundedBox as RoundedBox } from './CleanRoundedBox';
import {
  SUITCASE_DIMS,
  sampleZipperPerimeter,
  type SuitcaseFinishSpec,
} from '../../engine/suitcaseConfig';
import { getScannedPbrLibrary } from '../../engine/pbrTextures';
import type { SuitcasePhase, SuitcaseSizeId } from '../../types';

const _brushedNorScale = new THREE.Vector2(0.14, 0.14);

interface ZipperSystemProps {
  finish: SuitcaseFinishSpec;
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  zipProgressRef: React.MutableRefObject<number>;
  lidClosedFactorRef: React.MutableRefObject<number>;
}

const TEETH_COUNT = 200;

// Front seam span for the choreographed macro close-up closing zip animation!
export const ZIP_START_T = 0.28;
export const ZIP_END_T = 0.71;

const _targetScale = new THREE.Vector3(1, 1, 1);

/**
 * High-Fidelity Choreographed Metallic Zipper System:
 * - Split upper & lower instanced metallic teeth stay visibly parted when open and
 *   cinch shut tooth-by-tooth right behind the gleaming sculpted zipper pull during
 *   the macro close-up closing animation (`zipping`).
 * - Matches antique brass on Vintage Trunk and satin metallic hardware on Hard-Shell & Soft Duffel.
 */
export function ZipperSystem({
  finish,
  sizeId,
  phase,
  zipProgressRef,
  lidClosedFactorRef,
}: ZipperSystemProps) {
  const lowerTeethRef = useRef<THREE.InstancedMesh>(null);
  const upperTeethRef = useRef<THREE.InstancedMesh>(null);
  const sliderGroupRef = useRef<THREE.Group>(null);
  const pullTabRef = useRef<THREE.Group>(null);

  const lastRenderedZipRef = useRef(-1);
  const lastRenderedLidRef = useRef(-1);
  const prevZipRef = useRef(0);

  const perimeterSamples = useMemo(() => {
    return Array.from({ length: TEETH_COUNT }, (_, i) => {
      const t = i / (TEETH_COUNT - 1);
      return { t, sample: sampleZipperPerimeter(t) };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const toothGeo = useMemo(() => new THREE.BoxGeometry(0.011, 0.009, 0.015), []);

  useEffect(() => () => toothGeo.dispose(), [toothGeo]);

  useFrame((_, delta) => {
    const zip = THREE.MathUtils.clamp(zipProgressRef.current, 0, 1);
    const lidClosed = THREE.MathUtils.clamp(lidClosedFactorRef.current, 0, 1);
    const sliderT = THREE.MathUtils.lerp(ZIP_START_T, ZIP_END_T, zip);

    const needsTeethUpdate =
      Math.abs(zip - lastRenderedZipRef.current) > 0.0002 ||
      Math.abs(lidClosed - lastRenderedLidRef.current) > 0.0005;

    if (needsTeethUpdate) {
      const lowerMesh = lowerTeethRef.current;
      const upperMesh = upperTeethRef.current;

      if (lowerMesh && upperMesh) {
        for (let i = 0; i < TEETH_COUNT; i++) {
          const { t, sample } = perimeterSamples[i];
          const isZipped = lidClosed > 0.72 && (zip >= 0.992 || t <= sliderT);
          const yaw = Math.atan2(sample.tx, sample.tz);

          const lowerY = isZipped
            ? SUITCASE_DIMS.rimY - 0.0022
            : SUITCASE_DIMS.rimY - 0.016;
          const lowerOut = isZipped ? 0.007 : 0.0025;
          dummy.position.set(
            sample.x + sample.nx * lowerOut,
            lowerY,
            sample.z + sample.nz * lowerOut,
          );
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, isZipped ? 1.15 : 0.92, 1);
          dummy.updateMatrix();
          lowerMesh.setMatrixAt(i, dummy.matrix);

          if (lidClosed > 0.5) {
            const upperY = isZipped
              ? SUITCASE_DIMS.rimY + 0.0022
              : SUITCASE_DIMS.rimY + 0.016 + (1 - lidClosed) * 0.02;
            const upperOut = isZipped ? 0.007 : 0.0025;
            const halfPitch = 0.006;
            dummy.position.set(
              sample.x + sample.nx * upperOut + sample.tx * halfPitch,
              upperY,
              sample.z + sample.nz * upperOut + sample.tz * halfPitch,
            );
            dummy.rotation.set(0, yaw, 0);
            dummy.scale.set(1, isZipped ? 1.15 : 0.92, 1);
            dummy.updateMatrix();
            upperMesh.setMatrixAt(i, dummy.matrix);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            upperMesh.setMatrixAt(i, dummy.matrix);
          }
        }
        lowerMesh.instanceMatrix.needsUpdate = true;
        upperMesh.instanceMatrix.needsUpdate = true;
      }

      lastRenderedZipRef.current = zip;
      lastRenderedLidRef.current = lidClosed;
    }

    const slider = sliderGroupRef.current;
    if (slider) {
      slider.visible = lidClosed > 0.14;
      const s = sampleZipperPerimeter(sliderT);
      const outward = 0.028;
      slider.position.set(
        s.x + s.nx * outward,
        SUITCASE_DIMS.rimY,
        s.z + s.nz * outward,
      );
      slider.rotation.set(0, Math.atan2(s.nx, s.nz), 0);

      const dt = Math.max(Math.min(delta, 0.05), 0.001);
      const isActivelyZipping = phase === 'zipping';
      const pullScale = isActivelyZipping ? 1.12 : 1.0;
      _targetScale.set(pullScale, pullScale, pullScale);
      slider.scale.lerp(_targetScale, Math.min(1, dt * 12));

      const pull = pullTabRef.current;
      if (pull) {
        const speed = THREE.MathUtils.clamp((zip - prevZipRef.current) / dt, -3, 3);
        const targetPitch = isActivelyZipping ? -0.68 : -0.18;
        pull.rotation.x = THREE.MathUtils.lerp(
          pull.rotation.x,
          targetPitch,
          Math.min(1, dt * 12),
        );
        pull.rotation.z = THREE.MathUtils.lerp(
          pull.rotation.z,
          -speed * 0.34,
          Math.min(1, dt * 12),
        );
      }
      prevZipRef.current = zip;
    }
  });

  const isTrunk = sizeId === 'trunk';
  const pbr = useMemo(() => getScannedPbrLibrary(), []);
  const pullMetalColor = isTrunk ? '#E6BE5E' : finish.zipperPullColor;
  const teethMetalColor = isTrunk ? '#F0CE72' : finish.zipperTeethColor;

  return (
    <group name="zipper-system">
      <instancedMesh
        ref={lowerTeethRef}
        args={[toothGeo, undefined, TEETH_COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={teethMetalColor}
          metalness={0.97}
          roughness={0.14}
          envMapIntensity={2.3}
        />
      </instancedMesh>

      <instancedMesh
        ref={upperTeethRef}
        args={[toothGeo, undefined, TEETH_COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={teethMetalColor}
          metalness={0.97}
          roughness={0.14}
          envMapIntensity={2.3}
        />
      </instancedMesh>

      <group ref={sliderGroupRef} name="zipper-pull">
        <RoundedBox args={[0.094, 0.046, 0.042]} radius={0.01} smoothness={3} castShadow>
          <meshPhysicalMaterial
            color={pullMetalColor}
            normalMap={pbr.brushedMetalNor}
            normalScale={_brushedNorScale}
            roughnessMap={pbr.brushedMetalRough}
            metalness={0.95}
            roughness={0.22}
            clearcoat={0.3}
            clearcoatRoughness={0.16}
            envMapIntensity={2.0}
          />
        </RoundedBox>
        <RoundedBox
          args={[0.034, 0.018, 0.028]}
          radius={0.005}
          smoothness={2}
          position={[0, 0, 0.026]}
          castShadow
        >
          <meshPhysicalMaterial
            color={pullMetalColor}
            metalness={0.96}
            roughness={0.16}
            envMapIntensity={2.0}
          />
        </RoundedBox>
        <group ref={pullTabRef} position={[0, -0.005, 0.038]} rotation={[-0.18, 0, 0]}>
          <mesh position={[0, -0.015, 0]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.022, 14]} />
            <meshStandardMaterial color={pullMetalColor} metalness={0.96} roughness={0.15} envMapIntensity={2.0} />
          </mesh>
          <RoundedBox
            args={[0.05, 0.102, 0.015]}
            radius={0.006}
            smoothness={3}
            position={[0, -0.068, 0]}
            castShadow
          >
            <meshPhysicalMaterial
              color={pullMetalColor}
              normalMap={pbr.brushedMetalNor}
              normalScale={_brushedNorScale}
              roughnessMap={pbr.brushedMetalRough}
              metalness={0.95}
              roughness={0.22}
              clearcoat={0.32}
              clearcoatRoughness={0.15}
              envMapIntensity={2.05}
            />
          </RoundedBox>
          <RoundedBox
            args={[0.02, 0.036, 0.006]}
            radius={0.002}
            smoothness={2}
            position={[0, -0.082, 0.009]}
          >
            <meshPhysicalMaterial
              color={isTrunk ? '#5C3419' : '#121826'}
              normalMap={pbr.leatherNor}
              roughness={0.45}
              clearcoat={0.28}
              metalness={0.12}
            />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}
