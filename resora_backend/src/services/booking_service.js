const { sequelize } = require("../../config/db_config");

class BookService {

  // ─────────────────────────────────────────────
  // UC-16 — Book Room
  // ─────────────────────────────────────────────

  // 1. Check for room conflict on a given slot + date (UC-11 trigger)
  // WHY: Single EXISTS short-circuits on first match — faster than COUNT(*) which scans all rows
  // WHY: active checks folded into the same EXISTS to avoid two extra IN subquery scans
  async has_room_conflict(room_id, time_slot_id, booking_date) {
    const [result] = await sequelize.query(
      `SELECT CASE WHEN EXISTS (
         SELECT 1 FROM Bookings b
         WHERE b.room_id      = ?
           AND b.time_slot_id = ?
           AND b.booking_date = ?
           AND b.status       NOT IN ('Cancelled', 'Rejected')
           AND EXISTS (SELECT 1 FROM Rooms     WHERE room_id      = b.room_id      AND is_active = 1)
           AND EXISTS (SELECT 1 FROM TimeSlots WHERE time_slot_id = b.time_slot_id AND is_active = 1)
       ) THEN 1 ELSE 0 END AS conflict_found`,
      { replacements: [room_id, time_slot_id, booking_date] }
    );
    return result[0].conflict_found === 1;
  }

  // 2. Create a new booking with status = Pending
  // WHY: EXISTS instead of IN — stops scanning once a match is found
  // WHY: UNION ALL instead of UNION — no dedup overhead since teacher_id and ta_id are disjoint
  async book_room(user_id, room_id, time_slot_id, booking_date, purpose) {
    const conflict = await this.has_room_conflict(room_id, time_slot_id, booking_date);
    if (conflict) {
      return { success: false, message: "Room unavailable. Please choose another room." };
    }

    const [user] = await sequelize.query(
      `SELECT 1 FROM Users u
       WHERE u.user_id = ?
         AND u.role IN ('Teacher', 'TA')
         AND EXISTS (
           SELECT 1 FROM Teachers WHERE teacher_id = u.reference_id AND is_available = 1
           UNION ALL
           SELECT 1 FROM TAs      WHERE ta_id      = u.reference_id AND is_available = 1
         )`,
      { replacements: [user_id] }
    );

    if (!user.length) {
      return { success: false, message: "User not found or not eligible to book." };
    }

    await sequelize.query(
      `INSERT INTO Bookings (user_id, room_id, time_slot_id, booking_date, purpose, status)
       VALUES (?, ?, ?, ?, ?, 'Pending')`,
      { replacements: [user_id, room_id, time_slot_id, booking_date, purpose] }
    );

    // UC-17 — Notify Admin (uncomment when notificationService is ready)
    // notificationService.sendBookingRequestEmail(user_id, room_id, time_slot_id, booking_date);

    return {
      success: true,
      message: "Booking request submitted. Awaiting Admin approval.",
    };
  }

  // ─────────────────────────────────────────────
  // UC-18 — Approve / Reject Booking
  // ─────────────────────────────────────────────

  // 3. Get all pending bookings for Admin dashboard
  // WHY: Core tables (Users, Rooms, TimeSlots) use INNER JOIN — always present, optimizer can
  //      reorder and use index-nested-loop joins efficiently
  // WHY: Teacher/TA name + dept resolved via LEFT JOIN on derived subquery (one scan each table)
  //      instead of correlated subqueries that re-execute per row
  // WHY: RoomTypes uses LEFT JOIN since it is a small lookup table — single hash join pass
  async get_pending_bookings() {
    const [result] = await sequelize.query(
      `SELECT
         b.booking_id,
         b.booking_date,
         b.purpose,
         b.status,

         u.email                               AS requester_email,
         u.role                                AS requester_role,
         COALESCE(req.name, 'Unknown')         AS requester_name,
         COALESCE(dep.name, 'N/A')             AS department_name,

         r.room_name,
         r.location,
         r.capacity,
         rt.type_name                          AS room_type,

         ts.slot_label                         AS time_slot,
         ts.start_time,
         ts.end_time

       FROM Bookings b

       INNER JOIN Users     u  ON b.user_id      = u.user_id
       INNER JOIN Rooms     r  ON b.room_id      = r.room_id
       INNER JOIN TimeSlots ts ON b.time_slot_id = ts.time_slot_id
       LEFT  JOIN RoomTypes rt ON r.room_type_id = rt.room_type_id

       -- Resolve requester name from Teachers or TAs in one derived join (no per-row subquery)
       LEFT JOIN (
         SELECT teacher_id AS ref_id, name, department_id FROM Teachers
         UNION ALL
         SELECT ta_id,               name, department_id FROM TAs
       ) req ON req.ref_id = u.reference_id

       -- Resolve department name from the already-resolved ref_id (no second table scan)
       LEFT JOIN Departments dep ON dep.department_id = req.department_id

       WHERE b.status = 'Pending'
       ORDER BY b.booking_date ASC, ts.start_time ASC`
    );
    return result;
  }

