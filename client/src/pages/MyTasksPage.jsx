import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { tasks as tasksApi, projects as projectsApi } from '../api'
import KanbanBoard from '../components/KanbanBoard'
import CreateTaskModal from '../components/CreateTaskModal'
import TaskDetailModal from './TaskDetailPage'
import {
  getStatusLabel,
  getStatusClass,
  getPriorityLabel,
  getPriorityClass,
  getPriorityDotClass,
  formatDate,
  isOverdue,
  getInitials
} from '../utils/helpers'
import {
  Search,
  LayoutList,
  LayoutGrid,
  Plus,
  X,
  MessageSquare,
  CheckSquare
} from 'lucide-react'

function MyTasksPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [projectsList, setProjectsList] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('list')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [filters, setFilters] = useState({
    status: '',
    project_id: '',
    priority: '',
    search: '',
    overdueOnly: false
  })

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const params = { my_tasks: true }
      if (filters.status) params.status = filters.status
      if (filters.project_id) params.project_id = filters.project_id
      if (filters.priority) params.priority = filters.priority
      if (filters.search) params.search = filters.search
      if (filters.overdueOnly) params.overdue = true

      const res = await tasksApi.getTasks(params)
      setTasks(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }, [filters])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  useEffect(() => {
    projectsApi.getProjects().then((res) => {
      setProjectsList(Array.isArray(res.data) ? res.data : [])
    })
  }, [])

  const handleTaskMove = async (taskId, newStatus) => {
    try {
      await tasksApi.updateTask(taskId, { status: newStatus })
      setTasks((prev) =>
        prev.map((t) => (String(t.id || t._id) === String(taskId) ? { ...t, status: newStatus } : t))
      )
    } catch (err) {
      console.error(err)
    }
  }

  const clearFilters = () => {
    setFilters({ status: '', project_id: '', priority: '', search: '', overdueOnly: false })
  }

  const hasActiveFilters = filters.status || filters.project_id || filters.priority || filters.search || filters.overdueOnly

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Мои задачи</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Создать задачу
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Поиск задач..."
              className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-nord-500"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-nord-500"
          >
            <option value="">Все статусы</option>
            <option value="backlog">Бэклог</option>
            <option value="planned">Запланировано</option>
            <option value="in_progress">В работе</option>
            <option value="review">На проверке</option>
            <option value="done">Выполнено</option>
          </select>

          <select
            value={filters.project_id}
            onChange={(e) => setFilters({ ...filters, project_id: e.target.value })}
            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-nord-500"
          >
            <option value="">Все проекты</option>
            {projectsList.map((p) => (
              <option key={p.id || p._id} value={p.id || p._id}>{p.name}</option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-nord-500"
          >
            <option value="">Все приоритеты</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
            <option value="critical">Критический</option>
          </select>

          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.overdueOnly}
              onChange={(e) => setFilters({ ...filters, overdueOnly: e.target.checked })}
              className="rounded border-gray-300 text-nord-600 focus:ring-nord-500"
            />
            Только просроченные
          </label>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-3 py-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              <X className="w-4 h-4" />
              Сбросить
            </button>
          )}

          <div className="flex items-center border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden ml-auto">
            <button
              onClick={() => setView('list')}
              className={`p-2 ${view === 'list' ? 'bg-nord-100 dark:bg-nord-900/30 text-nord-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('board')}
              className={`p-2 ${view === 'board' ? 'bg-nord-100 dark:bg-nord-900/30 text-nord-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <CheckSquare className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Нет задач по выбранным фильтрам</p>
        </div>
      ) : view === 'board' ? (
        <KanbanBoard tasks={tasks} onTaskClick={setSelectedTask} onTaskMove={handleTaskMove} />
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Задача</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Статус</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Приоритет</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Дедлайн</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Комментарии</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {tasks.map((task) => {
                  const overdue = isOverdue(task.deadline) && task.status !== 'done'
                  return (
                    <tr
                      key={task.id || task._id}
                      onClick={() => setSelectedTask(task)}
                      className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer ${overdue ? 'bg-red-50/50 dark:bg-red-900/10' : ''}`}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${getPriorityDotClass(task.priority)}`} />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{task.title}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{task.taskId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getStatusClass(task.status)}`}>
                          {getStatusLabel(task.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getPriorityClass(task.priority)}`}>
                          {getPriorityLabel(task.priority)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-sm ${overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-gray-600 dark:text-gray-400'}`}>
                          {formatDate(task.deadline)}
                        </span>
                      </td>
                      <td className="px-5 py-3 hidden md:table-cell">
                        <span className="flex items-center gap-1 text-sm text-gray-500">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {task.commentCount || 0}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CreateTaskModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={fetchTasks}
      />

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={(updated) => {
            if (updated._deleted) {
              setTasks((prev) => prev.filter((t) => (t.id || t._id) !== (updated.id || updated._id)))
            } else {
              setTasks((prev) => prev.map((t) => ((t.id || t._id) === (updated.id || updated._id) ? updated : t)))
            }
            setSelectedTask(null)
          }}
        />
      )}
    </div>
  )
}

export default MyTasksPage
