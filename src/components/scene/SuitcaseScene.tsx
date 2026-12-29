import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../engine/soundEngine';
import { SUITCASE_FINISH_LIST, SUITCASE_SIZE_LIST } from '../../engine/suitcaseConfig';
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
  /** Live 1:1 normalized swipe drag delta (-1..+1 slots) during Setup carousel drag */
  carouselDragSlotsRef: React.MutableRefObject<number>;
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

interface CarouselSpringProps {
  targetIndex: number;
  dragSlotsRef: React.MutableRefObject<number>;
  currentPosRef: React.MutableRefObject<number>;
  resetKey: string;
}

/** Smoothly springs the live 3D horizontal carousel rail to the active index + live finger drag */
function CarouselRailSpring({
  targetIndex,
  dragSlotsRef,
  currentPosRef,
  resetKey,
}: CarouselSpringProps) {
  const prevKeyRef = useRef(resetKey);

  useEffect(() => {
    if (prevKeyRef.current !== resetKey) {
      prevKeyRef.current = resetKey;
      currentPosRef.current = targetIndex;
    }
  }, [resetKey, targetIndex, currentPosRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const goal = targetIndex + dragSlotsRef.current;
    // Fast tactile response when finger-dragging, silky critically-damped glide on release
    const stiffness = Math.abs(dragSlotsRef.current) > 0.001 ? 24 : 9.5;
    currentPosRef.current = THREE.MathUtils.lerp(
      currentPosRef.current,
      goal,
      1 - Math.exp(-stiffness * dt),
    );
  });

  return null;
}

interface ChoreographerProps {
  screen: AppScreen;
  phase: SuitcasePhase;
  lidClosedFactorRef: React.MutableRefObject<number>;
  zipProgressRef: React.MutableRefObject<number>;
  onPhaseChange: (nextPhase: SuitcasePhase) => void;
  onZipProgressChange: (progress: number) => void;
}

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
  carouselDragSlotsRef,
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
  const closedShowcaseLidRef = useRef<number>(1);
  const closedShowcaseZipRef = useRef<number>(1);

  const activeStyleIndex = Math.max(
    0,
    SUITCASE_SIZE_LIST.findIndex((s) => s.id === sizeId),
  );
  const activeColorIndex = Math.max(
    0,
    SUITCASE_FINISH_LIST.findIndex((c) => c.id === colorId),
  );
  const carouselCurrentPosRef = useRef<number>(
    screen === 'setup_color' ? activeColorIndex : activeStyleIndex,
  );

  const zipperBadgeRef = useRef<HTMLDivElement>(null);

  const handleZipperBadgeUpdate = useCallback((pos: ZipperBadgePosition) => {
    const el = zipperBadgeRef.current;
    if (!el) return;
    if (pos.visible) {
      el.style.visibility = 'visible';
      el.style.opacity = '1';
      // Keep badge comfortably inside viewport edges even in dramatic mobile macro close-up!
      const clampedX = Math.max(46, Math.min(window.innerWidth - 46, pos.pullX));
      el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${(pos.pullY - 40).toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.dataset.pullX = String(Math.round(pos.pullX));
      el.dataset.pullY = String(Math.round(pos.pullY));
      el.dataset.endX = String(Math.round(pos.endX));
      el.dataset.endY = String(Math.round(pos.endY));
    } else {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
    }
  }, []);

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
  const isStyleCarousel = screen === 'setup_style';
  const isColorCarousel = screen === 'setup_color';

  return (
    <div
      className="relative h-full w-full touch-none select-none overflow-hidden bg-[#FAFAFC]"
      style={{ touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        /* Raised near plane from 0.1 -> 0.5 increases WebGL depth-buffer precision 5x (zero Z-fighting!) */
        camera={{ fov: 35, near: 0.5, far: 45, position: [1.5, 2.2, 4.4] }}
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

        {(isStyleCarousel || isColorCarousel) && (
          <CarouselRailSpring
            targetIndex={isStyleCarousel ? activeStyleIndex : activeColorIndex}
            dragSlotsRef={carouselDragSlotsRef}
            currentPosRef={carouselCurrentPosRef}
            resetKey={screen}
          />
        )}

        <CameraController
          screen={screen}
          phase={phase}
          sizeId={sizeId}
          isDraggingItem={isDraggingItem}
          isDraggingZipper={isDraggingZipper}
        />

        {/* SCREEN 1: Live 3D side-swiping rail of ALL 3 distinct suitcase archetypes! */}
        {isStyleCarousel &&
          SUITCASE_SIZE_LIST.map((style, idx) => (
            <SuitcaseModel
              key={`rail-style-${style.id}`}
              screen={screen}
              colorId={colorId}
              sizeId={style.id}
              phase="completed"
              dropZoneActive={false}
              lidClosedFactorRef={closedShowcaseLidRef}
              zipProgressRef={closedShowcaseZipRef}
              carouselRail={{ slotIndex: idx, currentPosRef: carouselCurrentPosRef }}
            />
          ))}

        {/* SCREEN 2: Live 3D side-swiping rail of Red, Blue, and Black finishes! */}
        {isColorCarousel &&
          SUITCASE_FINISH_LIST.map((finish, idx) => (
            <SuitcaseModel
              key={`rail-color-${finish.id}`}
              screen={screen}
              colorId={finish.id}
              sizeId={sizeId}
              phase="completed"
              dropZoneActive={false}
              lidClosedFactorRef={closedShowcaseLidRef}
              zipProgressRef={closedShowcaseZipRef}
              carouselRail={{ slotIndex: idx, currentPosRef: carouselCurrentPosRef }}
            />
          ))}

        {/* SCREEN 3 & MAIN PACKING STAGE: Active interactive suitcase */}
        {!isStyleCarousel && !isColorCarousel && (
          <SuitcaseModel
            screen={screen}
            colorId={colorId}
            sizeId={sizeId}
            phase={phase}
            dropZoneActive={dropZoneActive}
            lidClosedFactorRef={lidClosedFactorRef}
            zipProgressRef={zipProgressRef}
            onZipperBadgeUpdate={handleZipperBadgeUpdate}
            onZipDraggingChange={handleZipDragging}
            onZipProgressReport={onZipProgressChange}
            onZipCompleted={handleZipCompleted}
          />
        )}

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
          <div
            ref={zipperBadgeRef}
            data-zipper-badge="true"
            style={{ opacity: 0, visibility: 'hidden', willChange: 'transform, opacity' }}
            className="pointer-events-none absolute left-0 top-0 select-none whitespace-nowrap rounded-full bg-[#0071E3] px-3.5 py-1.5 text-[12px] font-semibold tracking-[-0.01em] text-white shadow-[0_6px_18px_rgba(0,113,227,0.42)]"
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
