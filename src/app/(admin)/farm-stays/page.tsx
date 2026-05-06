import { AdminHeader } from "@/components/admin/admin-header";
import {
  FarmStaysTable,
  FarmStayWithMeta,
  BookingWithGuest,
} from "@/components/admin/farm-stays-table";
import { createClient } from "@/lib/supabase/server";
import { FarmStay, Booking, User } from "@/types/database";

async function getStaysAndBookings(): Promise<{
  stays: FarmStayWithMeta[];
  bookings: BookingWithGuest[];
}> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createClient()) as any;

  const [staysRes, bookingsRes, farmsRes] = await Promise.all([
    supabase.from("farm_stays").select("*").order("created_at", { ascending: false }),
    supabase.from("bookings").select("*").order("created_at", { ascending: false }),
    supabase.from("farms").select("id, name"),
  ]);

  const staysData = (staysRes.data ?? []) as FarmStay[];
  const bookingsData = (bookingsRes.data ?? []) as Booking[];

  // Farm name lookup
  const farmMap: Record<string, string> = {};
  if (farmsRes.data) {
    for (const f of farmsRes.data as Array<{ id: string; name: string }>) {
      farmMap[f.id] = f.name;
    }
  }

  // Booking count per stay
  const bookingCountMap: Record<string, number> = {};
  const activeCountMap: Record<string, number> = {};
  for (const b of bookingsData) {
    bookingCountMap[b.stay_id] = (bookingCountMap[b.stay_id] ?? 0) + 1;
    if (b.status === "confirmed") {
      activeCountMap[b.stay_id] = (activeCountMap[b.stay_id] ?? 0) + 1;
    }
  }

  const stays: FarmStayWithMeta[] = staysData.map((s) => ({
    ...s,
    farm_name: farmMap[s.farm_id] ?? null,
    booking_count: bookingCountMap[s.id] ?? 0,
    active_bookings: activeCountMap[s.id] ?? 0,
  }));

  // Fetch guest names for bookings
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

  // Stay name lookup
  const stayNameMap: Record<string, string> = {};
  for (const s of staysData) stayNameMap[s.id] = s.name;

  const bookings: BookingWithGuest[] = bookingsData.map((b) => ({
    ...b,
    guest_name: guestMap[b.guest_id] ?? null,
    stay_name: stayNameMap[b.stay_id] ?? null,
  }));

  return { stays, bookings };
}

export default async function FarmStaysPage() {
  const { stays, bookings } = await getStaysAndBookings();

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
      />
      <main className="flex-1 p-6">
        <FarmStaysTable stays={stays} bookings={bookings} />
      </main>
    </>
  );
}
