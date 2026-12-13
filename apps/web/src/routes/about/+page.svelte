<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
</script>

<Seo
  title="Tentang - JIPO Forum"
  description="Tentang JIPO Forum: ruang diskusi publik untuk engineer Indonesia dengan prinsip public read, member write."
  path="/about"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Tentang JIPO Forum</h1>
  <p class="mt-2 max-w-2xl text-sm leading-6 text-muted">
    Ruang diskusi publik untuk ekosistem software engineering Indonesia. Pengetahuan teknis layak
    ditemukan kembali, bukan tenggelam di grup chat.
  </p>
</header>

<div class="prose-jipo mt-8 max-w-3xl">
  <h2>Prinsip</h2>
  <ul>
    <li>
      <strong>Public read, member write</strong> - membaca tidak membutuhkan akun, menulis membutuhkan
      akun anggota.
    </li>
    <li>
      <strong>Pengetahuan di atas engagement</strong> - kualitas diskusi lebih penting daripada jumlah
      reaksi.
    </li>
    <li>
      <strong>Dapat dicari secara default</strong> - diskusi publik yang layak dapat diindeks mesin pencari.
    </li>
    <li>
      <strong>Budaya rekayasa yang saling menghormati</strong> - kritik teknis boleh tajam, serangan personal
      tidak.
    </li>
    <li><strong>Sadar privasi</strong> - data yang dikumpulkan seminimal mungkin.</li>
  </ul>

  <h2>Aturan komunitas</h2>
  <p>
    Ringkasnya: kritik ide, bukan orangnya; sertakan konteks teknis; tanpa spam; tanpa data rahasia;
    hormati lisensi. Selengkapnya di
    <a href="/guidelines">Pedoman komunitas</a>.
  </p>

  <h2>Moderasi</h2>
  <p>
    Laporan ditinjau moderator dengan tindakan bertingkat: permintaan perbaikan, penyembunyian
    konten, penguncian diskusi, hingga pembatasan akun. Setiap tindakan moderasi dicatat dengan
    alasan pada audit log internal. Moderator juga tunduk pada audit.
  </p>

  <h2>Kontak dan banding</h2>
  <p>
    Jika kontenmu dimoderasi dan kamu keberatan, ajukan banding melalui kanal kontak resmi komunitas
    (alamat kontak ditentukan maintainer sebelum beta publik). Sertakan tautan konten, alasan
    banding, dan perbaikan yang kamusulkan. Banding ditinjau moderator lain atau admin — bukan
    moderator yang mengambil tindakan awal bila memungkinkan.
  </p>

  <h2>Dokumen</h2>
  <ul>
    <li><a href="/guidelines">Pedoman komunitas</a></li>
    <li><a href="/privacy">Kebijakan privasi</a></li>
    <li><a href="/terms">Syarat penggunaan</a></li>
  </ul>

  <h2>Privasi</h2>
  <p>
    Email hanya dipakai untuk autentikasi dan dikelola oleh penyedia identitas; email tidak pernah
    ditampilkan pada profil publik. Profil publik berisi nama tampilan, username, bio opsional, dan
    tautan yang kamu pilih sendiri.
  </p>

  <h2>Rancangan teknis</h2>
  <p>
    Dokumentasi produk, arsitektur, keamanan, dan keputusan teknis proyek ini tersimpan di folder
    <code>docs/</code> pada repositori - bukan di halaman ini. Halaman ini sengaja ringkas.
  </p>
</div>
