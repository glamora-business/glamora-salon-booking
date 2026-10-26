-- Demo data for LOCAL development only (runs on `npm run db:reset`).
-- Logins (password demo1234):  owner@glamora.test  (owns "Glow Studio")   customer@glamora.test

create or replace function pg_temp.make_user(p_email text, p_name text) returns uuid
language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
    crypt('demo1234', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_name), now(), now(),
    '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', p_email), 'email', now(), now(), now());
  update public.profiles set phone = '+91 98' || lpad((floor(random() * 100000000))::text, 8, '0') where id = v_id;
  return v_id;
end $$;

do $$
declare
  salon record;
  v_owner uuid;
  v_customer uuid;
  v_biz uuid;
  v_cat_hair uuid;
  v_cat_skin uuid;
  v_staff uuid;
  v_staff_ids uuid[];
  v_svc uuid;
  v_client uuid;
  v_appt uuid;
  v_i int := 0;
  d int;
  staff_name text;
begin
  v_customer := pg_temp.make_user('customer@glamora.test', 'Priya Sharma');

  for salon in
    select * from (values
      ('owner@glamora.test',  'Glow Studio',            'glow-studio-hauz-khas',    'Hair salon',    'Hauz Khas',     'Delhi',     'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80'),
      ('owner2@glamora.test', 'The Barber Room',        'the-barber-room-bandra',   'Barbershop',    'Bandra West',   'Mumbai',    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80'),
      ('owner3@glamora.test', 'Lotus Spa & Wellness',   'lotus-spa-indiranagar',    'Spa & massage', 'Indiranagar',   'Bengaluru', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1200&q=80'),
      ('owner4@glamora.test', 'Polished Nail Lounge',   'polished-nail-lounge',     'Nail salon',    'Jubilee Hills', 'Hyderabad', 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1200&q=80'),
      ('owner5@glamora.test', 'Bridal Beauty by Meera', 'bridal-beauty-by-meera',   'Bridal studio', 'Koregaon Park', 'Pune',      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&q=80'),
      ('owner6@glamora.test', 'Urban Cuts Unisex',      'urban-cuts-connaught',     'Hair salon',    'Connaught Place','Delhi',    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80')
    ) as t(email, name, slug, category, area, city, cover)
  loop
    v_i := v_i + 1;
    v_owner := pg_temp.make_user(salon.email, split_part(salon.name, ' ', 1) || ' Owner');

    insert into businesses (owner_id, name, slug, category, area, city, address, pincode, phone, email, cover_url,
      description, subscription_status, trial_ends_at)
    values (v_owner, salon.name, salon.slug, salon.category, salon.area, salon.city,
      v_i || ' Main Road', '1100' || lpad(v_i::text, 2, '0'), '+91 98100 0000' || v_i, salon.email, salon.cover,
      salon.name || ' is a favourite in ' || salon.area || ' for friendly experts, hygienic tools and on-time appointments.',
      case when v_i = 1 then 'trialing' else 'active' end::subscription_status, now() + interval '14 days')
    returning id into v_biz;

    insert into service_categories (business_id, name, sort_order) values (v_biz, 'Hair', 0) returning id into v_cat_hair;
    insert into service_categories (business_id, name, sort_order) values (v_biz, 'Skin & body', 1) returning id into v_cat_skin;

    insert into services (business_id, category_id, name, description, duration_min, price, buffer_min) values
      (v_biz, v_cat_hair, 'Haircut & styling', 'Consultation, wash, cut and blow-dry', 45, 499 + v_i * 50, 15),
      (v_biz, v_cat_hair, 'Beard trim', 'Shape-up with hot towel', 20, 199, 0),
      (v_biz, v_cat_hair, 'Global hair colour', 'Ammonia-free colour, includes wash', 120, 2499, 15),
      (v_biz, v_cat_hair, 'Keratin treatment', 'Smooth, frizz-free hair for months', 150, 4999, 15),
      (v_biz, v_cat_skin, 'Classic facial', 'Cleanse, exfoliate, mask and massage', 60, 1299, 10),
      (v_biz, v_cat_skin, 'Full arms waxing', 'Rica wax', 30, 399, 5),
      (v_biz, v_cat_skin, 'Head massage', 'Relaxing oil massage', 30, 349, 0);

    v_staff_ids := '{}';
    foreach staff_name in array array['Aman', 'Neha', 'Ravi'] loop
      insert into staff (business_id, name, title, color, sort_order)
      values (v_biz, staff_name, case staff_name when 'Aman' then 'Senior Stylist' when 'Neha' then 'Beautician' else 'Stylist' end,
        case staff_name when 'Aman' then '#7c3aed' when 'Neha' then '#db2777' else '#0891b2' end,
        coalesce(array_length(v_staff_ids, 1), 0))
      returning id into v_staff;
      v_staff_ids := v_staff_ids || v_staff;
      for d in 0..6 loop
        if not (staff_name = 'Ravi' and d = 2) then -- Ravi is off on Tuesdays
          insert into staff_hours (staff_id, business_id, weekday, start_time, end_time)
          values (v_staff, v_biz, d, '10:00', '20:00');
        end if;
      end loop;
    end loop;

    insert into staff_services (staff_id, service_id, business_id)
    select st, s.id, v_biz from unnest(v_staff_ids) st cross join services s where s.business_id = v_biz;

    -- A past visit + review from the demo customer, and a few walk-in clients.
    insert into clients (business_id, profile_id, full_name, phone, email)
    values (v_biz, v_customer, 'Priya Sharma', '+91 98111 22334', 'customer@glamora.test') returning id into v_client;
    select id into v_svc from services where business_id = v_biz order by created_at limit 1;
    insert into appointments (business_id, client_id, customer_id, staff_id, service_id, starts_at, ends_at, blocked_until, status, source, price, paid, payment_method)
    values (v_biz, v_client, v_customer, v_staff_ids[1], v_svc,
      date_trunc('day', now()) - interval '10 days' + interval '6 hours',
      date_trunc('day', now()) - interval '10 days' + interval '6 hours 45 minutes',
      date_trunc('day', now()) - interval '10 days' + interval '7 hours', 'completed', 'online', 549, true, 'upi')
    returning id into v_appt;
    insert into reviews (business_id, appointment_id, customer_id, rating, comment)
    values (v_biz, v_appt, v_customer, 4 + (v_i % 2), 'Lovely experience, very professional staff. Will come back!');

    insert into clients (business_id, full_name, phone, notes) values
      (v_biz, 'Rahul Verma', '+91 99000 11111', 'Prefers short fades'),
      (v_biz, 'Anjali Gupta', '+91 99000 22222', null),
      (v_biz, 'Karan Mehta', '+91 99000 33333', 'Allergic to ammonia-based colour');
  end loop;
end $$;
