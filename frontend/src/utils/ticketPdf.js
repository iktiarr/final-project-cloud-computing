import { jsPDF } from 'jspdf';

/**
 * Menghasilkan dan mengunduh E-Ticket resmi berbentuk file PDF rapi
 */
export function generateTicketPdf(reg, fallbackUserName = '') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  const participantName = reg.user_name || fallbackUserName || '-';
  const eventTitle = reg.lomba_title || 'Acara MyTicket';
  const confirmationCode = reg.confirmation_code || '-';
  const eventDateStr = reg.lomba_event_date
    ? new Date(reg.lomba_event_date).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '-';
  const registeredAtStr = reg.created_at
    ? new Date(reg.created_at).toLocaleString('id-ID')
    : '-';

  // 1. Header Banner Dark Slate
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(margin, 18, contentWidth, 34, 4, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('MyTicket', margin + 10, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(165, 180, 252); // indigo-300
  doc.text('BUKTI E-TICKET RESMI & KONFIRMASI KEPESERTAAN', margin + 10, 41);

  // Badge Terverifikasi di Header Kanan
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.roundedRect(pageWidth - margin - 42, 27, 32, 9, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('TERKONFIRMASI', pageWidth - margin - 26, 33, { align: 'center' });

  // 2. Kotak Utama Detail Acara & Kode Tiket
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, 58, contentWidth, 162, 4, 4, 'S');

  // Kotak Kode Konfirmasi Menonjol
  doc.setFillColor(238, 242, 255); // indigo-50
  doc.roundedRect(margin + 10, 66, contentWidth - 20, 26, 3, 3, 'F');

  doc.setTextColor(79, 70, 229); // indigo-600
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('KODE KONFIRMASI TIKET', pageWidth / 2, 74, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(30, 27, 75); // indigo-950
  doc.text(confirmationCode, pageWidth / 2, 85, { align: 'center' });

  // Nama Acara & Jadwal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('NAMA ACARA / KOMPETISI', margin + 10, 104);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const splitTitle = doc.splitTextToSize(eventTitle, contentWidth - 20);
  doc.text(splitTitle, margin + 10, 111);

  const nextYAfterTitle = 111 + splitTitle.length * 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tanggal Pelaksanaan: ${eventDateStr}`, margin + 10, nextYAfterTitle + 2);

  // Garis Putus-putus Pemisah
  const dividerY = nextYAfterTitle + 9;
  doc.setDrawColor(203, 213, 225);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(margin + 10, dividerY, pageWidth - margin - 10, dividerY);
  doc.setLineDashPattern([], 0);

  // 3. Detail Data Peserta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('DATA IDENTITAS PESERTA', margin + 10, dividerY + 10);

  const rows = [
    ['Nama Lengkap', participantName],
    ['Nomor Identitas', reg.id_number || '-'],
    ['Jenis Kelamin', reg.gender || '-'],
    ['Tempat, Tanggal Lahir', reg.birth_info || '-'],
    ['Asal Institusi', reg.institution || '-'],
    ['Email Aktif', reg.email || '-'],
    ['No. WhatsApp / HP', reg.phone || '-'],
    ['Alamat Domisili', reg.address || '-'],
    ['Waktu Pendaftaran', registeredAtStr],
  ];

  let currentY = dividerY + 18;
  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(label, margin + 10, currentY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    const wrappedVal = doc.splitTextToSize(`:  ${val}`, contentWidth - 68);
    doc.text(wrappedVal, margin + 56, currentY);

    currentY += Math.max(7, wrappedVal.length * 5);
  });

  // 4. Catatan Registrasi Ulang di Bawah
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, 228, contentWidth, 24, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Petunjuk Registrasi Ulang:', margin + 8, 236);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Tunjukkan Kode Konfirmasi Tiket pada dokumen PDF ini kepada petugas di meja registrasi saat acara berlangsung.',
    margin + 8,
    243
  );

  const safeCode = confirmationCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`E-Ticket-${safeCode || 'MyTicket'}.pdf`);
}
