import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  SUITCASE_DIMS,
  sampleZipperPerimeter,
  type SuitcaseFinishSpec,
} from '../../engine/suitcaseConfig';

interface ZipperSystemProps {
  finish: SuitcaseFinishSpec;
  zipProgressRef: React.MutableRefObject<number>;
  lidAngleRef: React.MutableRefObject<number>;
}

const TEETH_COUNT = 188;

// Twin opposing zipper pulls sweep cleanly from front-left (0.07) and front-right (0.93)
// across the entire front +Z face to converge & dock right at the front TSA lock (x ~ +0.48 -> t ~ 0.596)!
const PULL_A_START = 0.07;
const PULL_A_END = 0.584;
const PULL_B_START = 0.93;
const PULL_B_END = 0.608;

/**
 * Photorealistic dual-pull metallic zipper system with split upper/lower tooth tracks.
 * - While unzipped (between Pull A and Pull B), upper and lower tooth rows stay visibly
 *   parted along a dark seam gap; the instant the twin brushed-metal sliders sweep past,
 *   teeth cinch tightly into a gleaming interlocked metallic seam!
 * - At zip=1, both teardrop pulls remain proudly docked at the front TSA combination lock.
 * - Strict dirty-checking skips matrix uploads on idle frames for crisp mobile performance.
 */
