import axios from 'axios'

const api = axios.create({
  baseURL: ''
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
    config.data = camelToSnake(config.data)
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    if (response.data) {
      response.data = transformResponse(response.data)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

function camelToSnake(obj) {
  if (Array.isArray(obj)) return obj.map(camelToSnake)
  if (obj === null || typeof obj !== 'object' || obj instanceof Date) return obj
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    let snakeKey = key
    if (key === 'firstName') snakeKey = 'first_name'
    else if (key === 'lastName') snakeKey = 'last_name'
    else if (key === 'currentPassword') snakeKey = 'currentPassword'
    else if (key === 'newPassword') snakeKey = 'newPassword'
    else if (key === 'projectId') snakeKey = 'project_id'
    else if (key === 'assigneeId') snakeKey = 'assignee_id'
    else if (key === 'reporterId') snakeKey = 'reporter_id'
    else if (key === 'managerId') snakeKey = 'manager_id'
    else if (key === 'userId') snakeKey = 'user_id'
    else if (key === 'canCreateTasks') snakeKey = 'can_create_tasks'
    else if (key === 'startDate') snakeKey = 'start_date'
    else if (key === 'endDate') snakeKey = 'end_date'
    else if (key === 'taskId') snakeKey = 'task_id'
    else if (key === 'isRead') snakeKey = 'is_read'
    else if (key === 'isOpen') snakeKey = 'is_open'
    result[snakeKey] = camelToSnake(value)
  }
  return result
}

function transformResponse(data) {
  if (Array.isArray(data)) {
    return data.map(item => transformObject(item))
  }
  return transformObject(data)
}

function transformObject(obj) {
  if (!obj || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map(item => transformObject(item))

  const result = {}

  for (const [key, value] of Object.entries(obj)) {
    if (key === 'id') {
      result._id = value
      result.id = value
    } else if (key === 'first_name') {
      result.firstName = value
    } else if (key === 'last_name') {
      result.lastName = value
    } else if (key === 'project_id') {
      result.projectId = value
      result.project = value
    } else if (key === 'project_name') {
      result.projectName = value
    } else if (key === 'assignee_id') {
      result.assigneeId = value
    } else if (key === 'assignee_name') {
      const parts = (value || '').split(' ')
      result.assignee = {
        _id: obj.assignee_id,
        id: obj.assignee_id,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || '',
        avatar: obj.assignee_avatar || null
      }
    } else if (key === 'assignee_avatar') {
      if (result.assignee) {
        result.assignee.avatar = value
      }
    } else if (key === 'reporter_id') {
      result.reporterId = value
    } else if (key === 'reporter_name') {
      const parts = (value || '').split(' ')
      result.reporter = {
        _id: obj.reporter_id,
        id: obj.reporter_id,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || ''
      }
    } else if (key === 'comment_count') {
      result.commentCount = value
    } else if (key === 'attachment_count') {
      result.attachmentCount = value
    } else if (key === 'created_at') {
      result.createdAt = value
    } else if (key === 'updated_at') {
      result.updatedAt = value
    } else if (key === 'task_key') {
      result.taskId = value
    } else if (key === 'is_read') {
      result.isRead = value
    } else if (key === 'user_id') {
      result.userId = value
    } else if (key === 'can_create_tasks') {
      result.canCreateTasks = value
    } else if (key === 'start_date') {
      result.startDate = value
    } else if (key === 'end_date') {
      result.endDate = value
    } else if (key === 'manager_id') {
      result.managerId = value
    } else if (key === 'manager_name') {
      const parts = (value || '').split(' ')
      result.manager = {
        _id: obj.manager_id,
        id: obj.manager_id,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || ''
      }
    } else if (key === 'open_tasks_count') {
      result.openTasks = value
    } else if (key === 'member_count') {
      result.membersCount = value
    } else if (key === 'task_count') {
      result.taskCount = value
    } else if (key === 'user_name') {
      const parts = (value || '').split(' ')
      result.userName = value
      result.user = {
        _id: obj.user_id,
        id: obj.user_id,
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || ''
      }
    } else if (key === 'user_avatar') {
      result.userAvatar = value
      if (result.user) {
        result.user.avatar = value
      }
    } else if (key === 'user_position') {
      result.userPosition = value
      if (result.user) {
        result.user.position = value
      }
    } else if (key === 'unread_count') {
      result.unreadCount = value
    } else if (key === 'total_tasks') {
      result.totalTasks = value
    } else if (key === 'completed_tasks') {
      result.completedTasks = value
    } else if (key === 'in_progress_tasks') {
      result.inProgressTasks = value
    } else if (key === 'active_tasks') {
      result.activeTasks = value
    } else if (key === 'overdue_tasks') {
      result.overdueTasks = value
    } else if (key === 'backlog') {
      result.backlog = value
    } else {
      result[key] = transformObject(value)
    }
  }

  return result
}

export const auth = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  getMe: () => api.get('/api/auth/me')
}

export const users = {
  getUsers: (params) => api.get('/api/users', { params }),
  getUser: (id) => api.get(`/api/users/${id}`),
  createUser: (data) => api.post('/api/users', data),
  updateUser: (id, data) => api.put(`/api/users/${id}`, data),
  deleteUser: (id) => api.delete(`/api/users/${id}`),
  changePassword: (id, data) => api.put(`/api/users/${id}/password`, data),
  getUserTasks: (id, params) => api.get(`/api/users/${id}/tasks`, { params })
}

export const projects = {
  getProjects: (params) => api.get('/api/projects', { params }),
  getProject: (id) => api.get(`/api/projects/${id}`),
  createProject: (data) => api.post('/api/projects', data),
  updateProject: (id, data) => api.put(`/api/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/api/projects/${id}`),
  addMember: (id, data) => api.post(`/api/projects/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/api/projects/${id}/members/${userId}`),
  updateMemberPermissions: (id, userId, data) => api.put(`/api/projects/${id}/members/${userId}`, data)
}

export const tasks = {
  getTasks: (params) => api.get('/api/tasks', { params }),
  getTask: (id) => api.get(`/api/tasks/${id}`),
  createTask: (data) => api.post('/api/tasks', data),
  updateTask: (id, data) => api.put(`/api/tasks/${id}`, data),
  deleteTask: (id) => api.delete(`/api/tasks/${id}`)
}

export const comments = {
  getComments: (taskId) => api.get(`/api/tasks/${taskId}/comments`),
  addComment: (taskId, content) => api.post(`/api/tasks/${taskId}/comments`, { content }),
  updateComment: (id, content) => api.put(`/api/comments/${id}`, { content }),
  deleteComment: (id) => api.delete(`/api/comments/${id}`)
}

export const notifications = {
  getNotifications: (params) => api.get('/api/notifications', { params }),
  markAsRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllAsRead: () => api.put('/api/notifications/read-all'),
  getUnreadCount: () => api.get('/api/notifications/unread-count')
}

export const search = {
  search: (query) => api.get('/api/search', { params: { q: query } })
}

export const upload = {
  uploadFile: (formData) => api.post('/api/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

export default api
