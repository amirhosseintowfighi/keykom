export type Role = "owner" | "manager" | "editor" | "orders";

export interface AdminUser {
  id: number; name: string; email: string; role: Role; is_active: number;
  last_login_at: number | null; created_at: number;
}
export interface Customer {
  id: number; name: string; phone: string; email: string | null; is_active: number; created_at: number;
}
export interface Category {
  id: number; slug: string; name: string; description: string; illustration: string;
  seo_title: string; seo_description: string; sort_order: number; is_active: number;
}
export interface Product {
  id: number; slug: string; name: string; category_id: number | null; short_description: string;
  description: string; ingredients: string; storage: string; weight_label: string;
  price: number | null; compare_at_price: number | null; stock: number; faqs: string;
  is_active: number; is_featured: number; is_sample: number; seo_title: string; seo_description: string;
  created_at: number; updated_at: number;
}
export interface ProductWithMeta extends Product {
  category_name: string | null; category_slug: string | null; illustration: string | null;
  image_file: string | null; image_alt: string | null; image_w: number | null; image_h: number | null;
}
export interface ProductImage {
  id: number; product_id: number; file: string; width: number; height: number; alt: string; sort_order: number;
}
export interface ShippingMethod {
  id: number; name: string; description: string; cost: number; free_over: number | null; is_active: number; sort_order: number;
}
export interface Discount {
  id: number; code: string; kind: "percent" | "fixed"; value: number; min_subtotal: number;
  max_uses: number | null; used_count: number; starts_at: number | null; ends_at: number | null; is_active: number;
}
export type OrderStatus = "pending_payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "payment_failed";
export interface Order {
  id: number; code: string; access_token: string; customer_id: number | null; status: OrderStatus;
  full_name: string; phone: string; email: string | null; province: string; city: string; address: string;
  postal_code: string; note: string; shipping_method_id: number | null; shipping_name: string; shipping_cost: number;
  subtotal: number; discount_code: string | null; discount_amount: number; total: number; payment_provider: string;
  payment_authority: string | null; payment_ref: string | null; tracking_code: string | null; admin_note: string;
  stock_released: number; created_at: number; updated_at: number;
}
export interface OrderItem {
  id: number; order_id: number; product_id: number | null; name: string; weight_label: string; unit_price: number; quantity: number;
}
export interface Page {
  slug: string; title: string; body: string; seo_title: string; seo_description: string; is_sample: number; updated_at: number;
}
export interface Banner {
  id: number; placement: string; title: string; subtitle: string; cta_text: string; cta_href: string;
  image: string | null; is_active: number; sort_order: number;
}
export interface Testimonial {
  id: number; name: string; city: string; body: string; is_sample: number; is_active: number; sort_order: number;
}
export interface Faq { id: number; question: string; answer: string; is_active: number; sort_order: number }
export interface ContactMessage { id: number; name: string; contact: string; body: string; is_read: number; created_at: number }
export interface FaqItem { q: string; a: string }

export interface Room {
  id: number; slug: string; name: string; summary: string; description: string; amenities: string; beds: string; size_label: string;
  base_guests: number; max_guests: number; extra_guest_price: number; price_weekday: number | null; price_weekend: number | null;
  min_nights: number; max_nights: number; units: number; is_active: number; is_sample: number; sort_order: number;
  seo_title: string; seo_description: string; created_at: number; updated_at: number;
}
export interface RoomImage { id: number; room_id: number; file: string; width: number; height: number; alt: string; sort_order: number }
export interface RoomRate {
  id: number; room_id: number | null; label: string; starts_on: string; ends_on: string; kind: "fixed" | "percent"; value: number;
  min_nights: number | null; is_active: number;
}
export interface RoomBlock { id: number; room_id: number | null; starts_on: string; ends_on: string; reason: string; created_at: number }
export type BookingStatus = "pending_payment" | "payment_failed" | "confirmed" | "checked_in" | "completed" | "cancelled" | "no_show";
export interface Booking {
  id: number; code: string; access_token: string; customer_id: number | null; room_id: number | null; room_name: string;
  check_in: string; check_out: string; nights: number; adults: number; children: number; status: BookingStatus;
  full_name: string; phone: string; email: string | null; national_id: string; arrival_time: string; note: string;
  nights_total: number; extra_total: number; discount_code: string | null; discount_amount: number; total: number;
  pay_now: number; paid_amount: number; refund_amount: number; payment_provider: string; payment_authority: string | null;
  payment_ref: string | null; source: "online" | "admin"; cancel_requested: number; cancel_reason: string; admin_note: string;
  hold_until: number | null; created_at: number; updated_at: number;
}
