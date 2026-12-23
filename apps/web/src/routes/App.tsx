import { CvPage } from '../features/cv/CvPage'
import { AuthPage } from '../features/auth/AuthPage'
import { DataPage } from '../features/data/DataPage'
import { Navigate, Route, Routes } from 'react-router'
import { HistoryPage } from '../features/history/HistoryPage'
import { LibraryPage } from '../features/library/LibraryPage'
import { AccountPage } from '../features/account/AccountPage'
import { DataInfosPage } from '../features/data/DataInfosPage'
import { RequireSession } from '../features/auth/RequireSession'
import { RevisionPage } from '../features/revision/RevisionPage'
import { TemplatePage } from '../features/templates/TemplatePage'
import { DataHistoryPage } from '../features/data/DataHistoryPage'
import { TemplatesPage } from '../features/templates/TemplatesPage'
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage'
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage'

export function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<AuthPage mode="login" />} />
      <Route path="/inscription" element={<AuthPage mode="signup" />} />
      <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
      <Route path="/reinitialiser" element={<ResetPasswordPage />} />
      <Route path="/bibliotheque" element={<RequireSession><LibraryPage /></RequireSession>} />
      <Route path="/compte" element={<RequireSession><AccountPage /></RequireSession>} />
      <Route path="/data" element={<RequireSession><DataPage /></RequireSession>} />
      <Route path="/data/informations" element={<RequireSession><DataInfosPage /></RequireSession>} />
      <Route path="/data/historique" element={<RequireSession><DataHistoryPage /></RequireSession>} />
      <Route path="/data/:section" element={<RequireSession><DataPage /></RequireSession>} />
      <Route path="/templates" element={<RequireSession><TemplatesPage /></RequireSession>} />
      <Route path="/templates/:id" element={<RequireSession><TemplatePage /></RequireSession>} />
      <Route path="/cv/:id" element={<RequireSession><CvPage /></RequireSession>} />
      <Route path="/cv/:id/historique" element={<RequireSession><HistoryPage /></RequireSession>} />
      <Route path="/cv/:id/revisions/:revisionId" element={<RequireSession><RevisionPage /></RequireSession>} />
      <Route path="*" element={<Navigate replace to="/bibliotheque" />} />
    </Routes>
  )
}
