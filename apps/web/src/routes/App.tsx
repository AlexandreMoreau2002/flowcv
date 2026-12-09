import { CvPage } from '../features/cv/CvPage'
import { AuthPage } from '../features/auth/AuthPage'
import { Navigate, Route, Routes } from 'react-router'
import { LibraryPage } from '../features/library/LibraryPage'
import { RequireSession } from '../features/auth/RequireSession'

export function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<AuthPage mode="login" />} />
      <Route path="/inscription" element={<AuthPage mode="signup" />} />
      <Route path="/bibliotheque" element={<RequireSession><LibraryPage /></RequireSession>} />
      <Route path="/cv/:id" element={<RequireSession><CvPage /></RequireSession>} />
      <Route path="*" element={<Navigate replace to="/bibliotheque" />} />
    </Routes>
  )
}
