import { useState, useEffect } from 'react';
import api from '../services/api';
import { Trophy, Users, Plus, Trash2, Calendar, ShieldCheck, Check } from 'lucide-react';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('lomba'); // 'lomba' or 'peserta'
  const [lombaList, setLombaList] = useState([]);
  const [pesertaList, setPesertaList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form tambah lomba baru
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    thumbnail_url: '',
    event_date: '',
    total_quota: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resLomba, resPeserta] = await Promise.all([
        api.get('/lomba'),
        api.get('/pendaftaran/all'),
      ]);
      setLombaList(resLomba.data.data || []);
      setPesertaList(resPeserta.data.data || []);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateLomba = async (e) => {
    e.preventDefault();
    try {
      await api.post('/lomba', formData);
      setIsModalOpen(false);
      setFormData({
        title: '',
        description: '',
        thumbnail_url: '',
        event_date: '',
        total_quota: '',
      });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menambahkan lomba.');
    }
  };

  const handleDeleteLomba = async (id) => {
    if (!window.confirm('Yakin ingin menghapus lomba ini? Data pendaftar terkait juga akan terhapus.')) return;
    try {
      await api.delete(`/lomba/${id}`);
      fetchData();
    } catch (err) {
      alert('Gagal menghapus lomba.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Admin Control Panel</h1>
            <p className="text-xs text-slate-500">Kelola master data kompetisi dan pantau pendaftar peserta</p>
          </div>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" /> Tambah Lomba Baru
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('lomba')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'lomba'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Trophy className="w-4 h-4" /> Kelola Lomba ({lombaList.length})
        </button>
        <button
          onClick={() => setActiveTab('peserta')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'peserta'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" /> Data Pendaftar ({pesertaList.length})
        </button>
      </div>

      {/* Tab 1: Manajemen Lomba */}
      {activeTab === 'lomba' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Judul Lomba</th>
                  <th className="px-6 py-3.5">Tanggal Acara</th>
                  <th className="px-6 py-3.5">Total Kuota</th>
                  <th className="px-6 py-3.5">Sisa Kuota</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {lombaList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-slate-400">
                      Belum ada data lomba.
                    </td>
                  </tr>
                ) : (
                  lombaList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-900">{item.title}</td>
                      <td className="px-6 py-4">
                        {new Date(item.event_date).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                      </td>
                      <td className="px-6 py-4">{item.total_quota} Peserta</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                            item.available_quota <= 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.available_quota} Sisa
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleDeleteLomba(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Hapus Lomba"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Data Pendaftar */}
      {activeTab === 'peserta' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Kode Konfirmasi</th>
                  <th className="px-6 py-3.5">Nama Akun & Peserta</th>
                  <th className="px-6 py-3.5">Lomba</th>
                  <th className="px-6 py-3.5">Institusi</th>
                  <th className="px-6 py-3.5">Kontak</th>
                  <th className="px-6 py-3.5">Waktu Daftar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {pesertaList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400">
                      Belum ada pendaftar tercatat.
                    </td>
                  </tr>
                ) : (
                  pesertaList.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-indigo-600">
                        {item.confirmation_code}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{item.user_name}</p>
                        <p className="text-[11px] text-slate-400">@{item.user_username}</p>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-800">{item.lomba_title}</td>
                      <td className="px-6 py-4">{item.institution}</td>
                      <td className="px-6 py-4">
                        <p>{item.email}</p>
                        <p className="text-[11px] text-slate-400">{item.phone}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        {new Date(item.created_at).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah Lomba */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Tambah Lomba Baru</h2>
            <form onSubmit={handleCreateLomba} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Lomba *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Kompetisi DevOps & Cloud 2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Acara *</label>
                <input
                  type="date"
                  required
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Total Kuota Peserta *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.total_quota}
                  onChange={(e) => setFormData({ ...formData, total_quota: e.target.value })}
                  placeholder="50"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">URL Gambar Thumbnail</label>
                <input
                  type="url"
                  value={formData.thumbnail_url}
                  onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Deskripsi & Syarat</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Deskripsi detail perlombaan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                ></textarea>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold shadow-sm"
                >
                  Simpan Lomba
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

