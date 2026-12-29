import { all } from "@/lib/db";
import { ensureUpcomingRecurring } from "@/lib/ops";
import { todayISO, addDays, weekStart } from "@/lib/format";
import CalendarBoard, { type CalBooking } from "@/components/admin/CalendarBoard";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const sp = await searchParams;
  const today = todayISO();
  const ws = /^\d{4}-\d{2}-\d{2}$/.test(sp.week ?? "") ? weekStart(sp.week!) : weekStart(today);
  const we = addDays(ws, 6);
  await ensureUpcomingRecurring();

  const bookings = (await all<CalBooking>(
    `SELECT b.id, b.date, b.window_start, b.window_end, b.status, b.price_kes, b.address, b.notes, b.crew_id, b.service_id, b.client_id,
            c.name AS client_name, c.phone AS client_phone, s.name AS service_name,
            cr.name AS crew_name, a.name AS area_name, a.zone_id AS zone_id, b.recurring_id
     FROM bookings b
     JOIN clients c ON c.id = b.client_id
     JOIN services s ON s.id = b.service_id
     LEFT JOIN crews cr ON cr.id = b.crew_id
     LEFT JOIN areas a ON a.id = b.area_id
     WHERE b.date >= ? AND b.date <= ?
     ORDER BY b.date, b.window_start`,
    [ws, we],
  )) as CalBooking[];

  const clients = await all<{ id: number; name: string; phone: string; address: string; default_area_id: number | null }>(
    "SELECT id, name, phone, address, default_area_id FROM clients ORDER BY name",
  );
  const services = await all<{ id: number; name: string }>("SELECT id, name FROM services WHERE active = 1 ORDER BY sort");
  const crews = await all<{ id: number; name: string }>("SELECT id, name FROM crews WHERE active = 1 ORDER BY name");
  const zones = await all<{ id: number; name: string }>("SELECT id, name FROM zones ORDER BY id");
  const areas = await all<{ id: number; name: string; zone_id: number }>("SELECT id, name, zone_id FROM areas ORDER BY name");

  return (
    <CalendarBoard
      weekStart={ws}
      weekEnd={we}
      today={today}
      bookings={bookings}
      clients={clients}
      services={services}
      crews={crews}
      zones={zones}
      areas={areas}
    />
  );
}
