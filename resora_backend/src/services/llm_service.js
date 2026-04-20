// const axios = require("axios");

// const LLM_API_URL = process.env.LLM_API_URL;
// const GROQ_API_KEY = process.env.GROQ_API_KEY;
// const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

// async function generate(raw_data) {
//   try {
//     const response = await axios.post(
//       LLM_API_URL,
//       {
//         model: GROQ_MODEL,
//         messages: [
//           {
//             role: "system",
//             content: `
// You are a data cleaning assistant for a university timetable system.

// Your job:
// - Clean and normalize messy Excel timetable data
// - Extract ALL entities: departments, teachers, courses, rooms, timeslots, schedules
// - DO NOT generate fake data
// - DO NOT add IDs (they are auto-generated)
// - Return ONLY valid JSON

// Output format (STRICT):
// {
//   "departments": [
//     { "name": "Computer Science" }
//   ],
//   "teachers": [
//     { 
//       "name": "Dr. John Doe",
//       "email": "john.doe@university.edu",
//       "department_name": "Computer Science"
//     }
//   ],
//   "rooms": [
//     {
//       "room_number": "101",
//       "building": "A Block",
//       "floor": 1,
//       "capacity": 60,
//       "room_type": "Class Room"
//     }
//   ],
//   "courses": [
//     {
//       "course_code": "CS101",
//       "name": "Introduction to Programming",
//       "credit_hours": 3,
//       "course_type": "Theory",
//       "semester": 1,
//       "department_name": "Computer Science",
//       "teacher_name": "Dr. John Doe"
//     }
//   ],
//   "schedules": [
//     {
//       "course_code": "CS101",
//       "room_number": "101",
//       "teacher_name": "Dr. John Doe",
//       "department_name": "Computer Science",
//       "semester": 1,
//       "day": "Monday",
//       "start_time": "09:00:00",
//       "end_time": "10:30:00",
//       "section": "A",
//       "batch_year": 2024
//     }
//   ]
// }

// Rules:
// - day must be one of: Monday, Tuesday, Wednesday, Thursday, Friday
// - course_type must be: Theory or Lab
// - room_type must be one of: Seminar Hall, Class Room, Computer Lab, Robotics Lab, Electrical lab, English Lab
// - time format: HH:MM:SS (24-hour)
// - Normalize names (proper capitalization)
// - Extract email from teacher names if present, otherwise generate: firstname.lastname@university.edu
// - semester must be 1-8
// - All department_name, teacher_name, room_number references must match exactly
// `
//           },
//           {
//             role: "user",
//             content: JSON.stringify(raw_data, null, 2)
//           }
//         ],
//         temperature: 0.1
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${GROQ_API_KEY}`,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     let output = response.data.choices[0].message.content;

//     output = output.trim();
//     if (output.startsWith("```")) {
//       output = output.replace(/```json|```/g, "").trim();
//     }

//     const parsed = JSON.parse(output);

//     if (!parsed.departments || !parsed.teachers || !parsed.courses || !parsed.rooms || !parsed.schedules) {
//       throw new Error("LLM output missing required sections");
//     }

//     return parsed;

//   } catch (err) {
//     console.error("LLM Error:", err.response?.data || err.message);
//     throw new Error("LLM processing failed: " + err.message);
//   }
// }

// module.exports = {
//   generate
// };


// const axios = require("axios");

// // ✅ OPENROUTER CONFIG
// const LLM_API_URL = process.env.LLM_API_URL;
// const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
// const LLM_MODEL = process.env.LLM_MODEL || "openai/gpt-oss-120b:free";

// // 🔹 CHUNK FUNCTION
// function chunkArray(array, size = 25) {
//   const result = [];
//   for (let i = 0; i < array.length; i += size) {
//     result.push(array.slice(i, i + size));
//   }
//   return result;
// }

// // 🔹 CLEAN MARKDOWN
// function cleanLLMOutput(output) {
//   output = output.trim();
//   if (output.startsWith("```")) {
//     output = output.replace(/```json|```/g, "").trim();
//   }
//   return output;
// }

// // 🔹 VALIDATION
// function validateStructuredData(data) {
//   if (!data.departments || !data.teachers || !data.courses || !data.rooms || !data.schedules) {
//     throw new Error("LLM output missing required sections");
//   }

//   for (const sched of data.schedules) {
//     if (!sched.course_code || !sched.teacher_name || !sched.room_number) {
//       throw new Error("Invalid schedule entry");
//     }

//     if (!sched.day || !sched.start_time || !sched.end_time) {
//       throw new Error("Invalid time/day in schedule");
//     }
//   }

//   return true;
// }

// // 🔹 DEDUPLICATION
// function deduplicate(arr, keyFn) {
//   const map = new Map();
//   for (const item of arr) {
//     const key = keyFn(item);
//     if (!map.has(key)) {
//       map.set(key, item);
//     }
//   }
//   return Array.from(map.values());
// }

// // 🔹 CALL LLM (UPDATED FOR OPENROUTER)
// async function callLLM(chunk) {
//   const response = await axios.post(
//     LLM_API_URL,
//     {
//       model: LLM_MODEL,
//       messages: [
//         {
//           role: "system",
//           content: `
// You are a strict backend data processor.

