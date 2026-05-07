import { AdminHeader } from "@/components/admin/admin-header";
import {
  FarmStaysTable,
  FarmStayWithMeta,
  BookingWithGuest,
} from "@/components/admin/farm-stays-table";
import { CreateFarmStayDialog, FarmOption } from "@/components/admin/create-farm-stay-dialog";
import { UserOption } from "@/components/admin/create-booking-dialog";
import { createClient } from "@/lib/supabase/server";
import { FarmStay, Booking, StayRoomType, User } from "@/types/database";

async function getPageData(): Promise<{
  stays: FarmStayWithMeta[];
  bookings: BookingWithGuest[];
  farms: FarmOption[];
  roomTypesByStay: Record<string, StayRoomType[]>;
  users: UserOption[];
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [staysRes, bookingsRes, allFarmsRes, approvedFarmsRes, roomTypesRes, usersRes] =
    await Promise.all([
      supabase.from("farm_stays").select("*").order("created_at", { ascending: false }),
      supabase.from("bookings").select("*").order("created_at", { ascending: false }),
      supabase.from("farms").select("id, name"),
      supabase
        .from("farms")
        .select("id, name")
        .eq("verification_status", "approved")
        .eq("is_active", true)
        .order("name"),
      supabase.from("stay_room_types").select("*").order("created_at"),
      supabase
        .from("users")
        .select("id, first_name, last_name, username, phone")
        .eq("is_active", true)
        .order("first_name"),
    ]);

  const staysData = (staysRes.data ?? []) as FarmStay[];
  const bookingsData = (bookingsRes.data ?? []) as Booking[];
  const roomTypesData = (roomTypesRes.data ?? []) as StayRoomType[];

  // All-farms map for display names
  const farmMap: Record<string, string> = {};
  if (allFarmsRes.data) {
    for (const f of allFarmsRes.data as Array<{ id: string; name: string }>) {
      farmMap[f.id] = f.name;
    }
  }

  // Approved+active farms for the create dropdown
  const farms: FarmOption[] = (approvedFarmsRes.data ?? []).map(
    (f: { id: string; name: string }) => ({ id: f.id, name: f.name })
  );

  // Room types indexed by stay_id
  const roomTypesByStay: Record<string, StayRoomType[]> = {};
  for (const rt of roomTypesData) {
    if (!roomTypesByStay[rt.stay_id]) roomTypesByStay[rt.stay_id] = [];
    roomTypesByStay[rt.stay_id].push(rt);
  }

  // Booking counts
  const bookingCountMap: Record<string, number> = {};
  const activeCountMap: Record<string, number> = {};
  for (const b of bookingsData) {
    bookingCountMap[b.stay_id] = (bookingCountMap[b.stay_id] ?? 0) + 1;
    if (b.status === "confirmed") activeCountMap[b.stay_id] = (activeCountMap[b.stay_id] ?? 0) + 1;
  }

  const stays: FarmStayWithMeta[] = staysData.map((s) => ({
    ...s,
    farm_name: farmMap[s.farm_id] ?? null,
    booking_count: bookingCountMap[s.id] ?? 0,
    active_bookings: activeCountMap[s.id] ?? 0,
  }));

  // Guest names for bookings
  const guestIds = [...new Set(bookingsData.map((b) => b.guest_id))];
  const guestMap: Record<string, string> = {};
  if (guestIds.length > 0) {
    const { data: guests } = await supabase
      .from("users")
      .select("id, first_name, last_name, username")
      .in("id", guestIds);
    if (guests) {
      for (const g of guests as Pick<User, "id" | "first_name" | "last_name" | "username">[]) {
        const parts = [g.first_name, g.last_name].filter(Boolean);
        guestMap[g.id] = parts.length > 0 ? parts.join(" ") : g.username ?? "Guest";
      }
    }
  }

  const stayNameMap: Record<string, string> = {};
  for (const s of staysData) stayNameMap[s.id] = s.name;

  const bookings: BookingWithGuest[] = bookingsData.map((b) => ({
    ...b,
    guest_name: guestMap[b.guest_id] ?? null,
    stay_name: stayNameMap[b.stay_id] ?? null,
  }));

  // Users list for guest selection in booking creation
  const users: UserOption[] = (usersRes.data ?? []).map(
    (u: Pick<User, "id" | "first_name" | "last_name" | "username" | "phone">) => {
      const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
      const display = name
        ? `${name}${u.phone ? ` · ${u.phone}` : ""}`
        : u.username ?? u.phone ?? "User";
      return { id: u.id, display };
    }
  );

  return { stays, bookings, farms, roomTypesByStay, users };
}

export default async function FarmStaysPage() {
  const { stays, bookings, farms, roomTypesByStay, users } = await getPageData();

  const activeStays = stays.filter((s) => s.is_active).length;
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed").length;
  const totalRevenue = bookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.total_price, 0);

  return (
    <>
      <AdminHeader
        title="Farm Stays"
        subtitle={`${stays.length} stays · ${activeStays} active · ${confirmedBookings} confirmed bookings · ₹${totalRevenue.toLocaleString("en-IN")} revenue`}
        action={<CreateFarmStayDialog farms={farms} />}
      />
      <main className="flex-1 p-6">
        <FarmStaysTable
          stays={stays}
          bookings={bookings}
          farms={farms}
          roomTypesByStay={roomTypesByStay}
          users={users}
        />
      </main>
    </>
  );
}
