const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'MyTicket Backend REST API',
    version: '2.0.0',
    description:
      'Dokumentasi interaktif RESTful API untuk platform pemesanan tiket acara & kompetisi **MyTicket**. Berjalan sebagai **Docker Container (min. 2 replika aktif)** di belakang **Azure Container Apps Ingress Load Balancer / Reverse Proxy**, terhubung ke **Microsoft Azure Cloud VM PostgreSQL 16 (Container)** pada VM terpisah.',
  },
  servers: [
    {
      url: '/',
      description: 'Current Active Backend Server (Cloud / Local)',
    },
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    {
      name: 'Health & Monitoring',
      description: 'Pemeriksaan status server dan koneksi database (Azure Primary & Docker Backup)',
    },
    {
      name: 'Authentication',
      description: 'Registrasi akun, login JWT, dan profil pengguna aktif',
    },
    {
      name: 'Lomba & Tiket',
      description: 'Manajemen katalog lomba, kuota, dan status publikasi acara',
    },
    {
      name: 'Pendaftaran Peserta',
      description: 'Pemesanan tiket transaksional, riwayat tiket peserta, dan verifikasi kode tiket',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan token JWT hasil login (tanpa kata Bearer)',
      },
    },
    schemas: {
      RegisterInput: {
        type: 'object',
        required: ['name', 'username', 'password'],
        properties: {
          name: { type: 'string', example: 'Budi Santoso' },
          username: { type: 'string', example: 'budi@gmail.com' },
          password: { type: 'string', example: 'password123' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'admin' },
          password: { type: 'string', example: 'admin123' },
        },
      },
      LombaInput: {
        type: 'object',
        required: ['title', 'event_date', 'total_quota'],
        properties: {
          title: { type: 'string', example: 'Cloud Computing Hackathon 2026' },
          description: {
            type: 'string',
            example: 'Kompetisi pengembangan arsitektur cloud skala nasional.',
          },
          thumbnail_url: {
            type: 'string',
            example: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
          },
          event_date: { type: 'string', format: 'date', example: '2026-12-25' },
          total_quota: { type: 'integer', example: 50 },
          is_active: { type: 'boolean', example: true },
        },
      },
      PendaftaranInput: {
        type: 'object',
        required: [
          'lomba_id',
          'email',
          'phone',
          'gender',
          'id_number',
          'birth_info',
          'address',
          'institution',
        ],
        properties: {
          name: { type: 'string', example: 'Budi Santoso' },
          lomba_id: { type: 'integer', example: 1 },
          email: { type: 'string', example: 'budi@gmail.com' },
          phone: { type: 'string', example: '081234567890' },
          gender: { type: 'string', enum: ['Laki-laki', 'Perempuan'], example: 'Laki-laki' },
          id_number: { type: 'string', example: '3374011201040001' },
          birth_info: { type: 'string', example: 'Semarang, 12 Januari 2004' },
          institution: { type: 'string', example: 'Universitas Diponegoro' },
          address: { type: 'string', example: 'Jl. Prof. Soedarto, Tembalang, Semarang' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health & Monitoring'],
        summary: 'Cek status server & koneksi database Azure + Docker',
        responses: {
          200: {
            description: 'Server sehat dan minimal satu database terhubung',
          },
          503: {
            description: 'Koneksi seluruh database terputus',
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Registrasi akun peserta baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterInput' },
            },
          },
        },
        responses: {
          201: { description: 'Registrasi berhasil dan mengembalikan JWT token' },
          400: { description: 'Validasi gagal' },
          409: { description: 'Username sudah terdaftar' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Login akun peserta atau admin',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginInput' },
            },
          },
        },
        responses: {
          200: { description: 'Login berhasil dan mengembalikan JWT token' },
          401: { description: 'Username atau password salah' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Ambil profil user yang sedang login',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Data profil user aktif' },
          401: { description: 'Token tidak ditemukan' },
        },
      },
    },
    '/api/lomba': {
      get: {
        tags: ['Lomba & Tiket'],
        summary: 'Ambil daftar lomba yang tersedia',
        parameters: [
          {
            name: 'include_inactive',
            in: 'query',
            required: false,
            schema: { type: 'boolean' },
            description: 'Set true untuk menyertakan lomba yang sedang dinonaktifkan (untuk Admin)',
          },
        ],
        responses: {
          200: { description: 'Daftar lomba berhasil diambil' },
        },
      },
      post: {
        tags: ['Lomba & Tiket'],
        summary: 'Tambah lomba baru (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LombaInput' },
            },
          },
        },
        responses: {
          201: { description: 'Lomba berhasil ditambahkan' },
          403: { description: 'Bukan role admin' },
        },
      },
    },
    '/api/lomba/{id}': {
      get: {
        tags: ['Lomba & Tiket'],
        summary: 'Ambil detail satu lomba berdasarkan ID',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        responses: {
          200: { description: 'Detail lomba ditemukan' },
          404: { description: 'Lomba tidak ditemukan' },
        },
      },
      put: {
        tags: ['Lomba & Tiket'],
        summary: 'Edit informasi lomba atau ubah status aktif/nonaktif (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LombaInput' },
            },
          },
        },
        responses: {
          200: { description: 'Lomba berhasil diperbarui' },
          404: { description: 'Lomba tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Lomba & Tiket'],
        summary: 'Hapus lomba beserta pendaftar terkait (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        responses: {
          200: { description: 'Lomba berhasil dihapus' },
          404: { description: 'Lomba tidak ditemukan' },
        },
      },
    },
    '/api/pendaftaran': {
      post: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Daftar lomba & terbitkan kode tiket unik (Database Transaction)',
        description:
          'Menggunakan `BEGIN ... FOR UPDATE ... COMMIT`: mengecek status aktif & kuota, mencegah duplikasi user pada lomba yang sama, menerbitkan `confirmation_code`, dan mengurangi `available_quota` sebesar 1.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PendaftaranInput' },
            },
          },
        },
        responses: {
          201: { description: 'Pendaftaran berhasil dan tiket terbit' },
          400: { description: 'Kuota habis atau form tidak lengkap' },
          409: { description: 'User sudah pernah mendaftar di lomba ini' },
        },
      },
    },
    '/api/pendaftaran/my': {
      get: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Lihat daftar tiket milik user yang sedang login',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Daftar riwayat tiket user' },
        },
      },
    },
    '/api/pendaftaran/user/{userId}': {
      get: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Lihat riwayat pendaftaran berdasarkan ID User',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'userId',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 2 },
          },
        ],
        responses: {
          200: { description: 'Riwayat pendaftaran user' },
          403: { description: 'Akses ditolak' },
        },
      },
    },
    '/api/pendaftaran/all': {
      get: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Ambil seluruh data pendaftar dari semua lomba (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Seluruh data pendaftar berhasil diambil' },
          403: { description: 'Khusus Admin' },
        },
      },
    },
    '/api/pendaftaran/verify/{code}': {
      get: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Verifikasi validitas kode tiket konfirmasi (Publik)',
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            schema: { type: 'string', example: 'REG-42E0D6' },
          },
        ],
        responses: {
          200: { description: 'Tiket valid dan terverifikasi' },
          404: { description: 'Kode tiket tidak ditemukan' },
        },
      },
    },
    '/api/pendaftaran/{id}': {
      put: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Edit data peserta terdaftar (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  user_name: { type: 'string', example: 'Budi Santoso' },
                  email: { type: 'string', example: 'budi@gmail.com' },
                  phone: { type: 'string', example: '081234567890' },
                  gender: { type: 'string', example: 'Laki-laki' },
                  id_number: { type: 'string', example: '3374011201040001' },
                  birth_info: { type: 'string', example: 'Semarang, 12 Januari 2004' },
                  institution: { type: 'string', example: 'Universitas Diponegoro' },
                  address: { type: 'string', example: 'Semarang' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Data pendaftar berhasil diperbarui' },
          404: { description: 'Pendaftaran tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Pendaftaran Peserta'],
        summary: 'Hapus pendaftar & kembalikan +1 kuota lomba (Khusus Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        responses: {
          200: { description: 'Pendaftar dihapus dan kuota dikembalikan' },
          404: { description: 'Pendaftaran tidak ditemukan' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;
