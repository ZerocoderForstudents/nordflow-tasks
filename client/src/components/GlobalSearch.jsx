import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { search as searchApi } from '../api'
import { Search, FolderKanban, CheckSquare, Users, X } from 'lucide-react'
import { getStatusLabel, getPriorityLabel } from '../utils/helpers'

function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (query.length < 2) {
      setResults(null)
      return
    }
    const timeout = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await searchApi.search(query)
        setResults(res.data)
      } catch {
        setResults(null)
      }
      setLoading(false)
    }, 300)
    return () => clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSelect = (path) => {
    navigate(path)
    setQuery('')
    setResults(null)
    setOpen(false)
  }

  const hasResults =
    results &&
    ((results.projects?.length > 0) ||
      (results.tasks?.length > 0) ||
      (results.users?.length > 0))

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Поиск задач, проектов, людей..."
          className="w-full pl-10 pr-10 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nord-500"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setResults(null)
              inputRef.current?.focus()
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      {open && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 max-h-96 overflow-y-auto z-50">
          {loading && (
            <div className="p-4 text-center text-sm text-gray-500">
              Поиск...
            </div>
          )}

          {!loading && !hasResults && (
            <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
              Ничего не найдено
            </div>
          )}

          {!loading && hasResults && (
            <>
              {results.projects?.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase">
                    Проекты
                  </div>
                  {results.projects.map((project) => (
                    <button
                      key={project._id}
                      onClick={() => handleSelect(`/projects/${project._id}`)}
                      className="flex items-center gap-3 w-full px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
                    >
                      <FolderKanban className="w-4 h-4 text-nord-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {project.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {project.status}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.tasks?.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase">
                    Задачи
                  </div>
                  {results.tasks.map((task) => (
                    <button
                      key={task._id}
                      onClick={() => handleSelect(`/projects/${task.projectId || task.project}`)}
                      className="flex items-center gap-3 w-full px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
                    >
                      <CheckSquare className="w-4 h-4 text-nord-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {task.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {task.taskId} · {getStatusLabel(task.status)} · {getPriorityLabel(task.priority)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.users?.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase">
                    Люди
                  </div>
                  {results.users.map((u) => (
                    <button
                      key={u._id}
                      onClick={() => handleSelect(`/team/${u._id}`)}
                      className="flex items-center gap-3 w-full px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
                    >
                      <Users className="w-4 h-4 text-nord-600 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {u.firstName} {u.lastName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {u.position || u.email}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default GlobalSearch
