const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Hardcoded email ki jagah ab hum process.env use karenge [cite: 40, 52]
const OFFICIAL_EMAIL = process.env.OFFICIAL_EMAIL; 

// ================= AI SETUP =================
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function askAI(question) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Document says gemini-1.5-flash is preferred

    const result = await model.generateContent(
      `Answer in exactly one word: ${question}` // Requirement for single-word response [cite: 34]
    );

    const text = result.response.text();
    return text.trim().split(/\s+/)[0];
  } catch (err) {
    console.error("Gemini SDK Error:", err.message);
    throw err;
  }
}

// ================= HELPERS =================
const getHCF = (a, b) => (b === 0 ? a : getHCF(b, a % b));
const getLCM = (a, b) => (a === 0 || b === 0 ? 0 : Math.abs(a * b) / getHCF(a, b));

// ================= POST /bfhl API =================
app.post("/bfhl", async (req, res) => {
  try {
    const body = req.body;
    const keys = Object.keys(body || {});

    // Must contain exactly one functional key [cite: 32]
    if (keys.length !== 1) {
      return res.status(400).json({ is_success: false, error: "Invalid Input" });
    }

    const key = keys[0];
    const value = body[key];

    // Response structure check [cite: 36, 39, 40, 41]
    const baseResponse = {
        is_success: true,
        official_email: OFFICIAL_EMAIL
    };

    if (key === "fibonacci") {
      let n = parseInt(value);
      let arr = [0, 1];
      for (let i = 2; i < n; i++) arr.push(arr[i - 1] + arr[i - 2]);
      return res.json({ ...baseResponse, data: arr.slice(0, n) });
    }

    if (key === "AI") {
      const result = await askAI(value);
      return res.json({ ...baseResponse, data: result });
    }

    if (key === "lcm") {
        const result = value.reduce((a, b) => getLCM(a, b));
        return res.json({ ...baseResponse, data: result });
    }

    if (key === "hcf") {
        const result = value.reduce((a, b) => getHCF(a, b));
        return res.json({ ...baseResponse, data: result });
    }

    if (key === "prime") {
        const isP = (n) => {
            if (n < 2) return false;
            for (let i = 2; i <= Math.sqrt(n); i++) if (n % i === 0) return false;
            return true;
        };
        return res.json({ ...baseResponse, data: value.filter(isP) });
    }

    res.status(400).json({ is_success: false, error: "Invalid key" });
  } catch (err) {
    res.status(500).json({ is_success: false, error: "Server Error" });
  }
});

// ================= HEALTH API =================
app.get("/health", (req, res) => {
  res.json({ is_success: true, official_email: OFFICIAL_EMAIL });
});

app.listen(PORT, () => console.log(`Server on ${PORT}`));