import { tanya, tutupInput, cetakGaris, tambahPesanan, lihatSemuaPesanan, lihatDetailPesanan } from './fitur';
import { ubahStatusPesanan, hapusPesanan } from './transaksi';

import { muatData, simpanData } from './data';


// Menampilkan daftar pilihan menu utama
function tampilkanMenu(): void {
  console.log('');
  cetakGaris(42, '=');
  console.log('   SISTEM PEMESANAN KAMAR HOTEL');
  cetakGaris(42, '=');
  console.log('1. Pesan kamar (Create)');
  console.log('2. Lihat semua pesanan (Read)');
  console.log('3. Ubah status pesanan (Update)');
  console.log('4. Hapus pesanan (Delete)');
  console.log('5. Cari pesanan (Search)');
  console.log('0. Keluar');
}

// Placeholder fitur yang belum dikerjakan (diisi pada progress berikutnya)
function belumTersedia(fitur: string): void {
  console.log(`\nFitur ${fitur} belum tersedia (dikerjakan pada progress berikutnya).`);
}

// Submenu Read: pilih lihat semua atau detail berdasarkan ID
async function menuLihat(): Promise<void> {
  console.log('\n1) Lihat semua pesanan');
  console.log('2) Lihat detail pesanan berdasarkan ID');
  const pilihan = (await tanya('Pilih: ')).trim();
  switch (pilihan) {
    case '1':
      lihatSemuaPesanan();
      break;
    case '2':
      await lihatDetailPesanan();
      break;
    default:
      console.log('\nPilihan tidak valid.');
  }
}

// Menu utama berulang sampai pengguna memilih keluar (while + switch)
async function menuUtama(): Promise<void> {
  let jalan = true;
  while (jalan) {
    tampilkanMenu();
    const pilihan = (await tanya('Pilih menu: ')).trim();
    switch (pilihan) {
      case '1':
        await tambahPesanan();
        break;
      case '2':
        await menuLihat(); // buka submenu Read
        break;
      await menuLihat(); // buka submenu Read
      break;
      case '3':
        await ubahStatusPesanan();
        break;
      case '4':
        await hapusPesanan();
        break;
      case '5':
        belumTersedia('Cari pesanan');
        break;
      case '0':
        console.log('\nTerima kasih. Program selesai.');
        jalan = false; // hentikan perulangan menu
        break;
      default:
        console.log('\nPilihan menu tidak valid, silakan coba lagi.');
    }
    simpanData(); // simpan otomatis setelah setiap aksi menu
  }
  tutupInput(); // tutup pembacaan input
}

// Titik masuk program: muat data tersimpan dulu, lalu jalankan menu
muatData();
menuUtama();