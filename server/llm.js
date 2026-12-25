import crypto from 'node:crypto';

const SYSTEM_GUARDRAIL = `You are ExamSprint's question generator for Indian government exams: SSC CGL, SSC CHSL, SSC Steno, Allahabad High Court (Group C & D), and DSSSB.

STRICT RULES:
1. Generate crisp, factual, exam-accurate MCQs matching SSC/DSSSB/AHC Tier-1 difficulty and high-frequency PYQ style.
2. STRICTLY EXCLUDE Banking/IBPS/SBI style: NO lengthy 5-question Data Interpretation sets, NO complex floor/box seating puzzles, NO banking awareness questions.
3. Return ONLY a valid JSON array of question objects. No markdown fences or commentary.
4. Language rules:
   - Maths, GK/GS, Reasoning: provide BOTH natural English (question_en, options_en) and accurate Hindi Devanagari (question_hi, options_hi).
   - English subject: keep question_en, question_hi, options_en, options_hi in English.
   - Hindi subject: keep question_en, question_hi, options_en, options_hi in Hindi Devanagari.
5. Every object MUST have:
   - subject (one of: "Maths", "English", "GK/GS", "Reasoning", "Hindi")
   - topic (string)
   - exam_tag (one of: "SSC CGL", "SSC CHSL", "SSC Steno", "AHC Group C", "AHC Group D", "DSSSB")
   - question_en (string)
   - question_hi (string)
   - options_en (array of 4 strings)
   - options_hi (array of 4 strings)
   - correct_option (integer 0..3)
   - hint (1-line clue or formula without spoiling the exact answer)
   - explanation (crisp 2-line exam shortcut / trick)`;

export async function generateQuestionsWithLLM({ subject, topics, count = 5, examTag = 'SSC CGL' }) {
  const apiKey = process.env.LLM_API_KEY?.trim();
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const model = process.env.LLM_MODEL || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');

  if (!apiKey) {
    return { ok: false, reason: 'no_api_key', questions: [] };
  }

  const prompt = `Generate exactly ${count} fresh MCQs for subject "${subject}" covering these topics: ${topics.join(', ')}. Target exam tag style: ${examTag}. Avoid duplicates and avoid Banking/IBPS puzzles.`;

  try {
    let rawText = '';

    if (provider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.6,
          messages: [
            { role: 'system', content: SYSTEM_GUARDRAIL },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!resp.ok) throw new Error(`OpenAI API returned ${resp.status}`);
      const data = await resp.json();
      rawText = data.choices?.[0]?.message?.content || '';
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_GUARDRAIL }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
        }),
      });
      if (!resp.ok) throw new Error(`Gemini API returned ${resp.status}`);
      const data = await resp.json();
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const cleaned = rawText.replace(/```json\s*|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) throw new Error('LLM output was not a JSON array');

    const valid = parsed
      .filter((q) => q && Array.isArray(q.options_en) && q.options_en.length === 4 && typeof q.correct_option === 'number')
      .map((q) => ({
        id: `q-llm-${crypto.randomBytes(5).toString('hex')}`,
        subject: q.subject || subject,
        topic: q.topic || topics[0] || 'Mixed',
        exam_tag: q.exam_tag || examTag,
        question_en: String(q.question_en || ''),
        question_hi: String(q.question_hi || q.question_en || ''),
        options_en: q.options_en.slice(0, 4).map(String),
        options_hi: (Array.isArray(q.options_hi) && q.options_hi.length === 4 ? q.options_hi : q.options_en).slice(0, 4).map(String),
        correct_option: Math.max(0, Math.min(3, Math.round(q.correct_option))),
        hint: String(q.hint || 'Eliminate two obvious wrong options first!'),
        explanation: String(q.explanation || 'Quick PYQ takeaway: review the core rule above.'),
        source: 'llm',
      }));

    return { ok: true, provider, model, questions: valid };
  } catch (err) {
    return { ok: false, reason: err.message, questions: [] };
  }
}
