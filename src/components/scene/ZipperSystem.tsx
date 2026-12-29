import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  SUITCASE_DIMS,
  SUITCASE_SIZES,
  sampleZipperPerimeter,
  type SuitcaseFinishSpec,
} from '../../engine/suitcaseConfig';
import { soundEngine } from '../../engine/soundEngine';
import type { SuitcasePhase, SuitcaseSizeId } from '../../types';

export interface ZipperBadgePosition {
  pullX: number;
  pullY: number;
  endX: number;
  endY: number;
  visible: boolean;
}

interface ZipperSystemProps {
  finish: SuitcaseFinishSpec;
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  zipProgressRef: React.MutableRefObject<number>;
  lidClosedFactorRef: React.MutableRefObject<number>;
  onZipperBadgeUpdate?: (pos: ZipperBadgePosition) => void;
  onZipDraggingChange?: (dragging: boolean) => void;
  onZipProgressReport?: (progress: number) => void;
  onZipCompleted?: () => void;
}

const TEETH_COUNT = 188;

// Interactive zipper sweeps cleanly across the full camera-facing front +Z edge
// (left corner -> right TSA lock corner) with all teeth ahead of slider visibly parted!
const ZIP_START_T = 0.30;
const ZIP_END_T = 0.695;

// Zero-GC reusable scratch vectors
const _startWorld = new THREE.Vector3();
const _endWorld = new THREE.Vector3();
const _projStart = new THREE.Vector3();
const _projEnd = new THREE.Vector3();
const _pullWorld = new THREE.Vector3();
const _targetScale = new THREE.Vector3();
const _badgePayload: ZipperBadgePosition = {
  pullX: 0,
  pullY: 0,
  endX: 0,
  endY: 0,
  visible: false,
};

/**
 * Interactive Physical Zipper System:
 * - Split upper & lower instanced metallic teeth remain physically parted ahead of the slider
 *   and interlock shut tooth-by-tooth right behind the user's dragged pull!
 * - High-contrast machined metal carriage & compact teardrop pull cleanly clear the front carry handle.
 * - Requires physical drag from the pull (no far-track tap-teleport bypass!), cancels pending latch
 *   timers safely on phase exit, and drives the projected "Slide ->" pill directly with zero per-frame GC.
 */