export function ZipperSystem({
  finish,
  zipProgressRef,
  lidAngleRef,
}: ZipperSystemProps) {
  const lowerTeethRef = useRef<THREE.InstancedMesh>(null);
  const upperTeethRef = useRef<THREE.InstancedMesh>(null);
  const pullARef = useRef<THREE.Group>(null);
  const pullATabRef = useRef<THREE.Group>(null);
  const pullBRef = useRef<THREE.Group>(null);
  const pullBTabRef = useRef<THREE.Group>(null);

  const lastZipRef = useRef(-1);
  const lastLidRef = useRef(999);
  const prevZipVelRef = useRef(0);

  const perimeterSamples = useMemo(() => {
    return Array.from({ length: TEETH_COUNT }, (_, i) => {
      const t = i / (TEETH_COUNT - 1);
      return { t, sample: sampleZipperPerimeter(t) };
    });
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const toothGeo = useMemo(() => new THREE.BoxGeometry(0.011, 0.0085, 0.014), []);

  useEffect(() => {
    return () => {
      toothGeo.dispose();
    };
  }, [toothGeo]);

  useFrame((state, delta) => {
    const zip = THREE.MathUtils.clamp(zipProgressRef.current, 0, 1);
    const lidAngle = lidAngleRef.current;
    const lidClosedFactor = THREE.MathUtils.clamp(1 - Math.abs(lidAngle) / 0.16, 0, 1);

    const tA = THREE.MathUtils.lerp(PULL_A_START, PULL_A_END, zip);
    const tB = THREE.MathUtils.lerp(PULL_B_START, PULL_B_END, zip);

    // Dirty-check: only update 376 instanced tooth matrices when zip or lid angle changes!
    const needsTeethUpdate =
      Math.abs(zip - lastZipRef.current) > 0.0002 ||
      Math.abs(lidAngle - lastLidRef.current) > 0.0005;

    if (needsTeethUpdate) {
      const lowerMesh = lowerTeethRef.current;
      const upperMesh = upperTeethRef.current;

      if (lowerMesh && upperMesh) {
        for (let i = 0; i < TEETH_COUNT; i++) {
          const { t, sample } = perimeterSamples[i];
          const isZipped = lidClosedFactor > 0.65 && (zip >= 0.992 || t <= tA || t >= tB);
          const yaw = Math.atan2(sample.tx, sample.tz);

          // Lower rim tooth track
          const lowerY = isZipped
            ? SUITCASE_DIMS.rimY - 0.0022
            : SUITCASE_DIMS.rimY - 0.013;
          const lowerOut = isZipped ? 0.006 : 0.0025;
          dummy.position.set(
            sample.x + sample.nx * lowerOut,
            lowerY,
            sample.z + sample.nz * lowerOut,
          );
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, isZipped ? 1.1 : 0.9, 1);
          dummy.updateMatrix();
          lowerMesh.setMatrixAt(i, dummy.matrix);

          // Upper lid tooth track (visible once lid seats near flush, cinches tightly behind pulls!)
          if (lidClosedFactor > 0.4) {
            const upperY = isZipped
              ? SUITCASE_DIMS.rimY + 0.0022
              : SUITCASE_DIMS.rimY + 0.013 + (1 - lidClosedFactor) * 0.02;
            const upperOut = isZipped ? 0.006 : 0.0025;
            // Offset half a tooth pitch along tangent so upper & lower teeth physically interlock!
            const halfPitch = 0.006;
            dummy.position.set(
              sample.x + sample.nx * upperOut + sample.tx * halfPitch,
              upperY,
              sample.z + sample.nz * upperOut + sample.tz * halfPitch,
            );
            dummy.rotation.set(0, yaw, 0);
            dummy.scale.set(1, isZipped ? 1.1 : 0.9, 1);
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
      lastZipRef.current = zip;
      lastLidRef.current = lidAngle;
    }

    // Update twin opposing brushed-metal zipper sliders & articulated teardrop tabs
    const dt = Math.max(Math.min(delta, 0.05), 0.001);
    const speed = THREE.MathUtils.clamp((zip - prevZipVelRef.current) / dt, -2.5, 2.5);
    prevZipVelRef.current = zip;

    const updateSlider = (
      group: THREE.Group | null,
      tab: THREE.Group | null,
      tParam: number,
      dirSign: number,
    ) => {
      if (!group) return;
      const s = sampleZipperPerimeter(tParam);
      const outward = 0.022;
      group.position.set(
        s.x + s.nx * outward,
        SUITCASE_DIMS.rimY,
        s.z + s.nz * outward,
      );
      group.rotation.set(0, Math.atan2(s.nx, s.nz), 0);

      if (tab) {
        const restPitch = 0.28;
        const activeLift = Math.min(0.68, Math.abs(speed) * 0.5);
        const flutter =
          Math.abs(speed) > 0.04
            ? Math.sin(state.clock.elapsedTime * 42 + dirSign) * 0.05
            : 0;
        tab.rotation.x = THREE.MathUtils.lerp(
          tab.rotation.x,
          restPitch - activeLift + flutter,
          Math.min(1, dt * 14),
        );
        tab.rotation.z = THREE.MathUtils.lerp(
          tab.rotation.z,
          -speed * dirSign * 0.32,
          Math.min(1, dt * 12),
        );
      }
    };

    updateSlider(pullARef.current, pullATabRef.current, tA, 1);
    updateSlider(pullBRef.current, pullBTabRef.current, tB, -1);
  });

  return (
    <group name="zipper-system">
      {/* Lower rim metallic tooth track */}
      <instancedMesh
        ref={lowerTeethRef}
        args={[toothGeo, undefined, TEETH_COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={finish.zipperTeethColor}
          metalness={0.9}
          roughness={0.22}
          envMapIntensity={1.25}
        />
      </instancedMesh>

      {/* Upper interlocking metallic tooth track */}
      <instancedMesh
        ref={upperTeethRef}
        args={[toothGeo, undefined, TEETH_COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={finish.zipperTeethColor}
          metalness={0.9}
          roughness={0.22}
          envMapIntensity={1.25}
        />
      </instancedMesh>

      {/* Dual Sculpted Brushed-Metal Zipper Pulls converging at the front TSA lock */}
      <ZipperSliderMesh
        groupRef={pullARef}
        tabRef={pullATabRef}
        finish={finish}
      />
      <ZipperSliderMesh
        groupRef={pullBRef}
        tabRef={pullBTabRef}
        finish={finish}
      />
    </group>
  );
}

interface ZipperSliderMeshProps {
  groupRef: React.RefObject<THREE.Group | null>;
  tabRef: React.RefObject<THREE.Group | null>;
  finish: SuitcaseFinishSpec;
}

function ZipperSliderMesh({ groupRef, tabRef, finish }: ZipperSliderMeshProps) {
  return (
    <group ref={groupRef}>
      {/* Precision beveled slider carriage */}
      <RoundedBox args={[0.078, 0.04, 0.036]} radius={0.01} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial
          color={finish.hardwareColor}
          metalness={finish.hardwareMetalness}
          roughness={finish.hardwareRoughness}
          envMapIntensity={1.4}
        />
      </RoundedBox>

      {/* Center bridge loop */}
      <RoundedBox
        args={[0.03, 0.016, 0.024]}
        radius={0.005}
        smoothness={2}
        position={[0, 0, 0.022]}
        castShadow
      >
        <meshStandardMaterial
          color={finish.hardwareColor}
          metalness={finish.hardwareMetalness}
          roughness={finish.hardwareRoughness * 0.85}
        />
      </RoundedBox>

      {/* Articulated teardrop ergonomic pull tab */}
      <group ref={tabRef} position={[0, -0.004, 0.032]} rotation={[0.28, 0, 0]}>
        <mesh position={[0, -0.016, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.024, 12]} />
          <meshStandardMaterial
            color={finish.hardwareColor}
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>
        <RoundedBox
          args={[0.042, 0.118, 0.013]}
          radius={0.006}
          smoothness={3}
          position={[0, -0.076, 0]}
          castShadow
        >
          <meshStandardMaterial
            color={finish.hardwareColor}
            metalness={finish.hardwareMetalness}
            roughness={finish.hardwareRoughness}
            envMapIntensity={1.45}
          />
        </RoundedBox>
        {/* Dark anodized ergonomic thumb-grip accent slot */}
        <RoundedBox
          args={[0.02, 0.044, 0.006]}
          radius={0.002}
          smoothness={2}
          position={[0, -0.094, 0.0055]}
        >
          <meshStandardMaterial color="#25272C" metalness={0.28} roughness={0.55} />
        </RoundedBox>
      </group>
    </group>
  );
}
