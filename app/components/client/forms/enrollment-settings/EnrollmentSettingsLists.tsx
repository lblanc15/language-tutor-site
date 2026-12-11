import type { ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Circle, CircleCheck, GripVertical, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChoiceCategory, ChoiceOption, SettingsSection } from "./types";

export function EnrollmentStatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${
      active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
    }`}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

export function SortableSettingsList({
  items,
  onReorder,
  children,
}: {
  items: { id: number }[];
  onReorder: (sourceId: number, targetId: number) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) {
          onReorder(Number(active.id), Number(over.id));
        }
      }}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function SortableSettingsItem({
  section,
  itemId,
  itemName,
  saving,
  savingAction,
  children,
}: {
  section: SettingsSection;
  itemId: number;
  itemName: string;
  saving: boolean;
  savingAction: string | null;
  children: ReactNode;
}) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: itemId, disabled: saving });
  const actionKey = `reorder-${section}-${itemId}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex min-w-0 items-center gap-2 px-3 py-2 transition-colors ${
        isDragging ? "relative z-10 bg-white shadow-md" : "hover:bg-slate-50/70"
      }`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        disabled={saving}
        aria-label={`Reorder ${itemName}`}
        title="Drag to reorder"
        className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-blue-950 active:cursor-grabbing disabled:cursor-not-allowed"
        {...attributes}
        {...listeners}
      >
        {savingAction === actionKey
          ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          : <GripVertical className="size-4" aria-hidden="true" />}
      </button>
      {children}
    </li>
  );
}

export function OptionSettingsList({
  category,
  options,
  saving,
  savingAction,
  onEdit,
  onToggle,
  onDelete,
  onReorder,
}: {
  category: ChoiceCategory;
  options: ChoiceOption[];
  saving: boolean;
  savingAction: string | null;
  onEdit: (option: ChoiceOption) => void;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onReorder: (sourceId: number, targetId: number) => void;
}) {
  const activeCount = options.filter((option) => option.active).length;
  const section = category === "proficiency" ? "proficiency" : "learningReasons";

  return (
    <SortableSettingsList items={options} onReorder={onReorder}>
      <ul className="divide-y divide-slate-100">
        {options.map((option) => {
          const isLastActiveOption = option.active && activeCount === 1;
          const toggleActionKey = `option-${category}-toggle-${option.id}`;
          const deleteActionKey = `option-${category}-delete-${option.id}`;
          return (
            <SortableSettingsItem
              key={option.id}
              section={section}
              itemId={option.id}
              itemName={option.name}
              saving={saving}
              savingAction={savingAction}
            >
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold text-blue-950">{option.name}</p>
                <div className="mt-1"><EnrollmentStatusBadge active={option.active} /></div>
              </div>
              <div className="flex shrink-0 items-center gap-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving || isLastActiveOption}
                  aria-label={`${option.active ? "Deactivate" : "Activate"} ${option.name}`}
                  aria-pressed={option.active}
                  title={isLastActiveOption ? "Keep at least one active option" : option.active ? "Active — click to deactivate" : "Inactive — click to activate"}
                  className={option.active ? "text-emerald-700 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"}
                  onClick={() => onToggle(option.id)}
                >
                  {savingAction === toggleActionKey
                    ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                    : option.active ? <CircleCheck aria-hidden="true" /> : <Circle aria-hidden="true" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving}
                  aria-label={`Edit ${option.name}`}
                  className="text-blue-950 hover:bg-blue-50"
                  onClick={() => onEdit(option)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving || isLastActiveOption}
                  aria-label={`Delete ${option.name}`}
                  title={isLastActiveOption ? "Keep at least one active option" : "Delete option"}
                  className="text-slate-500 hover:bg-red-50 hover:text-red-800"
                  onClick={() => onDelete(option.id)}
                >
                  {savingAction === deleteActionKey
                    ? <LoaderCircle className="animate-spin" aria-hidden="true" />
                    : <Trash2 aria-hidden="true" />}
                </Button>
              </div>
            </SortableSettingsItem>
          );
        })}
        {options.length === 0 && (
          <li className="px-5 py-6 text-center text-sm text-slate-500">
            No options yet. Use the add button to create one.
          </li>
        )}
      </ul>
    </SortableSettingsList>
  );
}
