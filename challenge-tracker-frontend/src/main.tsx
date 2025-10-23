import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import './index.css';

// Import centralized query client
import { queryClient } from './lib/queryClient';

// Import components
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { PublicRoute } from './components/PublicRoute.tsx';
import RootRedirect from './components/RootRedirect.tsx';

// Import pages
import LoginPage from './pages/LoginPage.tsx';
import RegisterPage from './pages/RegisterPage.tsx';
import DashboardPage from './pages/DashboardPage.tsx';
import ChallengeDetailPage from './pages/ChallengeDetailPage.tsx';
import CreateChallengePage from './pages/CreateChallengePage.tsx';
import EditChallengePage from './pages/EditChallengePage.tsx';
import PublicChallengesPage from './pages/PublicChallengesPage.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            } />
            <Route path="/register" element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            } />
            
            {/* Protected routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } />
            <Route path="/challenges/create" element={
              <ProtectedRoute>
                <CreateChallengePage />
              </ProtectedRoute>
            } />
            <Route path="/challenges/:id/edit" element={
              <ProtectedRoute>
                <EditChallengePage />
              </ProtectedRoute>
            } />
            <Route path="/challenges/:id" element={
              <ProtectedRoute>
                <ChallengeDetailPage />
              </ProtectedRoute>
            } />
            <Route path="/challenges" element={
              <ProtectedRoute>
                <PublicChallengesPage />
              </ProtectedRoute>
            } />
            
            {/* Default redirects */}
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>
);
