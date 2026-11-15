import React, { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
} from "@dnd-kit/core";
import type { SyntheticListenerMap } from "@dnd-kit/core/dist/hooks/utilities";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export interface SortableHandleProps {
  ref: (element: HTMLElement | null) => void;
  attributes: DraggableAttributes;
  listeners: SyntheticListenerMap | undefined;
  isDragging: boolean;
}

export interface SortableRenderContext {
  handleProps?: SortableHandleProps;
  isDragging: boolean;
  isOverlay: boolean;
}

interface SortableGridProps<T extends { id: string }> {
  items: T[];
  disabled?: boolean;
  className?: string;
  onReorder: (orderedIds: string[]) => void;
  renderItem: (item: T, ctx: SortableRenderContext) => React.ReactNode;
}

function SortableCell<T extends { id: string }>({
  item,
  disabled,
  renderItem,
}: {
  item: T;
  disabled: boolean;
  renderItem: SortableGridProps<T>["renderItem"];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="col"
    >
      {renderItem(item, {
        handleProps: disabled
          ? undefined
          : {
              ref: setActivatorNodeRef,
              attributes,
              listeners,
              isDragging,
            },
        isDragging,
        isOverlay: false,
      })}
    </div>
  );
}

export function SortableGrid<T extends { id: string }>({
  items,
  disabled = false,
  className = "row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3",
  onReorder,
  renderItem,
}: SortableGridProps<T>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [optimisticIds, setOptimisticIds] = useState<string[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  useEffect(() => {
    setOptimisticIds(null);
  }, [items]);

  const orderedItems = useMemo(() => {
    if (!optimisticIds) return items;
    const byId = new Map(items.map((item) => [item.id, item]));
    const ordered: T[] = [];
    for (const id of optimisticIds) {
      const item = byId.get(id);
      if (item) {
        ordered.push(item);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      ordered.push(remaining);
    }
    return ordered;
  }, [items, optimisticIds]);

  const activeItem = activeId
    ? orderedItems.find((item) => item.id === activeId) ?? null
    : null;

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (disabled || !over || active.id === over.id) return;
    const oldIndex = orderedItems.findIndex((item) => item.id === active.id);
    const newIndex = orderedItems.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const nextIds = arrayMove(orderedItems, oldIndex, newIndex).map(
      (item) => item.id
    );
    setOptimisticIds(nextIds);
    onReorder(nextIds);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <SortableContext
        items={orderedItems.map((item) => item.id)}
        strategy={rectSortingStrategy}
      >
        <div className={className}>
          {orderedItems.map((item) => (
            <SortableCell
              key={item.id}
              item={item}
              disabled={disabled}
              renderItem={renderItem}
            />
          ))}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeItem
          ? renderItem(activeItem, { isDragging: true, isOverlay: true })
          : null}
      </DragOverlay>
    </DndContext>
  );
}
