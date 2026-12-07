import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { Power, PowerOff, RefreshCw, KeyRound } from 'lucide-react';

const STATE_LABEL = {
  running: { text: 'Menyala', cls: 'bg-emerald-100 text-emerald-700' },
  starting: { text: 'Sedang menyala...', cls: 'bg-amber-100 text-amber-700' },
  stopped: { text: 'Mati', cls: 'bg-slate-200 text-slate-600' },
  stopping: { text: 'Sedang mati...', cls: 'bg-amber-100 text-amber-700' },
  deallocated: { text: 'Mati (hemat biaya)', cls: 'bg-slate-200 text-slate-600' },
  deallocating: { text: 'Sedang mati...', cls: 'bg-amber-100 text-amber-700' },
  unknown: { text: 'Tidak diketahui', cls: 'bg-slate-100 text-slate-500' },
};

/**
 * Tombol nyalakan VM Azure.
 * - needPin = true  -> dipakai di halaman login (belum ada sesi admin)
 * - needPin = false -> dipakai di dashboard (memakai token admin yang sudah login)
 */
export default function VmControl({ needPin = false, dark = false, onRunning }) {
  const [state, setState] = useState(null);
  const [pin, setPin] = useState(sessionStorage.getItem('vmPin') || '');
  const [busy, setBusy] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [msg, setMsg] = useState(null);

  const headers = useCallback(() => (needPin && pin ? { 'x-control-pin': pin } : {}), [needPin, pin]);

  const fetchStatus = useCallback(async () => {
    if (needPin && !pin) return;
    try {
      const res = await api.get('/vm/status', { headers: headers() });
      const s = res.data.data.state;
      setState(s);
      if (s === 'running' && onRunning) onRunning();
      if (needPin) sessionStorage.setItem('vmPin', pin);
      return s;
    } catch (err) {
      setState(null);
      if (err.response?.status === 401) setMsg({ type: 'error', text: 'PIN salah.' });
      else setMsg({ type: 'error', text: err.response?.data?.message || 'Gagal membaca status server.' });
    }
  }, [headers, needPin, pin, onRunning]);

  useEffect(() => {
    fetchStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Polling otomatis saat VM sedang transisi
  useEffect(() => {
    if (state !== 'starting' && state !== 'stopping' && state !== 'deallocating') return;
    const t = setInterval(fetchStatus, 8000);
    return () => clearInterval(t);
  }, [state, fetchStatus]);

  const handleStart = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.post('/vm/start', {}, { headers: headers() });
      setMsg({ type: 'success', text: res.data.message });
      setState('starting');
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.status === 401 ? 'PIN salah.' : err.response?.data?.message || 'Gagal menyalakan server.',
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
      const res = await api.post('/vm/stop', {}, { headers: headers() });
      setMsg({ type: 'success', text: res.data.message });
      setState('deallocating');
    } catch (err) {
      setMsg({
        type: 'error',
        text: err.response?.status === 401 ? 'PIN salah.' : err.response?.data?.message || 'Gagal mematikan server.',
      });
    } finally {
      setBusy(false);
    }
  };

  const label = STATE_LABEL[state] || STATE_LABEL.unknown;
  const isOn = state === 'running';
  const base = dark ? 'text-slate-200' : 'text-slate-700';

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className={`font-semibold ${base}`}>Server Database (Azure VM)</span>
        <span className={`px-2.5 py-0.5 rounded-full font-bold ${label.cls}`}>
          {state === null ? 'Belum dicek' : label.text}
        </span>
      </div>

      {needPin && (
        <div className="relative">
          <KeyRound className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN kontrol server"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleStart}
          disabled={busy || isOn || state === 'starting' || (needPin && !pin)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
        >
          <Power className="w-3.5 h-3.5" />
          {isOn ? 'Sudah Menyala' : state === 'starting' ? 'Menyalakan...' : 'Nyalakan'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmStop(true)}
          disabled={busy || !isOn || (needPin && !pin)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer"
        >
          <PowerOff className="w-3.5 h-3.5" />
          Matikan
        </button>
        <button
          type="button"
          onClick={fetchStatus}
          disabled={needPin && !pin}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-50 cursor-pointer"
          title="Cek status"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {msg && (
        <p className={msg.type === 'success' ? 'text-emerald-600' : 'text-rose-600'}>{msg.text}</p>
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
                Website tidak akan bisa menampilkan data sampai server dinyalakan lagi. Data yang tersimpan tidak hilang.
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
