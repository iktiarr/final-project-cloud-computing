const db = require('../config/db');

const {
  AZURE_TENANT_ID,
  AZURE_CLIENT_ID,
  AZURE_CLIENT_SECRET,
  AZURE_SUBSCRIPTION_ID,
  AZURE_RESOURCE_GROUP,
  AZURE_VM_NAME,
} = process.env;

const isConfigured = () =>
  AZURE_TENANT_ID && AZURE_CLIENT_ID && AZURE_CLIENT_SECRET && AZURE_SUBSCRIPTION_ID;

const vmUrl = () =>
  `https://management.azure.com/subscriptions/${AZURE_SUBSCRIPTION_ID}` +
  `/resourceGroups/${AZURE_RESOURCE_GROUP || 'rg-cloud-project'}` +
  `/providers/Microsoft.Compute/virtualMachines/${AZURE_VM_NAME || 'vm-database'}`;

// Ambil token Azure (client credentials) - tidak butuh database
const getAzureToken = async () => {
  const res = await fetch(
    `https://login.microsoftonline.com/${AZURE_TENANT_ID}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: AZURE_CLIENT_ID,
        client_secret: AZURE_CLIENT_SECRET,
        scope: 'https://management.azure.com/.default',
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || 'Gagal autentikasi ke Azure.');
  return data.access_token;
};

const mapState = (statuses = []) => {
  const code = (statuses.find((s) => s.code?.startsWith('PowerState/'))?.code || '').replace(
    'PowerState/',
    ''
  );
  return code || 'unknown';
};

// Cek apakah PostgreSQL di dalam VM sudah siap menerima koneksi
const checkPgReady = async () => {
  try {
    await db.primaryPool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
};

// GET /api/vm/status
const getStatus = async (req, res, next) => {
  try {
    if (!isConfigured()) {
      return res.status(503).json({ message: 'Kontrol VM Azure belum dikonfigurasi di server.' });
    }
    const token = await getAzureToken();
    const r = await fetch(`${vmUrl()}/instanceView?api-version=2024-03-01`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || 'Gagal membaca status VM.');

    const state = mapState(data.statuses);
    const dbReady = state === 'running' ? await checkPgReady() : false;

    res.json({
      success: true,
      data: {
        state,
        dbReady,
        vm: AZURE_VM_NAME || 'vm-database',
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/vm/start
const startVm = async (req, res, next) => {
  try {
    if (!isConfigured()) {
      return res.status(503).json({ message: 'Kontrol VM Azure belum dikonfigurasi di server.' });
    }
    const token = await getAzureToken();
    const r = await fetch(`${vmUrl()}/start?api-version=2024-03-01`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Length': '0' },
    });
    if (!r.ok && r.status !== 202) {
      const data = await r.json().catch(() => ({}));
      throw new Error(data.error?.message || 'Gagal menyalakan VM.');
    }
    res.status(202).json({
      success: true,
      message: 'Perintah menyalakan server dikirim. Tunggu 1-2 menit sampai database siap.',
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/vm/stop (deallocate -> compute tidak ditagih)
const stopVm = async (req, res, next) => {
  try {
    if (!isConfigured()) {
      return res.status(503).json({ message: 'Kontrol VM Azure belum dikonfigurasi di server.' });
    }
    const token = await getAzureToken();
    const r = await fetch(`${vmUrl()}/deallocate?api-version=2024-03-01`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Length': '0' },
    });
    if (!r.ok && r.status !== 202) {
      const data = await r.json().catch(() => ({}));
      throw new Error(data.error?.message || 'Gagal mematikan VM.');
    }
    res.status(202).json({
      success: true,
      message: 'Perintah mematikan server dikirim. Tunggu beberapa saat sampai nonaktif.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getStatus, startVm, stopVm };
