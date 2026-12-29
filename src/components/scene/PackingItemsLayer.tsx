import { useCallback, useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import { getMaxVisibleUnpacked } from '../../engine/packingLayout';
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
  const maxVisibleUnpacked = getMaxVisibleUnpacked(isPortrait);

  const [activeDragId, setActiveDragId] = useState<number | null>(null);

  const { unpackedOrderMap, visibleUnpackedCount, queuedUnpackedIds } = useMemo(() => {
    const map = new Map<number, number>();
    const queued: number[] = [];
    let idx = 0;
    for (const item of items) {
      if (!item.packed) {
        if (idx < maxVisibleUnpacked || item.id === activeDragId) {
          map.set(item.id, idx++);
        } else {
          queued.push(item.id);
        }
      }
    }
    return {
      unpackedOrderMap: map,
      visibleUnpackedCount: idx,
      queuedUnpackedIds: queued,
    };
  }, [items, maxVisibleUnpacked, activeDragId]);

  // Ensure any queued (not-yet-staged) unpacked items keep their DOM pills hidden
  useEffect(() => {
    const bridge = labelBridgeRef.current;
    if (!bridge) return;
    for (const id of queuedUnpackedIds) {
      bridge.update(id, -9999, -9999, 1, false, 'idle', '');
    }
  }, [queuedUnpackedIds, labelBridgeRef]);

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
        // Render all packed items + staged unpacked tray (guaranteed 100% inside locked frustum!)
        if (!item.packed && !unpackedOrderMap.has(item.id)) {
          return null;
        }
        const unpackedIndex = unpackedOrderMap.get(item.id) ?? 0;

        return (
          <DraggableItem
            key={item.id}
            item={item}
            unpackedIndex={unpackedIndex}
            totalUnpacked={visibleUnpackedCount}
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
