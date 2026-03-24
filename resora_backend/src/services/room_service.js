const { sequelize } = require("../../config/db_config");

class RoomService {

    // 1. Get all rooms (SELECT)
    async get_all() {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Rooms`, { replacements: [] });
        return result;
    }

    // 2. Get room by id (SELECT + WHERE)
    async get_by_id(room_id) {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Rooms 
                                            WHERE room_id = ?`, { replacements: [room_id] });
        return result[0];
    }

    // 3. Create room (INSERT)
    async create(room_number, building, floor, capacity, room_type) {
        const [result] = await sequelize.query(`INSERT INTO Rooms (room_number, building, floor, capacity, room_type) 
                                            VALUES (?, ?, ?, ?, ?)`, { replacements: [room_number, building, floor, capacity, room_type] });
        return result;
    }

    // 4. Update room (UPDATE)
    async update(room_id, room_number, building, floor, capacity, room_type) {
        const [result] = await sequelize.query(`UPDATE Rooms 
                                            SET room_number = ?, building = ?, floor = ?, capacity = ?, room_type = ? 
                                            WHERE room_id = ?`, { replacements: [room_number, building, floor, capacity, room_type, room_id] });
        return result;
    }

    // 5. Delete room (DELETE)
    async delete(room_id) {
        const [result] = await sequelize.query(`DELETE 
                                            FROM Rooms 
                                            WHERE room_id = ?`, { replacements: [room_id] });
        return result;
    }

    // 6. Search room by building name (LIKE)
    async search_by_building(building) {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Rooms 
                                            WHERE building LIKE ?`, { replacements: [`%${building}%`] });
        return result;
    }

    // 7. Get rooms by type ordered by capacity (WHERE + ORDER BY)
    async get_by_type_ordered_by_capacity(room_type) {
        const [result] = await sequelize.query(`SELECT * 
                                            FROM Rooms 
                                            WHERE room_type = ? 
                                            ORDER BY capacity DESC`, { replacements: [room_type] });
        return result;
    }

    // 8. Count rooms by type (COUNT + GROUP BY)
    async count_by_type() {
        const [result] = await sequelize.query(`SELECT room_type, COUNT(*) AS total_rooms 
                                            FROM Rooms 
                                            GROUP BY room_type`, { replacements: [] });
        return result;
    }

    // 9. Get rooms with avg capacity greater than given value (AVG + HAVING + GROUP BY)
    async get_rooms_above_avg_capacity() {
        const [result] = await sequelize.query(`SELECT room_type, AVG(capacity) AS avg_capacity
                                            FROM Rooms
                                            GROUP BY room_type
                                            HAVING AVG(capacity) > 30`, { replacements: [] });
        return result;
    }

    // 10. Get rooms with their schedules (LEFT JOIN)
    async get_rooms_with_schedules() {
        const [result] = await sequelize.query(`SELECT r.room_id, r.room_number, r.building, r.floor, r.room_type,
                                                   s.schedule_id, s.course_code, s.section, s.batch_year
                                            FROM Rooms r 
                                            LEFT JOIN Schedules s ON r.room_id = s.room_id`, { replacements: [] });
        return result;
    }

    // 11. Get rooms with their bookings (JOIN)
    async get_rooms_with_bookings() {
        const [result] = await sequelize.query(`SELECT r.room_id, r.room_number, r.building,
                                                   b.booking_id, b.booking_date, b.purpose, b.status
                                            FROM Rooms r 
                                            JOIN Bookings b ON r.room_id = b.room_id`, { replacements: [] });
        return result;
    }

    // 12. Get rooms not booked on a specific date (SUB QUERY)
    async get_available_rooms_on_date(booking_date) {
        const [result] = await sequelize.query(`SELECT * FROM Rooms 
                                            WHERE room_id NOT IN (
                                              SELECT room_id FROM Bookings 
                                              WHERE booking_date = ? AND status = 'Confirmed'
                                            )`, { replacements: [booking_date] });
        return result;
    }

    // 13. Get all rooms with max and min capacity (MAX + MIN)
    async get_max_min_capacity() {
        const [result] = await sequelize.query(`SELECT MAX(capacity) AS max_capacity, 
                                                   MIN(capacity) AS min_capacity 
                                            FROM Rooms`, { replacements: [] });
        return result[0];
    }

    // 14. Get rooms from schedules and bookings combined (UNION)
    async get_rooms_in_use() {
        const [result] = await sequelize.query(`SELECT room_id FROM Schedules
                                            UNION
                                            SELECT room_id FROM Bookings`, { replacements: [] });
        return result;
    }

    // 15. Get rooms that are scheduled but never booked (EXCEPT)
    async get_scheduled_but_never_booked() {
        const [result] = await sequelize.query(`SELECT room_id FROM Schedules
                                            EXCEPT
                                            SELECT room_id FROM Bookings`, { replacements: [] });
        return result;
    }

    // 16. Get rooms that appear in both schedules and bookings (INTERSECT)
    async get_rooms_in_both() {
        const [result] = await sequelize.query(`SELECT room_id FROM Schedules
                                            INTERSECT
                                            SELECT room_id FROM Bookings`, { replacements: [] });
        return result;
    }

}

module.exports = new RoomService();