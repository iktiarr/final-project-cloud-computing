import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { generateTicketPdf } from '../utils/ticketPdf';
import {
  Calendar,
  Users,
  ArrowRight,
  Search,
  Ticket,
  Zap,
  ShieldCheck,
  QrCode,
  Mail,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  X,
  FileCode2,
  Printer,
} from 'lucide-react';

const BACKEND_DOCS_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '') +
  '/api-docs';

export default function HomePage() {
  const { user } = useAuth();
  const [lombaList, setLombaList] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [selectedLomba, setSelectedLomba] = useState(null);

  useEffect(() => {
    const fetchLomba = async () => {
      try {
        const res = await api.get('/lomba');
        setLombaList(res.data.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'Gagal memuat daftar tiket. Pastikan server database sedang menyala.'
        );
      } finally {
        setLoading(false);
      }
    };
    fetchLomba();
  }, []);

  // Ambil data pendaftaran user jika sudah login untuk menandai card yang sudah terdaftar
  useEffect(() => {
    const fetchMyReg = async () => {
      if (!user) {
        setMyRegistrations([]);
        return;
      }
      try {
        const res = await api.get('/pendaftaran/my');
        setMyRegistrations(res.data.data || []);
      } catch (err) {
        setMyRegistrations([]);
      }
    };
    fetchMyReg();
  }, [user]);

  const getUserRegistration = (lombaId) =>
    myRegistrations.find((reg) => Number(reg.lomba_id) === Number(lombaId));

  // Tutup modal saat tekan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedLomba(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredLomba = lombaList.filter(
    (item) =>
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase())
  );

  const totalSlots = lombaList.reduce((acc, item) => acc + (item.available_quota || 0), 0);

  return (
    <div className="space-y-24 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white px-6 py-16 sm:px-12 sm:py-20 lg:px-16 mt-2 shadow-xl">
        {/* Background Glow Decorations */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-indigo-300 text-xs font-medium backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Platform Reservasi Tiket & Kompetisi Resmi
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.15]">
              Pesan Tiket Acara &{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 bg-clip-text text-transparent">
                Kompetisi Impianmu
              </span>{' '}
              Lebih Cepat.
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
              MyTicket memudahkan kamu menemukan berbagai event teknologi, workshop, dan kompetisi bergengsi dengan konfirmasi kode tiket instan secara real-time.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#daftar-tiket"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition-all"
              >
                Lihat Daftar Tiket
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#fitur-informasi"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm border border-white/10 backdrop-blur-sm transition-all"
              >
                Pelajari Cara Kerja
              </a>
            </div>

            {/* Quick Stats */}
            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="text-2xl font-bold text-white">{lombaList.length || '2+'}</p>
                <p className="text-xs text-slate-400 mt-0.5">Event Aktif</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{totalSlots || '50+'}</p>
                <p className="text-xs text-slate-400 mt-0.5">Kuota Tersedia</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-400">Instan</p>
                <p className="text-xs text-slate-400 mt-0.5">E-Ticket Unik</p>
              </div>
            </div>
          </div>

          {/* Right Visual Digital Ticket Mockup */}
          <div className="lg:col-span-5 hidden lg:block">
            <div className="relative mx-auto max-w-sm">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-white/15 rounded-3xl p-6 shadow-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-400/20">
                    E-TICKET PASS
                  </span>
                  <Ticket className="w-5 h-5 text-indigo-400" />
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-400 uppercase tracking-wider">Featured Event</p>
                  <h3 className="text-xl font-bold text-white leading-snug">
                    Cloud Architecture & Tech Summit 2026
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-dashed border-white/15 text-xs">
                  <div>
                    <p className="text-slate-400">Status Kuota</p>
                    <p className="font-semibold text-emerald-400 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Kode Tiket</p>
                    <p className="font-mono font-bold text-white mt-1">REG-8F92A1</p>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-slate-950/60 p-3.5 rounded-2xl border border-white/10">
                  <div>
                    <p className="text-[11px] text-slate-400">Tunjukkan saat registrasi</p>
                    <p className="text-xs font-semibold text-white mt-0.5">Validasi Otomatis</p>
                  </div>
                  <div className="p-2 bg-white rounded-xl text-slate-900">
                    <QrCode className="w-8 h-8" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DAFTAR TIKET SECTION */}
      <section id="daftar-tiket" className="scroll-mt-24 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Katalog Acara
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Daftar Tiket Tersedia
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Pilih acara atau kompetisi yang ingin kamu ikuti sebelum kuota penuh.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama tiket atau acara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-4 h-80 animate-pulse space-y-4"
              >
                <div className="bg-slate-200 h-44 rounded-xl w-full" />
                <div className="bg-slate-200 h-6 rounded w-3/4" />
                <div className="bg-slate-200 h-4 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center p-8 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm">
            <p className="font-semibold">{error}</p>
          </div>
        ) : filteredLomba.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <p className="text-sm text-slate-500">Tiket atau acara yang dicari tidak ditemukan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLomba.map((lomba) => {
              const isFull = lomba.available_quota <= 0;
              const userReg = getUserRegistration(lomba.id);
              const isRegistered = Boolean(userReg);

              return (
                <div
                  key={lomba.id}
                  className={`group rounded-2xl border overflow-hidden transition-all flex flex-col ${
                    isRegistered
                      ? 'bg-slate-100/90 border-slate-300 shadow-none'
                      : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div
                    onClick={() => setSelectedLomba(lomba)}
                    className="relative h-48 bg-slate-200 overflow-hidden cursor-pointer"
                  >
                    <img
                      src={
                        lomba.thumbnail_url ||
                        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80'
                      }
                      alt={lomba.title}
                      className={`w-full h-full object-cover transition-transform duration-300 ${
                        isRegistered
                          ? 'grayscale opacity-75'
                          : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute top-3 right-3">
                      {isRegistered ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full shadow-sm bg-slate-700 text-white">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Sudah Terdaftar
                        </span>
                      ) : (
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full shadow-sm ${
                            isFull ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {isFull ? 'Habis' : `Sisa ${lomba.available_quota} Tiket`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3
                        onClick={() => setSelectedLomba(lomba)}
                        className={`font-bold text-lg line-clamp-1 cursor-pointer transition-colors ${
                          isRegistered
                            ? 'text-slate-600 hover:text-slate-800'
                            : 'text-slate-900 hover:text-indigo-600'
                        }`}
                      >
                        {lomba.title}
                      </h3>
                      <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {lomba.description || 'Tidak ada deskripsi acara.'}
                      </p>
                    </div>

                    <div
                      className={`mt-6 pt-4 border-t space-y-3 ${
                        isRegistered ? 'border-slate-200' : 'border-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Calendar
                            className={`w-3.5 h-3.5 ${
                              isRegistered ? 'text-slate-400' : 'text-indigo-600'
                            }`}
                          />
                          <span>
                            {new Date(lomba.event_date).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>Kuota {lomba.total_quota}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedLomba(lomba)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                            isRegistered
                              ? 'bg-slate-200/90 text-slate-600 hover:bg-slate-300/70'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {isRegistered ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                              Terdaftar
                            </>
                          ) : (
                            'Detail'
                          )}
                        </button>

                        {isRegistered ? (
                          <button
                            type="button"
                            onClick={() => generateTicketPdf(userReg, user?.name)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition-all cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak
                          </button>
                        ) : (
                          <Link
                            to={isFull ? '#' : `/register-lomba/${lomba.id}`}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl transition-all ${
                              isFull
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                            }`}
                          >
                            {isFull ? 'Penuh' : 'Pesan Tiket'}
                            {!isFull && <ArrowRight className="w-3.5 h-3.5" />}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. FITUR DAN INFORMASI SECTION */}
      <section id="fitur-informasi" className="scroll-mt-24 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Keunggulan & Panduan
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Fitur & Informasi Layanan
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Dirancang dengan arsitektur cloud andal untuk memastikan pemesanan tiket berjalan aman tanpa kendala kuota ganda.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Kuota Real-Time</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ketersediaan kursi diperbarui secara langsung saat peserta menyelesaikan pendaftaran tanpa risiko bentrok kuota.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Kode Tiket Otomatis</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Setiap pendaftar langsung memperoleh kode konfirmasi unik sebagai bukti resmi saat registrasi ulang di lokasi acara.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Data Terlindungi</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Didukung penyimpanan cloud terpusat dengan sistem cadangan otomatis sehingga riwayat tiket kamu tetap aman.
            </p>
          </div>
        </div>

        {/* How to Register Info Box */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8">
          <h3 className="font-bold text-lg text-slate-900 mb-6">
            Alur Pemesanan Tiket (3 Langkah Mudah)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-900">Masuk ke Akun</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Login menggunakan akun MyTicket kamu atau daftar akun baru hanya dalam hitungan detik.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-900">Pilih Acara & Isi Data</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Pilih acara pada bagian Daftar Tiket, klik Pesan Tiket, lalu lengkapi identitas peserta dengan benar.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-900">Simpan Bukti Tiket</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Kode tiket unik langsung terbit dan dapat dilihat kapan pun pada menu Tiket Saya.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. KONTAK SECTION */}
      <section id="kontak" className="scroll-mt-24">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Pusat Bantuan
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Hubungi Kami
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Punya pertanyaan seputar pendaftaran tiket, kendala teknis, atau kerja sama penyelenggaraan event? Tim kami siap membantu kamu.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Email Resmi</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">support@myticket.id</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">WhatsApp Layanan</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">+62 812-3456-7890</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Jam Operasional</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">Senin – Jumat, 08:00 – 17:00</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Lokasi Sekretariat</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">Gedung Pusat Teknologi Lt. 3</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PORTAL PENGELOLA / ADMIN & SWAGGER BACKEND SECTION */}
      <section className="pt-2">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:px-10 sm:py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Akses Penyelenggara & Dokumentasi API
            </p>
            <h3 className="text-lg sm:text-xl font-bold">
              Kelola Acara & Eksplorasi Backend API
            </h3>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Masuk ke panel khusus administrator atau buka dokumentasi interaktif Swagger UI untuk menguji seluruh endpoint backend secara langsung.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2.5 w-full sm:w-auto shrink-0">
            <Link
              to="/admin-login"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 rounded-xl shadow-sm transition-all"
            >
              Masuk sebagai Admin
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href={BACKEND_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/15 border border-white/15 rounded-xl transition-all"
            >
              <FileCode2 className="w-4 h-4 text-indigo-400" />
              Lihat Backend (Swagger UI)
            </a>
          </div>
        </div>
      </section>

      {/* POP-UP MODAL DETAIL TIKET / ACARA */}
      {selectedLomba && (() => {
        const isFull = selectedLomba.available_quota <= 0;
        const selectedReg = getUserRegistration(selectedLomba.id);
        const isRegistered = Boolean(selectedReg);
        const percentageQuota = Math.round(
          ((selectedLomba.total_quota - selectedLomba.available_quota) /
            selectedLomba.total_quota) *
            100
        );

        return (
          <div
            onClick={() => setSelectedLomba(null)}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col"
            >
              {/* Modal Image Header */}
              <div className="relative h-56 sm:h-64 bg-slate-900 shrink-0">
                <img
                  src={
                    selectedLomba.thumbnail_url ||
                    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1000&auto=format&fit=crop&q=80'
                  }
                  alt={selectedLomba.title}
                  className="w-full h-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                <button
                  type="button"
                  onClick={() => setSelectedLomba(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  title="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      isFull ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isFull
                      ? 'Kuota Habis'
                      : `Tersedia ${selectedLomba.available_quota} Slot`}
                  </span>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 overflow-y-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {selectedLomba.title}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Tanggal Pelaksanaan</p>
                      <p className="text-xs font-semibold text-slate-800">
                        {new Date(selectedLomba.event_date).toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Kapasitas Peserta</p>
                      <p className="text-xs font-semibold text-slate-800">
                        {selectedLomba.available_quota} / {selectedLomba.total_quota} Kuota Tersisa
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quota Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Keterisian Tiket</span>
                    <span className="font-semibold text-slate-700">{percentageQuota}% Terisi</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentageQuota}%` }}
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">Deskripsi & Ketentuan</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {selectedLomba.description || 'Tidak ada deskripsi detail untuk acara ini.'}
                  </p>
                </div>
              </div>

              {/* Modal Footer CTA */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedLomba(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                {isRegistered ? (
                  <button
                    type="button"
                    onClick={() => generateTicketPdf(selectedReg, user?.name)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-900 text-white shadow-sm transition-all cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Tiket PDF ({selectedReg.confirmation_code})
                  </button>
                ) : (
                  <Link
                    to={isFull ? '#' : `/register-lomba/${selectedLomba.id}`}
                    className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                      isFull
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                    }`}
                  >
                    {isFull ? 'Kuota Penuh' : 'Pesan Tiket Sekarang'}
                    {!isFull && <ArrowRight className="w-3.5 h-3.5" />}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
