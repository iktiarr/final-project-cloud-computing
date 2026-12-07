import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { Power, PowerOff, RefreshCw, Loader2 } from 'lucide-react';

/**
 * Widget Kontrol Server Database (Azure VM)
 * 1 tombol sederhana: Hidupkan / Matikan, tanpa PIN.
 * - compact = true : tampilan ringkas untuk halaman Login Admin
 * - compact = false: tampilan toolbar rapi untuk Dashboard Admin
 */
export default function VmControl({ compact = false, onRunning }) {
  const [state, setState] = useState(null);
  const [dbReady, setDbReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [msg, setMsg] = useState(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get('/vm/status');
      const { state: s, dbReady: ready } = res.data.data;
      setState(s);
      setDbReady(Boolean(ready));
      if (s === 'running' && ready) {
        setMsg(null);
        if (onRunning) onRunning();
      }
    } catch (err) {
      setMsg(err.response?.data?.message || 'Gagal membaca status server.');
    }
  }, [onRunning]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const isTransitioning =
    state === 'starting' ||
    state === 'stopping' ||
    state === 'deallocating' ||
    (state === 'running' && !dbReady);

  useEffect(() => {
    if (!isTransitioning) return;
    const t = setInterval(fetchStatus, 5000);
    return () => clearInterval(t);
  }, [isTransitioning, fetchStatus]);

  const handleStart = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post('/vm/start');
      setState('starting');
      setDbReady(false);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Gagal menyalakan server.');
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    setBusy(true);
    setMsg(null);
    setConfirmStop(false);
    try {
      await api.post('/vm/stop');
      setState('deallocating');
      setDbReady(false);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Gagal mematikan server.');
    } finally {
      setBusy(false);
    }
  };

  const getStatusInfo = () => {
    if (state === null) return { text: 'Memeriksa...', dot: 'bg-slate-400', badge: 'text-slate-500 bg-slate-100' };
    if (state === 'running' && dbReady)
      return { text: 'Hidup & Siap', dot: 'bg-emerald-500', badge: 'text-emerald-700 bg-emerald-50' };
    if (state === 'running' && !dbReady)
      return { text: 'Menyiapkan DB...', dot: 'bg-amber-500', badge: 'text-amber-700 bg-amber-50' };
    if (state === 'starting')
      return { text: 'Menyalakan...', dot: 'bg-amber-500', badge: 'text-amber-700 bg-amber-50' };
    if (state === 'deallocating' || state === 'stopping')
      return { text: 'Mematikan...', dot: 'bg-amber-500', badge: 'text-amber-700 bg-amber-50' };
    return { text: 'Mati', dot: 'bg-rose-500', badge: 'text-rose-700 bg-rose-50' };
  };

  const statusInfo = getStatusInfo();
  const isOn = state === 'running';

  const actionButton = isOn ? (
    <button
      type="button"
      onClick={() => setConfirmStop(true)}
      disabled={busy || isTransitioning}
      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
    >
      {isTransitioning ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <PowerOff className="w-3.5 h-3.5" />
      )}
      {isTransitioning ? 'Menunggu DB' : 'Matikan'}
    </button>
  ) : (
    <button
      type="button"
      onClick={handleStart}
      disabled={busy || isTransitioning || state === null}
      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
    >
      {isTransitioning ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Power className="w-3.5 h-3.5" />
      )}
      {isTransitioning ? (state === 'starting' ? 'Menyalakan' : 'Mematikan') : 'Hidupkan'}
    </button>
  );

  return (
    <>
      {compact ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${statusInfo.dot}`} />
              <div className="truncate">
                <p className="text-xs font-semibold text-slate-700">Server Database</p>
                <p className="text-[11px] text-slate-500">{statusInfo.text}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {actionButton}
              <button
                type="button"
                onClick={fetchStatus}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Perbarui status"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTransitioning ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {state === 'running' && !dbReady && (
            <p className="text-[11px] text-amber-600">
              VM menyala, menunggu PostgreSQL siap (~15-30 detik)...
            </p>
          )}
          {msg && <p className="text-[11px] text-rose-600">{msg}</p>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${statusInfo.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
            VM: {statusInfo.text}
          </span>
          {actionButton}
        </div>
      )}

      {confirmStop && (
        <div
          onClick={() => setConfirmStop(false)}
          className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 text-center space-y-4"
          >
            <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
              <PowerOff className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Matikan Server Database?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Website tidak dapat memuat data sampai server dihidupkan lagi. Data yang tersimpan tetap aman.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmStop(false)}
                className="flex-1 py-2 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                Ya, Matikan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
