-- Accommodation: rooms, prices, closed dates and bookings.
-- Dates are stored as Gregorian 'YYYY-MM-DD' strings (Tehran local date); a stay covers the nights [check_in, check_out).

CREATE TABLE rooms (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  amenities TEXT NOT NULL DEFAULT '',          -- one per line
  beds TEXT NOT NULL DEFAULT '',
  size_label TEXT NOT NULL DEFAULT '',
  base_guests INTEGER NOT NULL DEFAULT 2,      -- guests included in the nightly price
  max_guests INTEGER NOT NULL DEFAULT 2,
  extra_guest_price INTEGER NOT NULL DEFAULT 0,-- per extra guest, per night
  price_weekday INTEGER,                       -- NULL = not bookable yet
  price_weekend INTEGER,                       -- Thursday and Friday nights; NULL = same as weekday
  min_nights INTEGER NOT NULL DEFAULT 1,
  max_nights INTEGER NOT NULL DEFAULT 14,
  units INTEGER NOT NULL DEFAULT 1,            -- identical units of this room type
  is_active INTEGER NOT NULL DEFAULT 1,
  is_sample INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE room_images (
  id INTEGER PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  file TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX room_images_room ON room_images(room_id);

-- Seasonal / holiday prices. room_id NULL = every room. Later (higher id) rules win on overlap.
CREATE TABLE room_rates (
  id INTEGER PRIMARY KEY,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT '',
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,                       -- inclusive last night
  kind TEXT NOT NULL CHECK (kind IN ('fixed','percent')),
  value INTEGER NOT NULL,                      -- fixed: nightly price; percent: +/- change
  min_nights INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1
);

-- Closed nights. room_id NULL = the whole property.
CREATE TABLE room_blocks (
  id INTEGER PRIMARY KEY,
  room_id INTEGER REFERENCES rooms(id) ON DELETE CASCADE,
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,                       -- inclusive last night
  reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
  room_name TEXT NOT NULL,
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL,
  nights INTEGER NOT NULL,
  adults INTEGER NOT NULL,
  children INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending_payment','payment_failed','confirmed','checked_in','completed','cancelled','no_show')),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  national_id TEXT NOT NULL DEFAULT '',
  arrival_time TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  nights_total INTEGER NOT NULL,
  extra_total INTEGER NOT NULL DEFAULT 0,
  discount_code TEXT,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  pay_now INTEGER NOT NULL,                    -- amount charged online (deposit or full)
  paid_amount INTEGER NOT NULL DEFAULT 0,
  refund_amount INTEGER NOT NULL DEFAULT 0,
  payment_provider TEXT NOT NULL DEFAULT '',
  payment_authority TEXT,
  payment_ref TEXT,
  source TEXT NOT NULL DEFAULT 'online' CHECK (source IN ('online','admin')),
  cancel_requested INTEGER NOT NULL DEFAULT 0,
  cancel_reason TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  hold_until INTEGER,                          -- pending online bookings hold the room until this time
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX bookings_room_dates ON bookings(room_id, check_in, check_out);
CREATE INDEX bookings_status ON bookings(status);
CREATE INDEX bookings_customer ON bookings(customer_id);
CREATE UNIQUE INDEX bookings_authority ON bookings(payment_authority) WHERE payment_authority IS NOT NULL;
