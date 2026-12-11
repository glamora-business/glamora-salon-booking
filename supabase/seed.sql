-- Demo data for LOCAL development only (runs on `npm run db:reset`).
-- Every business, person and phone number below is fictional.
--
-- Logins (password demo1234):
--   owner@glamora.test     owns "Glow Studio Unisex Salon" (Delhi)
--   customer@glamora.test  Priya Sharma, has past and upcoming bookings
--   owner2..owner12@glamora.test  owners of the other demo salons

-- ---------------------------------------------------------------------------
-- Helpers (temporary; dropped automatically at the end of the session)
-- ---------------------------------------------------------------------------
create or replace function pg_temp.make_user(p_email text, p_name text, p_phone text) returns uuid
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
  update public.profiles set phone = p_phone where id = v_id;
  return v_id;
end $$;

-- Service menu per salon type (prices in INR, before the per-city factor).
create or replace function pg_temp.menu(p_kind text)
returns table (m_cat text, m_name text, m_descr text, m_dur int, m_price numeric, m_buf int)
language sql as $$
  select t.cat, t.sname, t.descr, t.dur, t.price, t.buf
  from (values
    ('hair', 'Hair',        'Haircut & styling (women)', 'Consultation, wash, cut and blow-dry', 45,  700, 15),
    ('hair', 'Hair',        'Haircut (men)',             'Precision cut with wash and style',     30,  350, 10),
    ('hair', 'Hair',        'Blow dry & styling',        'Wash, blow dry and finishing',          30,  500, 10),
    ('hair', 'Hair',        'Global hair colour',        'Ammonia-free colour, includes wash',   120, 2800, 15),
    ('hair', 'Hair',        'Keratin smoothing',         'Smooth, frizz-free hair for months',   150, 5500, 15),
    ('hair', 'Hair',        'Hair spa',                  'Deep conditioning with scalp massage',  60, 1200, 10),
    ('hair', 'Skin & body', 'Classic facial',            'Cleanse, exfoliate, mask and massage',  60, 1300, 10),
    ('hair', 'Skin & body', 'Full arms waxing',          'Rica wax with soothing gel',            30,  450,  5),
    ('hair', 'Skin & body', 'Eyebrow threading',         'Shaping with cotton thread',            10,   60,  0),

    ('barber', 'Grooming', 'Haircut',                    'Cut, wash and style',                   30,  300, 10),
    ('barber', 'Grooming', 'Beard trim & shape',         'Shape-up with hot towel',               20,  200,  5),
    ('barber', 'Grooming', 'Haircut + beard combo',      'Cut with beard design',                 45,  450, 10),
    ('barber', 'Grooming', 'Hot towel shave',            'Classic straight-razor shave',          25,  300,  5),
    ('barber', 'Grooming', 'Hair colour (men)',          'Natural-look colour with wash',         45,  900, 10),
    ('barber', 'Skin & relax', 'Men''s clean-up',        'Quick cleanse, scrub and mask',         30,  700,  5),
    ('barber', 'Skin & relax', 'De-tan treatment',       'Removes tan and brightens skin',        30,  600,  5),
    ('barber', 'Skin & relax', 'Head massage',           'Relaxing oil massage',                  20,  250,  0),

    ('spa', 'Massage',  'Swedish massage (60 min)',      'Relaxing full-body massage',            60, 2200, 15),
    ('spa', 'Massage',  'Deep tissue massage (60 min)',  'Firm pressure for tight muscles',       60, 2800, 15),
    ('spa', 'Massage',  'Aromatherapy massage (75 min)', 'Essential oils to calm the mind',       75, 2900, 15),
    ('spa', 'Massage',  'Foot reflexology',              'Pressure-point foot massage',           45, 1200, 10),
    ('spa', 'Massage',  'Couple massage (90 min)',       'Side-by-side massage for two',          90, 5800, 20),
    ('spa', 'Body care','Full body scrub & polish',      'Exfoliation followed by moisturiser',   60, 3000, 15),
    ('spa', 'Body care','Head & shoulder massage',       'Quick stress relief',                   30,  900,  5),

    ('nail', 'Hands & feet', 'Classic manicure',         'Shape, cuticle care and polish',        40,  600, 10),
    ('nail', 'Hands & feet', 'Spa pedicure',             'Soak, scrub, massage and polish',       60, 1100, 10),
    ('nail', 'Gel & extensions', 'Gel polish',           'Long-lasting gel colour',               45,  900, 10),
    ('nail', 'Gel & extensions', 'Gel extensions',       'Full set with shape of your choice',    90, 2500, 15),
    ('nail', 'Gel & extensions', 'Nail art (per hand)',  'Hand-painted designs',                  30,  500,  5),
    ('nail', 'Gel & extensions', 'Refill',               'Maintenance for existing extensions',   60, 1200, 10),
    ('nail', 'Gel & extensions', 'Gel removal',          'Safe removal with nail care',           20,  300,  0),

    ('bridal', 'Bridal', 'HD bridal makeup',             'Includes hairstyling and draping',     150, 18000, 30),
    ('bridal', 'Bridal', 'Engagement makeup',            'Makeup with hairstyle',                120,  9000, 20),
    ('bridal', 'Bridal', 'Pre-bridal skin package',      'Facial, scrub, polish and de-tan',     180, 12000, 20),
    ('bridal', 'Party', 'Party makeup',                  'Event-ready makeup',                    75,  3500, 15),
    ('bridal', 'Party', 'Hairstyling',                   'Curls, braids or updo',                 45,  1500, 10),
    ('bridal', 'Party', 'Saree draping',                 'Neat pleats and secure pinning',        30,   800,  5),

    ('skin', 'Facials',   'Classic facial',              'Deep cleanse with hydrating mask',      60, 1200, 10),
    ('skin', 'Facials',   'Hydrafacial',                 'Cleanse, exfoliate and hydrate',        60, 3500, 10),
    ('skin', 'Treatments','Anti-acne treatment',         'Targeted treatment for breakouts',      60, 2200, 10),
    ('skin', 'Treatments','Chemical peel',               'Even tone and smoother texture',        45, 3000, 10),
    ('skin', 'Treatments','Laser hair removal (underarms)','Per session',                         20, 1500,  5),
    ('skin', 'Waxing',    'Full body waxing',            'Rica wax, full body',                   75, 2500, 10),
    ('skin', 'Waxing',    'Eyebrow threading',           'Shaping with cotton thread',            10,   60,  0)
  ) as t(kind, cat, sname, descr, dur, price, buf)
  where t.kind = p_kind;
