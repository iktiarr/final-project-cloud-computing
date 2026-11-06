import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Calendar, Users, ArrowRight, Search, Sparkles } from 'lucide-react';

export default function HomePage() {
  const [lombaList, setLombaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLomba = async () => {
      try {
        const res = await api.get('/lomba');
        setLombaList(res.data.data || []);
      } catch (err) {
        setError('Gagal memuat data kompetisi. Pastikan backend server aktif.');
      } finally {
        setLoading(false);
      }
    };
    fetchLomba();
  }, []);

  const filteredLomba = lombaList.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase()) ||
    item.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/50 via-white to-slate-50 pt-12 pb-16 rounded-3xl border border-indigo-100/60 shadow-sm mt-4">
        <div className="max-w-4xl mx-auto text-center px-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold mb-6">
            <Sparkles className="w-4 h-4" />
            Portal Pendaftaran Lomba & Acara Cloud
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Tingkatkan Potensimu Melalui Kompetisi Bergengsi
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Daftar dan ikuti berbagai ajang kompetisi di bidang teknologi informasi dan komputasi awan. Kuota terbatas!
          </p>

          {/* Search Box */}
          <div className="mt-8 max-w-xl mx-auto relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kompetisi atau tema lomba..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>
        </div>
      </section>

      {/* Competitions Grid */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Daftar Kompetisi Tersedia</h2>
            <p className="text-sm text-slate-500">Pilih lomba dan segera amankan tiket partisipasimu</p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            Total: {filteredLomba.length} Lomba
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 h-80 animate-pulse space-y-4">
                <div className="bg-slate-200 h-44 rounded-xl w-full"></div>
                <div className="bg-slate-200 h-6 rounded w-3/4"></div>
                <div className="bg-slate-200 h-4 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center p-8 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700">
            <p className="font-semibold">{error}</p>
          </div>
        ) : filteredLomba.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500">Tidak ada kompetisi yang cocok dengan pencarian.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLomba.map((lomba) => {
              const isFull = lomba.available_quota <= 0;
              return (
                <div
                  key={lomba.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
                >
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img
                      src={lomba.thumbnail_url || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80'}
                      alt={lomba.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 right-3">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm ${
                          isFull
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-500 text-white'
                        }`}
                      >
                        {isFull ? 'Kuota Habis' : `Sisa Kuota: ${lomba.available_quota}`}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 line-clamp-1">
                        {lomba.title}
                      </h3>
                      <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {lomba.description || 'Tidak ada deskripsi detail.'}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                          <span>{new Date(lomba.event_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>{lomba.total_quota} Total Kuota</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <Link
                          to={`/lomba/${lomba.id}`}
                          className="flex-1 text-center py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                        >
                          Detail
                        </Link>
                        <Link
                          to={isFull ? '#' : `/register-lomba/${lomba.id}`}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl transition-all ${
                            isFull
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                          }`}
                        >
                          {isFull ? 'Penuh' : 'Daftar'}
                          {!isFull && <ArrowRight className="w-3.5 h-3.5" />}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

