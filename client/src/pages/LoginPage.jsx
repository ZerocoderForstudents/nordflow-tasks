import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff } from 'lucide-react'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Неверный email или пароль')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 nord-gradient relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 opacity-10">
          <img src="/pattern_bg.png" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-10 text-center px-12">
          <img src="/logo_full.png" alt="NordFlow" className="w-48 mx-auto mb-8 drop-shadow-lg" />
          <h2 className="text-3xl font-bold text-white mb-4">NordFlow Tasks</h2>
          <p className="text-nord-300 text-lg">Система управления задачами для команд</p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 bg-gray-50 dark:bg-navy-950">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 lg:hidden">
            <img src="/logo.png" alt="NordFlow" className="w-16 h-16 mx-auto rounded-2xl mb-4 shadow-lg" />
            <h1 className="text-3xl font-bold text-navy-900 dark:text-white">NordFlow Tasks</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Войдите в систему</p>
          </div>

          <div className="hidden lg:block mb-8">
            <h1 className="text-3xl font-bold text-navy-900 dark:text-white">Добро пожаловать</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Войдите в свой аккаунт</p>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-xl shadow-xl border border-gray-200 dark:border-navy-700 p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-4 py-2.5 bg-gray-100 dark:bg-navy-800 border border-gray-200 dark:border-navy-600 rounded-lg text-gray-900 dark:text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nord-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  Пароль
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Введите пароль"
                    className="w-full px-4 py-2.5 pr-10 bg-gray-100 dark:bg-navy-800 border border-gray-200 dark:border-navy-600 rounded-lg text-gray-900 dark:text-white text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-nord-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-nord-500 hover:bg-nord-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 shadow-sm"
              >
                {loading ? 'Вход...' : 'Войти'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-navy-700">
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                Демо: anna@nordflow.ru / password123
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