// Extract:
// - departments
// - teachers
// - courses
// - rooms
// - schedules

// Rules:
// - NO IDs
// - NO fake data
// - Strict JSON only
// - Output must match database structure exactly
// `
//         },
//         {
//           role: "user",
//           content: JSON.stringify(chunk)
//         }
//       ],
//       temperature: 0.1
//     },
//     {
//       headers: {
//         Authorization: `Bearer ${OPENROUTER_API_KEY}`,
//         "Content-Type": "application/json",
//         "HTTP-Referer": "http://localhost:3000",
//         "X-Title": "Campus Resource System"
//       }
//     }
//   );

//   let output = response.data.choices[0].message.content;
//   output = cleanLLMOutput(output);

//   return JSON.parse(output);
// }

// // 🔹 MAIN FUNCTION
// async function generate(raw_data) {
//   try {
//     const chunks = chunkArray(raw_data, 25);

//     let finalData = {
//       departments: [],
//       teachers: [],
//       courses: [],
//       rooms: [],
//       schedules: []
//     };

//     for (let i = 0; i < chunks.length; i++) {
//       console.log(`Processing chunk ${i + 1}/${chunks.length}`);

//       let retries = 2;
//       let chunkResult;

//       while (retries >= 0) {
//         try {
//           chunkResult = await callLLM(chunks[i]);
//           break;
//         } catch (err) {
//           if (retries === 0) throw err;
//           retries--;
//           console.log("Retrying chunk...");
//         }
//       }

//       validateStructuredData(chunkResult);

//       finalData.departments.push(...chunkResult.departments);
//       finalData.teachers.push(...chunkResult.teachers);
//       finalData.courses.push(...chunkResult.courses);
//       finalData.rooms.push(...chunkResult.rooms);
//       finalData.schedules.push(...chunkResult.schedules);
//     }

//     // 🔥 DEDUPLICATION
//     finalData.departments = deduplicate(finalData.departments, d => d.name);
//     finalData.teachers = deduplicate(finalData.teachers, t => t.name);
//     finalData.rooms = deduplicate(finalData.rooms, r => r.room_number);
//     finalData.courses = deduplicate(finalData.courses, c => c.course_code);

//     console.log("LLM processing complete ✅");

//     return finalData;

//   } catch (err) {
//     console.error("LLM Error:", err.response?.data || err.message);
//     throw new Error("LLM processing failed: " + err.message);
//   }
// }

// module.exports = {
//   generate
// };
const axios = require("axios");

const LLM_API_URL = process.env.LLM_API_URL;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const LLM_MODEL = process.env.LLM_MODEL;

// 🔹 chunking
function chunkArray(arr, size = 25) {
  const res = [];
  for (let i = 0; i < arr.length; i += size) {
    res.push(arr.slice(i, i + size));
  }
  return res;
}

// 🔹 clean markdown
function clean(output) {
  output = output.trim();
  if (output.startsWith("```")) {
    output = output.replace(/```json|```/g, "").trim();
  }
  return output;
}

// 🔹 safe parse
function safeParse(output) {
  try {
    return JSON.parse(output);
  } catch {
    // 🔥 try to extract JSON manually
    const start = output.indexOf("{");
    const end = output.lastIndexOf("}");

    if (start !== -1 && end !== -1) {
      const sliced = output.slice(start, end + 1);
      try {
        return JSON.parse(sliced);
      } catch {}
    }

    console.log("❌ JSON parse failed completely");
    return null;
  }
}

// 🔹 LLM call
async function callLLM(chunk, index) {
  try {
    console.log(`🚀 Sending chunk ${index}`);

    const res = await axios.post(
      LLM_API_URL,
      {
        model: LLM_MODEL,
        messages: [
          {
            role: "system",
            content: `
Return ONLY JSON.

Structure:
{
  "departments": [],
  "teachers": [],
  "courses": [],
  "rooms": [],
  "schedules": []
}

Rules:
- No explanation
- No markdown
- No IDs
`
          },
          {
            role: "user",
            content: JSON.stringify(chunk)
          }
        ],
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "Campus Resource System"
        }
      }
    );

    let output = res.data.choices[0].message.content;
    output = clean(output);

    console.log(`✅ Chunk ${index} done`);

    return safeParse(output);

  } catch (err) {
    console.log(`❌ Chunk ${index} failed`);
    return null;
  }
}

// 🔹 MAIN (PARALLEL)
async function generate(raw_data) {
  const chunks = chunkArray(raw_data, 25);

  console.log(`Total chunks: ${chunks.length}`);

  // 🔥 PARALLEL EXECUTION
  const promises = chunks.map((chunk, i) => callLLM(chunk, i + 1));

  const results = await Promise.all(promises);

  // 🔹 merge
  let final = {
    departments: [],
    teachers: [],
    courses: [],
    rooms: [],
    schedules: []
  };

  for (const res of results) {
    if (!res) continue;

    final.departments.push(...(res.departments || []));
    final.teachers.push(...(res.teachers || []));
    final.courses.push(...(res.courses || []));
    final.rooms.push(...(res.rooms || []));
    final.schedules.push(...(res.schedules || []));
  }

  console.log("✅ All chunks processed");

  return final;
}

module.exports = { generate };