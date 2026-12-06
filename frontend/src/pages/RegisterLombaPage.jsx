import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Send, CheckCircle2, XCircle, Calendar, Users } from 'lucide-react';

export default function RegisterLombaPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lomba, setLomba] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // State pop-up kustom (menggantikan native browser alert)
  const [modal, setModal] = useState({
    open: false,
    type: 'success', // 'success' | 'error'
    title: '',
    message: '',
    code: '',
  });

  const defaultEmail = user?.username?.includes('@') ? user.username : '';

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: defaultEmail,
    phone: '',
    gender: 'Laki-laki',
    id_number: '',
    birth_info: '',
    address: '',
    institution: '',
  });

  // Sinkronisasi otomatis jika data user baru selesai dimuat dari AuthContext
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || (user.username?.includes('@') ? user.username : ''),
      }));
    }
  }, [user]);

  useEffect(() => {
    const fetchLombaAndCheck = async () => {
      try {
        const [resLomba, resMyReg] = await Promise.all([
          api.get(`/lomba/${id}`),
          api.get('/pendaftaran/my').catch(() => ({ data: { data: [] } })),
        ]);
        setLomba(resLomba.data.data);

        const alreadyReg = (resMyReg.data?.data || []).find(
          (r) => Number(r.lomba_id) === Number(id)
        );
        if (alreadyReg) {
          setModal({
            open: true,
            type: 'success',
            title: 'Kamu Sudah Terdaftar',
            message: 'Akun kamu sudah terdaftar pada acara ini. Setiap akun hanya dapat mendaftar 1 kali per acara.',
            code: alreadyReg.confirmation_code,
          });
        }
      } catch (err) {
        setModal({
          open: true,
          type: 'error',
          title: 'Gagal Memuat Data',
          message: 'Informasi acara tidak ditemukan atau server sedang tidak aktif.',
          code: '',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchLombaAndCheck();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        lomba_id: parseInt(id, 10),
        ...formData,
      };
      const res = await api.post('/pendaftaran', payload);
      const confirmationCode = res.data?.data?.registration?.confirmation_code || '';

      setModal({
        open: true,
        type: 'success',
        title: 'Pendaftaran Berhasil!',
        message: 'Tiket kamu telah berhasil diterbitkan dan tersimpan di akunmu.',
        code: confirmationCode,
      });
    } catch (err) {
      setModal({
        open: true,
        type: 'error',
        title: 'Pendaftaran Gagal',
        message:
          err.response?.data?.message || 'Terjadi kesalahan saat memproses pendaftaran tiket.',
        code: '',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    if (modal.type === 'success') {
      setModal({ ...modal, open: false });
      navigate('/my-registrations');
    } else {
      setModal({ ...modal, open: false });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm">
        {/* Compact Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
          <div>
            <span className="inline-block text-xs font-semibold text-indigo-600 mb-0.5">
              Formulir Pemesanan Tiket
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
              {lomba?.title}
            </h1>
          </div>

          {lomba && (
            <div className="flex items-center gap-3 text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-100 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                {new Date(lomba.event_date).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                <Users className="w-3.5 h-3.5" />
                Sisa {lomba.available_quota}
              </span>
            </div>
          )}
        </div>

        {/* Compact 2-Column Form Grid (Fits 1 Screen Without Scroll) */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Row 1: Nama & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Peserta *
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Nama lengkap peserta"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email Aktif *
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Row 2: Nomor HP & Opsi Jenis Kelamin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor WhatsApp / HP *
              </label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="081234567890"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Kelamin *
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {['Laki-laki', 'Perempuan'].map((option) => {
                  const isSelected = formData.gender === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: option })}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 3: Nomor Identitas & Tempat Tanggal Lahir */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Identitas (NIK / NIM / NISN) *
              </label>
              <input
                type="text"
                name="id_number"
                required
                value={formData.id_number}
                onChange={handleChange}
                placeholder="Masukkan nomor identitas"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tempat, Tanggal Lahir *
              </label>
              <input
                type="text"
                name="birth_info"
                required
                value={formData.birth_info}
                onChange={handleChange}
                placeholder="Jakarta, 12 Januari 2004"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Row 4: Asal Institusi & Alamat Domisili Bersebelahan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asal Institusi / Kampus / Sekolah *
              </label>
              <input
                type="text"
                name="institution"
                required
                value={formData.institution}
                onChange={handleChange}
                placeholder="Contoh: Universitas Indonesia"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Lengkap Domisili *
              </label>
              <input
                type="text"
                name="address"
                required
                value={formData.address}
                onChange={handleChange}
                placeholder="Jl. Merdeka No. 10, Kota..."
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 mt-1 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Memproses...' : 'Kirim Pendaftaran'}
            </button>
          </div>
        </form>
      </div>

      {/* CUSTOM IN-PAGE POP-UP MODAL (BERHASIL / GAGAL) */}
      {modal.open && (
        <div
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div
              className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
                modal.type === 'success'
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {modal.type === 'success' ? (
                <CheckCircle2 className="w-8 h-8" />
              ) : (
                <XCircle className="w-8 h-8" />
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">{modal.title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{modal.message}</p>
            </div>

            {modal.type === 'success' && modal.code && (
              <div className="py-3 px-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Kode Konfirmasi Tiket
                </p>
                <p className="text-lg font-black font-mono text-indigo-600 tracking-wider mt-0.5">
                  {modal.code}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleCloseModal}
              className={`w-full py-2.5 px-4 text-sm font-semibold text-white rounded-xl shadow-sm transition-all cursor-pointer ${
                modal.type === 'success'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-slate-800 hover:bg-slate-900'
              }`}
            >
              {modal.type === 'success' ? 'Lihat Tiket Saya' : 'Mengerti'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
