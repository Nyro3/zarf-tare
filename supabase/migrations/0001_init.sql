-- =====================================================================
-- ظرف طارئ — مؤسسة أصدقاء الملائكة
-- شغّل هذا الملف كاملًا مرة واحدة في Supabase → SQL Editor → New query
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- الإعدادات (صف واحد فقط)
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  id         int primary key default 1 check (id = 1),
  loan_days  int  not null default 30,
  renew_days int  not null default 30,
  whatsapp   text not null default '01228489636',
  org_url    text not null default 'https://angel-friends8585-ctrl.github.io/angel2/',
  terms      text[] not null default '{}'
);

insert into public.settings (id, terms) values (1, array[
  'الخدمة متاحة للذين يعانون من مشاكل صحية أو حوادث مؤقتة.',
  'عدم قبول الحالات ذات المشاكل الصحية الدائمة، ولكن يمكن الاستفادة بالخدمة لمدة شهر لحين ترتيب ظروفه.',
  'يمكن قبول الحالات بمختلف أعمارهم ومختلف فئات المجتمع.',
  'يتم تقديم الأوراق المطلوبة قبل الاستعارة (صورة بطاقة المستعير وصورة بطاقة المريض – إيصال نور أو مياه أو غاز مطابق للعنوان).',
  'دفع تأمين يتم تحديده حسب الجهاز المستعار ويسترد عند استرجاع الجهاز.',
  'مدة الاستعارة شهر قابلة للتجديد لمدة شهر آخر بحد أقصى.',
  'الجهاز في مسؤولية المستعير بمجرد الاستلام حتى استرجاعه.',
  'في حالة التلف الجزئي يتحمل المستعير تكاليف الإصلاح.',
  'في حالة الفقدان أو التلف الكلي يتم دفع قيمة الجهاز والمحددة في إقرار التسليم.',
  'يتم التوقيع على إقرار بمسؤولية استرجاع الجهاز المستعار.',
  'يتم تقييم المستعير لمعرفة مدى إمكانية استفادته من الخدمة مرة أخرى أو عدمه.',
  'في حالة عدم التزامه بالشروط وإرجاع الجهاز يتم التعرض للمساءلة القانونية.'
]) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- المشرفون (كل مشرف = مستخدم في Supabase Auth + صف هنا)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique,
  is_main    boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- الأقسام والأجهزة
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id     uuid primary key default gen_random_uuid(),
  name   text not null,
  icon   text not null default '📦',
  prefix text not null unique,
  seq    int  not null default 0,
  created_at timestamptz not null default now()
);

