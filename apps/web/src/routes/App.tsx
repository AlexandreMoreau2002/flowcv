import { Navigate, Route, Routes } from 'react-router'
import { AuthPage } from '../features/auth/AuthPage'
import { LibraryPage } from '../features/library/LibraryPage'

export function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<AuthPage mode="login" />} />
      <Route path="/inscription" element={<AuthPage mode="signup" />} />
      <Route path="/bibliotheque" element={<LibraryPage />} />
      <Route path="/" element={<Navigate to="/bibliotheque" replace />} />
      <Route path="*" element={<Navigate to="/bibliotheque" replace />} />
    </Routes>
  )
}
