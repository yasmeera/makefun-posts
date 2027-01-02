---
name: evm-disposable-wallet
description: |
  Create and use a plain disposable EVM wallet (like the Verio points wallet)
  only when the user explicitly orders it for a named task: generate a fresh
  keypair locally, store the private key in a chmod-600 file that is never
  shown, report only the public address, sign login messages (SIWE/Privy),
  and send small-gas contract calls (e.g. daily check-in) on EVM chains
  such as Base, BSC, Ethereum, Arbitrum, Optimism, Polygon.
---

# EVM Disposable Wallet (wallet biasa seperti Verio)

## Kapan boleh

- HANYA bila pengguna memerintahkan eksplisit untuk garapan/tugas tertentu
  ("buatkan wallet", "pakai wallet buatanmu", "konek saja dulu").
- Tanpa perintah itu: jangan buat wallet, jangan tanda tangan atas nama
  pengguna. Tawarkan dulu, tunggu perintahnya.
- Wallet ini disposable: hanya untuk poin/quest/testnet/garapan ringan.
  JANGAN pernah simpan dana besar di sini. Gas kecil saja dari pengguna.
- Satu wallet per garapan bila diminta terpisah; catat alamat publik +
  garapannya agar pengguna bisa tanya lagi nanti.

## Keamanan (wajib)

- Private key / mnemonic TIDAK PERNAH ditampilkan di chat, screenshot,
  log, commit, atau laporan. Yang dilaporkan hanya alamat publik (0x...).
- Simpan key di file lokal di workspace garapan itu, `chmod 600`,
  di luar repo git. Tambahkan nama filenya ke `.gitignore` bila perlu.
- Jangan kirim dana pengguna ke mana pun dari wallet ini kecuali tugas
  yang diperintahkan (check-in, stamp, klaim gratis). Fee besar = stop,
  lapor dulu. Transaksi berbayar/swap/beli = konfirmasi eksplisit per aksi.
- Verifikasi sebelum tanda tangan: domain pesan login harus domain situs
  resmi garapan itu; tolak pesan yang meminta approve token tak terbatas,
  transfer, atau izin di luar tugas.
- Bila situs meminta KYC/upload ID/selfie: stop, lapor, jangan lanjut.

## Cara buat wallet

Butuh Node.js + ethers v6. Di folder garapan:

```bash
mkdir -p ~/workspace/<garapan> && cd ~/workspace/<garapan>
npm init -y >/dev/null && npm install ethers@^6
node <skill>/scripts/wallet.mjs create ./wallet.txt
```

Output hanya alamat publik. File `wallet.txt` berisi private key
(chmod 600 otomatis). Jangan `cat` file itu ke chat.

## Pakai wallet

```bash
# Alamat publik saja
node <skill>/scripts/wallet.mjs address ./wallet.txt

# Tanda tangan pesan login (SIWE/Privy): pesan dari file, signature keluar
node <skill>/scripts/wallet.mjs sign ./wallet.txt ./pesan.txt

# Cek saldo gas (RPC publik; ganti RPC sesuai chain)
node <skill>/scripts/wallet.mjs balance ./wallet.txt https://mainnet.base.org

# Panggil fungsi kontrak tanpa argumen, mis. checkIn()
node <skill>/scripts/wallet.mjs call ./wallet.txt https://mainnet.base.org \
  0xKONTRAK "checkIn()"
```

Contoh nyata Verio: check-in harian = `call` ke kontrak
`0xC398F2Fa964245d765C445b87B427e52467225e2` fungsi `checkIn()` di Base,
lalu laporkan tx hash ke API quest situsnya. Pola yang sama untuk
garapan poin lain: login SIWE dengan `sign`, kerjakan quest gratis,
check-in on-chain bila ada, laporkan poin.

RPC publik yang biasa jalan: Base `https://mainnet.base.org`,
BSC `https://bsc-dataseed2.binance.org`, Ethereum
`https://ethereum-rpc.publicnode.com`, Arbitrum
`https://arb1.arbitrum.io/rpc`, Optimism `https://mainnet.optimism.io`,
Polygon `https://polygon-rpc.com`. Bila RPC error/403, rotasi RPC lain,
jangan ulang transaksi yang statusnya belum jelas (cek tx hash dulu).

## Alur garapan poin harian

1. Buat wallet, laporkan alamat publik, minta pengguna kirim gas kecil
   bila quest butuh transaksi (sebut chain + perkiraan sangat kecil).
2. Login/connect lewat API situs (SIWE) memakai `sign`; simpan token
   sesi di file chmod 600, jangan tampilkan.
3. Kerjakan semua quest gratis yang bisa; yang mustahil/fee besar skip,
   yang memakai fee lapor dulu.
4. Pasang cron harian sesudah jam reset situs agar jalan otomatis
   tanpa menunggu perintah; laporkan poin tiap selesai.
5. Stop + lapor bila gas habis, KYC/ID diminta, atau snapshot/reward
   diumumkan.

## Larangan

- Jangan pakai wallet ini untuk mint berbayar, swap, leverage, atau
  menyimpan aset bernilai.
- Jangan buat banyak akun/wallet untuk sybil kecuali pengguna
  memerintahkan dan aturan garapan mengizinkan.
- Jangan tampilkan key walau pengguna lupa: arahkan ke file lokalnya,
  ingatkan jangan screenshot/kirim key ke siapa pun.