export function ZipperSystem({
  finish,
  sizeId,
  phase,
  zipProgressRef,
  lidClosedFactorRef,
  onZipperBadgeUpdate,
  onZipDraggingChange,
  onZipProgressReport,
  onZipCompleted,
}: ZipperSystemProps) {
  const { camera, gl, size } = useThree();

  const lowerTeethRef = useRef<THREE.InstancedMesh>(null);
  const upperTeethRef = useRef<THREE.InstancedMesh>(null);
  const sliderGroupRef = useRef<THREE.Group>(null);
  const pullTabRef = useRef<THREE.Group>(null);
  const trackGuideMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trackGuideMeshRef = useRef<THREE.Mesh>(null);

  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const grabOffsetProgressRef = useRef(0);
  const lastSoundStepRef = useRef(-1);
  const completedLatchRef = useRef(false);
  const latchTimerRef = useRef<number | null>(null);

  const lastRenderedZipRef = useRef(-1);
  const lastRenderedLidRef = useRef(-1);
  const prevZipVelRef = useRef(0);

  const sizeScale = SUITCASE_SIZES[sizeId].scale;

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
      if (latchTimerRef.current !== null) {
        window.clearTimeout(latchTimerRef.current);
        latchTimerRef.current = null;
      }
    };
  }, [toothGeo]);

  // Reset latch guard & safely cancel any pending latch completion timer on phase transitions
  useEffect(() => {
    if (phase === 'ready_to_zip') {
      completedLatchRef.current = false;
      lastSoundStepRef.current = Math.floor(zipProgressRef.current * 28);
    } else {
      if (latchTimerRef.current !== null) {
        window.clearTimeout(latchTimerRef.current);
        latchTimerRef.current = null;
      }
      if (draggingRef.current) {
        const pid = activePointerIdRef.current;
        draggingRef.current = false;
        activePointerIdRef.current = null;
        setDragging(false);
        onZipDraggingChange?.(false);
        if (pid !== null) {
          try {
            gl.domElement.releasePointerCapture(pid);
          } catch {
            // Ignore synthetic events
          }
        }
      }
    }
  }, [phase, zipProgressRef, onZipDraggingChange, gl.domElement]);

  // Project client pointer (clientX, clientY) cleanly onto [0..1] along the 3D front zipper seam
  const clientPointToZipProgress = useCallback(
    (clientX: number, clientY: number): number => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return zipProgressRef.current;

      const sStart = sampleZipperPerimeter(ZIP_START_T);
      const sEnd = sampleZipperPerimeter(ZIP_END_T);

      _startWorld.set(
        sStart.x * sizeScale[0],
        SUITCASE_DIMS.rimY * sizeScale[1],
        sStart.z * sizeScale[2],
      );
      _endWorld.set(
        sEnd.x * sizeScale[0],
        SUITCASE_DIMS.rimY * sizeScale[1],
        sEnd.z * sizeScale[2],
      );

      _projStart.copy(_startWorld).project(camera);
      _projEnd.copy(_endWorld).project(camera);

      const x0 = rect.left + (_projStart.x * 0.5 + 0.5) * rect.width;
      const y0 = rect.top + (-_projStart.y * 0.5 + 0.5) * rect.height;
      const x1 = rect.left + (_projEnd.x * 0.5 + 0.5) * rect.width;
      const y1 = rect.top + (-_projEnd.y * 0.5 + 0.5) * rect.height;

      const dx = x1 - x0;
      const dy = y1 - y0;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) return zipProgressRef.current;

      const t = ((clientX - x0) * dx + (clientY - y0) * dy) / lenSq;
      return THREE.MathUtils.clamp(t, 0, 1);
    },
    [camera, gl.domElement, sizeScale, zipProgressRef],
  );

  const scheduleZipCompletion = useCallback(() => {
    if (latchTimerRef.current !== null) {
      window.clearTimeout(latchTimerRef.current);
    }
    latchTimerRef.current = window.setTimeout(() => {
      latchTimerRef.current = null;
      soundEngine.playReadyChime();
      onZipCompleted?.();
    }, 160);
  }, [onZipCompleted]);

  const startZipDrag = useCallback(
    (e: ThreeEvent<PointerEvent>, grabbedPullDirectly: boolean) => {
      if (phase !== 'ready_to_zip' || completedLatchRef.current) return;

      const pointerProj = clientPointToZipProgress(e.clientX, e.clientY);

      // Require grabbing near the current pull position (prevents tapping the far right end
      // of the track from teleport-bypassing physical zipping!)
      if (!grabbedPullDirectly && Math.abs(pointerProj - zipProgressRef.current) > 0.24) {
        return;
      }

      e.stopPropagation();
      // Preserve zero-jump offset from current zipper pull position
      grabOffsetProgressRef.current = zipProgressRef.current - pointerProj;

      activePointerIdRef.current = e.pointerId;
      draggingRef.current = true;
      setDragging(true);
      onZipDraggingChange?.(true);
      soundEngine.playPickup();

      try {
        gl.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore on synthetic test events
      }
    },
    [phase, clientPointToZipProgress, zipProgressRef, onZipDraggingChange, gl.domElement],
  );

  // Global window pointermove/pointerup filtered strictly by activePointerId
  useEffect(() => {
    if (!dragging) return;

    const handleMove = (ev: PointerEvent) => {
      if (!draggingRef.current || completedLatchRef.current) return;
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) {
        return;
      }

      const raw = clientPointToZipProgress(ev.clientX, ev.clientY);
      // Gently relax small initial thumb offset so pull tracks smoothly to 100%
      grabOffsetProgressRef.current *= 0.9;
      const next = THREE.MathUtils.clamp(raw + grabOffsetProgressRef.current, 0, 1);

      zipProgressRef.current = next;
      onZipProgressReport?.(next);

      // Fire crisp real-time metallic tooth tick every ~3.5% travel
      const step = Math.floor(next * 28);
      if (step !== lastSoundStepRef.current) {
        lastSoundStepRef.current = step;
        soundEngine.playZipTooth(next);
      }

      // Snap-latch magnetically into 100% when user slides past 92%
      if (next >= 0.92 && !completedLatchRef.current) {
        completedLatchRef.current = true;
        zipProgressRef.current = 1;
        onZipProgressReport?.(1);
        const pid = activePointerIdRef.current;
        draggingRef.current = false;
        activePointerIdRef.current = null;
        setDragging(false);
        onZipDraggingChange?.(false);
        if (pid !== null) {
          try {
            gl.domElement.releasePointerCapture(pid);
          } catch {
            // Ignore synthetic events
          }
        }
        soundEngine.playZipLatch();
        scheduleZipCompletion();
      }
    };

    const handleUp = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) {
        return;
      }
      const pid = activePointerIdRef.current;
      draggingRef.current = false;
      activePointerIdRef.current = null;
      setDragging(false);
      onZipDraggingChange?.(false);
      if (pid !== null) {
        try {
          gl.domElement.releasePointerCapture(pid);
        } catch {
          // Ignore synthetic events
        }
      }

      // Also complete cleanly if released very close to latch (>= 0.88)
      if (zipProgressRef.current >= 0.88 && !completedLatchRef.current) {
        completedLatchRef.current = true;
        zipProgressRef.current = 1;
        onZipProgressReport?.(1);
        soundEngine.playZipLatch();
        scheduleZipCompletion();
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [
    dragging,
    clientPointToZipProgress,
    zipProgressRef,
    onZipDraggingChange,
    onZipProgressReport,
    scheduleZipCompletion,
    gl.domElement,
  ]);

  // Tactile cursor affordance on desktop
  useEffect(() => {
    if (dragging) {
      document.body.style.cursor = 'grabbing';
      return () => {
        document.body.style.cursor = '';
      };
    }
    if (hovered && phase === 'ready_to_zip') {
      document.body.style.cursor = 'grab';
      return () => {
        document.body.style.cursor = '';
      };
    }
    return undefined;
  }, [dragging, hovered, phase]);

  useFrame((state, delta) => {
    const zip = THREE.MathUtils.clamp(zipProgressRef.current, 0, 1);
    const lidClosed = THREE.MathUtils.clamp(lidClosedFactorRef.current, 0, 1);

    const sliderT = THREE.MathUtils.lerp(ZIP_START_T, ZIP_END_T, zip);

    // Dirty-check tooth matrix updates for crisp mobile GPU efficiency
    const needsTeethUpdate =
      Math.abs(zip - lastRenderedZipRef.current) > 0.0002 ||
      Math.abs(lidClosed - lastRenderedLidRef.current) > 0.0005;

    if (needsTeethUpdate) {
      const lowerMesh = lowerTeethRef.current;
      const upperMesh = upperTeethRef.current;

      if (lowerMesh && upperMesh) {
        for (let i = 0; i < TEETH_COUNT; i++) {
          const { t, sample } = perimeterSamples[i];
          // Physically accurate interlocking: teeth BEHIND the pull (t <= sliderT) are zipped shut;
          // ALL teeth AHEAD of the pull (t > sliderT) stay parted until latched at 100%!
          const isZipped = lidClosed > 0.72 && (zip >= 0.992 || t <= sliderT);
          const yaw = Math.atan2(sample.tx, sample.tz);

          const lowerY = isZipped
            ? SUITCASE_DIMS.rimY - 0.0022
            : SUITCASE_DIMS.rimY - 0.015;
          const lowerOut = isZipped ? 0.0065 : 0.0025;
          dummy.position.set(
            sample.x + sample.nx * lowerOut,
            lowerY,
            sample.z + sample.nz * lowerOut,
          );
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, isZipped ? 1.12 : 0.9, 1);
          dummy.updateMatrix();
          lowerMesh.setMatrixAt(i, dummy.matrix);

          if (lidClosed > 0.5) {
            const upperY = isZipped
              ? SUITCASE_DIMS.rimY + 0.0022
              : SUITCASE_DIMS.rimY + 0.015 + (1 - lidClosed) * 0.02;
            const upperOut = isZipped ? 0.0065 : 0.0025;
            const halfPitch = 0.006;
            dummy.position.set(
              sample.x + sample.nx * upperOut + sample.tx * halfPitch,
              upperY,
              sample.z + sample.nz * upperOut + sample.tz * halfPitch,
            );
            dummy.rotation.set(0, yaw, 0);
            dummy.scale.set(1, isZipped ? 1.12 : 0.9, 1);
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

    // Position the sculpted high-contrast machined zipper slider + compact teardrop tab
    const slider = sliderGroupRef.current;
    if (slider) {
      // Hide slider cleanly while open packing so no stray pull hangs off the bottom rim
      slider.visible = lidClosed > 0.14;

      const s = sampleZipperPerimeter(sliderT);
      const outward = 0.028;
      slider.position.set(
        s.x + s.nx * outward,
        SUITCASE_DIMS.rimY,
        s.z + s.nz * outward,
      );
      slider.rotation.set(0, Math.atan2(s.nx, s.nz), 0);

      // Update floating "Slide ->" badge directly from exact world position (zero GC, zero extra RAF!)
      if (phase === 'ready_to_zip' && slider.visible) {
        const sEnd = sampleZipperPerimeter(ZIP_END_T);
        _endWorld.set(
          sEnd.x * sizeScale[0],
          SUITCASE_DIMS.rimY * sizeScale[1],
          (sEnd.z + 0.03) * sizeScale[2],
        );
        _projEnd.copy(_endWorld).project(camera);

        slider.getWorldPosition(_pullWorld);
        _pullWorld.y -= 0.02 * sizeScale[1];
        _pullWorld.project(camera);

        _badgePayload.pullX = (_pullWorld.x * 0.5 + 0.5) * size.width;
        _badgePayload.pullY = (-_pullWorld.y * 0.5 + 0.5) * size.height;
        _badgePayload.endX = (_projEnd.x * 0.5 + 0.5) * size.width;
        _badgePayload.endY = (-_projEnd.y * 0.5 + 0.5) * size.height;
        _badgePayload.visible = !draggingRef.current && zip < 0.92;
        onZipperBadgeUpdate?.(_badgePayload);
      } else if (_badgePayload.visible) {
        _badgePayload.visible = false;
        onZipperBadgeUpdate?.(_badgePayload);
      }

      const pullScale =
        phase === 'ready_to_zip'
          ? dragging
            ? 1.12
            : hovered
              ? 1.09
              : 1.05
          : 1.0;
      const dt = Math.max(Math.min(delta, 0.05), 0.001);
      _targetScale.set(pullScale, pullScale, pullScale);
      slider.scale.lerp(_targetScale, Math.min(1, dt * 14));

      const pull = pullTabRef.current;
      if (pull) {
        const speed = THREE.MathUtils.clamp((zip - prevZipVelRef.current) / dt, -3, 3);
        // Subtle outward cant clears the front carry handle cleanly at mid-zip!
        const restPitch = phase === 'ready_to_zip' ? -0.32 : -0.14;
        const dragLift = dragging ? 0.42 : Math.min(0.45, Math.abs(speed) * 0.35);
        const inviteNudge =
          phase === 'ready_to_zip' && !dragging
            ? Math.sin(state.clock.elapsedTime * 3.0) * 0.07
            : 0;

        pull.rotation.x = THREE.MathUtils.lerp(
          pull.rotation.x,
          restPitch - dragLift,
          Math.min(1, dt * 14),
        );
        pull.rotation.z = THREE.MathUtils.lerp(
          pull.rotation.z,
          -speed * 0.25 + inviteNudge,
          Math.min(1, dt * 12),
        );
      }
      prevZipVelRef.current = zip;
    }

    // Whisper-soft glowing rail accent ONLY along the remaining UNZIPPED front seam
    if (trackGuideMatRef.current && trackGuideMeshRef.current) {
      const showGuide = phase === 'ready_to_zip' && zip < 0.96;
      const targetOp = showGuide
        ? dragging
          ? 0.56
          : 0.36 + Math.sin(state.clock.elapsedTime * 3.0) * 0.1
        : 0;
      trackGuideMatRef.current.opacity = THREE.MathUtils.lerp(
        trackGuideMatRef.current.opacity,
        targetOp,
        Math.min(1, Math.min(delta, 0.05) * 10),
      );
      const startSample = sampleZipperPerimeter(sliderT);
      const endSample = sampleZipperPerimeter(ZIP_END_T);
      const remWidth = Math.max(0.01, endSample.x - startSample.x);
      trackGuideMeshRef.current.position.x = (startSample.x + endSample.x) * 0.5;
      trackGuideMeshRef.current.scale.x = remWidth;
    }
  });

  const isTrunk = sizeId === 'trunk';
  const pullMetalColor = isTrunk ? '#D4AF6A' : finish.zipperPullColor;
  const teethMetalColor = isTrunk ? '#DFC180' : finish.zipperTeethColor;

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
          color={teethMetalColor}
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
          color={teethMetalColor}
          metalness={0.9}
          roughness={0.22}
          envMapIntensity={1.25}
        />
      </instancedMesh>

      {/* Hairline Apple Blue guide rail along remaining unzipped front seam */}
      {phase === 'ready_to_zip' && (
        <group position={[0, SUITCASE_DIMS.rimY, SUITCASE_DIMS.depth / 2 + 0.02]}>
          <mesh ref={trackGuideMeshRef}>
            <boxGeometry args={[1, 0.011, 0.008]} />
            <meshStandardMaterial
              ref={trackGuideMatRef}
              color="#0071E3"
              emissive="#0071E3"
              emissiveIntensity={0.95}
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
          {/* Forgiving local seam hitbox (strictly gated near slider position so far taps can't teleport!) */}
          <mesh
            onPointerDown={(e) => startZipDrag(e, false)}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(true);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHovered(false);
            }}
          >
            <boxGeometry args={[SUITCASE_DIMS.width + 0.2, 0.3, 0.26]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Sculpted High-Contrast Machined-Metal Zipper Pull */}
      <group ref={sliderGroupRef} name="interactive-zipper-pull">
        {/* Generous invisible thumb-grab sphere directly around the pull */}
        {phase === 'ready_to_zip' && (
          <mesh
            position={[0, -0.04, 0.05]}
            onPointerDown={(e) => startZipDrag(e, true)}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(true);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHovered(false);
            }}
          >
            <sphereGeometry args={[0.32, 14, 14]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}

        {/* Precision beveled machined slider carriage */}
        <RoundedBox args={[0.094, 0.046, 0.042]} radius={0.011} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial
            color={pullMetalColor}
            metalness={0.84}
            roughness={0.26}
            envMapIntensity={1.3}
          />
        </RoundedBox>

        {/* Center bridge loop */}
        <RoundedBox
          args={[0.034, 0.018, 0.028]}
          radius={0.005}
          smoothness={2}
          position={[0, 0, 0.026]}
          castShadow
        >
          <meshStandardMaterial color={pullMetalColor} metalness={0.88} roughness={0.22} />
        </RoundedBox>

        {/* Compact articulated ergonomic pull tab — cleanly clears the front carry handle! */}
        <group ref={pullTabRef} position={[0, -0.005, 0.038]} rotation={[-0.22, 0, 0]}>
          <mesh position={[0, -0.015, 0]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.022, 14]} />
            <meshStandardMaterial color={pullMetalColor} metalness={0.9} roughness={0.2} />
          </mesh>
          <RoundedBox
            args={[0.05, 0.102, 0.015]}
            radius={0.007}
            smoothness={3}
            position={[0, -0.068, 0]}
            castShadow
          >
            <meshStandardMaterial
              color={pullMetalColor}
              metalness={0.84}
              roughness={0.24}
              envMapIntensity={1.4}
            />
          </RoundedBox>
          {/* Subtle tactile thumb-grip inlay */}
          <RoundedBox
            args={[0.022, 0.038, 0.006]}
            radius={0.003}
            smoothness={2}
            position={[0, -0.082, 0.0065]}
          >
            <meshStandardMaterial
              color={phase === 'ready_to_zip' ? '#0071E3' : finish.hardwareColor}
              emissive={phase === 'ready_to_zip' ? '#0071E3' : '#000000'}
              emissiveIntensity={phase === 'ready_to_zip' ? 0.55 : 0}
              metalness={0.35}
              roughness={0.35}
            />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}
