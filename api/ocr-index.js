/**
 * Optional Gemini Vision endpoint to extract chapters & page numbers
 * cleanly from photographed textbook index pages (English & Hindi!).
 * Falls back gracefully to client-side Tesseract.js OCR when LLM_API_KEY is unset.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();

  if (!apiKey || provider !== 'gemini') {
    return res.status(200).json({ source: 'client_ocr_fallback', text: '' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const imageBase64 = String(body.imageBase64 || '');
    const mimeType = String(body.mimeType || 'image/jpeg');
    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing image payload.' });
    }

    const model = process.env.LLM_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Extract ONLY the chapter/topic titles (and page ranges if printed) from this book Table of Contents / Index photo. Return one chapter per line, plain text, e.g. "Percentage 12-28". Preserve Hindi Devanagari text faithfully if printed in Hindi. Do not add commentary or bullet symbols.',
              },
              {
                inlineData: {
                  mimeType,
                  data: imageBase64.replace(/^data:[^;]+;base64,/, ''),
                },
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });

    if (!resp.ok) {
      return res.status(200).json({ source: 'client_ocr_fallback', text: '' });
    }

    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return res.status(200).json({ source: 'gemini_vision', text: text.trim() });
  } catch {
    return res.status(200).json({ source: 'client_ocr_fallback', text: '' });
  }
}
