import { generateQuestionsWithLLM } from '../server/llm.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const subject = String(body.subject || 'Maths');
    const topics = Array.isArray(body.topics) ? body.topics.map(String).filter(Boolean) : ['Percentage'];
    const count = Math.max(1, Math.min(10, Number(body.count || 5)));
    const examTag = String(body.exam_tag || 'SSC CGL');

    const result = await generateQuestionsWithLLM({ subject, topics, count, examTag });

    if (result.ok && result.questions.length > 0) {
      return res.status(200).json({
        source: 'llm',
        provider: result.provider,
        questions: result.questions.map((q) => ({
          id: q.id,
          subject: q.subject,
          topic: q.topic,
          exam_tag: q.exam_tag,
          question_en: q.question_en,
          question_hi: q.question_hi,
          options: { en: q.options_en, hi: q.options_hi },
          correct_option: q.correct_option,
          hint: q.hint,
          explanation: q.explanation,
          source: 'llm',
        })),
      });
    }

    return res.status(200).json({
      source: 'seed_fallback',
      message: 'No LLM_API_KEY set in Vercel — using your offline PYQ bank!',
      questions: [],
    });
  } catch (err) {
    return res.status(200).json({
      source: 'seed_fallback',
      message: err.message || 'Falling back to local PYQ bank.',
      questions: [],
    });
  }
}
