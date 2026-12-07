import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { generateTicketPdf } from '../utils/ticketPdf';
import VmControl from '../components/VmControl';
import {
  Users,
  Trash2,
  Calendar,
  Pencil,
  Power,
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Printer,
  Activity,
  Server,
  Database,
  RefreshCw,
  FileCode2,
} from 'lucide-react';

const BACKEND_DOCS_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '') +
  '/api-docs';

const emptyLombaForm = {
  title: '',
  description: '',
  thumbnail_url: '',
  event_date: '',
  total_quota: '',
  is_active: true,
};

export default function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lombaList, setLombaList] = useState([]);
  const [pesertaList, setPesertaList] = useState([]);
  const [healthInfo, setHealthInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingHealth, setRefreshingHealth] = useState(false);

  // Modal Tambah / Edit Lomba
  const [formModal, setFormModal] = useState({
    open: false,
    mode: 'create', // 'create' | 'edit'
    editId: null,
  });
  const [formData, setFormData] = useState(emptyLombaForm);
  const [saving, setSaving] = useState(false);

  // Modal Lihat Pendaftar per Lomba
  const [pesertaModalLomba, setPesertaModalLomba] = useState(null);

  // Modal Edit Pendaftar
  const [editPeserta, setEditPeserta] = useState(null);
  const [savingPeserta, setSavingPeserta] = useState(false);

  // Modal Konfirmasi Hapus Lomba
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Modal Konfirmasi Hapus Pendaftar
  const [deletePesertaTarget, setDeletePesertaTarget] = useState(null);

  // Modal Feedback (Berhasil / Gagal in-page)
  const [feedback, setFeedback] = useState({
    open: false,
    type: 'success',
    title: '',
    message: '',
  });

  const fetchHealth = async () => {
    setRefreshingHealth(true);
    try {
      const res = await api.get('/health');
      setHealthInfo(res.data);
    } catch (err) {
      setHealthInfo(err.response?.data || { status: 'ERROR' });
    } finally {
      setRefreshingHealth(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resLomba, resPeserta] = await Promise.all([
        api.get('/lomba?include_inactive=true'),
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
    fetchHealth();
  }, []);

  // Dengarkan klik tombol "+ Tambah Lomba" dari Header Navbar
  useEffect(() => {
    const openCreateModal = () => {
      setFormData(emptyLombaForm);
      setFormModal({ open: true, mode: 'create', editId: null });
    };

    window.addEventListener('open-add-lomba-modal', openCreateModal);

    if (searchParams.get('action') === 'add') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }

    return () => {
      window.removeEventListener('open-add-lomba-modal', openCreateModal);
    };
  }, [searchParams, setSearchParams]);

  const openEditModal = (lomba) => {
    const formattedDate = lomba.event_date
      ? new Date(lomba.event_date).toISOString().split('T')[0]
      : '';
    setFormData({
      title: lomba.title || '',
      description: lomba.description || '',
      thumbnail_url: lomba.thumbnail_url || '',
      event_date: formattedDate,
      total_quota: lomba.total_quota ?? '',
      is_active: lomba.is_active !== false,
    });
    setFormModal({ open: true, mode: 'edit', editId: lomba.id });
  };

  const handleSaveLomba = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (formModal.mode === 'create') {
        await api.post('/lomba', formData);
        setFeedback({
          open: true,
          type: 'success',
          title: 'Lomba Ditambahkan',
          message: 'Acara atau kompetisi baru telah berhasil disimpan.',
        });
      } else {
        await api.put(`/lomba/${formModal.editId}`, formData);
        setFeedback({
          open: true,
          type: 'success',
          title: 'Perubahan Disimpan',
          message: 'Informasi lomba telah berhasil diperbarui.',
        });
      }
      setFormModal({ open: false, mode: 'create', editId: null });
      setFormData(emptyLombaForm);
      fetchData();
    } catch (err) {
      setFeedback({
        open: true,
        type: 'error',
        title: 'Gagal Menyimpan',
        message: err.response?.data?.message || 'Terjadi kendala saat menyimpan data lomba.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (lomba) => {
    const nextStatus = lomba.is_active === false ? true : false;
    try {
      await api.put(`/lomba/${lomba.id}`, { is_active: nextStatus });
      setLombaList((prev) =>
        prev.map((item) =>
          item.id === lomba.id ? { ...item, is_active: nextStatus } : item
        )
      );
    } catch (err) {
      setFeedback({
        open: true,
        type: 'error',
        title: 'Gagal Mengubah Status',
        message: 'Tidak dapat mengubah status aktif lomba saat ini.',
      });
    }
  };

  const confirmDeleteLomba = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/lomba/${deleteTarget.id}`);
      setDeleteTarget(null);
      fetchData();
      setFeedback({
        open: true,
        type: 'success',
        title: 'Lomba Dihapus',
        message: 'Data lomba beserta riwayat pendaftarnya telah dihapus.',
      });
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({
        open: true,
        type: 'error',
        title: 'Gagal Menghapus',
        message: 'Terjadi kesalahan saat menghapus lomba.',
      });
    }
  };

  // Simpan Edit Pendaftar
  const handleSaveEditPeserta = async (e) => {
    e.preventDefault();
    if (!editPeserta) return;
    setSavingPeserta(true);
    try {
      await api.put(`/pendaftaran/${editPeserta.id}`, {
        user_name: editPeserta.user_name,
        email: editPeserta.email,
        phone: editPeserta.phone,
        gender: editPeserta.gender,
        id_number: editPeserta.id_number,
        birth_info: editPeserta.birth_info,
        institution: editPeserta.institution,
        address: editPeserta.address,
      });
      setEditPeserta(null);
      await fetchData();
      setFeedback({
        open: true,
        type: 'success',
        title: 'Data Peserta Diperbarui',
        message: 'Informasi pendaftar berhasil disimpan.',
      });
    } catch (err) {
      setFeedback({
        open: true,
        type: 'error',
        title: 'Gagal Memperbarui Peserta',
        message: err.response?.data?.message || 'Terjadi kendala saat menyimpan perubahan peserta.',
      });
    } finally {
      setSavingPeserta(false);
    }
  };

  // Hapus Pendaftar & Kembalikan Kuota
  const confirmDeletePeserta = async () => {
    if (!deletePesertaTarget) return;
    try {
      await api.delete(`/pendaftaran/${deletePesertaTarget.id}`);
      setDeletePesertaTarget(null);
      await fetchData();
      setFeedback({
        open: true,
        type: 'success',
        title: 'Pendaftar Dihapus',
        message: 'Data peserta telah dihapus dan kuota lomba dikembalikan +1.',
      });
    } catch (err) {
      setDeletePesertaTarget(null);
      setFeedback({
        open: true,
        type: 'error',
        title: 'Gagal Menghapus Pendaftar',
        message: err.response?.data?.message || 'Terjadi kesalahan saat menghapus data peserta.',
      });
    }
  };

  // Hitung pendaftar per lomba_id
  const getRegistrantsForLomba = (lombaId) =>
    pesertaList.filter((p) => Number(p.lomba_id) === Number(lombaId));

  const formatUptime = (sec) => {
    if (!sec && sec !== 0) return '-';
    const mins = Math.floor(sec / 60);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}j ${mins % 60}m`;
    return `${mins}m ${Math.floor(sec % 60)}d`;
  };

  const azureConnected = healthInfo?.azure_primary?.connected;
  const dockerConnected = healthInfo?.docker_backup?.connected;

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      {/* 1. CLOUD & DATABASE MONITORING BAR + SWAGGER BACKEND LINK */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                System & Database Cloud Monitoring
              </h2>
              <p className="text-[11px] text-slate-400">
                Status real-time infrastruktur Azure Cloud VM, Docker Backup, & API Server
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchHealth}
              disabled={refreshingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
              title="Segarkan Status"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshingHealth ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>

            <a
              href={BACKEND_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Halaman Backend (Swagger UI) ↗
            </a>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="bg-white rounded-2xl p-4 max-w-md">
          <VmControl onRunning={fetchHealth} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          {/* Card 1: Azure Primary */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Database className="w-3.5 h-3.5 text-sky-400" /> Azure PostgreSQL
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  azureConnected
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    azureConnected ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
                {azureConnected ? 'Online' : 'Offline'}
              </span>
            </div>
            <p className="font-mono font-bold text-sm text-white truncate">
              {healthInfo?.azure_primary?.host || '70.153.147.184'}
            </p>
            <p className="text-[11px] text-slate-400">Primary Cloud VM Database</p>
          </div>

          {/* Card 2: Docker Backup */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Server className="w-3.5 h-3.5 text-indigo-400" /> Docker Failover
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  dockerConnected
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    dockerConnected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {dockerConnected ? 'Standby Ready' : 'Off'}
              </span>
            </div>
            <p className="font-mono font-bold text-sm text-white truncate">
              {healthInfo?.docker_backup?.host || 'localhost'}:5432
            </p>
            <p className="text-[11px] text-slate-400">Auto-Sync Backup Container</p>
          </div>

          {/* Card 3: Active Mode & API Uptime */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-medium">Database Aktif</span>
              <span className="text-[10px] font-mono text-indigo-300">
                Uptime: {formatUptime(healthInfo?.uptime)}
              </span>
            </div>
            <p className="font-bold text-sm text-emerald-400 uppercase tracking-wide truncate">
              {healthInfo?.active_database || 'Memeriksa...'}
            </p>
            <p className="text-[11px] text-slate-400">Status Server: {healthInfo?.status || '-'}</p>
          </div>

          {/* Card 4: Ringkasan Operasional */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-medium">Total Operasional</span>
              <Users className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <p className="font-bold text-sm text-white">
              {lombaList.length} Acara • {pesertaList.length} Tiket Terbit
            </p>
            <p className="text-[11px] text-slate-400">
              {lombaList.filter((l) => l.is_active !== false).length} Acara Berstatus Aktif
            </p>
          </div>
        </div>
      </div>

      {/* 2. PAGE TITLE */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-1">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Manajemen Acara
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Daftar Lomba & Kompetisi
          </h1>
        </div>
        <p className="text-xs font-medium text-slate-500">
          Klik <span className="font-semibold text-slate-700">Lihat Pendaftar</span> pada kartu untuk cetak PDF, edit, atau hapus peserta.
        </p>
      </div>

      {/* 3. CARDS GRID LOMBA */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-3xl border border-slate-200 p-5 h-96 animate-pulse space-y-4"
            >
              <div className="bg-slate-200 h-44 rounded-2xl w-full" />
              <div className="bg-slate-200 h-6 rounded w-3/4" />
              <div className="bg-slate-200 h-4 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : lombaList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 py-20 text-center space-y-2">
          <p className="text-base font-semibold text-slate-700">Belum ada lomba yang dibuat</p>
          <p className="text-xs text-slate-500">
            Klik tombol <span className="font-semibold text-indigo-600">+ Tambah Lomba</span> di bagian atas untuk membuat acara pertama.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {lombaList.map((item) => {
            const isActive = item.is_active !== false;
            const registrants = getRegistrantsForLomba(item.id);
            const percentageQuota =
              item.total_quota > 0
                ? Math.round(
                    ((item.total_quota - item.available_quota) / item.total_quota) * 100
                  )
                : 0;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-3xl border overflow-hidden shadow-sm transition-all flex flex-col ${
                  isActive ? 'border-slate-200' : 'border-slate-200/80 opacity-80'
                }`}
              >
                {/* Thumbnail & Status Badges */}
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  <img
                    src={
                      item.thumbnail_url ||
                      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80'
                    }
                    alt={item.title}
                    className={`w-full h-full object-cover ${!isActive ? 'grayscale' : ''}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

                  {/* Badge Aktif / Tidak Aktif */}
                  <div className="absolute top-3 left-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full shadow-sm ${
                        isActive
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? 'bg-white' : 'bg-slate-400'
                        }`}
                      />
                      {isActive ? 'Aktif' : 'Tidak Aktif'}
                    </span>
                  </div>

                  {/* Quick Edit & Delete Top Right */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 hover:text-indigo-600 shadow-sm transition-colors cursor-pointer"
                      title="Edit Lomba"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-2 rounded-xl bg-white/90 hover:bg-rose-600 text-slate-700 hover:text-white shadow-sm transition-colors cursor-pointer"
                      title="Hapus Lomba"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-indigo-300" />
                      {new Date(item.event_date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="font-semibold">
                      Sisa {item.available_quota}/{item.total_quota}
                    </span>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <h3 className="font-bold text-lg text-slate-900 line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {item.description || 'Tidak ada deskripsi acara.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {/* Quota Progress */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Keterisian Kuota</span>
                        <span className="font-semibold text-slate-700">
                          {percentageQuota}% ({registrants.length} Pendaftar)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isActive ? 'bg-indigo-600' : 'bg-slate-400'
                          }`}
                          style={{ width: `${Math.min(100, percentageQuota)}%` }}
                        />
                      </div>
                    </div>

                    {/* Action Controls: Toggle Status & Lihat Pendaftar */}
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                        title={isActive ? 'Nonaktifkan Lomba' : 'Aktifkan Lomba'}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setPesertaModalLomba(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Lihat Pendaftar ({registrants.length})
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: TAMBAH / EDIT LOMBA */}
      {formModal.open && (
        <div
          onClick={() => setFormModal({ open: false, mode: 'create', editId: null })}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {formModal.mode === 'create' ? 'Tambah Lomba Baru' : 'Edit Data Lomba'}
              </h2>
              <button
                type="button"
                onClick={() => setFormModal({ open: false, mode: 'create', editId: null })}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLomba} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Lomba *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Contoh: Kompetisi DevOps & Cloud 2026"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Acara *</label>
                  <input
                    type="date"
                    required
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Total Kuota Peserta *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.total_quota}
                    onChange={(e) => setFormData({ ...formData, total_quota: e.target.value })}
                    placeholder="50"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Status Publikasi Lomba
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Aktif (Dibuka)', value: true },
                    { label: 'Tidak Aktif (Ditutup)', value: false },
                  ].map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setFormData({ ...formData, is_active: opt.value })}
                      className={`py-2 px-3 rounded-xl font-semibold border transition-all cursor-pointer ${
                        formData.is_active === opt.value
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  URL Gambar Sampul
                </label>
                <input
                  type="url"
                  value={formData.thumbnail_url}
                  onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deskripsi & Ketentuan
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Deskripsi detail perlombaan..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormModal({ open: false, mode: 'create', editId: null })}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Lomba'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: POP-UP TABEL PENDAFTAR LENGKAP PER LOMBA (DENGAN CETAK PDF, EDIT, HAPUS) */}
      {pesertaModalLomba && (() => {
        const list = getRegistrantsForLomba(pesertaModalLomba.id);
        return (
          <div
            onClick={() => setPesertaModalLomba(null)}
            className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-6xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    Daftar Peserta Terdaftar ({list.length} Orang)
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                    {pesertaModalLomba.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPesertaModalLomba(null)}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Table Body */}
              <div className="overflow-auto flex-1">
                {list.length === 0 ? (
                  <div className="py-16 text-center text-slate-400 text-sm">
                    Belum ada peserta yang mendaftar pada lomba ini.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider sticky top-0">
                      <tr>
                        <th className="px-5 py-3.5">Kode Tiket</th>
                        <th className="px-5 py-3.5">Nama Peserta</th>
                        <th className="px-5 py-3.5">Gender & TTL</th>
                        <th className="px-5 py-3.5">No. Identitas</th>
                        <th className="px-5 py-3.5">Institusi & Domisili</th>
                        <th className="px-5 py-3.5">Kontak</th>
                        <th className="px-5 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {list.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5 font-mono font-bold text-indigo-600 whitespace-nowrap">
                            {p.confirmation_code}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">{p.user_name}</p>
                            <p className="text-[11px] text-slate-400">
                              {new Date(p.created_at).toLocaleDateString('id-ID')}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-slate-800">{p.gender}</p>
                            <p className="text-[11px] text-slate-500">{p.birth_info}</p>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-slate-700">
                            {p.id_number}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-slate-800">{p.institution}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{p.address}</p>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-slate-800">{p.email}</p>
                            <p className="text-[11px] text-slate-500">{p.phone}</p>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => generateTicketPdf(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-semibold transition-colors cursor-pointer"
                                title="Cetak Tiket PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditPeserta({ ...p })}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer"
                                title="Edit Data Peserta"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletePesertaTarget(p)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                                title="Hapus Pendaftar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setPesertaModalLomba(null)}
                  className="px-5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Tutup Tabel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 3: EDIT DATA PENDAFTAR (IN-PAGE) */}
      {editPeserta && (
        <div
          onClick={() => setEditPeserta(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <span className="text-[11px] font-mono font-bold text-indigo-600">
                  {editPeserta.confirmation_code}
                </span>
                <h3 className="text-lg font-bold text-slate-900">Edit Data Pendaftar</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditPeserta(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditPeserta} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Peserta *</label>
                  <input
                    type="text"
                    required
                    value={editPeserta.user_name || ''}
                    onChange={(e) =>
                      setEditPeserta({ ...editPeserta, user_name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={editPeserta.email || ''}
                    onChange={(e) => setEditPeserta({ ...editPeserta, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. HP / WA *</label>
                  <input
                    type="text"
                    required
                    value={editPeserta.phone || ''}
                    onChange={(e) => setEditPeserta({ ...editPeserta, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenis Kelamin *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Laki-laki', 'Perempuan'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setEditPeserta({ ...editPeserta, gender: g })}
                        className={`py-2 px-3 rounded-xl font-semibold border transition-all cursor-pointer ${
                          editPeserta.gender === g
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">No. Identitas *</label>
                  <input
                    type="text"
                    required
                    value={editPeserta.id_number || ''}
                    onChange={(e) =>
                      setEditPeserta({ ...editPeserta, id_number: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tempat, Tanggal Lahir *
                  </label>
                  <input
                    type="text"
                    required
                    value={editPeserta.birth_info || ''}
                    onChange={(e) =>
                      setEditPeserta({ ...editPeserta, birth_info: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Institusi *</label>
                  <input
                    type="text"
                    required
                    value={editPeserta.institution || ''}
                    onChange={(e) =>
                      setEditPeserta({ ...editPeserta, institution: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alamat *</label>
                  <input
                    type="text"
                    required
                    value={editPeserta.address || ''}
                    onChange={(e) =>
                      setEditPeserta({ ...editPeserta, address: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditPeserta(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPeserta}
                  className="px-5 py-2 text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 rounded-xl font-semibold shadow-sm cursor-pointer"
                >
                  {savingPeserta ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: KONFIRMASI HAPUS PENDAFTAR */}
      {deletePesertaTarget && (
        <div
          onClick={() => setDeletePesertaTarget(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Hapus Pendaftar Ini?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tiket <span className="font-mono font-bold text-slate-800">{deletePesertaTarget.confirmation_code}</span> atas nama <span className="font-semibold text-slate-800">{deletePesertaTarget.user_name}</span> akan dihapus dan kuota lomba dikembalikan +1.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletePesertaTarget(null)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeletePeserta}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: KONFIRMASI HAPUS LOMBA */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Hapus Lomba Ini?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Anda yakin ingin menghapus <span className="font-semibold text-slate-800">"{deleteTarget.title}"</span>? Seluruh data peserta pada lomba ini juga akan ikut terhapus.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteLomba}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: FEEDBACK SUKSES / GAGAL */}
      {feedback.open && (
        <div
          onClick={() => setFeedback({ ...feedback, open: false })}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div
              className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-7 h-7" />
              ) : (
                <XCircle className="w-7 h-7" />
              )}
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">{feedback.title}</h3>
              <p className="text-xs text-slate-500">{feedback.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setFeedback({ ...feedback, open: false })}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
