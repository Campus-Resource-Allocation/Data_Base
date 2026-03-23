const Schedule = require("./Schedule");
const Course   = require("./Course");
const Room     = require("./Room");
const TimeSlot = require("./TimeSlot");
 
// Associations for timetable queries
Schedule.belongsTo(Course,   { foreignKey: "course_code" });
Schedule.belongsTo(Room,     { foreignKey: "room_id" });
Schedule.belongsTo(TimeSlot, { foreignKey: "slot_id" });
 
module.exports = { Schedule, Course, Room, TimeSlot };