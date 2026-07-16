import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { projects as projectsApi, tasks as tasksApi, users as usersApi } from '../api'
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
  getProjectStatusLabel,
  getProjectStatusClass,
  getInitials
} from '../utils/helpers'
import {
  Plus,
  Search,
  LayoutList,
  LayoutGrid,
  Users,
  Settings,
  Info,
  Trash2,
  UserPlus,
  UserMinus,
  X
} from 'lucide-react'

function ProjectPage() {
  const { id } = useParams()
  const { user, isManager } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('board')
  const [view, setView] = useState('list')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [showAddMember, setShowAddMember] = useState(false)
  const [availableUsers, setAvailableUsers] = useState([])

  const fetchProject = useCallback(async () => {
    try {
      setError('')
      const res = await projectsApi.getProject(id)
      const projectData = res.data
      setProject(projectData)
      setEditForm(projectData)
    } catch (err) {
      console.error(err)
      const msg = err.response?.data?.error || 'Ошибка загрузки проекта'
      setError(msg)
    }
  }, [id])

  const fetchTasks = useCallback(async () => {
    try {
      const params = { project_id: id }
      if (searchQuery) params.search = searchQuery
      if (statusFilter) params.status = statusFilter
      const res = await tasksApi.getTasks(params)
      setTasks(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error(err)
    }
  }, [id, searchQuery, statusFilter])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await Promise.all([fetchProject(), fetchTasks()])
      setLoading(false)
    }
    init()
  }, [fetchProject, fetchTasks])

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

  const handleSaveProject = async () => {
    try {
      await projectsApi.updateProject(id, editForm)
      setProject(editForm)
      setEditMode(false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleAddMember = async (userId) => {
    try {
      await projectsApi.addMember(id, { userId, canCreateTasks: false })
      await fetchProject()
      setShowAddMember(false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleRemoveMember = async (userId) => {
    try {
      await projectsApi.removeMember(id, userId)
      await fetchProject()
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteProject = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить проект?')) return
    try {
      await projectsApi.deleteProject(id)
      window.location.href = '/projects'
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (showAddMember) {
      usersApi.getUsers().then((res) => {
        setAvailableUsers(Array.isArray(res.data) ? res.data : [])
      })
    }
  }, [showAddMember])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
      </div>
    )
  }

  if (!project && error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">{error}</p>
        <button onClick={() => window.history.back()} className="mt-4 text-nord-600 hover:underline text-sm">Назад</button>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Проект не найден</p>
        <button onClick={() => window.history.back()} className="mt-4 text-nord-600 hover:underline text-sm">Назад</button>
      </div>
    )
  }

  const tabs = [
    { id: 'board', label: 'Доска', icon: LayoutGrid },
    { id: 'list', label: 'Список задач', icon: LayoutList },
    { id: 'members', label: 'Участники', icon: Users },
    { id: 'info', label: 'Информация', icon: Info }
  ]

  const memberUserIds = project.members?.map((m) => m.id || m._id) || []
  const filteredAvailableUsers = availableUsers.filter((u) => !memberUserIds.includes(u.id || u._id))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
            <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getProjectStatusClass(project.status)}`}>
              {getProjectStatusLabel(project.status)}
            </span>
          </div>
          {project.description && (
            <p className="text-gray-500 dark:text-gray-400 mt-1">{project.description}</p>
          )}
        </div>
        {isManager && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleDeleteProject}
              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-1 -mb-px overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-nord-600 text-nord-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'board' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Создать задачу
            </button>
          </div>
          <KanbanBoard tasks={tasks} onTaskClick={setSelectedTask} onTaskMove={handleTaskMove} />
        </div>
      )}

      {activeTab === 'list' && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск задач..."
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-nord-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-nord-500"
            >
              <option value="">Все статусы</option>
              <option value="backlog">Бэклог</option>
              <option value="planned">Запланировано</option>
              <option value="in_progress">В работе</option>
              <option value="review">На проверке</option>
              <option value="done">Выполнено</option>
            </select>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Задача
            </button>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Задача</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Статус</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Приоритет</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Исполнитель</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Дедлайн</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                  {tasks.map((task) => {
                    const overdue = isOverdue(task.deadline) && task.status !== 'done'
                    return (
                      <tr
                        key={task._id}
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
                          {task.assignee && (
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-nord-600 flex items-center justify-center text-white text-[10px] font-medium">
                                {task.assignee.avatar ? (
                                  <img src={task.assignee.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                                ) : (
                                  getInitials(task.assignee.firstName, task.assignee.lastName)
                                )}
                              </div>
                              <span className="text-sm text-gray-700 dark:text-gray-300">
                                {task.assignee.firstName} {task.assignee.lastName}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`text-sm ${overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-gray-600 dark:text-gray-400'}`}>
                            {formatDate(task.deadline)}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'members' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Участники проекта</h2>
            {isManager && (
              <button
                onClick={() => setShowAddMember(true)}
                className="flex items-center gap-2 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
              >
                <UserPlus className="w-4 h-4" />
                Добавить участника
              </button>
            )}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {project.members?.map((member) => {
                const memberId = member.id || member._id
                return (
                  <div key={memberId} className="flex items-center justify-between px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-nord-600 flex items-center justify-center text-white text-sm font-medium">
                        {member.avatar ? (
                          <img src={member.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          getInitials(member.firstName, member.lastName)
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {member.firstName} {member.lastName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {member.email}
                        </p>
                      </div>
                    </div>
                    {isManager && (
                      <button
                        onClick={() => handleRemoveMember(memberId)}
                        className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {showAddMember && (
            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <div className="absolute inset-0 bg-black/50" onClick={() => setShowAddMember(false)} />
              <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить участника</h2>
                  <button onClick={() => setShowAddMember(false)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
                <div className="p-6 max-h-80 overflow-y-auto">
                  {filteredAvailableUsers.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center">Нет доступных пользователей</p>
                  ) : (
                    <div className="space-y-2">
                      {filteredAvailableUsers.map((u) => (
                        <button
                          key={u._id}
                          onClick={() => handleAddMember(u._id)}
                          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
                        >
                          <div className="w-8 h-8 rounded-full bg-nord-600 flex items-center justify-center text-white text-xs font-medium">
                            {getInitials(u.firstName, u.lastName)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {u.firstName} {u.lastName}
                            </p>
                            <p className="text-xs text-gray-500">{u.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'info' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          {editMode ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Название</label>
                <input
                  type="text"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Описание</label>
                <textarea
                  rows={3}
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Статус</label>
                  <select
                    value={editForm.status || 'planned'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  >
                    <option value="planned">Запланирован</option>
                    <option value="active">Активный</option>
                    <option value="paused">Приостановлен</option>
                    <option value="completed">Завершён</option>
                    <option value="archived">Архив</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Дата окончания</label>
                  <input
                    type="date"
                    value={editForm.endDate ? editForm.endDate.split('T')[0] : ''}
                    onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-nord-500"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveProject}
                  className="px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => { setEditMode(false); setEditForm(project) }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-sm font-medium"
                >
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Информация о проекте</h2>
                {isManager && (
                  <button
                    onClick={() => setEditMode(true)}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                  >
                    <Settings className="w-4 h-4" />
                    Редактировать
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Название</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{project.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Статус</p>
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getProjectStatusClass(project.status)}`}>
                    {getProjectStatusLabel(project.status)}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Менеджер</p>
                  <p className="text-sm text-gray-900 dark:text-white">
                    {project.manager?.firstName} {project.manager?.lastName}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Дата окончания</p>
                  <p className="text-sm text-gray-900 dark:text-white">{formatDate(project.endDate)}</p>
                </div>
              </div>
              {project.description && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Описание</p>
                  <p className="text-sm text-gray-900 dark:text-white">{project.description}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <CreateTaskModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={fetchTasks}
        defaultProject={id}
      />

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={(updated) => {
            setTasks((prev) => prev.map((t) => (String(t.id || t._id) === String(updated.id || updated._id) ? updated : t)))
            setSelectedTask(null)
          }}
        />
      )}
    </div>
  )
}

export default ProjectPage
