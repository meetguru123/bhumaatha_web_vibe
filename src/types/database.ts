// ─────────────────────────────────────────────────────────────────────────────
// Bhumaatha — Database Types  (matches migration 003)
// ─────────────────────────────────────────────────────────────────────────────

// ── Scalar aliases ────────────────────────────────────────────────────────────
export type VerificationStatus = "pending" | "approved" | "rejected";
export type BookingStatus      = "pending" | "confirmed" | "cancelled" | "completed";
export type ExchangeType       = "sale" | "exchange" | "free";
export type ForestAccess       = "open" | "guided" | "restricted";
export type SeedType           = "seed" | "plant" | "cutting" | "sapling";

// ── Table rows ────────────────────────────────────────────────────────────────

export interface User {
  id:          string;
  first_name:  string | null;
  last_name:   string | null;
  username:    string | null;
  phone:       string | null;
  is_verified: boolean;
  is_admin:    boolean;
  avatar_url:  string | null;
  created_at:  string;
  updated_at:  string;
}

export interface Tag {
  id:       string;
  tag_name: string;
}

export interface UserTag {
  id:      string;
  user_id: string;
  tag_id:  string;
}

export interface Farm {
  id:                  string;
  name:                string;
  lat:                 number | null;
  long:                number | null;
  owner1:              string;             // users.id
  owner2:              string | null;      // users.id
  founder_date:        string | null;      // ISO date
  is_cattle:           boolean;
  is_stay:             boolean;
  area_in_acres:       number | null;
  address:             string | null;
  phone1:              string | null;
  phone2:              string | null;
  photo:               string[];           // Supabase Storage URLs
  verification_status: VerificationStatus;
  rejection_reason:    string | null;
  description:         string | null;
  created_at:          string;
  updated_at:          string;
}

export interface EventCategory {
  id:   string;
  name: string;
}

export interface EventHost {
  id:          string;
  host_name:   string;
  is_verified: boolean;
  user_id:     string | null;
  phone:       string | null;
  email:       string | null;
  bio:         string | null;
  photo:       string | null;
  created_at:  string;
  updated_at:  string;
}

export interface Event {
  id:              string;
  name:            string;
  start_date:      string;
  end_date:        string | null;
  address:         string | null;
  lat:             number | null;
  long:            number | null;
  is_parking:      boolean;
  is_pet_friendly: boolean;
  host_name:       string | null;
  host_id:         string | null;
  category_id:     string | null;
  is_verified:     boolean;
  description:     string | null;
  photos:          string[];
  capacity:        number | null;
  created_at:      string;
  updated_at:      string;
}

export interface ReservationType {
  id:            string;
  name:          string;
  event_id:      string;
  adult_price:   number;
  kid_price:     number;
  adult_d_price: number | null;
  kid_d_price:   number | null;
  total_slots:   number | null;
  created_at:    string;
}

export interface Reservation {
  id:                  string;
  event_id:            string;
  reservation_type_id: string;
  user_id:             string;
  adult_count:         number;
  kid_count:           number;
  total_amount:        number | null;
  is_paid:             boolean;
  razorpay_order_id:   string | null;
  razorpay_payment_id: string | null;
  notes:               string | null;
  created_at:          string;
  updated_at:          string;
}

export interface SeedPlantHub {
  id:                 string;
  name:               string;
  botanical_name:     string | null;
  common_name:        string | null;
  owner_id:           string;
  quantity_available: number | null;
  uom:                string | null;
  species:            string | null;
  description:        string | null;
  photos:             string[];
  exchange_type:      ExchangeType;
  price:              number | null;
  is_available:       boolean;
  created_at:         string;
  updated_at:         string;
}

export interface ForestSpace {
  id:            string;
  name:          string;
  area_in_acres: number | null;
  photos:        string[];
  lat:           number | null;
  long:          number | null;
  description:   string | null;
  registered_by: string | null;
  is_active:     boolean;
  created_at:    string;
  updated_at:    string;
}

