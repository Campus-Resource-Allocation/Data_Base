const axios = require("axios");

const LLM_API_URL = process.env.LLM_API_URL;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama3-70b-8192";

async function clean_data(raw_data) {
  try {
    const response = await axios.post(
      LLM_API_URL,
      {
        model: GROQ_MODEL,
        messages: [
          {
            role: "system",
            content: `
You are a data cleaning assistant.

Rules:
- Clean timetable data
- DO NOT generate IDs
- DO NOT add extra fields
- Return ONLY JSON array

Format:
[
  {
    "course_code": "...",
    "room_number": "...",
    "teacher_name": "...",
    "day": "...",
    "start_time": "...",
    "end_time": "...",
    "section": "...",
    "batch_year": 2024
  }
]
`
          },
          {
            role: "user",
            content: JSON.stringify(raw_data)
          }
        ],
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    let output = response.data.choices[0].message.content;

    // Clean markdown if exists
    output = output.trim();
    if (output.startsWith("```")) {
      output = output.replace(/```json|```/g, "").trim();
    }

    const parsed = JSON.parse(output);

    if (!Array.isArray(parsed)) {
      throw new Error("Invalid LLM output");
    }

    return parsed;

  } catch (err) {
    throw new Error("Groq API failed: " + err.message);
  }
}

module.exports = {
  clean_data
};