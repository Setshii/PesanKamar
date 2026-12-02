import * as readline from 'readline';
import type { PesananHotel, JenisKamar } from './data';
import { daftarPesanan, dataStok, HARGA_KAMAR } from './data';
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
async function bacaTeks(pertanyaan: string): Promise<string> {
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
async function bacaAngka(pertanyaan: string): Promise<number> {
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
async function bacaYaTidak(pertanyaan: string): Promise<boolean> {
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

// Fitur READ: menampilkan seluruh pesanan (for...of) + detail berdasarkan ID (.find)
export async function lihatSemuaPesanan(): Promise<void> {
  console.log('\n--- Daftar Semua Pesanan ---');

  if (daftarPesanan.length === 0) {
    console.log('Belum ada data pesanan.');
    return;
  }

  for (const p of daftarPesanan) {
    console.log(
      `ID ${p.id} | ${p.nama} | Kamar: ${p.jenisKamar} (${formatLamaMenginap(p.jumlahMalam)}) | Total: Rp${p.totalBayar} | Status: ${p.status}`
    );
  }
  console.log(`Total pesanan tercatat: ${daftarPesanan.length}`);

  const lihatDetail = await bacaYaTidak('\nLihat detail pesanan berdasarkan ID?');
  if (lihatDetail) {
    const idCari = await bacaAngka('Masukkan ID pesanan: ');
    const detail = cariPesananById(daftarPesanan, idCari);
    if (detail) {
      cetakGaris(42, '-');
      console.log(`Detail Pesanan ID : ${detail.id}`);
      console.log(`Nama Pengunjung   : ${detail.nama}`);
      console.log(`No HP             : ${detail.noHp}`);
      console.log(`Umur              : ${detail.umur} tahun`);
      console.log(`Jenis Kamar       : ${detail.jenisKamar}`);
      console.log(`Lama Menginap     : ${formatLamaMenginap(detail.jumlahMalam)}`);
      console.log(`Metode Pembayaran : ${detail.metodeBayar}`);
      console.log(`Total Awal        : Rp${detail.totalAwal}`);
      console.log(`Total Bayar       : Rp${detail.totalBayar}`);
      console.log(`Status Pesanan    : ${detail.status}`);
      cetakGaris(42, '-');
    }
  }
}