  // 4. Approve or Reject a booking
  // WHY: INNER JOINs on Rooms + TimeSlots instead of correlated SELECT subqueries
  //      — joins are index seeks on PKs, correlated subqueries re-execute per row
  // WHY: LEFT JOIN Users for Admin reviewer since reviewed_by may be NULL
  async approve_or_reject_booking(booking_id, action) {
    if (!["Approved", "Rejected"].includes(action)) {
      return { success: false, message: "Invalid action. Use 'Approved' or 'Rejected'." };
    }

    const [booking] = await sequelize.query(
      `SELECT
         b.booking_id,
         b.status,
         b.user_id,
         b.booking_date,
         u.email       AS requester_email,
         r.room_name,
         ts.slot_label AS time_slot
       FROM      Bookings   b
       INNER JOIN Users     u  ON b.user_id      = u.user_id
       INNER JOIN Rooms     r  ON b.room_id      = r.room_id
       INNER JOIN TimeSlots ts ON b.time_slot_id = ts.time_slot_id
       WHERE b.booking_id = ?`,
      { replacements: [booking_id] }
    );

    if (!booking.length) {
      return { success: false, message: "Booking not found." };
    }

    // Alternate Course (S5) — already cancelled by Teacher/TA
    if (booking[0].status === "Cancelled") {
      return {
        success: false,
        message: "Booking no longer active — it was cancelled by the requester.",
      };
    }

    await sequelize.query(
      `UPDATE Bookings SET status = ? WHERE booking_id = ?`,
      { replacements: [action, booking_id] }
    );

    // UC-17 — Notify Teacher/TA of Admin's decision (uncomment when ready)
    // notificationService.sendDecisionEmail(booking[0].user_id, action);

    return {
      success: true,
      message: `Booking has been ${action}.`,
    };
  }

  // ─────────────────────────────────────────────
  // UC-19 — Cancel Booking
  // ─────────────────────────────────────────────

  // 5. Get all bookings for a specific user (My Bookings page)
  // WHY: INNER JOIN on Rooms + TimeSlots (always present)
  // WHY: LEFT JOIN RoomTypes — small lookup, single pass
  // WHY: LEFT JOIN Users for reviewer — nullable, filter pushed into ON clause (not WHERE)
  //      so it stays an outer join and does not accidentally filter out unreviewed bookings
  async get_user_bookings(user_id) {
    const [result] = await sequelize.query(
      `SELECT
         b.booking_id,
         b.booking_date,
         b.purpose,
         b.status,

         r.room_name,
         r.location,
         r.capacity,
         rt.type_name  AS room_type,

         ts.slot_label AS time_slot,
         ts.start_time,
         ts.end_time,

         adm.email     AS reviewed_by

       FROM      Bookings   b
       INNER JOIN Rooms     r   ON b.room_id      = r.room_id
       INNER JOIN TimeSlots ts  ON b.time_slot_id = ts.time_slot_id
       LEFT  JOIN RoomTypes rt  ON r.room_type_id = rt.room_type_id
       LEFT  JOIN Users     adm ON adm.user_id    = b.reviewed_by AND adm.role = 'Admin'

       WHERE b.user_id = ?
       ORDER BY b.booking_date DESC, ts.start_time ASC`,
      { replacements: [user_id] }
    );
    return result;
  }

  // 6. Cancel a pending booking
  // WHY: INNER JOIN on Rooms + TimeSlots to get display fields in same round trip
  // WHY: ownership + status validation done in JS after single DB fetch (no extra queries)
  async cancel_booking(booking_id, user_id) {
    const [booking] = await sequelize.query(
      `SELECT
         b.booking_id,
         b.status,
         b.user_id,
         r.room_name,
         ts.slot_label AS time_slot,
         b.booking_date
       FROM      Bookings   b
       INNER JOIN Rooms     r  ON b.room_id      = r.room_id
       INNER JOIN TimeSlots ts ON b.time_slot_id = ts.time_slot_id
       WHERE b.booking_id = ?`,
      { replacements: [booking_id] }
    );

    if (!booking.length) {
      return { success: false, message: "Booking not found." };
    }

    if (booking[0].user_id !== user_id) {
      return { success: false, message: "Unauthorized. You can only cancel your own bookings." };
    }

    if (booking[0].status !== "Pending") {
      return {
        success: false,
        message: `Only Pending bookings can be cancelled. Current status: ${booking[0].status}.`,
      };
    }

    await sequelize.query(
      `UPDATE Bookings SET status = 'Cancelled' WHERE booking_id = ?`,
      { replacements: [booking_id] }
    );

    return {
      success: true,
      message: "Booking has been cancelled. The room and time slot are now available.",
    };
  }

}

module.exports = new BookService();