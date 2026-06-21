const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));

// ✅ ضع API Keys هنا — المستخدم مش هيشوفها أبداً
const GEMINI_KEYS = [
  "YOUR_GEMINI_API_KEY_1",
  "YOUR_GEMINI_API_KEY_2",  // اختياري — بيتبدل تلقائي لو الأولى وقفت
];

let keyIndex = 0;
function getKey() {
  const k = GEMINI_KEYS[keyIndex % GEMINI_KEYS.length];
  keyIndex++;
  return k;
}

// Health check
app.get('/', (req, res) => res.json({ status: 'ok', message: 'Symptoms AI Backend is running 🏥' }));

// Main chat endpoint
app.post('/chat', async (req, res) => {
  const { messages, system } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array required' });
  }

  let lastError = null;
  // Try each key once before giving up
  for (let attempt = 0; attempt < GEMINI_KEYS.length; attempt++) {
    const key = getKey();
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: messages,
            systemInstruction: { parts: [{ text: system || '' }] },
            generationConfig: { temperature: 0.4, maxOutputTokens: 1024 }
          })
        }
      );
      const data = await geminiRes.json();
      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        return res.json({ text: data.candidates[0].content.parts[0].text });
      }
      lastError = data.error?.message || 'No response from Gemini';
    } catch (e) {
      lastError = e.message;
    }
  }
  res.status(500).json({ error: lastError || 'All keys failed' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
