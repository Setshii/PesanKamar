import * as readline from 'readline';
import type { PesananHotel, JenisKamar } from './data';
import { daftarPesanan, dataStok, HARGA_KAMAR, hitungOmzet } from './data';
import { cekKelayakanTamu, hitungTotalBayar, tentukanMetodeBayar, formatLamaMenginap } from './transaksi';

// Membuat interface untuk membaca input dari terminal
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Fungsi pembantu: menampilkan pertanyaan lalu menunggu jawaban pengguna
export function tanya(pertanyaan: string): Promise<string> {
  return new Promise((selesai) => rl.question(pertanyaan, (jawaban) => selesai(jawaban)));
}

// Menutup pembacaan input saat program selesai
export function tutupInput(): void {
  rl.close();
}

// Mencetak garis pemisah sepanjang tertentu (for loop + operator compound +=)
export function cetakGaris(panjang: number, karakter: string): void {
  let garis = '';
  for (let i = 0; i < panjang; i++) {
    garis += karakter; // tambahkan satu karakter tiap putaran
  }
  console.log(garis);
}
// Membaca teks; mengulang sampai tidak kosong (validasi input kosong)
export async function bacaTeks(pertanyaan: string): Promise<string> {
  while (true) {
    const teks = (await tanya(pertanyaan)).trim();
    if (teks === '') {
      console.log('  [!] Input tidak boleh kosong.');
      continue;
    }
    return teks;
  }
}

// Membaca angka bulat >= 0; menolak kosong, NaN, negatif, dan desimal
export async function bacaAngka(pertanyaan: string): Promise<number> {
  while (true) {
    const teks = await bacaTeks(pertanyaan); // cek kosong dulu
    const angka = Number(teks);
    if (Number.isNaN(angka)) {
      console.log('  [!] Input harus berupa angka yang valid.');
    } else if (angka < 0) {
      console.log('  [!] Angka tidak boleh negatif.');
    } else if (!Number.isInteger(angka)) {
      console.log('  [!] Angka harus bilangan bulat.');
    } else {
      return angka;
    }
  }
}

// Membaca jawaban ya/tidak (y/n)
export async function bacaYaTidak(pertanyaan: string): Promise<boolean> {
  while (true) {
    const jawab = (await bacaTeks(pertanyaan + ' (y/n): ')).toLowerCase();
    if (jawab === 'y') return true;
    if (jawab === 'n') return false;
    console.log('  [!] Jawab dengan y atau n.');
  }
}

// Membaca ID yang belum dipakai (validasi duplikasi ID)
async function bacaIdUnik(): Promise<number> {
  while (true) {
    const id = await bacaAngka('ID pesanan        : ');
    if (id <= 0) {
      console.log('  [!] ID harus lebih dari 0.');
    } else if (daftarPesanan.some((p) => p.id === id)) {
      console.log(`  [!] ID ${id} sudah dipakai, gunakan ID lain.`);
    } else {
      return id;
    }
  }
}

// Fitur CREATE: input -> validasi -> push ke array
export async function tambahPesanan(): Promise<void> {
  console.log('\n--- Pesan Kamar Baru ---');

  const id = await bacaIdUnik();
  const nama = await bacaTeks('Nama pengunjung   : ');

  let noHp = await bacaTeks('No HP             : ');
  while (!/^\d{10,13}$/.test(noHp)) {
    console.log('  [!] No HP harus 10-13 digit angka.');
    noHp = await bacaTeks('No HP             : ');
  }

  const umur = await bacaAngka('Umur              : ');
  const punyaKtp = await bacaYaTidak('Punya KTP');

  let jenisInput = (await bacaTeks('Jenis kamar (standar/deluxe/vip): ')).toLowerCase();
  while (!(jenisInput in HARGA_KAMAR)) {
    console.log('  [!] Jenis kamar harus standar, deluxe, atau vip.');
    jenisInput = (await bacaTeks('Jenis kamar (standar/deluxe/vip): ')).toLowerCase();
  }
  const jenis = jenisInput as JenisKamar;

  // Cek kelayakan (umur, KTP, stok); batalkan tanpa crash jika tidak layak
  const kelayakan = cekKelayakanTamu(umur, punyaKtp, jenis);
  if (!kelayakan.layak) {
    console.log(`\n[DITOLAK] ${kelayakan.pesan}`);
    return;
  }

  let jumlahMalam = await bacaAngka('Jumlah malam      : ');
  while (jumlahMalam <= 0) {
    console.log('  [!] Jumlah malam minimal 1.');
    jumlahMalam = await bacaAngka('Jumlah malam      : ');
  }

  const punyaVoucher = await bacaYaTidak('Punya voucher');

  let metode = '';
  while (metode === '') {
    console.log('Metode bayar: 1) Transfer Bank  2) E-Wallet/QRIS  3) Kartu Kredit/Debit');
    metode = tentukanMetodeBayar(await bacaAngka('Pilih metode      : '));
    if (metode === '') console.log('  [!] Pilihan metode tidak valid.');
  }

  const pesananBaru: PesananHotel = {
    id,
    nama,
    noHp,
    umur,
    punyaKtp,
    jenisKamar: jenis,
    jumlahMalam,
    metodeBayar: metode,
    status: 'Menunggu',
    totalAwal: HARGA_KAMAR[jenis] * jumlahMalam,
    totalBayar: hitungTotalBayar(jenis, jumlahMalam, punyaVoucher),
  };

  daftarPesanan.push(pesananBaru); // simpan ke array dengan push
  dataStok[jenis] -= 1;            // kurangi stok kamar

  console.log('\n[BERHASIL] Pesanan ditambahkan.');
  console.log(`ID ${pesananBaru.id} | ${pesananBaru.nama} | ${jenis} | ${formatLamaMenginap(jumlahMalam)}`);
  console.log(`Total bayar: Rp${pesananBaru.totalBayar} | Total data: ${daftarPesanan.length}`);
}
// Mencari satu pesanan berdasarkan id (array .find); hasil undefined jika tidak ada
export function cariPesananById(daftar: PesananHotel[], id: number): PesananHotel | undefined {
  const hasil = daftar.find((p) => p.id === id);
  if (!hasil) {
    console.log(`\nPesanan dengan ID ${id} tidak ditemukan.`); // pesan jika id tidak ada
  }
  return hasil;
}

