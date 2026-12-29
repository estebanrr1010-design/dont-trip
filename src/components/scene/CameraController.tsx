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
 * - ZERO free 3D orbiting/panning/zooming — users simply see the suitcase from
 *   curated, fixed industrial-design perspectives with whisper-quiet ambient breathing.
 * - Setup screens (`setup_style`, `setup_color`): closed suitcase framed heroically in the center.
 * - Packing (`open`): suitcase sits cleanly anchored at the BOTTOM of the screen while
 *   floating 3D items hover in pure, unobstructed white studio space ABOVE it.
 * - Zipping (`ready_to_zip`): intimate front-on 3/4 view placing the horizontal front zipper
 *   track generously across the viewport for effortless 1:1 physical finger/mouse zipping.
 * - Completed (`completed`): iconic closed-case hero showcase floating above the completion card.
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
    const breathX = Math.sin(t * 0.4) * 0.032 * breathAmp;
    const breathY = Math.cos(t * 0.32) * 0.018 * breathAmp;

    const vFovRad = THREE.MathUtils.degToRad(35);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;
    const sizeBoost = sizeId === 'check-in' ? 1.07 : sizeId === 'weekender' ? 0.94 : 1.0;

    // 1. Setup Carousel Screens (Suitcase & Color Swipe Pickers)
    if (screen === 'setup_style' || screen === 'setup_color') {
      // Wide desktop margin so even Check-In stays completely clear of edge chevrons;
      // bold mobile hero since mobile arrows live cleanly beside the bottom label!
      const neededW = (isPortrait ? 3.05 : 3.45) * sizeBoost;
      const neededH = (isPortrait ? 2.9 : 2.48) * sizeBoost;
      const dist = Math.max(4.6 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = screen === 'setup_style' ? 0.42 : 0.22;
      const el = isPortrait ? 0.46 : 0.44;
      _desiredTarget.set(0, isPortrait ? 0.12 : 0.22, 0.02);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    if (screen === 'setup_items') {
      // Soft ambient distant hero while user browses the full-screen items list
      const dist = 5.6;
      _desiredTarget.set(0, 0.35, 0);
      _desiredPos.set(0.9 + breathX, 2.5 + breathY, dist);
      return;
    }

    // 2. Main Packing Screen — Suitcase sits boldly at the BOTTOM, items float in white space ABOVE!
    if (phase === 'open' || phase === 'settling') {
      const neededW = (isPortrait ? 2.5 : 3.55) * sizeBoost;
      const neededH = (isPortrait ? 3.45 : 3.15) * sizeBoost;
      const dist = Math.max(5.45 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));

      // Gentle fixed front-3/4 studio angle looking slightly down into the bottom-anchored open tub
      const az = isPortrait ? 0.06 : 0.11;
      const el = isPortrait ? 0.6 : 0.56;
      // Shifting target Y cleanly above the bottom tub anchors the suitcase boldly at the bottom
      // while leaving pure, uncluttered white studio space above for the floating 3D items!
      _desiredTarget.set(0, isPortrait ? 1.14 : 1.04, -0.04);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 3. Lid Closing & Interactive Physical Zip-Up ("Slide zipper to close")
    if (phase === 'closing_lid' || phase === 'ready_to_zip' || phase === 'reopening') {
      const neededW = 3.05 * sizeBoost;
      const neededH = (isPortrait ? 2.65 : 2.15) * sizeBoost;
      const dist = Math.max(4.15 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      // Nearly straight-on gentle 3/4 view so the horizontal front zipper seam is maximally ergonomic to drag!
      const az = phase === 'ready_to_zip' ? 0.1 : 0.16;
      const el = isPortrait ? 0.45 : 0.42;
      _desiredTarget.set(0, isPortrait ? 0.24 : 0.34, 0.06);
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

    const speed = isDraggingZipper ? 1.5 : 3.8;
    const factor = 1 - Math.exp(-speed * dt);

    camera.position.lerp(_desiredPos, factor);
    _currentTarget.lerp(_desiredTarget, factor);
    camera.lookAt(_currentTarget);
  });

  return null;
}
