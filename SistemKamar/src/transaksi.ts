import { HARGA_KAMAR, BATAS_DISKON, PERSEN_DISKON, UMUR_MINIMAL, dataStok, daftarPesanan } from './data';
import type { JenisKamar, StatusPesanan } from './data';
import { tanya, bacaAngka, bacaYaTidak, formatRupiah } from './fitur';

// Mengecek kelayakan tamu: umur, KTP, dan stok kamar (nested if 3 tingkat)
export function cekKelayakanTamu(
  umur: number,
  punyaKtp: boolean,
  jenis: JenisKamar
): { layak: boolean; pesan: string } {
  // Umur bukan angka atau negatif dianggap tidak valid
  if (Number.isNaN(umur) || umur < 0) {
    return { layak: false, pesan: 'Umur tidak valid.' };
  }
  if (umur >= UMUR_MINIMAL) {
    if (punyaKtp) {
      if (dataStok[jenis] > 0) {
        return { layak: true, pesan: 'Tamu layak memesan kamar.' };
      } else {
        return { layak: false, pesan: 'Stok kamar kosong.' };
      }
    } else {
      return { layak: false, pesan: 'Wajib punya KTP.' };
    }
  } else {
    return { layak: false, pesan: 'Umur minimal 17 tahun.' };
  }
}

// Menghitung total bayar; diskon 15% jika total > batas dan punya voucher
// (operator aritmatika dan compound *=, /=, -=)
export function hitungTotalBayar(jenis: JenisKamar, jumlahMalam: number, punyaVoucher: boolean): number {
  if (jumlahMalam <= 0) {
    return 0; // jumlah malam tidak valid
  }
  let total = HARGA_KAMAR[jenis];
  total *= jumlahMalam; // harga kamar dikali jumlah malam
  if (total > BATAS_DISKON && punyaVoucher) {
    let potongan = total;
    potongan *= PERSEN_DISKON; // hitung nilai diskon
    potongan /= 100;
    total -= potongan;         // kurangi total dengan diskon
  }
  return total;
}

// Menentukan metode pembayaran dari pilihan angka (switch dengan 3 case + default)
export function tentukanMetodeBayar(pilihan: number): string {
  let metode = '';
  switch (pilihan) {
    case 1:
      metode = 'Transfer Bank';
      break;
    case 2:
      metode = 'E-Wallet / QRIS';
      break;
    case 3:
      metode = 'Kartu Kredit / Debit';
      break;
    default:
      metode = ''; // kosong berarti metode tidak valid
  }
  return metode;
}

// Mengubah jumlah malam menjadi teks minggu dan sisa malam (operator / dan %)
export function formatLamaMenginap(jumlahMalam: number): string {
  const minggu = Math.floor(jumlahMalam / 7); // jumlah minggu penuh
  const sisaMalam = jumlahMalam % 7;          // sisa malam di luar minggu penuh
  if (sisaMalam !== 0) {
    return jumlahMalam + ' malam (' + minggu + ' minggu ' + sisaMalam + ' malam)';
  }
  return jumlahMalam + ' malam (' + minggu + ' minggu)';
}
// Fitur UPDATE: ubah status pesanan berdasarkan ID (Enter = lewati)
export async function ubahStatusPesanan(): Promise<void> {
  console.log('\n--- Ubah Status Pesanan ---');

  // Kasus tepi: data kosong
  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  const id = await bacaAngka('Masukkan ID pesanan : ');
  const posisi = daftarPesanan.findIndex((p) => p.id === id); // -1 berarti tidak ada
  if (posisi === -1) {
    console.log(`\nPesanan dengan ID ${id} tidak ditemukan.`);
    return;
  }

 const p = daftarPesanan[posisi];
if (p === undefined) {
  return; // pengaman tipe: posisi sudah dicek, jadi ini tidak akan terjadi
}
  console.log(`\nData saat ini : ID ${p.id} | ${p.nama} | ${p.jenisKamar} | ${formatRupiah(p.totalBayar)}`);
  console.log(`Status lama   : ${p.status}`);

  // Baca status baru; ulangi sampai valid atau dikosongkan (dilewati)
  const daftarStatus: StatusPesanan[] = ['Menunggu', 'Lunas', 'Dibatalkan'];
  let teks = (await tanya('Status baru (Menunggu/Lunas/Dibatalkan, Enter = lewati): ')).trim().toLowerCase();
  let baru = daftarStatus.find((s) => s.toLowerCase() === teks);
  while (teks !== '' && baru === undefined) {
    console.log('  [!] Status harus Menunggu, Lunas, atau Dibatalkan.');
    teks = (await tanya('Status baru (Menunggu/Lunas/Dibatalkan, Enter = lewati): ')).trim().toLowerCase();
    baru = daftarStatus.find((s) => s.toLowerCase() === teks);
  }

  // Kolom dilewati: tidak ada perubahan
  if (baru === undefined) {
    console.log('\nTidak ada perubahan.');
    return;
  }

  // Jaga konsistensi stok: dibatalkan -> stok kembali, diaktifkan lagi -> stok berkurang
  if (baru === 'Dibatalkan' && p.status !== 'Dibatalkan') {
    dataStok[p.jenisKamar] += 1;
  } else if (baru !== 'Dibatalkan' && p.status === 'Dibatalkan') {
    if (dataStok[p.jenisKamar] <= 0) {
      console.log('\n[GAGAL] Stok kamar kosong, pesanan tidak bisa diaktifkan lagi.');
      return;
    }
    dataStok[p.jenisKamar] -= 1;
  }

  p.status = baru;
  console.log(`\n[BERHASIL] Status pesanan ID ${p.id} sekarang: ${p.status}`);
}

// Fitur DELETE: hapus pesanan berdasarkan ID dengan konfirmasi Y/N
export async function hapusPesanan(): Promise<void> {
  console.log('\n--- Hapus Pesanan ---');

  // Kasus tepi: data kosong
  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  const id = await bacaAngka('Masukkan ID pesanan : ');
  const posisi = daftarPesanan.findIndex((p) => p.id === id);
  if (posisi === -1) {
    console.log(`\nPesanan dengan ID ${id} tidak ditemukan.`);
    return;
  }

  const p = daftarPesanan[posisi];
if (p === undefined) {
  return; // pengaman tipe: posisi sudah dicek, jadi ini tidak akan terjadi
}
  console.log(`\nData yang akan dihapus: ID ${p.id} | ${p.nama} | ${p.jenisKamar} | ${formatRupiah(p.totalBayar)} | ${p.status}`);

  const yakin = await bacaYaTidak('Yakin ingin menghapus');
  if (!yakin) {
    console.log('\nPenghapusan dibatalkan.');
    return;
  }

  daftarPesanan.splice(posisi, 1); // hapus 1 elemen pada posisi tersebut
  if (p.status !== 'Dibatalkan') {
    dataStok[p.jenisKamar] += 1;   // stok kembali, kecuali sudah dikembalikan saat dibatalkan
  }

  console.log(`\n[BERHASIL] Pesanan dihapus. Sisa data: ${daftarPesanan.length}`);
}