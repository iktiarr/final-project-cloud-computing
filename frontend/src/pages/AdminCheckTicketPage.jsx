import { useState } from 'react';
import api from '../services/api';
import { generateTicketPdf } from '../utils/ticketPdf';
import {
  SearchCheck,
  CheckCircle2,
  XCircle,
  Printer,
  Calendar,
  Building,
  Mail,
  Phone,
  User,
  CreditCard,
  MapPin,
} from 'lucide-react';

export default function AdminCheckTicketPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal hasil verifikasi: 'success' (valid) | 'error' (tidak terdaftar)
  const [resultModal, setResultModal] = useState({
    open: false,
    type: 'success',
    data: null,
    errorMessage: '',
  });

  const handleCheck = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;

    setLoading(true);
    try {
      const res = await api.get(`/pendaftaran/verify/${encodeURIComponent(trimmed)}`);
      setResultModal({
        open: true,
        type: 'success',
        data: res.data.data,
        errorMessage: '',
      });
    } catch (err) {
      setResultModal({
        open: true,
        type: 'error',
        data: null,
        errorMessage:
          err.response?.data?.message ||
          `Kode tiket "${trimmed}" tidak terdaftar di database.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmValid = () => {
    setResultModal({ open: false, type: 'success', data: null, errorMessage: '' });
    setCode('');
  };

  return (
    <div className="w-full max-w-md">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <SearchCheck className="w-6 h-6" />
          </div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Meja Registrasi Ulang Acara
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Cek Registrasi Tiket</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Masukkan kode konfirmasi tiket peserta untuk memvalidasi keaslian pendaftaran saat acara berlangsung.
          </p>
        </div>

        <form onSubmit={handleCheck} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kode Konfirmasi Tiket
            </label>
            <input
              type="text"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Contoh: REG-42E0D6"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-center font-mono text-base font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            {loading ? 'Memeriksa Database...' : 'Cek Kode Tiket'}
          </button>
        </form>
      </div>

      {/* POP-UP HASIL PENGECEKAN (SUKSES DETAIL PENGGUNA / ERROR TIDAK TERDAFTAR) */}
      {resultModal.open && (
        <div
          onClick={() => setResultModal({ ...resultModal, open: false })}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          {resultModal.type === 'success' && resultModal.data ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200"
            >
              {/* Header Hijau Valid */}
              <div className="bg-emerald-600 text-white px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-emerald-100">
                      Tiket Terdaftar & Sah
                    </p>
                    <h3 className="text-lg font-black font-mono tracking-wider">
                      {resultModal.data.confirmation_code}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => generateTicketPdf(resultModal.data)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors cursor-pointer"
                  title="Cetak PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF
                </button>
              </div>

              {/* Detail Lengkap Peserta */}
              <div className="p-6 space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <p className="text-[11px] font-semibold text-indigo-600">Nama Acara / Lomba</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    {resultModal.data.lomba_title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    Jadwal:{' '}
                    {new Date(resultModal.data.lomba_event_date).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <User className="w-3 h-3" /> Nama Peserta
                    </p>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">
                      {resultModal.data.user_name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {resultModal.data.gender} • {resultModal.data.birth_info}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> Nomor Identitas
                    </p>
                    <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                      {resultModal.data.id_number}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Building className="w-3 h-3" /> {resultModal.data.institution}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Kontak Peserta
                    </p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {resultModal.data.email}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {resultModal.data.phone}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Alamat Domisili
                    </p>
                    <p className="font-medium text-slate-800 mt-0.5 line-clamp-2">
                      {resultModal.data.address}
                    </p>
                  </div>
                </div>

                {/* Tombol Log In Valid / Konfirmasi Kehadiran */}
                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setResultModal({ ...resultModal, open: false })}
                    className="px-4 py-3 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmValid}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-all cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Log In Valid (Terima Peserta)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Modal Error Jika Kode Tidak Terdaftar */
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl border border-slate-200 text-center space-y-4"
            >
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
                <XCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900">Tiket Tidak Terdaftar!</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {resultModal.errorMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResultModal({ ...resultModal, open: false })}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Coba Periksa Kembali
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
