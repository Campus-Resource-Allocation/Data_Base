const file_service = require("./file_service");
const llm_service = require("./llm_service");
const insert_service = require("./insert_service");

exports.process = async (filePath) => {
  try {
    // 1️⃣ Parse Excel
    const rawData = await file_service.parse_excel(filePath);
    console.log("✅ Parsed Excel");

    // 2️⃣ Send to LLM for cleaning & structuring
    const structuredData = await llm_service.generate(rawData);
    console.log("✅ LLM cleaned & structured data");

    // 3️⃣ Insert into DB (commented for debugging)
    // const stats = await insert_service.insert_all(structuredData);
    // console.log("✅ Inserted into DB");

    // Return summary for debugging
    return {
      message: "Timetable processed successfully",
      summary: {
        departments: structuredData.departments.length,
        teachers: structuredData.teachers.length,
        courses: structuredData.courses.length,
        rooms: structuredData.rooms.length,
        schedules: structuredData.schedules.length
      },
      data: structuredData // Include full data for debugging
    };

  } catch (err) {
    console.error("Pipeline failed:", err.message);
    throw new Error(err.message);
  }
};