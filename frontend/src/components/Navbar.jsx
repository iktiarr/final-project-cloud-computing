import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Menu, X, Plus, SearchCheck } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHomePage = location.pathname === '/';
  const isOnAdminDashboard = location.pathname === '/admin';
  const isOnCheckTicket = location.pathname === '/admin/check-ticket';
  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/admin-login';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleOpenAddLomba = () => {
    if (!isOnAdminDashboard) {
      navigate('/admin?action=add');
    } else {
      window.dispatchEvent(new CustomEvent('open-add-lomba-modal'));
    }
  };

  return (
    <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand Text Only */}
          <Link
            to="/"
            className="font-bold text-xl tracking-tight text-slate-900 hover:text-indigo-600 transition-colors"
          >
            MyTicket
          </Link>

          {/* Right Side Actions */}
          <div className="hidden md:flex items-center gap-4">
            {/* Tombol Beranda tampil di semua halaman selain Home */}
            {!isHomePage && (
              <Link
                to="/"
                className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
              >
                Beranda
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                {isAdmin ? (
                  <>
                    {!isOnAdminDashboard && (
                      <Link
                        to="/admin"
                        className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                      >
                        Admin Panel
                      </Link>
                    )}

                    <Link
                      to="/admin/check-ticket"
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all ${
                        isOnCheckTicket
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <SearchCheck className="w-4 h-4" />
                      Cek Registrasi
                    </Link>

                    <button
                      type="button"
                      onClick={handleOpenAddLomba}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Lomba
                    </button>
                  </>
                ) : (
                  location.pathname !== '/my-registrations' && (
                    <Link
                      to="/my-registrations"
                      className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
                    >
                      Tiket Saya
                    </Link>
                  )
                )}

                <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
                  <span className="text-sm font-semibold text-slate-800">{user.name}</span>
                  <button
                    onClick={handleLogout}
                    className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Keluar"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              !isAuthPage && (
                <Link
                  to="/login"
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all"
                >
                  Masuk
                </Link>
              )
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 pt-2 pb-4 space-y-2">
          {!isHomePage && (
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700"
            >
              Beranda
            </Link>
          )}

          {user ? (
            <>
              {isAdmin ? (
                <>
                  {!isOnAdminDashboard && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-2 text-sm font-medium text-slate-700"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <Link
                    to="/admin/check-ticket"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl"
                  >
                    <SearchCheck className="w-4 h-4" />
                    Cek Registrasi
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleOpenAddLomba();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-xl"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Lomba
                  </button>
                </>
              ) : (
                location.pathname !== '/my-registrations' && (
                  <Link
                    to="/my-registrations"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-sm font-medium text-slate-700"
                  >
                    Tiket Saya
                  </Link>
                )
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between py-2">
                <span className="font-semibold text-sm text-slate-800">{user.name}</span>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="px-3 py-1.5 text-xs text-rose-600 bg-rose-50 rounded-lg font-medium"
                >
                  Keluar
                </button>
              </div>
            </>
          ) : (
            !isAuthPage && (
              <div className="pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-center py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl"
                >
                  Masuk
                </Link>
              </div>
            )
          )}
        </div>
      )}
    </nav>
  );
}
