// ta_service.js
// handles UC-13, UC-15, UC-16, UC-19

const { sequelize } = require("../../config/db_config");

class ta_service {

    // uc13: view / filter timetable
    async view_timetable(filters = {}) {
        const { department_id, section, batch_year, teacher_id, room_id } = filters;

        let where_clause = `WHERE 1=1`;
        const replacements = [];

        // only add filter to query if it was provided user, it is added using and push to initially base true query
        if (department_id) {
            where_clause += ` AND sc.department_id = ?`;
            replacements.push(department_id);
        }
        if (section) {
            where_clause += ` AND sc.section = ?`;
            replacements.push(section);
        }
        if (batch_year) {
            where_clause += ` AND sc.batch_year = ?`;
            replacements.push(batch_year);
        }
        if (teacher_id) {
            where_clause += ` AND sc.teacher_id = ?`;
            replacements.push(teacher_id);
        }
        if (room_id) {
            where_clause += ` AND sc.room_id = ?`;
            replacements.push(room_id);
        }

        const [result] = await sequelize.query(
            `SELECT
                sc.schedule_id,
                c.name          AS course_name,
                c.course_code,
                sc.section,
                sc.batch_year,
                r.room_number,
                r.building,
                r.floor,
                t.name          AS teacher_name,
                ts.day,
                ts.start_time,
                ts.end_time
             FROM Schedules sc
             JOIN Courses   c  ON sc.course_code  = c.course_code
             JOIN Rooms     r  ON sc.room_id      = r.room_id
             JOIN Teachers  t  ON sc.teacher_id   = t.teacher_id
             JOIN TimeSlots ts ON sc.slot_id      = ts.slot_id
             ${where_clause}
             ORDER BY ts.day, ts.start_time`,
            { replacements }
        );

        return result;
    }
//        uc 15 search available rooms
    async search_available_rooms(room_type, booking_date, slot_id) {

        // find rooms that match the type  and are NOT already booked or scheduled
        const [result] = await sequelize.query(
            `SELECT
                r.room_id,
                r.room_number,
                r.building,
                r.floor,
                r.capacity,
                r.room_type
             FROM Rooms r
             WHERE r.room_type = ?

             -- exclude rooms already booked for this date and slot
             AND r.room_id NOT IN (
                SELECT b.room_id
                FROM Bookings b
                WHERE b.booking_date  = ?
                AND b.slot_id         = ?
                AND b.status         != 'Cancelled'
             )

             -- exclude rooms that have a scheduled class for this slot
             AND r.room_id NOT IN (
                SELECT sc.room_id
                FROM Schedules sc
                WHERE sc.slot_id = ?
             )
             ORDER BY r.building, r.floor`,
            { replacements: [room_type, booking_date, slot_id, slot_id] }
        );


        return result;
    }

    // UC-16: book room

    async book_room(room_id, ta_id, slot_id, booking_date, purpose) {

        // QUERY 1: conflict check
    
        const [conflict] = await sequelize.query(
            `SELECT * FROM Bookings
             WHERE room_id      = ?
             AND slot_id        = ?
             AND booking_date   = ?
             AND status        != 'Cancelled'`,
            { replacements: [room_id, slot_id, booking_date] }
        );

        // if a conflict exists stop here do not create the booking
        if (conflict.length > 0) {
            return {
                success: false,
                message: "Room unavailable. Please choose another room"
            };
        }

        // QUERY 2: insert booking if no conflict
        await sequelize.query(
            `INSERT INTO Bookings
                (room_id, slot_id, booking_date, purpose, booked_by, status)
             VALUES
                (?, ?, ?, ?, ?, 'Pending')`,
            { replacements: [room_id, slot_id, booking_date, purpose, ta_id] }
        );

        return {
            success: true,
            message: "Booking request submitted. Awaiting Admin approval"
        };
    }

    // UC-19: get my bookings

    async get_my_bookings(ta_id) {

        // get all bookings that belong to this TA

        const [result] = await sequelize.query(
            `SELECT
                b.booking_id,
                r.room_number,
                r.building,
                r.floor,
                ts.day,
                ts.start_time,
                ts.end_time,
                b.booking_date,
                b.purpose,
                b.status
             FROM Bookings b
             JOIN Rooms     r  ON b.room_id  = r.room_id
             JOIN TimeSlots ts ON b.slot_id  = ts.slot_id
             WHERE b.booked_by  = ?
             ORDER BY b.booking_date DESC`,
            { replacements: [ta_id] }
        );


        return result;
    }

    // UC-19: cancel booking
    // TA can only cancel their OWN bookings

    async cancel_booking(booking_id, ta_id) {

        // QUERY 1: existence and ownership check

        const [booking] = await sequelize.query(
            `SELECT * FROM Bookings
             WHERE booking_id  = ?
             AND booked_by     = ?
             AND status        = 'Pending'`,
            { replacements: [booking_id, ta_id] }
        );

        // if booking not found or already processed stop here and return error
        if (booking.length === 0) {
            return {
                success: false,
                message: "Booking not found or already processed"
            };
        }

        // QUERY 2: update status to Cancelled
 
        await sequelize.query(
            `UPDATE Bookings
             SET status        = 'Cancelled'
             WHERE booking_id  = ?
             AND booked_by     = ?`,
            { replacements: [booking_id, ta_id] }
        );

        return {
            success: true,
            message: "Booking cancelled successfully"
        };
    }
}

module.exports = new ta_service();