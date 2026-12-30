import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { computeFloatingCloudLayout } from '../../engine/packingLayout';
import type { AppScreen, PackingItem, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface CameraControllerProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  sizeId: SuitcaseSizeId;
  items: PackingItem[];
  isDraggingItem: boolean;
  zipProgressRef: React.MutableRefObject<number>;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentTarget = new THREE.Vector3(0, 1.1, 0);

/**
 * Locked, museum-grade Apple studio camera controller.
 * - ZERO free 3D orbiting/panning/zooming.
 * - Packing (`open`): lowers the open suitcase snugly toward the bottom of the screen so ALL
 *   floating items (even 8, 12, 16+) sit clearly visible in the spacious white upper gallery!
 * - Confirmation (`confirm_close`): showcases the neatly packed open suitcase right above the
 *   "Ready to close your suitcase?" prompt.
 * - Macro Close-Up Closing Zip (`closing_lid` -> `zipping`): zooms tightly onto the gleaming front
 *   zipper seam and smoothly pans left-to-right tracking the moving pull as teeth interlock shut!
 * - Completed (`completed`): pulls back smoothly into the closed-case hero showcase.
 */
export function CameraController({
  screen,
  phase,
  sizeId,
  items,
  isDraggingItem,
  zipProgressRef,
}: CameraControllerProps) {
  const { camera, size } = useThree();
  const initializedRef = useRef(false);
  const prevScreenRef = useRef<AppScreen>(screen);

  const aspect = size.width / Math.max(1, size.height);
  const isPortrait = aspect < 0.85;

  const cloudBounds = useMemo(
    () => computeFloatingCloudLayout(items, isPortrait).bounds,
    [items, isPortrait],
  );
  const cloudBoundsRef = useRef(cloudBounds);
  cloudBoundsRef.current = cloudBounds;

  const computeFraming = (t: number) => {
    const breathAmp = isDraggingItem || phase === 'zipping' || phase === 'closing_lid' ? 0 : 1;
    const breathX = Math.sin(t * 0.4) * 0.022 * breathAmp;
    const breathY = Math.cos(t * 0.32) * 0.012 * breathAmp;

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

    // 2. Main Packing Screen — Lowered Suitcase + Exact Screen-Centered Framing Around Full Cloud!
    if (phase === 'open') {
      const bounds = cloudBoundsRef.current;
      const az = isPortrait ? 0.04 : 0.07;
      const el = isPortrait ? 0.52 : 0.48;
      const cosEl = Math.cos(el);
      const sinEl = Math.sin(el);

      // Compute exact camera-plane vertical span including top Apple nav bar headroom & bottom progress pill!
      const topHudPad = isPortrait ? 0.48 : 0.44;
      const botHudPad = isPortrait ? -0.36 : -0.28;
      const vTop = (bounds.maxY + topHudPad) * cosEl + 0.28 * sinEl;
      const vBot = botHudPad * cosEl - 0.82 * sinEl;
      const vSpan = Math.max(2.9, vTop - vBot);
      const vMid = (vTop + vBot) * 0.5;
      const targetY = (vMid - 0.05 * sinEl) / cosEl;

      const cloudSpanW = bounds.maxX - bounds.minX;
      const neededW = Math.max(
        (isPortrait ? 2.58 : 3.45) * sizeBoost,
        cloudSpanW + (isPortrait ? 0.36 : 0.44),
      );
      const neededH = Math.max(
        (isPortrait ? 3.45 : 3.25) * sizeBoost,
        vSpan * 1.04,
      );
      const dist = Math.max(5.15 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));

      _desiredTarget.set(0, targetY, -0.05);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 3. Ready-to-Close Confirmation Prompt — showcase the packed open suitcase cleanly above the card
    if (phase === 'confirm_close') {
      const neededW = (isPortrait ? 2.75 : 3.35) * sizeBoost;
      const neededH = (isPortrait ? 2.95 : 2.5) * sizeBoost;
      const dist = Math.max(4.6 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = 0.08;
      const el = isPortrait ? 0.64 : 0.6;
      _desiredTarget.set(0, isPortrait ? -0.18 : -0.08, 0.04);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist + breathX,
        _desiredTarget.y + Math.sin(el) * dist + breathY,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 4a. Lid Closing (zooms in toward macro close-up while lid hinges shut!)
    if (phase === 'closing_lid') {
      const neededW = (isPortrait ? 2.65 : 2.45) * sizeBoost;
      const neededH = (isPortrait ? 2.2 : 1.7) * sizeBoost;
      const dist = Math.max(3.15 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = -0.08;
      const el = isPortrait ? 0.34 : 0.3;
      _desiredTarget.set(-0.28, 0.44, 0.48);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist,
        _desiredTarget.y + Math.sin(el) * dist,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 4b. DRAMATIC MACRO CLOSE-UP CLOSING ZIP ANIMATION!
    // Tracks tightly along the gleaming metallic zipper pull as teeth interlock shut left -> right!
    if (phase === 'zipping') {
      const zip = THREE.MathUtils.clamp(zipProgressRef.current, 0, 1);
      const trackX = THREE.MathUtils.lerp(-0.52, 0.52, zip);
      const neededW = (isPortrait ? 1.28 : 1.82) * sizeBoost;
      const neededH = (isPortrait ? 1.32 : 1.16) * sizeBoost;
      const dist = Math.max((isPortrait ? 1.88 : 2.12) * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = THREE.MathUtils.lerp(-0.14, 0.14, zip);
      const el = isPortrait ? 0.26 : 0.24;
      _desiredTarget.set(trackX, 0.44, 0.62);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist,
        _desiredTarget.y + Math.sin(el) * dist,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 4c. Reopening transition
    if (phase === 'reopening') {
      const neededW = 3.0 * sizeBoost;
      const neededH = (isPortrait ? 2.65 : 2.2) * sizeBoost;
      const dist = Math.max(4.1 * sizeBoost, neededW / (2 * tanHalfH), neededH / (2 * tanHalfV));
      const az = 0.14;
      const el = isPortrait ? 0.46 : 0.42;
      _desiredTarget.set(0, 0.35, 0.06);
      _desiredPos.set(
        _desiredTarget.x + Math.sin(az) * Math.cos(el) * dist,
        _desiredTarget.y + Math.sin(el) * dist,
        _desiredTarget.z + Math.cos(az) * Math.cos(el) * dist,
      );
      return;
    }

    // 5. Completed ("Packed & Ready") Hero Showcase floating cleanly above bottom overlay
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

    // Snap cleanly when entering the packing stage from the modal item picker so every floating
    // item is immediately visible & framed on frame 1 (no sluggish 1.5s camera pull-back!).
    if (prevScreenRef.current !== screen) {
      const enteringPackingFromItems =
        prevScreenRef.current === 'setup_items' && screen === 'packing';
      prevScreenRef.current = screen;
      if (enteringPackingFromItems) {
        camera.position.copy(_desiredPos);
        _currentTarget.copy(_desiredTarget);
        camera.lookAt(_currentTarget);
        return;
      }
    }

    const speed = phase === 'zipping' ? 5.8 : 4.6;
    const factor = 1 - Math.exp(-speed * dt);

    camera.position.lerp(_desiredPos, factor);
    _currentTarget.lerp(_desiredTarget, factor);
    camera.lookAt(_currentTarget);
  });

  return null;
}