-- condition: new | used | maintenance | scrapped
create table if not exists public.devices (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  icon        text,
  image_path  text,
  condition   text not null default 'new' check (condition in ('new','used','maintenance','scrapped')),
  deposit     numeric not null default 0 check (deposit >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists devices_category_idx on public.devices(category_id);
create index if not exists devices_name_idx on public.devices(name);

-- تكويد تلقائي للجهاز: PREFIX-001 ... ويتغير الكود عند نقله لقسم آخر
create or replace function public.devices_set_code()
returns trigger language plpgsql security definer set search_path = public as $$
declare p text; n int;
begin
  if tg_op = 'INSERT' and new.code is not null and new.code <> '' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.category_id is not distinct from old.category_id then
    return new;
  end if;
  update public.categories set seq = seq + 1 where id = new.category_id
    returning prefix, seq into p, n;
  new.code := p || '-' || lpad(n::text, 3, '0');
  return new;
end $$;

drop trigger if exists devices_code_trg on public.devices;
create trigger devices_code_trg before insert or update of category_id on public.devices
  for each row execute function public.devices_set_code();

-- ---------------------------------------------------------------------
-- المستعيرون
-- ---------------------------------------------------------------------
create sequence if not exists public.borrower_seq;
create sequence if not exists public.loan_seq;

create table if not exists public.borrowers (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid unique references auth.users(id) on delete set null,
  code             text not null unique,
  name             text not null default '',
  phone            text not null default '',
  phone_key        text generated always as (right(regexp_replace(phone, '\D', '', 'g'), 10)) stored,
  email            text not null default '',
  national_id      text not null default '',
  birth_date       date,
  address          text not null default '',
  job              text not null default '',
  family_size      int,
  health           text not null default '',
  blacklist_reason text,
  provider         text not null default '',   -- email | google | facebook | '' (أدخله المشرف)
  doc_paths        text[] not null default '{}',
  created_at       timestamptz not null default now()
);
create index if not exists borrowers_phone_key_idx on public.borrowers(phone_key);
create index if not exists borrowers_email_idx on public.borrowers(lower(email));

create or replace function public.borrowers_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.code is null or new.code = '' then
    new.code := 'B-' || lpad(nextval('public.borrower_seq')::text, 4, '0');
  end if;
  return new;
end $$;
drop trigger if exists borrowers_ins_trg on public.borrowers;
create trigger borrowers_ins_trg before insert on public.borrowers
  for each row execute function public.borrowers_before_insert();

-- المستفيد لا يقدر يغيّر الكود أو الربط أو القائمة السوداء
create or replace function public.borrowers_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.code := old.code;
    new.user_id := old.user_id;
    new.blacklist_reason := old.blacklist_reason;
    new.provider := old.provider;
  end if;
  return new;
end $$;
drop trigger if exists borrowers_guard_trg on public.borrowers;
create trigger borrowers_guard_trg before update on public.borrowers
  for each row execute function public.borrowers_guard();

create or replace function public.my_borrower_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.borrowers where user_id = auth.uid() limit 1;
$$;

-- ---------------------------------------------------------------------
-- طلبات الاستعارة (من المستفيد)  status: new | accepted | rejected
-- ---------------------------------------------------------------------
create table if not exists public.requests (
  id           uuid primary key default gen_random_uuid(),
  borrower_id  uuid not null references public.borrowers(id) on delete cascade,
  device_type  text not null,
  desired_date date,
  days         int  not null default 30,
  reason       text not null default '',
  status       text not null default 'new' check (status in ('new','accepted','rejected')),
  reply        text,
  created_at   timestamptz not null default now()
);
create index if not exists requests_status_idx on public.requests(status);
create index if not exists requests_borrower_idx on public.requests(borrower_id);

create or replace function public.requests_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if exists (select 1 from public.borrowers b
               where b.id = new.borrower_id and coalesce(b.blacklist_reason, '') <> '') then
      raise exception 'blacklisted';
    end if;
    new.status := 'new';
    new.reply := null;
  end if;
  return new;
end $$;
drop trigger if exists requests_guard_trg on public.requests;
create trigger requests_guard_trg before insert on public.requests
  for each row execute function public.requests_guard();

-- ---------------------------------------------------------------------
-- الاستعارات
-- return_outcome: full | don | ded | part
-- ---------------------------------------------------------------------
create table if not exists public.loans (
  id               uuid primary key default gen_random_uuid(),
  no               text not null unique,
  device_id        uuid references public.devices(id) on delete set null,
  device_name      text not null default '',
  device_code      text not null default '',
  borrower_id      uuid not null references public.borrowers(id) on delete restrict,
  start_date       date not null default current_date,
  days             int  not null default 30,
  due_date         date not null,
  deposit          numeric not null default 0,
  reason           text not null default '',
  accessories      text not null default '',
  patient_name     text not null default '',
  patient_age      text not null default '',
  patient_phone    text not null default '',
  device_condition text not null default 'جيدة',
  reviewer         text not null default '',
  guarantor_name   text not null default '',
  guarantor_phone  text not null default '',
  guarantor_nid    text not null default '',
  created_by       text not null default '',
  renewals         int  not null default 0,
  returned_at      date,
  return_condition text,
  return_outcome   text,
  refunded         numeric not null default 0,
  donated          numeric not null default 0,
  deducted         numeric not null default 0,
  return_notes     text not null default '',
  returned_late    boolean not null default false,
  created_at       timestamptz not null default now()
);
create index if not exists loans_borrower_idx on public.loans(borrower_id);
create index if not exists loans_due_idx on public.loans(due_date) where returned_at is null;
-- جهاز واحد لا يمكن أن يكون في استعارتين جاريتين
create unique index if not exists loans_one_active_per_device
  on public.loans(device_id) where returned_at is null and device_id is not null;

create or replace function public.loans_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare dn text; dc text;
begin
  if new.no is null or new.no = '' then
    new.no := 'L-' || lpad(nextval('public.loan_seq')::text, 4, '0');
  end if;
  if new.device_id is not null then
    select name, code into dn, dc from public.devices where id = new.device_id;
    new.device_name := coalesce(dn, new.device_name);
    new.device_code := coalesce(dc, new.device_code);
  end if;
  return new;
end $$;
drop trigger if exists loans_ins_trg on public.loans;
create trigger loans_ins_trg before insert on public.loans
  for each row execute function public.loans_before_insert();

-- منع حذف جهاز معار حاليًا
create or replace function public.devices_before_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.loans where device_id = old.id and returned_at is null) then
    raise exception 'device_on_loan';
  end if;
  return old;
end $$;
drop trigger if exists devices_del_trg on public.devices;
create trigger devices_del_trg before delete on public.devices
  for each row execute function public.devices_before_delete();

create table if not exists public.loan_followups (
  id         uuid primary key default gen_random_uuid(),
  loan_id    uuid not null references public.loans(id) on delete cascade,
  status     text not null,
  note       text not null default '',
  by_name    text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists followups_loan_idx on public.loan_followups(loan_id);

-- ---------------------------------------------------------------------
-- توفر الأجهزة للمستفيدين (بدون كشف بيانات الاستعارات)
-- ---------------------------------------------------------------------
create or replace function public.device_availability()
returns table (name text, category_id uuid, icon text, image_path text,
               deposit numeric, total int, available int)
language sql stable security definer set search_path = public as $$
  select d.name,
         (array_agg(d.category_id))[1],
         max(d.icon),
         max(d.image_path),
         max(d.deposit),
         count(*)::int,
         (count(*) filter (
            where d.condition in ('new','used')
              and not exists (select 1 from public.loans l
                              where l.device_id = d.id and l.returned_at is null)
         ))::int
  from public.devices d
  where d.condition <> 'scrapped'
  group by d.name
  order by d.name;
$$;
grant execute on function public.device_availability() to authenticated;

-- =====================================================================
-- الصلاحيات (RLS)
-- =====================================================================
alter table public.settings        enable row level security;
alter table public.admins          enable row level security;
alter table public.categories      enable row level security;
alter table public.devices         enable row level security;
alter table public.borrowers       enable row level security;
alter table public.requests        enable row level security;
alter table public.loans           enable row level security;
alter table public.loan_followups  enable row level security;

-- settings
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select to authenticated using (true);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- admins (القراءة فقط للمشرفين، والكتابة عبر service role من السيرفر)
drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select to authenticated
  using (public.is_admin() or id = auth.uid());

-- categories
drop policy if exists cat_read on public.categories;
create policy cat_read on public.categories for select to authenticated using (true);
drop policy if exists cat_write on public.categories;
create policy cat_write on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- devices (المستفيد يرى التوفر عبر device_availability() فقط)
drop policy if exists dev_admin on public.devices;
create policy dev_admin on public.devices for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- borrowers
drop policy if exists bor_select on public.borrowers;
create policy bor_select on public.borrowers for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists bor_insert on public.borrowers;
create policy bor_insert on public.borrowers for insert to authenticated
  with check (public.is_admin());
drop policy if exists bor_update on public.borrowers;
create policy bor_update on public.borrowers for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
drop policy if exists bor_delete on public.borrowers;
create policy bor_delete on public.borrowers for delete to authenticated
  using (public.is_admin());

-- requests
drop policy if exists req_select on public.requests;
create policy req_select on public.requests for select to authenticated
  using (borrower_id = public.my_borrower_id() or public.is_admin());
drop policy if exists req_insert on public.requests;
create policy req_insert on public.requests for insert to authenticated
  with check (borrower_id = public.my_borrower_id() or public.is_admin());
drop policy if exists req_update on public.requests;
create policy req_update on public.requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists req_delete on public.requests;
create policy req_delete on public.requests for delete to authenticated
  using (public.is_admin() or (borrower_id = public.my_borrower_id() and status = 'new'));

-- loans
drop policy if exists loan_select on public.loans;
create policy loan_select on public.loans for select to authenticated
  using (borrower_id = public.my_borrower_id() or public.is_admin());
drop policy if exists loan_write on public.loans;
create policy loan_write on public.loans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- followups
drop policy if exists fu_admin on public.loan_followups;
create policy fu_admin on public.loan_followups for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- التخزين (صور الأجهزة + أوراق المستعيرين)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('device-images',  'device-images',  true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('borrower-docs',  'borrower-docs',  false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "device images read" on storage.objects;
create policy "device images read" on storage.objects for select
  using (bucket_id = 'device-images');
drop policy if exists "device images admin write" on storage.objects;
create policy "device images admin write" on storage.objects for all to authenticated
  using (bucket_id = 'device-images' and public.is_admin())
  with check (bucket_id = 'device-images' and public.is_admin());

drop policy if exists "borrower docs access" on storage.objects;
create policy "borrower docs access" on storage.objects for all to authenticated
  using (bucket_id = 'borrower-docs' and
         (public.is_admin() or (storage.foldername(name))[1] = public.my_borrower_id()::text))
  with check (bucket_id = 'borrower-docs' and
         (public.is_admin() or (storage.foldername(name))[1] = public.my_borrower_id()::text));

-- =====================================================================
-- Realtime: تنبيه المشرفين بالطلبات الجديدة لحظيًا
-- =====================================================================
do $$
begin
  alter publication supabase_realtime add table public.requests;
exception when duplicate_object then null;
         when undefined_object then null;
end $$;
