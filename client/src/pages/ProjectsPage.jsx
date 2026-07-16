import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { projects as projectsApi } from '../api'
import CreateProjectModal from '../components/CreateProjectModal'
import {
  getProjectStatusLabel,
  getProjectStatusClass,
  formatDate,
  getInitials
} from '../utils/helpers'
import { Plus, FolderKanban, Users, Calendar } from 'lucide-react'

function ProjectsPage() {
  const { isAdmin } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const res = await projectsApi.getProjects()
      setProjects(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchProjects()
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Проекты</h1>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-nord-600 text-white rounded-lg hover:bg-nord-700 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Создать проект
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <FolderKanban className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">Проектов пока нет</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project.id || project._id}
              to={`/projects/${project.id || project._id}`}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:border-nord-300 dark:hover:border-nord-600 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  {project.name}
                </h3>
                <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${getProjectStatusClass(project.status)}`}>
                  {getProjectStatusLabel(project.status)}
                </span>
              </div>

              <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">
                {project.description || 'Без описания'}
              </p>

              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                {project.manager && (
                  <div className="flex items-center gap-1.5">
                    <div className="w-5 h-5 rounded-full bg-nord-600 flex items-center justify-center text-white text-[8px] font-medium">
                      {project.manager.avatar ? (
                        <img src={project.manager.avatar} alt="" className="w-5 h-5 rounded-full object-cover" />
                      ) : (
                        getInitials(project.manager.firstName, project.manager.lastName)
                      )}
                    </div>
                    <span>{project.manager.firstName} {project.manager.lastName}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <FolderKanban className="w-3.5 h-3.5" />
                  {project.openTasks || 0} задач
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Users className="w-3.5 h-3.5" />
                  {project.membersCount || 0} участников
                </div>
                {project.endDate && (
                  <div className="flex items-center gap-1 text-xs text-gray-500 ml-auto">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(project.endDate)}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={fetchProjects}
      />
    </div>
  )
}

export default ProjectsPage
