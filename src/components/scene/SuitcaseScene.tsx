import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SUITCASE_DIMS } from '../../engine/suitcaseConfig';
import { soundEngine } from '../../engine/soundEngine';
import { StudioEnvironment } from './StudioEnvironment';
import { SuitcaseModel } from './SuitcaseModel';
import { PackingItemsLayer } from './PackingItemsLayer';
import { CameraController } from './CameraController';
import type { ProjectedLabelHandle } from './labelBridge';
import type {
  PackingItem,
  SuitcaseColorId,
  SuitcasePhase,
  SuitcaseSizeId,
} from '../../types';

export interface SuitcaseSceneProps {
  colorId: SuitcaseColorId;
  sizeId: SuitcaseSizeId;
  items: PackingItem[];
  phase: SuitcasePhase;
  customizeOpen: boolean;
  newTripOpen: boolean;
  onPhaseChange: (nextPhase: SuitcasePhase) => void;
  onPackItem: (itemId: number) => void;
  onUnpackItem: (itemId: number) => void;
  onDraggingItemChange: (isDragging: boolean) => void;
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeWeightedClose(x: number): number {
  const c = easeInOutCubic(x);
  if (x > 0.9) {
    const u = (x - 0.9) / 0.1;
    return Math.min(1, c + Math.sin(u * Math.PI) * 0.008);
  }
  return c;
}

interface ChoreographerProps {
  phase: SuitcasePhase;
  lidAngleRef: React.MutableRefObject<number>;
  zipProgressRef: React.MutableRefObject<number>;
  onPhaseChange: (nextPhase: SuitcasePhase) => void;
}

function Choreographer({
  phase,
  lidAngleRef,
  zipProgressRef,
  onPhaseChange,
}: ChoreographerProps) {
  const elapsedRef = useRef(0);
  const lidSoundPlayedRef = useRef(false);
  const zipSoundPlayedRef = useRef(false);
  const reopenZipSoundRef = useRef(false);

  useEffect(() => {
    elapsedRef.current = 0;
    lidSoundPlayedRef.current = false;
    zipSoundPlayedRef.current = false;
    reopenZipSoundRef.current = false;

    if (phase === 'open') {
      lidAngleRef.current = SUITCASE_DIMS.lidOpenAngle;
      zipProgressRef.current = 0;
    } else if (phase === 'completed') {
      lidAngleRef.current = 0;
      zipProgressRef.current = 1;
    } else if (phase === 'reopening') {
      lidAngleRef.current = 0;
      zipProgressRef.current = 1;
    }
  }, [phase, lidAngleRef, zipProgressRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (phase === 'open') {
      lidAngleRef.current = THREE.MathUtils.lerp(
        lidAngleRef.current,
        SUITCASE_DIMS.lidOpenAngle,
        1 - Math.exp(-10 * dt),
      );
      zipProgressRef.current = THREE.MathUtils.lerp(
        zipProgressRef.current,
        0,
        1 - Math.exp(-10 * dt),
      );
      return;
    }

    if (phase === 'settling') {
      elapsedRef.current += dt;
      if (elapsedRef.current >= 0.48) {
        onPhaseChange('closing_lid');
      }
      return;
    }

    if (phase === 'closing_lid') {
      elapsedRef.current += dt;
      const duration = 1.05;
      const u = Math.min(1, elapsedRef.current / duration);
      const eased = easeWeightedClose(u);
      lidAngleRef.current = SUITCASE_DIMS.lidOpenAngle * (1 - eased);
      zipProgressRef.current = 0;

      if (u >= 0.92 && !lidSoundPlayedRef.current) {
        lidSoundPlayedRef.current = true;
        soundEngine.playLidClose();
      }

      if (u >= 1) {
        lidAngleRef.current = 0;
        onPhaseChange('zipping');
      }
      return;
    }

    if (phase === 'zipping') {
      if (!zipSoundPlayedRef.current) {
        zipSoundPlayedRef.current = true;
        soundEngine.playZipSequence(1.28, false);
      }
      elapsedRef.current += dt;
      const duration = 1.32;
      const u = Math.min(1, elapsedRef.current / duration);
      lidAngleRef.current = 0;
      zipProgressRef.current = easeInOutCubic(u);

      if (u >= 1) {
        zipProgressRef.current = 1;
        soundEngine.playReadyChime();
        onPhaseChange('completed');
      }
      return;
    }

    if (phase === 'reopening') {
      if (!reopenZipSoundRef.current) {
        reopenZipSoundRef.current = true;
        soundEngine.playZipSequence(0.68, true);
      }
      elapsedRef.current += dt;
      const unzipDur = 0.7;
      const openDur = 0.78;

      if (elapsedRef.current <= unzipDur) {
        const u = Math.min(1, elapsedRef.current / unzipDur);
        zipProgressRef.current = 1 - easeInOutCubic(u);
        lidAngleRef.current = 0;
      } else {
        zipProgressRef.current = 0;
        const u = Math.min(1, (elapsedRef.current - unzipDur) / openDur);
        lidAngleRef.current = SUITCASE_DIMS.lidOpenAngle * easeInOutCubic(u);
        if (u >= 1) {
          lidAngleRef.current = SUITCASE_DIMS.lidOpenAngle;
          onPhaseChange('open');
        }
      }
    }
  });

  return null;
}

export function SuitcaseScene({
  colorId,
  sizeId,
  items,
  phase,
  customizeOpen,
  newTripOpen,
  onPhaseChange,
  onPackItem,
  onUnpackItem,
  onDraggingItemChange,
}: SuitcaseSceneProps) {
  const lidAngleRef = useRef<number>(
    phase === 'completed' ? 0 : SUITCASE_DIMS.lidOpenAngle,
  );
  const zipProgressRef = useRef<number>(phase === 'completed' ? 1 : 0);

  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const [dropZoneActive, setDropZoneActive] = useState(false);

  const labelNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const labelBridgeRef = useRef<ProjectedLabelHandle | null>(null);

  useEffect(() => {
    labelBridgeRef.current = {
      update(itemId, sx, sy, zDepth, visible, mode, label) {
        const el = labelNodesRef.current.get(itemId);
        if (!el) return;

        if (!visible) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          return;
        }

        el.style.visibility = 'visible';
        el.style.opacity = '1';
        const scale = mode === 'dragging' || mode === 'dropzone' ? 1.06 : 1;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`;

        // Depth-sort pills by NDC z so foreground items always layer cleanly above distant items
        const zOrder =
          mode === 'dropzone' || mode === 'dragging'
            ? 2000
            : mode === 'hovered' || mode === 'unpack'
              ? 1500
              : Math.max(1, Math.min(999, Math.round((1 - zDepth) * 1000)));
        el.style.zIndex = String(zOrder);

        const nextText =
          mode === 'dropzone'
            ? `Pack ${label}`
            : mode === 'unpack'
              ? `Unpack ${label}`
              : label;
        if (el.textContent !== nextText) {
          el.textContent = nextText;
        }

        if (el.dataset.state !== mode) {
          el.dataset.state = mode;
        }
      },
    };
  }, []);

  const handleDraggingChange = useCallback(
    (dragging: boolean) => {
      setIsDraggingItem(dragging);
      onDraggingItemChange(dragging);
    },
    [onDraggingItemChange],
  );

  const handleDropZoneChange = useCallback((inZone: boolean) => {
    setDropZoneActive(inZone);
  }, []);

  return (
    <div
      className="relative h-full w-full touch-none select-none overflow-hidden bg-[#FAFAFC]"
      style={{ touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 35, near: 0.1, far: 60, position: [1.18, 3.35, 5.25] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
        style={{ touchAction: 'none', width: '100%', height: '100%' }}
      >
        <StudioEnvironment
          phase={phase}
          sizeId={sizeId}
          isDraggingItem={isDraggingItem}
        />

        <Choreographer
          phase={phase}
          lidAngleRef={lidAngleRef}
          zipProgressRef={zipProgressRef}
          onPhaseChange={onPhaseChange}
        />

        <CameraController
          phase={phase}
          sizeId={sizeId}
          lidAngleRef={lidAngleRef}
          isDraggingItem={isDraggingItem}
          customizeOpen={customizeOpen}
          newTripOpen={newTripOpen}
        />

        <SuitcaseModel
          colorId={colorId}
          sizeId={sizeId}
          phase={phase}
          dropZoneActive={dropZoneActive}
          lidAngleRef={lidAngleRef}
          zipProgressRef={zipProgressRef}
        />

        <PackingItemsLayer
          items={items}
          sizeId={sizeId}
          phase={phase}
          labelBridgeRef={labelBridgeRef}
          onPackItem={onPackItem}
          onUnpackItem={onUnpackItem}
          onDraggingChange={handleDraggingChange}
          onDropZoneActiveChange={handleDropZoneChange}
        />
      </Canvas>

      {/* Screen-space Apple frosted glass item pills (GPU-composited, depth-sorted, pointer-transparent) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      >
        {items.map((item) => (
          <div
            key={item.id}
            ref={(node) => {
              if (node) {
                labelNodesRef.current.set(item.id, node);
              } else {
                labelNodesRef.current.delete(item.id);
              }
            }}
            data-item-label={item.label}
            data-state="idle"
            style={{ opacity: 0, visibility: 'hidden', willChange: 'transform, opacity' }}
            className="item-pill pointer-events-none absolute left-0 top-0 select-none whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-[-0.01em] transition-[background-color,color,box-shadow] duration-150"
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
