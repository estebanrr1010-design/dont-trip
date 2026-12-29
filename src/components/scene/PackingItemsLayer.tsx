import { useCallback, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import { soundEngine } from '../../engine/soundEngine';
import { DraggableItem } from './DraggableItem';
import type { ProjectedLabelHandle } from './labelBridge';
import type { PackingItem, SuitcasePhase, SuitcaseSizeId } from '../../types';

interface PackingItemsLayerProps {
  items: PackingItem[];
  sizeId: SuitcaseSizeId;
  phase: SuitcasePhase;
  labelBridgeRef: React.MutableRefObject<ProjectedLabelHandle | null>;
  onPackItem: (itemId: number) => void;
  onUnpackItem: (itemId: number) => void;
  onDraggingChange: (isDragging: boolean) => void;
  onDropZoneActiveChange: (inZone: boolean) => void;
}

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

  // Show ALL unpacked items simultaneously on screen (even 8, 12, 16+) above the lowered suitcase!
  const { unpackedOrderMap, totalUnpacked } = useMemo(() => {
    const map = new Map<number, number>();
    let idx = 0;
    for (const item of items) {
      if (!item.packed) {
        map.set(item.id, idx++);
      }
    }
    return { unpackedOrderMap: map, totalUnpacked: idx };
  }, [items]);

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
    (itemId: number, droppedInside: boolean) => {
      setActiveDragId(null);
      onDraggingChange(false);
      onDropZoneActiveChange(false);

      if (droppedInside) {
        soundEngine.playItemPack();
        onPackItem(itemId);
      } else {
        soundEngine.playReturnBounce();
      }
    },
    [onDraggingChange, onDropZoneActiveChange, onPackItem],
  );

  return (
    <group name="packing-items-layer">
      {items.map((item) => {
        const unpackedIndex = unpackedOrderMap.get(item.id) ?? 0;

        return (
          <DraggableItem
            key={item.id}
            item={item}
            unpackedIndex={unpackedIndex}
            totalUnpacked={totalUnpacked}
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
        );
      })}
    </group>
  );
}
