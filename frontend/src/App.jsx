import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import LombaDetailPage from './pages/LombaDetailPage';
import RegisterLombaPage from './pages/RegisterLombaPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminCheckTicketPage from './pages/AdminCheckTicketPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import RegisterPage from './pages/RegisterPage';

function AppLayout() {
  const location = useLocation();
  const isSingleScreenPage =
    location.pathname === '/login' ||
    location.pathname === '/admin-login' ||
    location.pathname === '/admin/check-ticket' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/register-lomba/');

  return (
    <div
      className={`flex flex-col bg-slate-50 font-sans text-slate-800 ${
        isSingleScreenPage ? 'min-h-screen md:h-screen md:overflow-hidden' : 'min-h-screen'
      }`}
    >
      <Navbar />
      <main
        className={
          isSingleScreenPage
            ? 'flex-1 flex items-center justify-center px-4 py-4 md:py-0 md:overflow-hidden'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6'
        }
      >
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/lomba/:id" element={<LombaDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin-login" element={<AdminLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* User Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/register-lomba/:id" element={<RegisterLombaPage />} />
            <Route path="/my-registrations" element={<MyRegistrationsPage />} />
          </Route>

          {/* Admin Protected Routes */}
          <Route element={<ProtectedRoute adminOnly={true} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/check-ticket" element={<AdminCheckTicketPage />} />
          </Route>

          {/* Fallback 404 */}
          <Route
            path="*"
            element={
              <div className="py-20 text-center">
                <h2 className="text-3xl font-bold text-slate-800">404</h2>
                <p className="text-sm text-slate-500 mt-2">Halaman tidak ditemukan.</p>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
