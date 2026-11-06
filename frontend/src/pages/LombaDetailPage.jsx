import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { Calendar, Users, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function LombaDetailPage() {
  const { id } = useParams();
  const [lomba, setLomba] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await api.get(`/lomba/${id}`);
        setLomba(res.data.data);
      } catch (err) {
        setError('Gagal menemukan data lomba.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !lomba) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl mb-4">
          <p>{error || 'Lomba tidak ditemukan.'}</p>
        </div>
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-indigo-600 font-semibold hover:underline">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const isFull = lomba.available_quota <= 0;
  const percentageQuota = Math.round(((lomba.total_quota - lomba.available_quota) / lomba.total_quota) * 100);

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog Lomba
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="h-72 sm:h-96 w-full bg-slate-900 relative">
          <img
            src={lomba.thumbnail_url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&auto=format&fit=crop&q=80'}
            alt={lomba.title}
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-6 sm:p-8">
            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                isFull ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
              }`}
            >
              {isFull ? 'Pendaftaran Ditutup (Kuota Habis)' : `Tersedia ${lomba.available_quota} Slot`}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{lomba.title}</h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Tanggal Pelaksanaan</p>
                <p className="text-sm font-semibold text-slate-800">
                  {new Date(lomba.event_date).toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Kapasitas Peserta</p>
                <p className="text-sm font-semibold text-slate-800">
                  {lomba.available_quota} / {lomba.total_quota} Kuota Tersisa
                </p>
              </div>
            </div>
          </div>

          {/* Quota Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Status Keterisian Kuota</span>
              <span>{percentageQuota}% Terisi</span>
            </div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${percentageQuota}%` }}
              ></div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Deskripsi & Ketentuan</h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {lomba.description || 'Tidak ada deskripsi detail.'}
            </p>
          </div>

          {/* Registration CTA */}
          <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Verifikasi otomatis dengan kode konfirmasi unik</span>
            </div>
            <Link
              to={isFull ? '#' : `/register-lomba/${lomba.id}`}
              className={`w-full sm:w-auto px-8 py-3 text-sm font-semibold rounded-xl text-center transition-all ${
                isFull
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-100'
              }`}
            >
              {isFull ? 'Kuota Penuh' : 'Daftar Sekarang'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

