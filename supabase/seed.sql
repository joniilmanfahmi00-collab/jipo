-- ---------------------------------------------------------------------------
-- Seed kategori & tag dasar (idempotent).
-- Tidak berisi konten anggota. Untuk data demo lokal, lihat seed TS di API.
-- ---------------------------------------------------------------------------

insert into public.categories (slug, name, description, position)
values
  ('backend-engineering', 'Backend Engineering', 'API, service, bahasa pemrograman, dan rekayasa sisi server.', 1),
  ('frontend-engineering', 'Frontend Engineering', 'UI, browser, framework, aksesibilitas, dan performa web.', 2),
  ('mobile-engineering', 'Mobile Engineering', 'Android, iOS, dan cross-platform mobile development.', 3),
  ('devops-platform-engineering', 'DevOps & Platform Engineering', 'CI/CD, container, observability, dan platform internal.', 4),
  ('cloud-infrastructure', 'Cloud & Infrastructure', 'Cloud provider, jaringan, Kubernetes, dan arsitektur infrastruktur.', 5),
  ('software-architecture', 'Software Architecture', 'Desain sistem, boundary modul, dan keputusan teknis jangka panjang.', 6),
  ('database-engineering', 'Database Engineering', 'PostgreSQL, desain skema, indexing, dan performa query.', 7),
  ('security-engineering', 'Security Engineering', 'AppSec, autentikasi, otorisasi, dan threat modeling.', 8),
  ('ai-engineering', 'AI Engineering', 'LLM, RAG, evaluasi model, dan integrasi AI yang bertanggung jawab.', 9),
  ('data-engineering', 'Data Engineering', 'Pipeline data, warehouse, kualitas data, dan analitik.', 10),
  ('quality-engineering-testing', 'Quality Engineering & Testing', 'Test automation, strategi pengujian, dan kualitas perangkat lunak.', 11),
  ('open-source', 'Open Source', 'Kontribusi, maintainership, lisensi, dan komunitas.', 12),
  ('career-industry', 'Career & Industry', 'Karier, wawancara, kompensasi, dan tren industri.', 13)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    position = excluded.position;

insert into public.tags (slug, name, description)
values
  ('typescript', 'TypeScript', 'JavaScript dengan tipe statis.'),
  ('svelte', 'Svelte', 'Framework UI Svelte dan SvelteKit.'),
  ('hono', 'Hono', 'Framework HTTP ringan untuk multi-runtime.'),
  ('postgresql', 'PostgreSQL', 'Database relasional open source.'),
  ('supabase', 'Supabase', 'Platform Postgres, Auth, dan Storage.'),
  ('docker', 'Docker', 'Container dan packaging aplikasi.'),
  ('kubernetes', 'Kubernetes', 'Orkestrasi container.'),
  ('cloudflare', 'Cloudflare', 'Workers, CDN, dan layanan edge.'),
  ('security', 'Security', 'Keamanan aplikasi dan infrastruktur.'),
  ('testing', 'Testing', 'Strategi dan otomasi pengujian.'),
  ('ai', 'AI', 'Machine learning dan LLM.'),
  ('data', 'Data', 'Rekayasa dan analisis data.'),
  ('open-source', 'Open Source', 'Proyek dan komunitas open source.'),
  ('career', 'Career', 'Pengembangan karier teknologi.')
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description;
