import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { SUITCASE_DIMS } from '../../engine/suitcaseConfig';
import type { SuitcasePhase, SuitcaseSizeId } from '../../types';

interface CameraControllerProps {
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  lidAngleRef: React.MutableRefObject<number>;
  isDraggingItem: boolean;
  customizeOpen: boolean;
  newTripOpen: boolean;
}

const _openPos = new THREE.Vector3();
const _openTarget = new THREE.Vector3();
const _closedPos = new THREE.Vector3();
const _closedTarget = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

/**
 * Aspect-ratio-aware Apple product-photography camera rig.
 * - Continuously interpolates framing with `lidAngleRef.current` during lid closure/reopen
 *   so the lid is NEVER cropped off the top edge mid-motion.
 * - Uses one unified clock (`elapsedRef`) for OrbitControls timeout so recentering never breaks.
 * - Shifts cleanly above CustomizeDrawer & CompletionOverlay on desktop and portrait mobile.
 */
export function CameraController({
  phase,
  sizeId,
  lidAngleRef,
  isDraggingItem,
  customizeOpen,
  newTripOpen,
}: CameraControllerProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const userInteractingRef = useRef(false);
  const lastInteractionElapsedRef = useRef(-100);
  const clockElapsedRef = useRef(0);
  const initializedRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const isPortrait = aspect < 0.85;

  const computeFraming = (t: number) => {
    const breathX = Math.sin(t * 0.42) * 0.05;
    const breathY = Math.cos(t * 0.34) * 0.028;

    const vFovRad = THREE.MathUtils.degToRad(35);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    const sizeBoost = sizeId === 'check-in' ? 1.09 : sizeId === 'weekender' ? 0.95 : 1.0;

    // 1. Canonical OPEN suitcase framing
    const openDistBase = customizeOpen ? 1.08 : 1.0;
    const openNeededW = (isPortrait ? 2.95 : 3.58) * sizeBoost * openDistBase;
    const openNeededH = (isPortrait ? 3.55 : 3.38) * sizeBoost * openDistBase;
    const openDist = Math.max(
      5.7 * sizeBoost * openDistBase,
      openNeededW / (2 * tanHalfH),
      openNeededH / (2 * tanHalfV),
    );
    const openAz = isPortrait ? 0.14 : 0.22;
    const openEl = isPortrait ? 0.5 : 0.51;
    const openSheetShiftY = customizeOpen
      ? isPortrait
        ? -0.46
        : -0.34
      : newTripOpen
        ? -0.15
        : 0;
    _openTarget.set(0, (isPortrait ? 0.96 : 0.96) + openSheetShiftY, -0.05);
    _openPos.set(
      _openTarget.x + Math.sin(openAz) * Math.cos(openEl) * openDist + breathX,
      _openTarget.y + Math.sin(openEl) * openDist + breathY,
      _openTarget.z + Math.cos(openAz) * Math.cos(openEl) * openDist,
    );

    // 2. Canonical CLOSED / ZIPPING / COMPLETED hero showcase framing
    const isCompleted = phase === 'completed';
    const closedNeededW = 3.15 * sizeBoost;
    const closedNeededH = (isPortrait ? 2.95 : 2.38) * sizeBoost;
    const closedDist = Math.max(
      (isCompleted ? 4.45 : 4.2) * sizeBoost,
      closedNeededW / (2 * tanHalfH),
      closedNeededH / (2 * tanHalfV),
    );
    const closedAz = isCompleted ? 0.34 : 0.26;
    const closedEl = isPortrait ? 0.5 : 0.45;
    // Lower target slightly on completed/customize so the closed case floats proudly ABOVE the bottom card
    const closedTargetY = customizeOpen
      ? isPortrait
        ? -0.22
        : -0.12
      : isCompleted
        ? isPortrait
          ? -0.14
          : -0.06
        : 0.36;

    _closedTarget.set(0, closedTargetY, 0.04);
    _closedPos.set(
      _closedTarget.x + Math.sin(closedAz) * Math.cos(closedEl) * closedDist + breathX,
      _closedTarget.y + Math.sin(closedEl) * closedDist + breathY,
      _closedTarget.z + Math.cos(closedAz) * Math.cos(closedEl) * closedDist,
    );

    // 3. Continuously tie camera zoom/framing to the live physical lid angle (0 = open, 1 = closed)
    // Smoothstep curve holds wide framing until the lid has folded well down -> ZERO lid cropping!
    const rawClosed = THREE.MathUtils.clamp(
      1 - Math.abs(lidAngleRef.current / SUITCASE_DIMS.lidOpenAngle),
      0,
      1,
    );
    const blend = rawClosed * rawClosed * (3 - 2 * rawClosed);

    _desiredTarget.lerpVectors(_openTarget, _closedTarget, blend);
    _desiredPos.lerpVectors(_openPos, _closedPos, blend);
  };

  useEffect(() => {
    if (!initializedRef.current) {
      computeFraming(0);
      camera.position.copy(_desiredPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(_desiredTarget);
        controlsRef.current.update();
      } else {
        camera.lookAt(_desiredTarget);
      }
      initializedRef.current = true;
    }
  });

  useEffect(() => {
    if (phase !== 'open') {
      lastInteractionElapsedRef.current = -100;
    }
  }, [phase]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const t = state.clock.elapsedTime;
    clockElapsedRef.current = t;
    const dt = Math.min(delta, 0.05);

    const recentlyOrbited = t - lastInteractionElapsedRef.current < 3.8;
    if (isDraggingItem || userInteractingRef.current || (recentlyOrbited && phase === 'open')) {
      controls.update();
      return;
    }

    computeFraming(t);
    const speed = phase === 'open' ? 2.6 : 4.2;
    const factor = 1 - Math.exp(-speed * dt);

    camera.position.lerp(_desiredPos, factor);
    controls.target.lerp(_desiredTarget, factor);
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingItem && (phase === 'open' || phase === 'completed')}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.2}
      maxDistance={12}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.14}
      minAzimuthAngle={-Math.PI * 0.52}
      maxAzimuthAngle={Math.PI * 0.52}
      onStart={() => {
        userInteractingRef.current = true;
      }}
      onEnd={() => {
        userInteractingRef.current = false;
        lastInteractionElapsedRef.current = clockElapsedRef.current;
      }}
    />
  );
}
