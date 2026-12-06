import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { generateTicketPdf } from '../utils/ticketPdf';
import { Ticket, Calendar, Building, CheckCircle2, Printer } from 'lucide-react';

export default function MyRegistrationsPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRegistrations = async () => {
      try {
        const res = await api.get('/pendaftaran/my');
        setRegistrations(res.data.data || []);
      } catch (err) {
        setError('Gagal memuat riwayat pendaftaran Anda.');
      } finally {
        setLoading(false);
      }
    };
    fetchRegistrations();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pendaftaran & Tiket Saya</h1>
        <p className="text-xs text-slate-500 mt-1">
          Simpan kode konfirmasi atau unduh E-Ticket PDF untuk ditunjukkan saat registrasi ulang acara.
        </p>
      </div>

      {error ? (
        <div className="p-6 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm">
          {error}
        </div>
      ) : registrations.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-4">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto" />
          <h2 className="text-base font-semibold text-slate-700">Belum ada tiket aktif</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Kamu belum memesan tiket pada acara atau kompetisi manapun saat ini.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Lihat Daftar Tiket
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => (
            <div
              key={reg.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow transition-shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-lg font-mono">
                    {reg.confirmation_code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" /> Terkonfirmasi
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900">{reg.lomba_title}</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Jadwal:{' '}
                      {new Date(reg.lomba_event_date).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Institusi: {reg.institution}</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 pt-1">
                  Dipesan pada: {new Date(reg.created_at).toLocaleString('id-ID')}
                </div>
              </div>

              {/* Ticket Code & PDF Download Action */}
              <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex flex-col items-center gap-3 w-full md:w-52 shrink-0">
                <div className="text-center">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">
                    Kode Tiket
                  </p>
                  <p className="text-base font-black text-slate-900 font-mono tracking-wider mt-0.5">
                    {reg.confirmation_code}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => generateTicketPdf(reg, user?.name)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
