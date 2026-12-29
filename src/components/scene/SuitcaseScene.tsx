import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../engine/soundEngine';
import { StudioEnvironment } from './StudioEnvironment';
import { SuitcaseModel } from './SuitcaseModel';
import { PackingItemsLayer } from './PackingItemsLayer';
import { CameraController } from './CameraController';
import type { ZipperBadgePosition } from './ZipperSystem';
import type { ProjectedLabelHandle } from './labelBridge';
import type {
  AppScreen,
  PackingItem,
  SuitcaseColorId,
  SuitcasePhase,
  SuitcaseSizeId,
} from '../../types';

export interface SuitcaseSceneProps {
  screen: AppScreen;
  colorId: SuitcaseColorId;
  sizeId: SuitcaseSizeId;
  items: PackingItem[];
  phase: SuitcasePhase;
  /** Incremented with direction (+1 / -1) to impart a crisp slide spring on carousel swipe */
  carouselPulse: { id: number; dir: number };
  /** Live 1:1 pointer swipe offset during Setup carousel drag */
  carouselDragRef: React.MutableRefObject<number>;
  onPhaseChange: (nextPhase: SuitcasePhase) => void;
  onPackItem: (itemId: number) => void;
  onUnpackItem: (itemId: number) => void;
  onDraggingItemChange: (isDragging: boolean) => void;
  onZipProgressChange: (progress: number) => void;
  onZipDraggingChange: (dragging: boolean) => void;
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

interface ChoreographerProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  lidClosedFactorRef: React.MutableRefObject<number>;
  zipProgressRef: React.MutableRefObject<number>;
  onPhaseChange: (nextPhase: SuitcasePhase) => void;
  onZipProgressChange: (progress: number) => void;
}

/**
 * Deterministic animation choreographer:
 * - Setup screens: lid closed flush (1), zipped (1).
 * - Packing `open`: lid cleanly off-stage (0), unzipped (0).
 * - `settling` -> `closing_lid`: top lid glides smoothly down onto hinges & latches flush,
 *   then hands control to the USER in `ready_to_zip` to physically drag the zipper shut!
 * - `reopening`: smoothly unzips 1 -> 0, then lifts lid cleanly off-stage back to `open`.
 */
function Choreographer({
  screen,
  phase,
  lidClosedFactorRef,
  zipProgressRef,
  onPhaseChange,
  onZipProgressChange,
}: ChoreographerProps) {
  const elapsedRef = useRef(0);
  const lidSoundPlayedRef = useRef(false);
  const reopenZipSoundRef = useRef(false);
  const reopenStartZipRef = useRef(1);

  useEffect(() => {
    elapsedRef.current = 0;
    lidSoundPlayedRef.current = false;
    reopenZipSoundRef.current = false;

    if (screen !== 'packing') {
      lidClosedFactorRef.current = 1;
      zipProgressRef.current = 1;
      return;
    }

    if (phase === 'open') {
      lidClosedFactorRef.current = 0;
      zipProgressRef.current = 0;
      onZipProgressChange(0);
    } else if (phase === 'ready_to_zip') {
      lidClosedFactorRef.current = 1;
      zipProgressRef.current = 0;
      onZipProgressChange(0);
    } else if (phase === 'completed') {
      lidClosedFactorRef.current = 1;
      zipProgressRef.current = 1;
      onZipProgressChange(1);
    } else if (phase === 'reopening') {
      lidClosedFactorRef.current = 1;
      // Start smoothly from current zipProgress (so reopening from ready_to_zip skips unzipping!)
      reopenStartZipRef.current = THREE.MathUtils.clamp(zipProgressRef.current, 0, 1);
    }
  }, [screen, phase, lidClosedFactorRef, zipProgressRef, onZipProgressChange]);

  useFrame((_, delta) => {
    if (screen !== 'packing') {
      lidClosedFactorRef.current = 1;
      zipProgressRef.current = 1;
      return;
    }

    const dt = Math.min(delta, 0.05);

    if (phase === 'open') {
      lidClosedFactorRef.current = THREE.MathUtils.lerp(
        lidClosedFactorRef.current,
        0,
        1 - Math.exp(-10 * dt),
      );
      zipProgressRef.current = 0;
      return;
    }

    if (phase === 'settling') {
      elapsedRef.current += dt;
      if (elapsedRef.current >= 0.44) {
        onPhaseChange('closing_lid');
      }
      return;
    }

    if (phase === 'closing_lid') {
      elapsedRef.current += dt;
      const duration = 0.92;
      const u = Math.min(1, elapsedRef.current / duration);
      lidClosedFactorRef.current = easeInOutCubic(u);
      zipProgressRef.current = 0;

      if (u >= 0.9 && !lidSoundPlayedRef.current) {
        lidSoundPlayedRef.current = true;
        soundEngine.playLidClose();
      }

      if (u >= 1) {
        lidClosedFactorRef.current = 1;
        zipProgressRef.current = 0;
        onPhaseChange('ready_to_zip');
      }
      return;
    }

    // In `ready_to_zip`, ZipperSystem owns zipProgressRef directly from the user's physical drag!
    if (phase === 'ready_to_zip') {
      lidClosedFactorRef.current = 1;
      return;
    }

    if (phase === 'reopening') {
      const startZip = reopenStartZipRef.current;
      const unzipDur = startZip > 0.04 ? 0.56 * startZip : 0;
      if (unzipDur > 0 && !reopenZipSoundRef.current) {
        reopenZipSoundRef.current = true;
        soundEngine.playZipSequence(Math.max(0.24, unzipDur), true);
      }
      elapsedRef.current += dt;
      const openDur = 0.66;

      if (unzipDur > 0 && elapsedRef.current <= unzipDur) {
        const u = Math.min(1, elapsedRef.current / unzipDur);
        const z = startZip * (1 - easeInOutCubic(u));
        zipProgressRef.current = z;
        lidClosedFactorRef.current = 1;
      } else {
        zipProgressRef.current = 0;
        const u = Math.min(1, (elapsedRef.current - unzipDur) / openDur);
        lidClosedFactorRef.current = 1 - easeInOutCubic(u);
        if (u >= 1) {
          lidClosedFactorRef.current = 0;
          onZipProgressChange(0);
          onPhaseChange('open');
        }
      }
    }
  });

  return null;
}