export interface FarmStay {
  id:          string;
  name:        string;
  lat:         number | null;
  long:        number | null;
  farm_id:     string;
  description: string | null;
  photos:      string[];
  max_guests:  number;
  is_active:   boolean;
  created_at:  string;
  updated_at:  string;
}

export interface StayRoomType {
  id:          string;
  stay_id:     string;
  name:        string;
  description: string | null;
  capacity:    number;
  photos:      string[];
  created_at:  string;
}

export interface StayPricing {
  id:              string;
  stay_id:         string;
  room_type_id:    string | null;
  season_name:     string | null;
  start_date:      string;
  end_date:        string;
  price_per_night: number;
  min_nights:      number;
  created_at:      string;
}

export interface StayAvailability {
  id:           string;
  stay_id:      string;
  room_type_id: string | null;
  date:         string;
  is_available: boolean;
}

export interface StayCancellationPolicy {
  id:                string;
  stay_id:           string;
  name:              string;
  days_before:       number;
  refund_percentage: number;
  description:       string | null;
  created_at:        string;
}

export interface Booking {
  id:                     string;
  stay_id:                string;
  room_type_id:           string | null;
  guest_id:               string;
  check_in:               string;
  check_out:              string;
  guests_count:           number;
  total_price:            number;
  status:                 BookingStatus;
  razorpay_order_id:      string | null;
  razorpay_payment_id:    string | null;
  cancellation_policy_id: string | null;
  cancellation_reason:    string | null;
  cancelled_at:           string | null;
  refund_amount:          number | null;
  notes:                  string | null;
  created_at:             string;
  updated_at:             string;
}

// ── Joined / view types used in the admin panel ───────────────────────────────

/** Farm row with owner display names joined */
export interface FarmWithOwner extends Farm {
  owner1_name?: string | null;
  owner2_name?: string | null;
}

/** User row with tag names joined */
export interface UserWithTags extends User {
  tags?: string[];
}

// ── Supabase Database map ─────────────────────────────────────────────────────
export interface Database {
  public: {
    Tables: {
      users:                     { Row: User;                     Insert: Partial<User>;                     Update: Partial<User> };
      tags:                      { Row: Tag;                      Insert: Partial<Tag>;                      Update: Partial<Tag> };
      user_tags:                 { Row: UserTag;                  Insert: Partial<UserTag>;                  Update: Partial<UserTag> };
      farms:                     { Row: Farm;                     Insert: Partial<Farm>;                     Update: Partial<Farm> };
      event_category:            { Row: EventCategory;            Insert: Partial<EventCategory>;            Update: Partial<EventCategory> };
      event_host:                { Row: EventHost;                Insert: Partial<EventHost>;                Update: Partial<EventHost> };
      events:                    { Row: Event;                    Insert: Partial<Event>;                    Update: Partial<Event> };
      reservation_types:         { Row: ReservationType;          Insert: Partial<ReservationType>;          Update: Partial<ReservationType> };
      reservations:              { Row: Reservation;              Insert: Partial<Reservation>;              Update: Partial<Reservation> };
      seed_plant_hub:            { Row: SeedPlantHub;             Insert: Partial<SeedPlantHub>;             Update: Partial<SeedPlantHub> };
      forest_spaces:             { Row: ForestSpace;              Insert: Partial<ForestSpace>;              Update: Partial<ForestSpace> };
      farm_stays:                { Row: FarmStay;                 Insert: Partial<FarmStay>;                 Update: Partial<FarmStay> };
      stay_room_types:           { Row: StayRoomType;             Insert: Partial<StayRoomType>;             Update: Partial<StayRoomType> };
      stay_pricing:              { Row: StayPricing;              Insert: Partial<StayPricing>;              Update: Partial<StayPricing> };
      stay_availability:         { Row: StayAvailability;         Insert: Partial<StayAvailability>;         Update: Partial<StayAvailability> };
      stay_cancellation_policies:{ Row: StayCancellationPolicy;   Insert: Partial<StayCancellationPolicy>;   Update: Partial<StayCancellationPolicy> };
      bookings:                  { Row: Booking;                  Insert: Partial<Booking>;                  Update: Partial<Booking> };
    };
  };
}
