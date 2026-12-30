import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AssetLoader } from '../../engine/AssetLoader';
import {
  CATEGORY_BOTTOM_OFFSET,
  type HoverSlot,
  isInsideDropZone,
  resolvePackedSlot,
} from '../../engine/packingLayout';
import { soundEngine } from '../../engine/soundEngine';
import { ProceduralItemMesh } from './ProceduralItems';
import type { ProjectedLabelHandle } from './labelBridge';
import type { PackingItem, SuitcasePhase } from '../../types';

interface DraggableItemProps {
  item: PackingItem;
  hoverSlot: HoverSlot;
  sizeScale: [number, number, number];
  isPortrait: boolean;
  phase: SuitcasePhase;
  isAnyDragging: boolean;
  labelBridgeRef: React.MutableRefObject<ProjectedLabelHandle | null>;
  onDragStart: (itemId: number) => void;
  onDragZoneChange: (inZone: boolean) => void;
  onDragEnd: (itemId: number, droppedInside: boolean, dropCoords?: { x: number; z: number }) => void;
  onToggleUnpack: (itemId: number) => void;
}

// Slanted 1:1 cursor-locked drag plane passing directly through BOTH the floating sky items
// (y ≈ 1.54, z ≈ -0.22) AND the open suitcase cavity (y ≈ 0.58, z ≈ +0.33) — zero parallax slip on grab or drag!
const DRAG_PLANE = new THREE.Plane().setFromNormalAndCoplanarPoint(
  new THREE.Vector3(0, 0.514, 0.857).normalize(),
  new THREE.Vector3(0, 0.66, 0.28),
);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _planeHit = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetScale = new THREE.Vector3();
const _projVec = new THREE.Vector3();

/**
 * Tactile 3D packing item with multi-touch pointerId isolation,
 * frame-rate-independent grab-offset easing, grounded per-category flatlay slots,
 * dynamic shadow casting (only when dragged or packed), and depth-sorted projected pills.
 */