export function SuitcaseScene({
  screen,
  colorId,
  sizeId,
  items,
  phase,
  carouselPulse,
  carouselDragRef,
  onPhaseChange,
  onPackItem,
  onUnpackItem,
  onDraggingItemChange,
  onZipProgressChange,
  onZipDraggingChange,
}: SuitcaseSceneProps) {
  const lidClosedFactorRef = useRef<number>(
    screen !== 'packing' || phase === 'completed' || phase === 'ready_to_zip' ? 1 : 0,
  );
  const zipProgressRef = useRef<number>(
    screen !== 'packing' || phase === 'completed' ? 1 : 0,
  );
  const carouselOffsetRef = useRef<number>(0);
  const zipperBadgeRef = useRef<HTMLDivElement>(null);

  // Direct zero-RAF DOM transform bridge driven straight from ZipperSystem's useFrame
  const handleZipperBadgeUpdate = useCallback((pos: ZipperBadgePosition) => {
    const el = zipperBadgeRef.current;
    if (!el) return;
    if (pos.visible) {
      el.style.visibility = 'visible';
      el.style.opacity = '1';
      el.style.transform = `translate3d(${pos.pullX.toFixed(1)}px, ${(pos.pullY - 38).toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.dataset.pullX = String(Math.round(pos.pullX));
      el.dataset.pullY = String(Math.round(pos.pullY));
      el.dataset.endX = String(Math.round(pos.endX));
      el.dataset.endY = String(Math.round(pos.endY));
    } else {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
    }
  }, []);

  // Ensure badge hides cleanly whenever leaving packing / ready_to_zip
  useEffect(() => {
    if (screen !== 'packing' || phase !== 'ready_to_zip') {
      const el = zipperBadgeRef.current;
      if (el) {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
      }
    }
  }, [screen, phase]);

  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const [isDraggingZipper, setIsDraggingZipper] = useState(false);
  const [dropZoneActive, setDropZoneActive] = useState(false);

  // Trigger smooth horizontal slide spring when swiping styles/colors in setup
  useEffect(() => {
    if (carouselPulse.id > 0) {
      carouselOffsetRef.current = carouselPulse.dir * 0.95;
    }
  }, [carouselPulse]);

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

  const handleZipDragging = useCallback(
    (dragging: boolean) => {
      setIsDraggingZipper(dragging);
      onZipDraggingChange(dragging);
    },
    [onZipDraggingChange],
  );

  const handleZipCompleted = useCallback(() => {
    onPhaseChange('completed');
  }, [onPhaseChange]);

  const showItems = screen === 'packing';

  return (
    <div
      className="relative h-full w-full touch-none select-none overflow-hidden bg-[#FAFAFC]"
      style={{ touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 35, near: 0.1, far: 60, position: [1.5, 2.2, 4.4] }}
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
          screen={screen}
          phase={phase}
          sizeId={sizeId}
          isDraggingItem={isDraggingItem}
          isDraggingZipper={isDraggingZipper}
        />

        <Choreographer
          screen={screen}
          phase={phase}
          lidClosedFactorRef={lidClosedFactorRef}
          zipProgressRef={zipProgressRef}
          onPhaseChange={onPhaseChange}
          onZipProgressChange={onZipProgressChange}
        />

        <CameraController
          screen={screen}
          phase={phase}
          sizeId={sizeId}
          isDraggingItem={isDraggingItem}
          isDraggingZipper={isDraggingZipper}
        />

        <SuitcaseModel
          screen={screen}
          colorId={colorId}
          sizeId={sizeId}
          phase={phase}
          dropZoneActive={dropZoneActive}
          lidClosedFactorRef={lidClosedFactorRef}
          zipProgressRef={zipProgressRef}
          carouselOffsetRef={carouselOffsetRef}
          carouselDragRef={carouselDragRef}
          onZipperBadgeUpdate={handleZipperBadgeUpdate}
          onZipDraggingChange={handleZipDragging}
          onZipProgressReport={onZipProgressChange}
          onZipCompleted={handleZipCompleted}
        />

        {showItems && (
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
        )}
      </Canvas>

      {/* Screen-space Apple frosted glass item pills (only active during packing) */}
      {showItems && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
        >
          {/* Floating tactile "Slide ->" badge hovering right over the 3D brushed-metal zipper pull */}
          <div
            ref={zipperBadgeRef}
            data-zipper-badge="true"
            style={{ opacity: 0, visibility: 'hidden', willChange: 'transform, opacity' }}
            className="pointer-events-none absolute left-0 top-0 select-none whitespace-nowrap rounded-full bg-[#0071E3] px-3 py-1 text-[11.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_4px_16px_rgba(0,113,227,0.38)]"
          >
            Slide →
          </div>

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
      )}
    </div>
  );
}
