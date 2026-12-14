import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StudentLayout } from './components/StudentLayout';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { ToastProvider } from './context/ToastContext';
import { AddItemPage } from './pages/AddItemPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ClaimsQueuePage } from './pages/ClaimsQueuePage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentClaimsPage } from './pages/StudentClaimsPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentItemDetailPage } from './pages/StudentItemDetailPage';
import { StudentItemsPage } from './pages/StudentItemsPage';
import { StudentNotificationsPage } from './pages/StudentNotificationsPage';
import { UsersPage } from './pages/UsersPage';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SettingsProvider>
          <AuthProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Student Portal Routes */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute requireStudent>
                    <StudentLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/student/dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboardPage />} />
                <Route path="items" element={<StudentItemsPage />} />
                <Route path="items/:itemId" element={<StudentItemDetailPage />} />
                <Route path="claims" element={<StudentClaimsPage />} />
                <Route path="notifications" element={<StudentNotificationsPage />} />
              </Route>

              {/* Staff Portal Routes */}
              <Route
                path="/staff"
                element={
                  <ProtectedRoute requireStaff>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="items/new" element={<AddItemPage />} />
                <Route path="items/:itemId" element={<ItemDetailPage />} />
                <Route path="claims" element={<ClaimsQueuePage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="users" element={<UsersPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </SettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
