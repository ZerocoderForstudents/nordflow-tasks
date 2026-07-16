import { MessageSquare, Paperclip, Calendar } from 'lucide-react'
import {
  getPriorityDotClass,
  getStatusClass,
  getStatusLabel,
  formatDate,
  isOverdue,
  getInitials
} from '../utils/helpers'

function TaskCard({ task, onClick }) {
  const overdue = isOverdue(task.deadline) && task.status !== 'done'

  return (
    <div
      onClick={() => onClick?.(task)}
      className={`bg-white dark:bg-gray-800 rounded-lg p-3 border cursor-pointer transition-all hover:shadow-md ${
        overdue
          ? 'border-red-300 dark:border-red-700 bg-red-50/50 dark:bg-red-900/10'
          : 'border-gray-200 dark:border-gray-700 hover:border-nord-300 dark:hover:border-nord-600'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 flex-1">
          {task.title}
        </p>
      </div>

      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
          {task.taskId}
        </span>
        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${getPriorityDotClass(task.priority)} text-white`}>
          <span className="w-1.5 h-1.5 rounded-full bg-white/50" />
        </span>
        <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${getStatusClass(task.status)}`}>
          {getStatusLabel(task.status)}
        </span>
      </div>

      {task.deadline && (
        <div className={`flex items-center gap-1 text-xs mb-2 ${overdue ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
          <Calendar className="w-3 h-3" />
          <span>{formatDate(task.deadline)}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {task.assignee && (
            <div className="w-6 h-6 rounded-full bg-nord-600 flex items-center justify-center text-white text-[10px] font-medium" title={`${task.assignee.firstName} ${task.assignee.lastName}`}>
              {task.assignee.avatar ? (
                <img src={task.assignee.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                getInitials(task.assignee.firstName, task.assignee.lastName)
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-gray-400">
          {task.commentCount > 0 && (
            <span className="flex items-center gap-0.5 text-xs">
              <MessageSquare className="w-3 h-3" />
              {task.commentCount}
            </span>
          )}
          {task.attachments?.length > 0 && (
            <span className="flex items-center gap-0.5 text-xs">
              <Paperclip className="w-3 h-3" />
              {task.attachments.length}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default TaskCard
