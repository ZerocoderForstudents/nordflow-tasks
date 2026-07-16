import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { users as usersApi, tasks as tasksApi } from '../api'
import { getInitials, isOverdue } from '../utils/helpers'
import { Users } from 'lucide-react'

function TeamPage() {
  const [teamMembers, setTeamMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const [usersRes, tasksRes] = await Promise.all([
          usersApi.getUsers(),
          tasksApi.getTasks({ limit: 500 })
        ])

        const allUsers = Array.isArray(usersRes.data) ? usersRes.data : []
        const allTasks = Array.isArray(tasksRes.data) ? tasksRes.data : []

        const membersWithStats = allUsers.map((member) => {
          const memberTasks = allTasks.filter(
            (t) => (t.assigneeId || t.assignee?._id || t.assignee) === (member.id || member._id) && t.status !== 'done'
          )
          const overdueTasks = memberTasks.filter((t) => isOverdue(t.deadline))
          return {
            ...member,
            activeTasks: memberTasks.length,
            overdueTasks: overdueTasks.length
          }
        })

        setTeamMembers(membersWithStats)
      } catch (err) {
        console.error(err)
      }
      setLoading(false)
    }
    fetchTeam()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-nord-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Команда</h1>

      {teamMembers.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Команда пока пуста</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {teamMembers.map((member) => {
            const loadPercent = Math.min((member.activeTasks / 10) * 100, 100)
            const loadColor = loadPercent > 80 ? 'bg-red-500' : loadPercent > 50 ? 'bg-yellow-500' : 'bg-green-500'

            return (
              <Link
                key={member.id || member._id}
                to={`/team/${member.id || member._id}`}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:border-nord-300 dark:hover:border-nord-600 hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-nord-600 flex items-center justify-center text-white font-medium">
                    {member.avatar ? (
                      <img src={member.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      getInitials(member.firstName, member.lastName)
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {member.firstName} {member.lastName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {member.position || member.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Активных задач</span>
                    <span className="font-medium text-gray-900 dark:text-white">{member.activeTasks}</span>
                  </div>

                  {member.overdueTasks > 0 && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-red-500">Просроченных</span>
                      <span className="font-medium text-red-600 dark:text-red-400">{member.overdueTasks}</span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-gray-500">Загрузка</span>
                      <span className="text-gray-500">{Math.round(loadPercent)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${loadColor}`}
                        style={{ width: `${loadPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TeamPage
