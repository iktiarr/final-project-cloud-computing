import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { Power, PowerOff, RefreshCw, Loader2 } from 'lucide-react';

/**
 * Widget Kontrol Server Database (Azure VM)
 * 1 tombol sederhana: Hidupkan Server / Matikan Server, tanpa PIN.
 */
export default function VmControl({ onRunning }) {
  const [state, setState] = useState(null); // 'running' | 'starting' | 'stopping' | 'deallocated' | 'deallocating' | 'stopped'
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
      return { s, ready };
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Gagal membaca status server Azure.',
      });
    }
  }, [onRunning]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Polling otomatis saat VM sedang menyala/mati atau PostgreSQL masih booting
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
      const res = await api.post('/vm/start');
      setState('starting');
      setDbReady(false);
      setMsg({ type: 'info', text: res.data.message });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyalakan server.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    setBusy(true);
    setMsg(null);
    setConfirmStop(false);
    try {
      const res = await api.post('/vm/stop');
      setState('deallocating');
      setDbReady(false);
      setMsg({ type: 'info', text: res.data.message });
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.data?.message || 'Gagal mematikan server.',
      });
    } finally {
      setBusy(false);
    }
  };

  const getBadge = () => {
    if (state === null) return { text: 'Memeriksa...', cls: 'bg-slate-100 text-slate-500' };
    if (state === 'running' && dbReady)
      return { text: 'Hidup & Siap', cls: 'bg-emerald-100 text-emerald-700' };
    if (state === 'running' && !dbReady)
      return { text: 'Menyiapkan DB...', cls: 'bg-amber-100 text-amber-700' };
    if (state === 'starting')
      return { text: 'Sedang Menyala...', cls: 'bg-amber-100 text-amber-700' };
    if (state === 'deallocating' || state === 'stopping')
      return { text: 'Sedang Mati...', cls: 'bg-amber-100 text-amber-700' };
    return { text: 'Mati', cls: 'bg-rose-100 text-rose-700' };
  };

  const badge = getBadge();
  const isOn = state === 'running';

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-700">Server Database (Azure VM)</span>
        <span className={`px-2.5 py-0.5 rounded-full font-bold ${badge.cls}`}>{badge.text}</span>
      </div>

      {/* Info status yang jelas untuk user */}
      {state === 'running' && !dbReady && (
        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          VM sudah menyala, database PostgreSQL masih menyiapkan diri (~15-30 detik). Harap tunggu sebentar...
        </p>
      )}
      {state === 'running' && dbReady && (
        <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          Server & database aktif. Semua data website siap digunakan.
        </p>
      )}
      {(state === 'deallocated' || state === 'stopped') && (
        <p className="text-[11px] text-slate-600 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2">
          Server sedang dimatikan (hemat biaya). Klik tombol di bawah untuk menghidupkan kembali.
        </p>
      )}

      {/* 1 Tombol Tunggal (Hidupkan / Matikan) + Refresh */}
      <div className="flex items-center gap-2">
        {isOn ? (
          <button
            type="button"
            onClick={() => setConfirmStop(true)}
            disabled={busy || isTransitioning}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
          >
            {isTransitioning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Menunggu Database Siap...
              </>
            ) : (
              <>
                <PowerOff className="w-3.5 h-3.5" />
                Matikan Server
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            disabled={busy || isTransitioning || state === null}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
          >
            {isTransitioning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {state === 'starting' ? 'Sedang Menyalakan...' : 'Sedang Mematikan...'}
              </>
            ) : (
              <>
                <Power className="w-3.5 h-3.5" />
                Hidupkan Server
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={fetchStatus}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
          title="Perbarui status"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isTransitioning ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {msg && (
        <p
          className={`text-[11px] ${
            msg.type === 'error'
              ? 'text-rose-600'
              : msg.type === 'info'
                ? 'text-indigo-600'
                : 'text-emerald-600'
          }`}
        >
          {msg.text}
        </p>
      )}

      {confirmStop && (
        <div
          onClick={() => setConfirmStop(false)}
          className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
              <PowerOff className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Matikan Server Database?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Website tidak akan bisa menampilkan data sampai server dihidupkan lagi. Data yang tersimpan tetap aman.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmStop(false)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleStop}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                Ya, Matikan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
