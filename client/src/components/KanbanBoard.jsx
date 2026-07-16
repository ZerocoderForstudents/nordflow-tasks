import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { GripVertical } from 'lucide-react'
import TaskCard from './TaskCard'
import { getStatusLabel, getStatusColumnClass } from '../utils/helpers'

const columns = [
  { id: 'backlog', label: 'Бэклог' },
  { id: 'planned', label: 'Запланировано' },
  { id: 'in_progress', label: 'В работе' },
  { id: 'review', label: 'На проверке' },
  { id: 'done', label: 'Выполнено' }
]

function DroppableColumn({ column, tasks, onTaskClick }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col min-w-[280px] w-[280px] border rounded-lg ${getStatusColumnClass(column.id)} ${
        isOver ? 'ring-2 ring-nord-500 ring-opacity-50' : ''
      }`}
    >
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          {column.label}
        </h3>
        <span className="text-xs font-medium text-gray-500 bg-gray-200 dark:bg-gray-600 rounded-full px-2 py-0.5">
          {tasks.length}
        </span>
      </div>
      <div className="flex-1 p-2 space-y-2 overflow-y-auto min-h-[100px]">
        <SortableContext items={tasks.map((t) => String(t._id))} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <DraggableTask key={task._id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>
      </div>
    </div>
  )
}

function DraggableTask({ task, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useDraggable({
    id: String(task._id),
    data: { task }
  })

  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <div className="relative group">
        <div
          {...listeners}
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing z-10"
        >
          <GripVertical className="w-4 h-4 text-gray-400" />
        </div>
        <TaskCard task={task} onClick={onClick} />
      </div>
    </div>
  )
}

function KanbanBoard({ tasks = [], onTaskClick, onTaskMove }) {
  const [activeTask, setActiveTask] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  )

  const tasksByStatus = columns.reduce((acc, col) => {
    acc[col.id] = tasks.filter((t) => t.status === col.id)
    return acc
  }, {})

  const handleDragStart = (event) => {
    const task = event.active.data.current?.task
    setActiveTask(task)
  }

  const handleDragEnd = (event) => {
    const { active, over } = event
    setActiveTask(null)

    if (!over) return

    const taskId = active.id
    let newStatus = over.id

    if (!columns.find((c) => c.id === newStatus)) {
      const overTask = tasks.find((t) => String(t._id) === over.id)
      if (overTask) {
        newStatus = overTask.status
      }
    }

    const task = tasks.find((t) => String(t._id) === taskId)
    if (task && task.status !== newStatus) {
      onTaskMove?.(taskId, newStatus)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
        {columns.map((column) => (
          <DroppableColumn
            key={column.id}
            column={column}
            tasks={tasksByStatus[column.id] || []}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="opacity-90 rotate-2 scale-105">
            <TaskCard task={activeTask} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

export default KanbanBoard