$$;

create or replace function pg_temp.get_client(p_biz uuid, p_profile uuid, p_name text, p_phone text, p_email text)
returns uuid language plpgsql as $$
declare v_id uuid;
begin
  insert into clients (business_id, profile_id, full_name, phone, email)
  values (p_biz, p_profile, p_name, p_phone, p_email)
  on conflict (business_id, profile_id) do update set full_name = excluded.full_name
  returning id into v_id;
  return v_id;
end $$;

create or replace function pg_temp.add_appt(p_biz uuid, p_client uuid, p_customer uuid, p_staff uuid, p_svc uuid,
  p_start timestamptz, p_status appointment_status, p_source appointment_source, p_paid boolean, p_method text)
returns uuid language plpgsql as $$
declare s record; v_id uuid;
begin
  select duration_min, buffer_min, price into s from services where id = p_svc;
  insert into appointments (business_id, client_id, customer_id, staff_id, service_id, starts_at, ends_at,
    blocked_until, status, source, price, paid, payment_method)
  values (p_biz, p_client, p_customer, p_staff, p_svc, p_start,
    p_start + s.duration_min * interval '1 minute',
    p_start + (s.duration_min + s.buffer_min) * interval '1 minute',
    p_status, p_source, s.price, p_paid, p_method)
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- Demo data
-- ---------------------------------------------------------------------------
do $$
declare
  -- Customers (index 1 is the demo customer login).
  c_names  text[] := array['Priya Sharma', 'Ananya Iyer', 'Rohan Kapoor', 'Sneha Patil', 'Imran Qureshi',
                           'Kavya Reddy', 'Arjun Nair', 'Meera Joshi', 'Simran Kaur'];
  c_emails text[] := array['customer@glamora.test', 'ananya.iyer@example.com', 'rohan.kapoor@example.com',
                           'sneha.patil@example.com', 'imran.qureshi@example.com', 'kavya.reddy@example.com',
                           'arjun.nair@example.com', 'meera.joshi@example.com', 'simran.kaur@example.com'];
  c_phones text[] := array['+91 98765 40011', '+91 98765 40012', '+91 98765 40013', '+91 98765 40014', '+91 98765 40015',
                           '+91 98765 40016', '+91 98765 40017', '+91 98765 40018', '+91 98765 40019'];
  c_ids    uuid[] := '{}';

  -- Walk-in / phone clients added to every salon's CRM.
  w_names  text[] := array['Rahul Verma', 'Anjali Gupta', 'Karan Mehta', 'Pooja Malhotra', 'Vikram Singh', 'Nisha Bansal'];
  w_phones text[] := array['+91 99000 11111', '+91 99000 22222', '+91 99000 33333', '+91 99000 44444', '+91 99000 55555', '+91 99000 66666'];
  w_notes  text[] := array['Prefers short fades', null, 'Sensitive to ammonia-based colour', 'Likes appointments after 6 pm',
                           'Regular, books monthly', 'Allergic to latex gloves'];

  -- Reviews: ratings and comments rotate so averages differ between salons.
  r_ratings int[] := array[5, 5, 4, 5, 4, 5, 3, 5];
  r_5 text[] := array[
    'Best experience I have had in years. They listened carefully and did exactly what I asked.',
    'Spotless place, polite team and they started right on time. Already booked my next visit.',
    'Loved the result! Very hygienic and every step was explained clearly.',
    'Great value for money and a really relaxed atmosphere.'];
  r_4 text[] := array[
    'Good service and a friendly team. Waited about ten minutes, but the result was worth it.',
    'Nice ambience and skilled staff. A little pricey but I would go back.',
    'Happy with the outcome and booking online was smooth.'];
  r_3 text[] := array[
    'Service was decent but my appointment started 20 minutes late.',
    'Average experience. Polite staff, though the result was not exactly what I had in mind.'];

  staff_pool text[] := array['Aman Khanna', 'Neha Bhatia', 'Ravi Deshmukh', 'Sana Sheikh', 'Deepak Rao', 'Pooja Menon',
                             'Farhan Ali', 'Lakshmi Iyer', 'Gurpreet Singh', 'Ritika Das', 'Kiran Patel', 'Tanvi Joshi',
                             'Mohit Arora', 'Anita Nair', 'Sameer Kulkarni', 'Divya Chauhan'];
  staff_colors text[] := array['#7c3aed', '#db2777', '#0891b2'];
  titles text[];

  salon record;
  v_base timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata'; -- IST midnight today
  v_owner uuid;
  v_biz uuid;
  v_cat uuid;
  v_staff uuid;
  v_staff_ids uuid[];
  v_svc uuid;
  v_svc_ids uuid[];
  v_client uuid;
  v_appt uuid;
  v_i int := 0;
  v_factor numeric;
  d int;
  j int;
  k int;
  m record;
  v_cust int;
  v_rating int;
  v_comment text;
  v_start timestamptz;
