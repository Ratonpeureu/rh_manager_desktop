import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { Login } from './pages/Login'
import { Layout } from './components/Layout'
import { Paiements } from './pages/Paiements'
import { Abonnements } from './pages/Abonnements'
import { Blog } from './pages/Blog'      // ← avec les autres imports de pages
import { Emploi } from './pages/Emploi'  // ← ajout
import { Mailings } from './pages/Mailings'
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
function AppRoutes() {
  const { token } = useAuth()
  return (
    <Routes>
      <Route
        path="/login"
        element={token ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Paiements />} />
        <Route path="abonnements" element={<Abonnements />} />
        <Route path="blog" element={<Blog />} />
        <Route path="emploi" element={<Emploi />} />
        <Route path="mailings" element={<Mailings />} />  
      </Route>
    </Routes>
  )
}
export function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/admin">
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
