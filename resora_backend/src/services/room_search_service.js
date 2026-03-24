const { sequelize } = require("../../config/db_config");

class RoomSearchService {

  // 1. Get all room types (search filter dropdown)
  async getRoomTypes() {
    const [result] = await sequelize.query(
      `SELECT room_type_id, type_name
       FROM RoomTypes
       ORDER BY type_name ASC`
    );
    return result;
  }

  // 2. Get all active time slots (search filter dropdown)
  async getTimeSlots() {
    const [result] = await sequelize.query(
      `SELECT time_slot_id, slot_label, start_time, end_time
       FROM TimeSlots
       WHERE is_active = 1
       ORDER BY start_time ASC`
    );
    return result;
  }

  // 3. Get search filters (room types + time slots) in one round trip
  // Avoids two separate DB calls when loading the search page (S2)
  async getSearchFilters() {
    const [roomTypes] = await sequelize.query(
      `SELECT room_type_id, type_name FROM RoomTypes ORDER BY type_name ASC`
    );
    const [timeSlots] = await sequelize.query(
      `SELECT time_slot_id, slot_label, start_time, end_time
       FROM TimeSlots WHERE is_active = 1 ORDER BY start_time ASC`
    );
    return { roomTypes, timeSlots };
  }

  // 4. Search available rooms by room type, date, and time slot (S3 — S6 core query)
  // NOT EXISTS: short-circuits on first conflicting booking found — faster than LEFT JOIN + IS NULL
  // INNER JOIN on Buildings + RoomTypes: always present, safe structural joins
  async searchAvailableRooms(room_type_id, booking_date, time_slot_id) {
    const [result] = await sequelize.query(
      `SELECT
         r.room_id,
         r.room_name,
         r.capacity,
         r.floor,
         rt.type_name    AS room_type,
         b.building_name,
         b.block
       FROM Rooms r
       INNER JOIN RoomTypes rt ON r.room_type_id = rt.room_type_id
       INNER JOIN Buildings b  ON r.building_id  = b.building_id
       WHERE r.is_active    = 1
         AND r.room_type_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM Bookings bk
           WHERE bk.room_id      = r.room_id
             AND bk.time_slot_id = ?
             AND bk.booking_date = ?
             AND bk.status       NOT IN ('Cancelled', 'Rejected')
         )
       ORDER BY b.building_name ASC, r.floor ASC, r.room_name ASC`,
      { replacements: [room_type_id, time_slot_id, booking_date] }
    );
    return result;
  }

  // 5. Search available rooms across all types (fallback — no room type filter selected)
  // Same NOT EXISTS pattern — type filter simply removed from WHERE clause
  async getAllAvailableRooms(booking_date, time_slot_id) {
    const [result] = await sequelize.query(
      `SELECT
         r.room_id,
         r.room_name,
         r.capacity,
         r.floor,
         rt.type_name    AS room_type,
         b.building_name,
         b.block
       FROM Rooms r
       INNER JOIN RoomTypes rt ON r.room_type_id = rt.room_type_id
       INNER JOIN Buildings b  ON r.building_id  = b.building_id
       WHERE r.is_active = 1
         AND NOT EXISTS (
           SELECT 1 FROM Bookings bk
           WHERE bk.room_id      = r.room_id
             AND bk.time_slot_id = ?
             AND bk.booking_date = ?
             AND bk.status       NOT IN ('Cancelled', 'Rejected')
         )
       ORDER BY rt.type_name ASC, b.building_name ASC, r.floor ASC`,
      { replacements: [time_slot_id, booking_date] }
    );
    return result;
  }

  // 6. Get a single room's full details (S6 — room card display)
  async getRoomById(room_id) {
    const [result] = await sequelize.query(
      `SELECT
         r.room_id,
         r.room_name,
         r.capacity,
         r.floor,
         r.location,
         rt.type_name    AS room_type,
         b.building_name,
         b.block
       FROM Rooms r
       INNER JOIN RoomTypes rt ON r.room_type_id = rt.room_type_id
       INNER JOIN Buildings b  ON r.building_id  = b.building_id
       WHERE r.room_id = ?`,
      { replacements: [room_id] }
    );
    return result[0] || null;
  }

  // 7. Get booked slots for a room on a specific date (occupancy schedule)
  // UNION ALL in subquery resolves Teacher/TA name in one pass — no per-row correlated subquery
  async getRoomSchedule(room_id, booking_date) {
    const [result] = await sequelize.query(
      `SELECT
         bk.booking_id,
         bk.status,
         bk.purpose,
         ts.slot_label                 AS time_slot,
         ts.start_time,
         ts.end_time,
         COALESCE(req.name, 'Unknown') AS booked_by
       FROM Bookings bk
       INNER JOIN TimeSlots ts ON bk.time_slot_id = ts.time_slot_id
       INNER JOIN Users     u  ON bk.user_id      = u.user_id
       LEFT JOIN (
         SELECT teacher_id AS ref_id, name FROM Teachers
         UNION ALL
         SELECT ta_id,               name FROM TAs
       ) req ON req.ref_id = u.reference_id
       WHERE bk.room_id      = ?
         AND bk.booking_date = ?
         AND bk.status       NOT IN ('Cancelled', 'Rejected')
       ORDER BY ts.start_time ASC`,
      { replacements: [room_id, booking_date] }
    );
    return result;
  }

}

module.exports = new RoomSearchService();