begin
  for j in 1..array_length(c_names, 1) loop
    c_ids := c_ids || pg_temp.make_user(c_emails[j], c_names[j], c_phones[j]);
  end loop;

  for salon in
    select * from (values
      ('owner@glamora.test',   'Aarti Malhotra',   'Glow Studio Unisex Salon',  'glow-studio-hauz-khas',     'hair',   'Hair salon',    '14, Hauz Khas Village',          'Hauz Khas',      'Delhi',     '110016', '+91 98100 20001', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80'),
      ('owner2@glamora.test',  'Zubin Mistry',     'The Barber Room',           'the-barber-room-bandra',    'barber', 'Barbershop',    '27, Linking Road',               'Bandra West',    'Mumbai',    '400050', '+91 98200 20002', 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80'),
      ('owner3@glamora.test',  'Lakshmi Narayanan','Lotus Spa & Wellness',      'lotus-spa-indiranagar',     'spa',    'Spa & massage', '12th Main, 100 Feet Road',       'Indiranagar',    'Bengaluru', '560038', '+91 98450 20003', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1200&q=80'),
      ('owner4@glamora.test',  'Farah Siddiqui',   'Polished Nail Lounge',      'polished-nail-lounge',      'nail',   'Nail salon',    'Road No. 36',                    'Jubilee Hills',  'Hyderabad', '500033', '+91 98480 20004', 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1200&q=80'),
      ('owner5@glamora.test',  'Meera Kulkarni',   'Bridal Beauty by Meera',    'bridal-beauty-by-meera',    'bridal', 'Bridal studio', 'Lane 5, North Main Road',        'Koregaon Park',  'Pune',      '411001', '+91 98220 20005', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&q=80'),
      ('owner6@glamora.test',  'Harpreet Bedi',    'Urban Cuts Unisex',         'urban-cuts-connaught',      'hair',   'Hair salon',    'N-Block, Connaught Place',       'Connaught Place','Delhi',     '110001', '+91 98110 20006', 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80'),
      ('owner7@glamora.test',  'Revathi Subramanian','Tamarind Skin & Hair Studio','tamarind-skin-hair-adyar','skin',  'Skin clinic',   '3rd Main Road, Gandhi Nagar',    'Adyar',          'Chennai',   '600020', '+91 98400 20007', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80'),
      ('owner8@glamora.test',  'Sourav Banerjee',  'Salon Shringar',            'salon-shringar-park-street','hair',   'Hair salon',    '18, Park Street',                'Park Street',    'Kolkata',   '700016', '+91 98300 20008', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80'),
      ('owner9@glamora.test',  'Kavita Shekhawat', 'Pink City Glam Studio',     'pink-city-glam-c-scheme',   'bridal', 'Bridal studio', '5, Ashok Marg, C-Scheme',        'C-Scheme',       'Jaipur',    '302001', '+91 98290 20009', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&q=80'),
      ('owner10@glamora.test', 'Naina Kohli',      'Velvet Touch Day Spa',      'velvet-touch-spa-juhu',     'spa',    'Spa & massage', 'JVPD Scheme, Juhu Tara Road',    'Juhu',           'Mumbai',    '400049', '+91 98190 20010', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=1200&q=80'),
      ('owner11@glamora.test', 'Prakash Gowda',    'Clippers & Co. Barbers',    'clippers-co-koramangala',   'barber', 'Barbershop',    '80 Feet Road, 4th Block',        'Koramangala',    'Bengaluru', '560034', '+91 98860 20011', 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80'),
      ('owner12@glamora.test', 'Shabana Khan',     'Blush & Bloom Beauty',      'blush-bloom-banjara-hills', 'nail',   'Nail salon',    'Road No. 12, Banjara Hills',     'Banjara Hills',  'Hyderabad', '500034', '+91 98490 20012', 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1200&q=80')
    ) as t(email, owner_name, name, slug, kind, category, address, area, city, pincode, phone, cover)
  loop
    v_i := v_i + 1;
    v_owner := pg_temp.make_user(salon.email, salon.owner_name, salon.phone);
    v_factor := case when salon.city in ('Delhi', 'Mumbai', 'Bengaluru') then 1.15 else 1.0 end;

    insert into businesses (owner_id, name, slug, category, area, city, address, pincode, phone, email, cover_url,
      description, subscription_status, trial_ends_at)
    values (v_owner, salon.name, salon.slug, salon.category, salon.area, salon.city, salon.address, salon.pincode,
      salon.phone, salon.email, salon.cover,
      salon.name || ' is a neighbourhood favourite in ' || salon.area || ', ' || salon.city ||
        '. Friendly experts, sterilised tools and on-time appointments, with online booking open every day.',
      case when v_i = 1 then 'trialing' else 'active' end::subscription_status, now() + interval '14 days')
    returning id into v_biz;

    -- Service categories and menu (prices scaled by city and rounded to the nearest ₹10).
    insert into service_categories (business_id, name, sort_order)
    select v_biz, c, row_number() over () - 1
    from (select distinct on (m_cat) m_cat as c from pg_temp.menu(salon.kind)) x;

    v_svc_ids := '{}';
    for m in select * from pg_temp.menu(salon.kind) loop
      insert into services (business_id, category_id, name, description, duration_min, price, buffer_min)
      values (v_biz, (select id from service_categories where business_id = v_biz and name = m.m_cat),
        m.m_name, m.m_descr, m.m_dur, round(m.m_price * v_factor / 10) * 10, m.m_buf)
      returning id into v_svc;
      v_svc_ids := v_svc_ids || v_svc;
    end loop;

    -- Team of three with titles that match the salon type.
    titles := case salon.kind
      when 'barber' then array['Master Barber', 'Barber', 'Barber']
      when 'spa'    then array['Senior Therapist', 'Therapist', 'Therapist']
      when 'nail'   then array['Senior Nail Artist', 'Nail Artist', 'Nail Technician']
      when 'bridal' then array['Lead Makeup Artist', 'Makeup Artist', 'Hair Stylist']
      when 'skin'   then array['Skin Therapist', 'Cosmetologist', 'Therapist']
      else               array['Senior Stylist', 'Beautician', 'Stylist'] end;

    v_staff_ids := '{}';
    for j in 1..3 loop
      insert into staff (business_id, name, title, color, sort_order)
      values (v_biz, staff_pool[((v_i * 3 + j - 1) % array_length(staff_pool, 1)) + 1], titles[j], staff_colors[j], j - 1)
      returning id into v_staff;
      v_staff_ids := v_staff_ids || v_staff;
      for d in 0..6 loop
        if not (j = 3 and d = 2) then -- the third team member is off on Tuesdays
          insert into staff_hours (staff_id, business_id, weekday, start_time, end_time)
          values (v_staff, v_biz, d, '10:00', '20:00');
        end if;
      end loop;
    end loop;

    insert into staff_services (staff_id, service_id, business_id)
    select st, sv, v_biz from unnest(v_staff_ids) st cross join unnest(v_svc_ids) sv;

    -- Walk-in / phone clients for the salon CRM.
    for j in 0..3 loop
      k := (v_i + j) % array_length(w_names, 1) + 1;
      insert into clients (business_id, full_name, phone, notes) values (v_biz, w_names[k], w_phones[k], w_notes[k]);
    end loop;

    -- Five completed visits from different customers, each with a review.
    for j in 0..4 loop
      v_cust := (v_i + j) % array_length(c_ids, 1) + 1;
      v_client := pg_temp.get_client(v_biz, c_ids[v_cust], c_names[v_cust], c_phones[v_cust], c_emails[v_cust]);
      v_start := v_base - (3 + j * 5 + v_i % 4) * interval '1 day' + interval '11 hours' + (j % 3) * interval '1 hour';
      v_appt := pg_temp.add_appt(v_biz, v_client, c_ids[v_cust], v_staff_ids[j % 3 + 1],
        v_svc_ids[(v_i + j) % array_length(v_svc_ids, 1) + 1], v_start, 'completed', 'online', true,
        (array['upi', 'card', 'cash', 'upi', 'upi'])[j + 1]);
      v_rating := r_ratings[(v_i + j) % array_length(r_ratings, 1) + 1];
      v_comment := case v_rating
        when 5 then r_5[(v_i + j) % array_length(r_5, 1) + 1]
        when 4 then r_4[(v_i + j) % array_length(r_4, 1) + 1]
        else        r_3[(v_i + j) % array_length(r_3, 1) + 1] end;
      insert into reviews (business_id, appointment_id, customer_id, rating, comment, created_at)
      values (v_biz, v_appt, c_ids[v_cust], v_rating, v_comment, v_start + interval '1 day');
    end loop;

    -- Upcoming and same-day bookings so the owner calendar and reports are not empty.
    for k in 0..5 loop
      v_start := case k
        when 0 then v_base + interval '1 day'  + interval '11 hours'
        when 1 then v_base + interval '1 day'  + interval '14 hours'
        when 2 then v_base + interval '2 days' + interval '11 hours'
        when 3 then v_base + interval '2 days' + interval '14 hours'
        when 4 then v_base + interval '15 hours'
        else        v_base + interval '17 hours 30 minutes' end;
      v_staff := v_staff_ids[case k when 0 then 1 when 1 then 2 when 2 then 3 when 3 then 1 when 4 then 2 else 3 end];
      select id into v_client from clients
        where business_id = v_biz and profile_id is null order by full_name offset (k % 4) limit 1;
      perform pg_temp.add_appt(v_biz, v_client, null, v_staff, v_svc_ids[(v_i + k) % array_length(v_svc_ids, 1) + 1],
        v_start, case when k % 2 = 0 then 'confirmed' else 'booked' end::appointment_status,
        (array['walk_in', 'phone', 'online'])[k % 3 + 1]::appointment_source, false, null);
    end loop;

    -- The demo customer has upcoming bookings at the first and third salons.
    if v_i in (1, 3) then
      v_client := pg_temp.get_client(v_biz, c_ids[1], c_names[1], c_phones[1], c_emails[1]);
      perform pg_temp.add_appt(v_biz, v_client, c_ids[1], v_staff_ids[2],
        v_svc_ids[1], v_base + case when v_i = 1 then interval '2 days 16 hours' else interval '6 days 12 hours' end,
        'confirmed', 'online', false, null);
    end if;
  end loop;
end $$;
