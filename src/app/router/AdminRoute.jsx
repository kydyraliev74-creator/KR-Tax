import { lazy, Suspense } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from '../../firebase.jsx'
import LoadingScreen from '../../shared/ui/LoadingScreen.jsx'
import AdminLoadError from './AdminLoadError.jsx'

const AdminPanel = lazy(() => import('../../admin/AdminPanel.jsx'))
const AdminGate = lazy(() => import('../../admin/AdminGate.jsx'))

// Страница /admin: сначала экран пароля (AdminGate), после ввода — админ-панель.
// unlocked — пароль введён; loadingProfile — пароль введён, но профиль админа ещё грузится.
function AdminRoute({ theme, unlocked, loadingProfile, profileError, gateProps, panelProps }) {
  const loader = <LoadingScreen highlighted>Загружаем админ-панель…</LoadingScreen>
  let content
  if (unlocked) {
    // Панель сама рисует каркас на всю ширину: меню слева, содержимое справа.
    content = <AdminPanel {...panelProps} />
  } else if (loadingProfile && profileError) {
    content = <AdminLoadError message={profileError} onSwitchAccount={() => signOut(auth)} />
  } else if (loadingProfile) {
    content = loader
  } else {
    content = <AdminGate {...gateProps} />
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <Suspense fallback={loader}>{content}</Suspense>
    </div>
  )
}

export default AdminRoute
