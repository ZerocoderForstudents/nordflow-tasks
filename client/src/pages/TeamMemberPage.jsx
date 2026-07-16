import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { users as usersApi, tasks as tasksApi } from '../api'
import { getInitials, getStatusLabel, getStatusClass, getPriorityLabel, getPriorityClass, formatDate, isOverdue } from '../utils/helpers'
import { ArrowLeft, Mail, Briefcase } from 'lucide-react'

function TeamMemberPage() {
  const { id } = useParams()
  const [member, setMember] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMember = async () => {
      try {
        const [userRes, tasksRes] = await Promise.all([
          usersApi.getUser(id),
          usersApi.getUserTasks(id)
        ])
        setMember(userRes.data.user || userRes.data)
        setTasks(tasksRes.data.tasks || tasksRes.data || [])
      } catch (err) {
        console.error(err)
      }
      setLoading(false)
    }
    fetchMember()
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
      </div>
    )
  }

  if (!member) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Пользователь не найден</p>
      </div>
    )
  }

  const activeTasks = tasks.filter((t) => t.status !== 'done')
  const overdueTasks = activeTasks.filter((t) => isOverdue(t.deadline))

  return (
    <div className="space-y-6">
      <Link to="/team" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
        <ArrowLeft className="w-4 h-4" />
        Назад к команде
      </Link>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-nord-600 flex items-center justify-center text-white text-xl font-medium">
            {member.avatar ? (
              <img src={member.avatar} alt="" className="w-16 h-16 rounded-full object-cover" />
            ) : (
              getInitials(member.firstName, member.lastName)
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {member.firstName} {member.lastName}
            </h1>
            {member.position && (
              <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
                <Briefcase className="w-4 h-4" />
                {member.position}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-0.5">
              <Mail className="w-4 h-4" />
              {member.email}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{activeTasks.length}</p>
            <p className="text-xs text-gray-500">Активных задач</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{overdueTasks.length}</p>
            <p className="text-xs text-gray-500">Просроченных</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {tasks.filter((t) => t.status === 'done').length}
            </p>
            <p className="text-xs text-gray-500">Выполнено</p>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Активные задачи</h2>
        {activeTasks.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">Нет активных задач</p>
          </div>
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                  {activeTasks.map((task) => {
                    const overdue = isOverdue(task.deadline) && task.status !== 'done'
                    return (
                      <tr
                        key={task._id}
                        className={`hover:bg-gray-50 dark:hover:bg-gray-700/50 ${overdue ? 'bg-red-50/50 dark:bg-red-900/10' : ''}`}
                      >
                        <td className="px-5 py-3">
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{task.title}</p>
                            <p className="text-xs text-gray-500">{task.taskId}</p>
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
                          <span className={`text-sm ${overdue ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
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
        )}
      </div>
    </div>
  )
}

export default TeamMemberPage
