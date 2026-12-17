-- Jalankan di Supabase SQL Editor SEBELUM presentasi untuk mengembalikan data demo ke kondisi awal.
-- Aman untuk prototype; menghapus seluruh klaim, pesan chat, dan postingan di luar akun demo.

delete from public.messages;
delete from public.claims;

delete from public.food_posts
where giver_id not in (
  select id from auth.users
  where email in ('sari@bantupangan.demo', 'andi@bantupangan.demo')
);

update public.food_posts
set remaining = quantity, status = 'available'
where giver_id = (
  select id from auth.users where email = 'sari@bantupangan.demo'
)
  and status not in ('completed', 'cancelled');