export function DraggableItem({
  item,
  hoverSlot,
  sizeScale,
  isPortrait,
  phase,
  isAnyDragging,
  labelBridgeRef,
  onDragStart,
  onDragZoneChange,
  onDragEnd,
  onToggleUnpack,
}: DraggableItemProps) {
  const { camera, gl, size } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const hoveredRef = useRef(false);
  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const inZoneRef = useRef(false);
  const rawPlaneHitRef = useRef(new THREE.Vector3());
  const grabOffsetRef = useRef(new THREE.Vector3());
  const lastDragCoordsRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const initializedRef = useRef(false);

  const prevPackedRef = useRef(item.packed);
  const settleArcRef = useRef(0);

  const packedSlot = useMemo(
    () => resolvePackedSlot(item, sizeScale),
    [
      item.id,
      item.slotIndex,
      item.category,
      item.dropX,
      item.dropZ,
      item.packedY,
      item.dropYaw,
      item.dropTiltX,
      item.dropTiltZ,
      sizeScale,
    ],
  );

  useEffect(() => {
    if (!prevPackedRef.current && item.packed) {
      settleArcRef.current = 1;
    }
    prevPackedRef.current = item.packed;
  }, [item.packed]);

  // Abort active drag cleanly if phase transitions away from 'open' or 'confirm_close'
  useEffect(() => {
    if (phase !== 'open' && phase !== 'confirm_close' && draggingRef.current) {
      const pid = activePointerIdRef.current;
      draggingRef.current = false;
      activePointerIdRef.current = null;
      inZoneRef.current = false;
      setDragging(false);
      onDragZoneChange(false);
      onDragEnd(item.id, false);
      if (pid !== null) {
        try {
          gl.domElement.releasePointerCapture(pid);
        } catch {
          // Ignore synthetic events
        }
      }
    }
  }, [phase, item.id, onDragZoneChange, onDragEnd, gl.domElement]);

  // Hide projected label cleanly on unmount
  useEffect(() => {
    const id = item.id;
    const bridge = labelBridgeRef;
    return () => {
      bridge.current?.update(id, -9999, -9999, 1, false, 'idle', '');
    };
  }, [item.id, labelBridgeRef]);

  const raycastClientToPlane = useCallback(
    (clientX: number, clientY: number, out: THREE.Vector3): boolean => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      return _raycaster.ray.intersectPlane(DRAG_PLANE, out) !== null;
    },
    [camera, gl.domElement],
  );

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (phase !== 'open' && phase !== 'confirm_close') return;
      e.stopPropagation();

      if (item.packed) {
        soundEngine.playReturnBounce();
        onToggleUnpack(item.id);
        return;
      }

      if (!groupRef.current) return;

      if (raycastClientToPlane(e.clientX, e.clientY, _planeHit)) {
        rawPlaneHitRef.current.copy(_planeHit);
        grabOffsetRef.current.set(
          groupRef.current.position.x - _planeHit.x,
          groupRef.current.position.y - _planeHit.y,
          groupRef.current.position.z - _planeHit.z,
        );
      } else {
        rawPlaneHitRef.current.copy(groupRef.current.position);
        grabOffsetRef.current.set(0, 0, 0);
      }

      activePointerIdRef.current = e.pointerId;
      draggingRef.current = true;
      setDragging(true);
      onDragStart(item.id);
      soundEngine.playPickup();

      const initiallyInZone = isInsideDropZone(
        groupRef.current.position.x,
        groupRef.current.position.z,
        sizeScale,
        0.24,
        groupRef.current.position.y,
      );
      inZoneRef.current = initiallyInZone;
      onDragZoneChange(initiallyInZone);

      try {
        gl.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture isn't supported for synthetic events
      }
    },
    [
      phase,
      item.id,
      item.packed,
      raycastClientToPlane,
      onDragStart,
      onDragZoneChange,
      onToggleUnpack,
      sizeScale,
      gl.domElement,
    ],
  );

  // Window pointer tracking strictly filtered by activePointerId (multi-touch / palm safe!)
  useEffect(() => {
    if (!dragging) return;
    const itemId = item.id;
    const clampX = isPortrait ? 2.5 : 4.2;
    const clampZMin = -2.2;
    const clampZMax = isPortrait ? 2.0 : 2.1;

    const handleMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) {
        return;
      }
      if (raycastClientToPlane(ev.clientX, ev.clientY, _planeHit)) {
        rawPlaneHitRef.current.set(
          THREE.MathUtils.clamp(_planeHit.x, -clampX, clampX),
          _planeHit.y,
          THREE.MathUtils.clamp(_planeHit.z, clampZMin, clampZMax),
        );

        const candX = THREE.MathUtils.clamp(
          rawPlaneHitRef.current.x + grabOffsetRef.current.x,
          -clampX,
          clampX,
        );
        const candY = rawPlaneHitRef.current.y + grabOffsetRef.current.y;
        const candZ = THREE.MathUtils.clamp(
          rawPlaneHitRef.current.z + grabOffsetRef.current.z,
          clampZMin,
          clampZMax,
        );
        lastDragCoordsRef.current = { x: candX, z: candZ };
        const nowInZone = isInsideDropZone(candX, candZ, sizeScale, 0.24, candY);

        if (nowInZone !== inZoneRef.current) {
          inZoneRef.current = nowInZone;
          onDragZoneChange(nowInZone);
          if (nowInZone) {
            soundEngine.playDropZoneHover();
          }
        }
      }
    };

    const finishDrag = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) {
        return;
      }
      const droppedIn = inZoneRef.current;
      const dropPos = groupRef.current
        ? { x: groupRef.current.position.x, z: groupRef.current.position.z }
        : lastDragCoordsRef.current;
      const pid = activePointerIdRef.current;
      draggingRef.current = false;
      activePointerIdRef.current = null;
      inZoneRef.current = false;
      setDragging(false);
      onDragZoneChange(false);
      if (pid !== null) {
        try {
          gl.domElement.releasePointerCapture(pid);
        } catch {
          // Ignore synthetic events
        }
      }
      onDragEnd(itemId, droppedIn, dropPos);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [dragging, item.id, isPortrait, raycastClientToPlane, sizeScale, onDragZoneChange, onDragEnd]);

  useEffect(() => {
    if (dragging) {
      document.body.style.cursor = 'grabbing';
      return () => {
        document.body.style.cursor = '';
      };
    }
    if (hovered && phase === 'open') {
      document.body.style.cursor = item.packed ? 'pointer' : 'grab';
      return () => {
        document.body.style.cursor = '';
      };
    }
    return undefined;
  }, [dragging, hovered, phase, item.packed]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (!initializedRef.current) {
      if (item.packed) {
        group.position.set(...packedSlot.position);
        group.rotation.set(...packedSlot.rotation);
        group.scale.setScalar(packedSlot.scale);
      } else {
        // Freshly queued items entering the staging tray gently float down into place!
        group.position.set(
          hoverSlot.position[0],
          hoverSlot.position[1] + 0.14,
          hoverSlot.position[2],
        );
        group.rotation.set(...hoverSlot.rotation);
        group.scale.setScalar(hoverSlot.scale * 0.9);
      }
      initializedRef.current = true;
    } else if (draggingRef.current) {
      // Frame-rate-independent gentle relaxation of tiny initial grab offset
      grabOffsetRef.current.multiplyScalar(Math.exp(-10 * dt));
      if (grabOffsetRef.current.lengthSq() < 0.0002) {
        grabOffsetRef.current.set(0, 0, 0);
      }

      const clampX = isPortrait ? 2.5 : 4.2;
      const desiredX = THREE.MathUtils.clamp(
        rawPlaneHitRef.current.x + grabOffsetRef.current.x,
        -clampX,
        clampX,
      );
      const desiredY = rawPlaneHitRef.current.y + grabOffsetRef.current.y;
      const desiredZ = THREE.MathUtils.clamp(
        rawPlaneHitRef.current.z + grabOffsetRef.current.z,
        -2.2,
        2.1,
      );

      // Re-evaluate drop zone cleanly each frame using X, Y, Z!
      const nowInZone = isInsideDropZone(desiredX, desiredZ, sizeScale, 0.24, desiredY);
      if (nowInZone !== inZoneRef.current) {
        inZoneRef.current = nowInZone;
        onDragZoneChange(nowInZone);
        if (nowInZone) soundEngine.playDropZoneHover();
      }

      // Track 1:1 right under the pointer so items land in the exact spot you drop them!
      lastDragCoordsRef.current = { x: desiredX, z: desiredZ };
      const targetY = nowInZone
        ? THREE.MathUtils.clamp(desiredY, 0.66, 0.92)
        : THREE.MathUtils.clamp(desiredY, 0.72, 4.9);

      _targetPos.set(desiredX, targetY, desiredZ);
      const followRate = 1 - Math.exp(-24 * dt);
      group.position.lerp(_targetPos, followRate);

      const targetRotX = nowInZone ? 0.04 : 0.16;
      const targetRotY = nowInZone ? 0 : hoverSlot.rotation[1] * 0.4;
      const targetRotZ = THREE.MathUtils.clamp(
        (group.position.x - desiredX) * 0.32,
        -0.22,
        0.22,
      );
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, 1 - Math.exp(-14 * dt));
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, 1 - Math.exp(-14 * dt));
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, targetRotZ, 1 - Math.exp(-14 * dt));

      _targetScale.setScalar(nowInZone ? packedSlot.scale * 1.04 : hoverSlot.scale * 1.08);
      group.scale.lerp(_targetScale, 1 - Math.exp(-16 * dt));
    } else if (item.packed) {
      if (settleArcRef.current > 0.001) {
        settleArcRef.current = Math.max(0, settleArcRef.current - dt * 3.2);
      }
      const arcLift = Math.sin(settleArcRef.current * Math.PI) * 0.18;
      const unpackHoverLift = hoveredRef.current && phase === 'open' ? 0.032 : 0;

      _targetPos.set(
        packedSlot.position[0],
        packedSlot.position[1] + arcLift + unpackHoverLift,
        packedSlot.position[2],
      );
      const settleRate = 1 - Math.exp(-12 * dt);
      group.position.lerp(_targetPos, settleRate);

      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, packedSlot.rotation[0], settleRate);
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, packedSlot.rotation[1], settleRate);
      group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, packedSlot.rotation[2], settleRate);

      const closedCompact =
        phase === 'completed' || phase === 'zipping' || phase === 'closing_lid';
      const targetS = closedCompact
        ? packedSlot.scale * 0.82
        : hoveredRef.current && (phase === 'open' || phase === 'confirm_close')
          ? packedSlot.scale * 1.06
          : packedSlot.scale;
      _targetScale.setScalar(targetS);
      group.scale.lerp(_targetScale, 1 - Math.exp(-12 * dt));
    } else {
      const bobY = Math.sin(t * hoverSlot.bobSpeed + hoverSlot.bobPhase) * hoverSlot.bobAmp;
      const driftX = Math.cos(t * 0.55 + hoverSlot.driftPhase) * 0.014;
      const hoverLift = hoveredRef.current ? 0.06 : 0;
      _targetPos.set(
        hoverSlot.position[0] + driftX,
        hoverSlot.position[1] + bobY + hoverLift,
        hoverSlot.position[2],
      );

      const springRate = 1 - Math.exp(-9.5 * dt);
      group.position.lerp(_targetPos, springRate);

      const breatheY = Math.sin(t * 0.85 + hoverSlot.bobPhase) * 0.06;
      const breatheX = Math.cos(t * 0.7 + hoverSlot.bobPhase) * 0.025;
      group.rotation.x = THREE.MathUtils.lerp(
        group.rotation.x,
        hoverSlot.rotation[0] + breatheX,
        springRate,
      );
      group.rotation.y = THREE.MathUtils.lerp(
        group.rotation.y,
        hoverSlot.rotation[1] + breatheY,
        springRate,
      );
      group.rotation.z = THREE.MathUtils.lerp(
        group.rotation.z,
        hoverSlot.rotation[2],
        springRate,
      );

      _targetScale.setScalar((hoveredRef.current ? 1.08 : 1.0) * hoverSlot.scale);
      group.scale.lerp(_targetScale, 1 - Math.exp(-14 * dt));
    }

    // Project 3D anchor to 2D viewport coordinates with depth sorting + discoverable unpack cue
    const canInteract = phase === 'open' || phase === 'confirm_close';
    const showUnpackedPill =
      !item.packed && canInteract && (!isAnyDragging || draggingRef.current);
    const showPackedHoverPill =
      item.packed && hoveredRef.current && canInteract && !isAnyDragging;

    if ((showUnpackedPill || showPackedHoverPill) && labelBridgeRef.current) {
      // Project each item's exact per-category base + crisp screen-space pixel padding
      const bottomExtent = (CATEGORY_BOTTOM_OFFSET[item.category] ?? 0.14) * hoverSlot.scale;
      const anchorOffsetY = showPackedHoverPill ? 0.18 : -bottomExtent;
      _projVec.set(group.position.x, group.position.y + anchorOffsetY, group.position.z);
      _projVec.project(camera);
      const sx = (_projVec.x * 0.5 + 0.5) * size.width;
      const sy =
        (-_projVec.y * 0.5 + 0.5) * size.height + (showPackedHoverPill ? -18 : 14);
      const inFront = _projVec.z < 1;

      const mode = showPackedHoverPill
        ? 'unpack'
        : draggingRef.current && inZoneRef.current
          ? 'dropzone'
          : draggingRef.current
            ? 'dragging'
            : hoveredRef.current
              ? 'hovered'
              : 'idle';

      labelBridgeRef.current.update(
        item.id,
        sx,
        sy,
        _projVec.z,
        inFront,
        mode,
        item.label,
      );
    } else if (labelBridgeRef.current) {
      labelBridgeRef.current.update(item.id, -9999, -9999, 1, false, 'idle', item.label);
    }
  });

  // Cast crisp depth shadows onto the suitcase interior while dragging or packed,
  // avoiding stray sharp grey rectangles on the empty white studio floor while floating!
  const shouldCastShadow = item.packed || dragging;

  return (
    <group ref={groupRef} name={`item-${item.id}`}>
      {/* Generous invisible tactile hit sphere (~44pt thumb target on mobile portrait!) */}
      <mesh
        onPointerDown={handlePointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          hoveredRef.current = false;
          setHovered(false);
        }}
      >
        <sphereGeometry args={[item.packed ? 0.28 : isPortrait ? 0.44 : 0.36, 14, 14]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <AssetLoader
        category={item.category}
        fallback={
          <ProceduralItemMesh
            category={item.category}
            label={item.label}
            castShadow={shouldCastShadow}
            receiveShadow={item.packed}
          />
        }
      />
    </group>
  );
}