// Memformat angka menjadi teks rupiah, contoh: 1500000 -> Rp1.500.000
export function formatRupiah(nilai: number): string {
  return 'Rp' + nilai.toLocaleString('id-ID'); // pemisah ribuan gaya Indonesia
}

// Fitur READ (1): menampilkan seluruh pesanan dalam format rapi
export function lihatSemuaPesanan(): void {
  console.log('\n--- Daftar Semua Pesanan ---');

  // Kasus tepi: data kosong -> tampilkan pesan khusus lalu berhenti
  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  cetakGaris(74, '-');
  console.log('ID | Nama               | Kamar    | Malam    | Total Bayar  | Status');
  cetakGaris(74, '-');

  // Perulangan for...of: ambil tiap pesanan satu per satu dari array
  for (const p of daftarPesanan) {
    console.log(
      `${String(p.id).padEnd(2)} | ${p.nama.padEnd(18)} | ${p.jenisKamar.padEnd(8)} | ${(p.jumlahMalam + ' mlm').padEnd(8)} | ${formatRupiah(p.totalBayar).padEnd(12)} | ${p.status}`
    );
  }

  cetakGaris(74, '-');
  console.log(`Total data : ${daftarPesanan.length} pesanan`);
  console.log(`Omzet (Lunas): ${formatRupiah(hitungOmzet(daftarPesanan))}`);
}
// Fitur READ (2): menampilkan detail lengkap satu pesanan berdasarkan ID
export async function lihatDetailPesanan(): Promise<void> {
  console.log('\n--- Detail Pesanan ---');

  // Kasus tepi: data kosong
  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  const id = await bacaAngka('Masukkan ID pesanan : ');
  const p = cariPesananById(daftarPesanan, id); // memakai array.find

  // Jika ID tidak ada, pesan sudah dicetak oleh cariPesananById
  if (p === undefined) {
    return;
  }

  console.log('');
  cetakGaris(40, '-');
  console.log(`ID            : ${p.id}`);
  console.log(`Nama          : ${p.nama}`);
  console.log(`No HP         : ${p.noHp}`);
  console.log(`Umur          : ${p.umur} tahun`);
  console.log(`Punya KTP     : ${p.punyaKtp ? 'Ya' : 'Tidak'}`);
  console.log(`Jenis kamar   : ${p.jenisKamar}`);
  console.log(`Lama menginap : ${formatLamaMenginap(p.jumlahMalam)}`);
  console.log(`Metode bayar  : ${p.metodeBayar}`);
  console.log(`Status        : ${p.status}`);
  console.log(`Total awal    : ${formatRupiah(p.totalAwal)}`);
  console.log(`Total bayar   : ${formatRupiah(p.totalBayar)}`);
  cetakGaris(40, '-');
}
// Fitur SEARCH: mencari pesanan berdasarkan kata kunci nama + filter status menggunakan .filter()
export async function cariPesanan(): Promise<void> {
  console.log('\n--- Cari Pesanan ---');

  // Kasus tepi: data kosong
  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  // Input kata kunci nama (boleh kosong untuk menampilkan semua nama)
  const kataKunci = (await tanya('Kata kunci nama (Enter = semua): ')).trim().toLowerCase();

  // Input filter status (boleh kosong; jika diisi wajib valid)
  const daftarStatus = ['Menunggu', 'Lunas', 'Dibatalkan'] as const;
  let teksStatus = (await tanya('Filter status (Menunggu/Lunas/Dibatalkan, Enter = semua): ')).trim().toLowerCase();
  let filterStatus = daftarStatus.find((s) => s.toLowerCase() === teksStatus);

  while (teksStatus !== '' && filterStatus === undefined) {
    console.log('  [!] Status harus Menunggu, Lunas, atau Dibatalkan.');
    teksStatus = (await tanya('Filter status (Menunggu/Lunas/Dibatalkan, Enter = semua): ')).trim().toLowerCase();
    filterStatus = daftarStatus.find((s) => s.toLowerCase() === teksStatus);
  }

  // Saring data menggunakan array.filter()
  const hasil = daftarPesanan.filter((p) => {
    const cocokNama = kataKunci === '' || p.nama.toLowerCase().includes(kataKunci);
    const cocokStatus = filterStatus === undefined || p.status === filterStatus;
    return cocokNama && cocokStatus;
  });

  // Jika tidak ada data yang cocok
  if (hasil.length === 0) {
    console.log('\nTidak ada pesanan yang cocok dengan kriteria pencarian.');
    return;
  }

  // Tampilkan tabel hasil pencarian
  console.log('');
  cetakGaris(74, '-');
  console.log('ID | Nama               | Kamar    | Malam    | Total Bayar  | Status');
  cetakGaris(74, '-');
  for (const p of hasil) {
    console.log(
      `${String(p.id).padEnd(2)} | ${p.nama.padEnd(18)} | ${p.jenisKamar.padEnd(8)} | ${(p.jumlahMalam + ' mlm').padEnd(8)} | ${formatRupiah(p.totalBayar).padEnd(12)} | ${p.status}`
    );
  }
  cetakGaris(74, '-');
  console.log(`Ditemukan : ${hasil.length} pesanan`);
}