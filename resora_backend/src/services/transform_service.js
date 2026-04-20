// function transform(data) {
//   if (!Array.isArray(data)) {
//     throw new Error("Transform expects an array");
//   }

//   return data.map((row, index) => {

//     // Basic validation
//     if (!row.course_code || !row.room_id || !row.teacher_id) {
//       throw new Error(`Missing required fields in row ${index}`);
//     }

//     if (!row.day || !row.start_time || !row.end_time) {
//       throw new Error(`Invalid time data in row ${index}`);
//     }

//     return {
//       timeslot: {
//         department_id: parseInt(row.department_id),
//         semester: parseInt(row.semester || 1),
//         course_code: row.course_code,
//         day: row.day,
//         start_time: row.start_time,
//         end_time: row.end_time
//       },

//       schedule: {
//         course_code: row.course_code,
//         room_id: parseInt(row.room_id),
//         teacher_id: parseInt(row.teacher_id),
//         section: row.section,
//         batch_year: parseInt(row.batch_year),
//         department_id: parseInt(row.department_id)
//       }
//     };
//   });
// }

// module.exports = {
//   transform
// };