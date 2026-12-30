import { useCallback, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import {
  computeDropPlacement,
  computeFloatingCloudLayout,
  type HoverSlot,
} from '../../engine/packingLayout';
import { soundEngine } from '../../engine/soundEngine';
import { DraggableItem } from './DraggableItem';
import type { ProjectedLabelHandle } from './labelBridge';
import type { DropPlacement, PackingItem, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface PackingItemsLayerProps {
  items: PackingItem[];
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  labelBridgeRef: React.MutableRefObject<ProjectedLabelHandle | null>;
  onPackItem: (itemId: number, placement: DropPlacement) => void;
  onUnpackItem: (itemId: number) => void;
  onDraggingChange: (isDragging: boolean) => void;
  onDropZoneActiveChange: (inZone: boolean) => void;
}

const FALLBACK_SLOT: HoverSlot = {
  position: [0, 1.65, -0.2],
  rotation: [0.16, 0, 0],
  scale: 0.9,
  bobPhase: 0,
  bobSpeed: 1.1,
  bobAmp: 0.028,
  driftPhase: 0,
};

export function PackingItemsLayer({
  items,
  sizeId,
  phase,
  labelBridgeRef,
  onPackItem,
  onUnpackItem,
  onDraggingChange,
  onDropZoneActiveChange,
}: PackingItemsLayerProps) {
  const { size } = useThree();
  const isPortrait = size.width / Math.max(1, size.height) < 0.85;
  const sizeScale = SUITCASE_SIZES[sizeId].scale;

  const [activeDragId, setActiveDragId] = useState<number | null>(null);

  // Organic un-ordered, strictly non-overlapping 3D floating cloud keyed stably by item.id
  // so items float naturally without stepping on each other AND never jump when packing!
  const cloudSlots = useMemo(
    () => computeFloatingCloudLayout(items, isPortrait).slots,
    [items, isPortrait],
  );

  const handleDragStart = useCallback(
    (itemId: number) => {
      setActiveDragId(itemId);
      onDraggingChange(true);
    },
    [onDraggingChange],
  );

  const handleDragZoneChange = useCallback(
    (inZone: boolean) => {
      onDropZoneActiveChange(inZone);
    },
    [onDropZoneActiveChange],
  );

  const handleDragEnd = useCallback(
    (itemId: number, droppedInside: boolean, dropCoords?: { x: number; z: number }) => {
      setActiveDragId(null);
      onDraggingChange(false);
      onDropZoneActiveChange(false);

      if (droppedInside) {
        const droppedItem = items.find((i) => i.id === itemId);
        if (!droppedItem) return;
        const alreadyPacked = items.filter((i) => i.packed && i.id !== itemId);
        const placement = computeDropPlacement(
          droppedItem,
          dropCoords?.x ?? 0,
          dropCoords?.z ?? 0,
          alreadyPacked,
          sizeScale,
        );
        soundEngine.playItemPack();
        onPackItem(itemId, placement);
      } else {
        soundEngine.playReturnBounce();
      }
    },
    [items, sizeScale, onDraggingChange, onDropZoneActiveChange, onPackItem],
  );

  return (
    <group name="packing-items-layer">
      {items.map((item) => (
        <DraggableItem
          key={item.id}
          item={item}
          hoverSlot={cloudSlots.get(item.id) ?? FALLBACK_SLOT}
          sizeScale={sizeScale}
          isPortrait={isPortrait}
          phase={phase}
          isAnyDragging={activeDragId !== null}
          labelBridgeRef={labelBridgeRef}
          onDragStart={handleDragStart}
          onDragZoneChange={handleDragZoneChange}
          onDragEnd={handleDragEnd}
          onToggleUnpack={onUnpackItem}
        />
      ))}
    </group>
  );
}
