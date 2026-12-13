<script lang="ts">
  import Seo from '#lib/components/Seo.svelte';
</script>

<Seo
  title="Kebijakan privasi - JIPO Forum"
  description="Kebijakan privasi JIPO Forum: data seminimal mungkin."
  path="/privacy"
/>

<header class="border-b border-line pb-5">
  <h1 class="text-3xl font-semibold tracking-tight">Kebijakan privasi</h1>
  <p class="mt-2 text-sm leading-6 text-muted">Terakhir diperbarui: Desember 2026.</p>
</header>

<div class="prose-jipo mt-8 max-w-3xl">
  <h2>Prinsip</h2>
  <p>
    Kami mengumpulkan data seminimal mungkin: akun (email, username, nama tampilan), konten yang
    kamu tulis, dan laporan moderasi. Tidak ada pelacakan iklan pada tahap ini.
  </p>

  <h2>Data publik vs privat</h2>
  <ul>
    <li>
      <strong>Publik:</strong> username, nama tampilan, bio, tautan yang kamu isi sendiri, diskusi dan
      balasan berstatus published.
    </li>
    <li>
      <strong>Privat:</strong> email, token sesi, draft, dan antrean moderasi. Email tidak pernah ditampilkan
      di profil publik, metadata, atau sitemap.
    </li>
  </ul>

  <h2>Keamanan</h2>
  <p>
    Password disimpan dalam bentuk hash (tidak pernah plaintext). Token sesi hanya dikirim melalui
    HTTPS dalam cookie <code>HttpOnly</code>. Log aplikasi tidak mencatat password, token, atau
    secret.
  </p>

  <h2>Analitik</h2>
  <p>
    Kami memakai analitik yang privacy-friendly (mis. Umami self-hosted) tanpa cookie pelacakan dan
    tanpa profil perilaku. Analitik hanya aktif bila dikonfigurasi di environment produksi dan tidak
    pernah mengirim isi diskusi, email, atau token ke pihak analitik.
  </p>

  <h2>Hak kamu</h2>
  <p>
    Kamu dapat memperbarui profil kapan pun melalui halaman Profil saya, menghapus konten milikmu
    sendiri, dan keluar dari semua sesi dengan menekan Keluar. Untuk penghapusan akun, hubungi
    kontak di bawah.
  </p>

  <h2>Kontak</h2>
  <p>
    Pertanyaan privasi atau banding moderasi: hubungi tim melalui kanal kontak resmi yang diumumkan
    maintainer sebelum beta publik. (Placeholder — maintainer wajib mengisi alamat kontak nyata
    sebelum launch.)
  </p>
</div>
