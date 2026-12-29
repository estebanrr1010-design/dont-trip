import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { AppScreen, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface CameraControllerProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  isDraggingItem: boolean;
  isDraggingZipper: boolean;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentTarget = new THREE.Vector3(0, 0.9, 0);

/**
 * Locked, museum-grade Apple studio camera controller.
 * - ZERO free 3D orbiting/panning/zooming.
 * - Setup screens (`setup_style`, `setup_color`): clean studio perspective framing the live
 *   3D side-swiping carousel rail with clear margins on desktop and bold center framing on mobile.
 * - Packing (`open`): suitcase sits anchored at the BOTTOM while colorful 3D items float cleanly ABOVE.
 * - Slide-to-Zip (`ready_to_zip`): intimate MACRO close-up directly onto the gleaming front zipper
 *   track & pull tab so sliding the zipper closed feels bold, up-close, and tactile!
 * - Completed (`completed`): iconic closed-case hero showcase above the completion card.
 */
export function CameraController({
  screen,
  phase,
  sizeId,
  isDraggingItem,
  isDraggingZipper,
}: CameraControllerProps) {
  const { camera, size } = useThree();
  const initializedRef = useRef(false);

  const aspect = size.width / Math.max(1, size.height);
  const isPortrait = aspect < 0.85;

  const computeFraming = (t: number) => {
    const breathAmp = isDraggingItem || isDraggingZipper ? 0 : 1;
    const breathX = Math.sin(t * 0.4) * 0.026 * breathAmp;
    const breathY = Math.cos(t * 0.32) * 0.014 * breathAmp;

    const vFovRad = THREE.MathUtils.degToRad(35);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;
    const sizeBoost = sizeId === 'trunk' ? 1.04 : sizeId === 'softshell' ? 0.99 : 1.0;

    // 1. Setup Carousel Screens (Live 3D Side-Swiping Rail)
    if (screen === 'setup_style' || screen === 'setup_color') {
      const neededW = (isPortrait ? 3.1 : 3.55) * sizeBoost;
      const neededH = (isPortrait ? 2.95 : 2.52) * sizeBoost;
      const dist = Math.max(4.65 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = screen === 'setup_style' ? 0.34 : 0.2;
      const el = isPortrait ? 0.48 : 0.46;
      _desiredTarget.set(0, isPortrait ? 0.14 : 0.22, 0.02);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    if (screen === 'setup_items') {
      const dist = 5.6;
      _desiredTarget.set(0, 0.35, 0);
      _desiredPos.set(0.9 + breathX, 2.5 + breathY, dist);
      return;
    }

    // 2. Main Packing Screen — Suitcase sits boldly at the BOTTOM, items float in white space ABOVE!
    if (phase === 'open' || phase === 'settling') {
      const neededW = (isPortrait ? 2.52 : 3.55) * sizeBoost;
      const neededH = (isPortrait ? 3.45 : 3.15) * sizeBoost;
      const dist = Math.max(5.45 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));

      const az = isPortrait ? 0.06 : 0.11;
      const el = isPortrait ? 0.6 : 0.56;
      _desiredTarget.set(0, isPortrait ? 1.14 : 1.04, -0.04);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 3a. Lid Closing & Reopening transition framing
    if (phase === 'closing_lid' || phase === 'reopening') {
      const neededW = 2.85 * sizeBoost;
      const neededH = (isPortrait ? 2.45 : 2.05) * sizeBoost;
      const dist = Math.max(3.85 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = 0.12;
      const el = isPortrait ? 0.42 : 0.39;
      _desiredTarget.set(0, isPortrait ? 0.3 : 0.36, 0.12);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 3b. INTIMATE MACRO CLOSE-UP FOR PHYSICAL SLIDE-TO-ZIP!
    // Brings the front metallic zipper track, parted teeth, pull tab & handle dramatically close
    // while keeping crisp side breathing room on narrow 390px mobile!
    if (phase === 'ready_to_zip') {
      const neededW = (isPortrait ? 2.62 : 2.38) * sizeBoost;
      const neededH = (isPortrait ? 2.05 : 1.52) * sizeBoost;
      const dist = Math.max(3.0 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = 0.05;
      const el = isPortrait ? 0.34 : 0.28;
      _desiredTarget.set(0, isPortrait ? 0.36 : 0.41, 0.38);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 4. Completed ("Packed & Ready") Hero Showcase floating cleanly above bottom overlay
    const neededW = 3.15 * sizeBoost;
    const neededH = (isPortrait ? 2.95 : 2.38) * sizeBoost;
    const dist = Math.max(4.45 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
    const az = 0.34;
    const el = isPortrait ? 0.48 : 0.44;
    _desiredTarget.set(0, isPortrait ? -0.1 : -0.02, 0.04);
    _desiredPos.set(
      _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
      _desiredTarget.y + Math.sin(el) * dist + breathY,
      _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
    );
  };

  useEffect(() => {
    if (!initializedRef.current) {
      computeFraming(0);
      camera.position.copy(_desiredPos);
      _currentTarget.copy(_desiredTarget);
      camera.lookAt(_currentTarget);
      initializedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    computeFraming(state.clock.elapsedTime);

    const speed = isDraggingZipper ? 1.5 : 4.2;
    const factor = 1 - Math.exp(-speed * dt);

    camera.position.lerp(_desiredPos, factor);
    _currentTarget.lerp(_desiredTarget, factor);
    camera.lookAt(_currentTarget);
  });

  return null;
}
