const jwt = require('jsonwebtoken');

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

// Ambil token Azure (client credentials) - tidak butuh database sama sekali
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

// Izinkan: admin JWT valid ATAU PIN kontrol (agar tetap bisa dipakai saat DB mati / belum login)
const vmAuth = (req, res, next) => {
  const pin = req.headers['x-control-pin'];
  if (pin && process.env.VM_CONTROL_PIN && pin === process.env.VM_CONTROL_PIN) {
    return next();
  }

  const authHeader = req.headers['authorization'] || '';
  const [scheme, token] = authHeader.split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecret_jwt_cloud_key_2026');
      if (decoded.role === 'admin') return next();
    } catch (e) {
      // lanjut ke penolakan di bawah
    }
  }
  return res.status(401).json({ message: 'Akses ditolak. Masukkan PIN kontrol server yang benar.' });
};

const mapState = (statuses = []) => {
  const code = (statuses.find((s) => s.code?.startsWith('PowerState/'))?.code || '').replace(
    'PowerState/',
    ''
  );
  return code || 'unknown';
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
    res.json({ success: true, data: { state, vm: AZURE_VM_NAME || 'vm-database' } });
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
      message: 'Perintah menyalakan VM dikirim. Tunggu 1-2 menit sampai database aktif.',
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/vm/stop  (deallocate -> compute tidak ditagih)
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
      message: 'Perintah mematikan VM dikirim. Database akan nonaktif dalam beberapa saat.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { vmAuth, getStatus, startVm, stopVm };
