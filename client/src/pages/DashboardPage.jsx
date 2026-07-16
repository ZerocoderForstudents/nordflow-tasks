import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { tasks as tasksApi, projects as projectsApi, users as usersApi } from '../api'
import { formatDate, isOverdue, getStatusClass, getStatusLabel, getPriorityDotClass, getInitials } from '../utils/helpers'
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  FolderKanban,
  ArrowRight,
  Users,
  Calendar
} from 'lucide-react'

function DashboardPage() {
  const { user, isManager } = useAuth()
  const [stats, setStats] = useState({ active: 0, overdue: 0, dueThisWeek: 0 })
  const [upcomingTasks, setUpcomingTasks] = useState([])
  const [recentTasks, setRecentTasks] = useState([])
  const [myProjects, setMyProjects] = useState([])
  const [teamStats, setTeamStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tasksRes, projectsRes] = await Promise.all([
          tasksApi.getTasks({ my_tasks: true, limit: 50 }),
          projectsApi.getProjects()
        ])

        const allTasks = Array.isArray(tasksRes.data) ? tasksRes.data : []
        const projects = Array.isArray(projectsRes.data) ? projectsRes.data : []

        const now = new Date()
        const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

        const activeTasks = allTasks.filter((t) => t.status !== 'done')
        const overdueTasks = allTasks.filter((t) => isOverdue(t.deadline) && t.status !== 'done')
        const dueThisWeek = allTasks.filter((t) => {
          if (!t.deadline) return false
          const d = new Date(t.deadline)
          return d >= now && d <= weekFromNow && t.status !== 'done'
        })

        setStats({
          active: activeTasks.length,
          overdue: overdueTasks.length,
          dueThisWeek: dueThisWeek.length
        })

        const upcoming = allTasks
          .filter((t) => t.deadline && t.status !== 'done')
          .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
          .slice(0, 5)
        setUpcomingTasks(upcoming)

        const recent = [...allTasks]
          .sort((a, b) => new Date(b.updatedAt || b.updated_at) - new Date(a.updatedAt || a.updated_at))
          .slice(0, 5)
        setRecentTasks(recent)

        setMyProjects(projects.slice(0, 4))

        if (isManager) {
          try {
            const usersRes = await usersApi.getUsers()
            const allUsers = Array.isArray(usersRes.data) ? usersRes.data : []
            const teamTasksRes = await tasksApi.getTasks({ limit: 200 })
            const teamTasks = Array.isArray(teamTasksRes.data) ? teamTasksRes.data : []
            const teamOverdue = teamTasks.filter((t) => isOverdue(t.deadline) && t.status !== 'done')
            setTeamStats({
              totalMembers: allUsers.length,
              totalTasks: teamTasks.length,
              overdueTasks: teamOverdue.length
            })
          } catch {
            setTeamStats(null)
          }
        }
      } catch (err) {
        console.error('Dashboard fetch error:', err)
      }
      setLoading(false)
    }
    fetchData()
  }, [user, isManager])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
      </div>
    )
  }

  const userName = user?.firstName || user?.first_name

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Привет, {userName}!
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Вот обзор ваших задач и проектов
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.active}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Активных задач</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.overdue}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Просроченных</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.dueThisWeek}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Дедлайн на этой неделе</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-nord-100 dark:bg-nord-900/30 rounded-lg">
              <FolderKanban className="w-5 h-5 text-nord-600 dark:text-nord-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{myProjects.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Моих проектов</p>
            </div>
          </div>
        </div>
      </div>

      {isManager && teamStats && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Команда</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{teamStats.totalMembers}</p>
                <p className="text-xs text-gray-500">Участников</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-gray-400" />
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{teamStats.totalTasks}</p>
                <p className="text-xs text-gray-500">Всего задач</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{teamStats.overdueTasks}</p>
                <p className="text-xs text-gray-500">Просроченных в команде</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Ближайшие дедлайны
            </h2>
            <Link to="/my-tasks" className="text-sm text-nord-600 hover:text-nord-700 flex items-center gap-1">
              Все задачи <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-5">
            {upcomingTasks.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                Нет задач с приближающимся дедлайном
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingTasks.map((task) => (
                  <Link
                    key={task.id || task._id}
                    to={`/projects/${task.projectId || task.project}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${getPriorityDotClass(task.priority)}`} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{task.taskId || task.task_key}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(task.deadline)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Последние обновления
            </h2>
          </div>
          <div className="p-5">
            {recentTasks.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                Нет недавних обновлений
              </p>
            ) : (
              <div className="space-y-3">
                {recentTasks.map((task) => (
                  <Link
                    key={task.id || task._id}
                    to={`/projects/${task.projectId || task.project}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getStatusClass(task.status)}`}>
                        {getStatusLabel(task.status)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {task.title}
                        </p>
                      </div>
                    </div>
                    {task.assignee && (
                      <div className="w-6 h-6 rounded-full bg-nord-600 flex items-center justify-center text-white text-[10px] font-medium flex-shrink-0" title={`${task.assignee.firstName} ${task.assignee.lastName}`}>
                        {task.assignee.avatar ? (
                          <img src={task.assignee.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                        ) : (
                          getInitials(task.assignee.firstName, task.assignee.lastName)
                        )}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {myProjects.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Мои проекты
            </h2>
            <Link to="/projects" className="text-sm text-nord-600 hover:text-nord-700 flex items-center gap-1">
              Все проекты <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {myProjects.map((project) => (
              <Link
                key={project.id || project._id}
                to={`/projects/${project.id || project._id}`}
                className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-nord-300 dark:hover:border-nord-600 transition-colors"
              >
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                  {project.name}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                  {project.description || 'Без описания'}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage
