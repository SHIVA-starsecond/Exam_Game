import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  Clock,
  Plus,
  RefreshCw,
  ScanText,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../lib/api';
import { sfx } from '../lib/sound';
import {
  buildRoadmapSchedule,
  formatShortDate,
  getTodayKey,
  parseIndexText,
  uid,
} from '../lib/roadmapScheduler';
import { prepareIndexImages, type ColumnLayout } from '../lib/imagePreprocess';
import type { BootstrapData, GoalSubject, RoadmapChapter, RoadmapTask, StudyRoadmap } from '../types';

interface BookRoadmapSectionProps {
  data: BootstrapData;
  onRefresh: () => Promise<void>;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
}

const SUBJECTS: GoalSubject[] = ['Maths', 'English', 'GK/GS', 'Reasoning', 'Hindi', 'General'];
const DAY_PRESETS = [
  { label: '15 days', days: 15 },
  { label: '1 month', days: 30 },
  { label: '45 days', days: 45 },
  { label: '2 months', days: 60 },
  { label: '3 months', days: 90 },
];
const HOUR_PRESETS = [0.5, 1, 1.5, 2, 3, 4];

const SAMPLE_INDEXES: Partial<Record<GoalSubject, string>> = {
  Maths: `Percentage 1-18\nProfit & Loss 19-36\nDiscount 37-46\nSimple Interest 47-58\nCompound Interest 59-74\nRatio & Proportion 75-90\nAverage 91-102\nTime & Work 103-120\nTime, Speed & Distance 121-140\nAlgebra 141-162\nTrigonometry 163-184\nGeometry 185-210\nMensuration 211-232`,
  'GK/GS': `Indus Valley Civilization 1-10\nVedic Age & Buddhism 11-22\nMauryan & Gupta Empire 23-36\nDelhi Sultanate 37-50\nMughal Empire 51-68\nModern History (1857-1947) 69-98\nIndian Constitution & Fundamental Rights 99-120\nParliament & Judiciary 121-138\nIndian Geography & Rivers 139-160\nGeneral Science (Bio/Phys/Chem) 161-190\nStatic GK (Dances, Parks, Days) 191-210`,
  English: `Subject-Verb Agreement 1-14\nTenses & Conditionals 15-30\nPrepositions & Articles 31-44\nActive & Passive Voice 45-58\nDirect & Indirect Speech 59-72\nError Spotting 73-88\nIdioms & Phrases 89-106\nOne-Word Substitution 107-122\nSynonyms & Antonyms 123-145\nCloze Test & Reading Comp 146-168`,
  Hindi: `वर्णमाला 1-10\nसंधि 11-26\nसमास 27-40\nउपसर्ग एवं प्रत्यय 41-52\nतत्सम-तद्भव 53-66\nपर्यायवाची शब्द 67-80\nविलोम शब्द 81-94\nवाक्यांश के लिए एक शब्द 95-108\nमुहावरे एवं लोकोक्तियाँ 109-126\nकारक व वाच्य 127-140\nअलंकार, रस व छंद 141-158\nप्रसिद्ध लेखक व रचनाएँ 159-174`,
  Reasoning: `Number & Letter Series 1-16\nAnalogy & Classification 17-30\nCoding-Decoding 31-46\nDirection Sense 47-58\nBlood Relations 59-72\nSyllogism 73-88\nClock & Calendar 89-104\nNon-Verbal Mirror/Paper Folding 105-120`,
};

interface IndexPageItem {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
  rawText: string;
  chapterCount: number;
  status: 'pending' | 'scanning' | 'done' | 'error';
  error?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

export function BookRoadmapSection({ data, onRefresh, onToast }: BookRoadmapSectionProps) {
  const todayKey = useMemo(() => getTodayKey(), []);
  const roadmaps = data.roadmaps || [];
  const [selectedId, setSelectedId] = useState<string>(roadmaps[0]?.id || 'new');
  const [showCreator, setShowCreator] = useState<boolean>(roadmaps.length === 0);

  // Creator form state
  const [subject, setSubject] = useState<GoalSubject>('Maths');
  const [bookTitle, setBookTitle] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState(1.5);
  const [totalDays, setTotalDays] = useState(30);
  const [startDate, setStartDate] = useState(todayKey);

  // OCR / Multi-page Chapters state
  const [columnLayout, setColumnLayout] = useState<ColumnLayout>('auto');
  const [indexPages, setIndexPages] = useState<IndexPageItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [scanPct, setScanPct] = useState(0);
  const [pasteBox, setPasteBox] = useState('');
  const [chapters, setChapters] = useState<RoadmapChapter[]>([]);
  const [newChTitle, setNewChTitle] = useState('');
  const [newChPages, setNewChPages] = useState('');
  const [creating, setCreating] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeRoadmap: StudyRoadmap | undefined = roadmaps.find((r) => r.id === selectedId) || roadmaps[0];

  const syncFromPages = (pagesList: IndexPageItem[]) => {
    const combinedText = pagesList
      .filter((p) => p.status === 'done' && p.rawText.trim())
      .map((p) => p.rawText.trim())
      .join('\n');
    setPasteBox(combinedText);
    const parsed = parseIndexText(combinedText);
    setChapters(parsed);
    return parsed;
  };

  const scanPagesQueue = async (pagesToScan: IndexPageItem[], targetIds: Set<string>) => {
    if (targetIds.size === 0) return;

    setScanning(true);
    setScanPct(5);
    setScanStatus('Preparing index photos...');

    let working = pagesToScan.map((p) =>
      targetIds.has(p.id) ? { ...p, status: 'pending' as const, error: undefined } : p
    );
    setIndexPages(working);

    const queue = working.filter((p) => targetIds.has(p.id));
    let worker: Awaited<ReturnType<typeof import('tesseract.js').createWorker>> | null = null;
    let activePagePos = 0;
    let activeSubSlice = 0;
    let activeSubTotal = 1;

    try {
      for (let qIdx = 0; qIdx < queue.length; qIdx++) {
        const target = queue[qIdx];
        const pageNum = working.findIndex((p) => p.id === target.id) + 1;
        activePagePos = qIdx;
        activeSubSlice = 0;
        activeSubTotal = 1;

        const basePct = 5 + (qIdx / queue.length) * 92;
        const pageSpanPct = 92 / queue.length;

        working = working.map((p) => (p.id === target.id ? { ...p, status: 'scanning' as const } : p));
        setIndexPages(working);
        setScanPct(Math.round(basePct));
        setScanStatus(`Scanning Page ${pageNum} of ${working.length}...`);

        try {
          let extractedText = '';

          // 1. Try optional Gemini Vision endpoint first (ultra-accurate on photographed textbooks!)
          try {
            const resp = await fetch('/api/ocr-index', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ imageBase64: target.dataUrl, mimeType: target.mimeType }),
            });
            if (resp.ok) {
              const json = await resp.json();
              if (json.source === 'gemini_vision' && json.text) {
                extractedText = json.text;
              }
            }
          } catch {
            // gracefully proceed to free in-browser Tesseract OCR
          }

          // 2. Contrast-boosted + column-split on-device Tesseract.js OCR (reuses 1 worker across ALL pages!)
          if (!extractedText) {
            setScanStatus(`Page ${pageNum}: enhancing contrast & detecting columns...`);
            const { images, detectedColumns } = await prepareIndexImages(target.dataUrl, columnLayout);
            activeSubTotal = images.length;

            if (!worker) {
              const tesseract = await import('tesseract.js');
              const lang = subject === 'Hindi' ? 'hin+eng' : 'eng';
              setScanStatus(`Loading OCR model (${subject === 'Hindi' ? 'Hindi + English' : 'English'})...`);
              worker = await tesseract.createWorker(lang, undefined, {
                logger: (m: { progress?: number }) => {
                  if (typeof m.progress === 'number') {
                    const pBase = 5 + (activePagePos / queue.length) * 92;
                    const pSpan = 92 / queue.length;
                    const subSpan = pSpan / Math.max(1, activeSubTotal);
                    setScanPct(Math.min(98, Math.round(pBase + activeSubSlice * subSpan + m.progress * subSpan)));
                  }
                },
              });
            }

            const parts: string[] = [];
            for (let i = 0; i < images.length; i++) {
              activeSubSlice = i;
              const colLabel =
                detectedColumns === 2 ? (i === 0 ? 'left column' : 'right column') : 'page';
              setScanStatus(`Page ${pageNum}/${working.length} — reading ${colLabel}...`);
              const result = await worker.recognize(images[i]);
              parts.push(result.data?.text || '');
            }
            extractedText = parts.join('\n');
          }

          const pageParsed = parseIndexText(extractedText);
          working = working.map((p) =>
            p.id === target.id
              ? {
                  ...p,
                  rawText: extractedText,
                  chapterCount: pageParsed.length,
                  status: 'done' as const,
                  error: undefined,
                }
              : p
          );
          setIndexPages(working);
          syncFromPages(working);
          setScanPct(Math.round(basePct + pageSpanPct));
        } catch (pageErr) {
          working = working.map((p) =>
            p.id === target.id
              ? {
                  ...p,
                  status: 'error' as const,
                  error: (pageErr as Error).message || 'Scan failed',
                }
              : p
          );
          setIndexPages(working);
        }
      }

      const merged = syncFromPages(working);
      const failedCount = working.filter((p) => targetIds.has(p.id) && p.status === 'error').length;
      if (merged.length > 0) {
        sfx.coin();
        onToast(
          `Merged ${merged.length} chapters in sequence from ${working.filter((p) => p.status === 'done').length} index page(s)!${
            failedCount > 0 ? ` (${failedCount} page failed — tap Re-scan)` : ''
          }`,
          'good'
        );
      } else {
        onToast('Could not read clear chapter lines — try 2-Column mode or paste them below!', 'warm');
      }
    } catch (err) {
      onToast((err as Error).message || 'Photo scan failed — please paste chapter names instead.', 'warm');
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // ignore cleanup errors
        }
      }
      setScanning(false);
      setScanStatus('');
      setScanPct(0);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      const added: IndexPageItem[] = [];
      for (const file of fileList) {
        const dataUrl = await readFileAsDataUrl(file);
        added.push({
          id: uid('pg'),
          name: file.name || `Page ${indexPages.length + added.length + 1}`,
          dataUrl,
          mimeType: file.type || 'image/jpeg',
          rawText: '',
          chapterCount: 0,
          status: 'pending',
        });
      }
      const nextPages = [...indexPages, ...added];
      await scanPagesQueue(nextPages, new Set(added.map((p) => p.id)));
    } catch (err) {
      onToast((err as Error).message || 'Could not load selected image(s).', 'warm');
    }
  };

  const handleMovePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= indexPages.length || scanning) return;
    const next = [...indexPages];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setIndexPages(next);
    syncFromPages(next);
    sfx.tap();
  };

  const handleRemovePage = (id: string) => {
    if (scanning) return;
    const next = indexPages.filter((p) => p.id !== id);
    setIndexPages(next);
    syncFromPages(next);
    sfx.tap();
  };

  const handleRescanAll = () => {
    if (scanning || indexPages.length === 0) return;
    void scanPagesQueue(indexPages, new Set(indexPages.map((p) => p.id)));
  };

  const handleClearPages = () => {
    if (scanning) return;
    setIndexPages([]);
    setPasteBox('');
    setChapters([]);
    sfx.tap();
  };

  const handleParsePaste = () => {
    const parsed = parseIndexText(pasteBox);
    if (parsed.length === 0) {
      onToast('Paste at least 1 chapter name per line!', 'warm');
      return;
    }
    setChapters(parsed);
    sfx.tap();
    onToast(`Parsed ${parsed.length} chapters ready for scheduling!`, 'good');
  };

  const handleLoadSample = () => {
    const sample = SAMPLE_INDEXES[subject] || SAMPLE_INDEXES.Maths!;
    setPasteBox(sample);
    const parsed = parseIndexText(sample);
    setChapters(parsed);
    if (!bookTitle) setBookTitle(`${subject} Standard Book`);
    sfx.tap();
    onToast(`Loaded ${parsed.length} sample ${subject} chapters!`, 'info');
  };

  const handleAddChapter = () => {
    if (!newChTitle.trim()) return;
    const p = Number(newChPages);
    setChapters((prev) => [
      ...prev,
      { id: uid('ch'), title: newChTitle.trim(), pages: p > 0 ? Math.round(p) : undefined },
    ]);
    setNewChTitle('');
    setNewChPages('');
  };

  const handleGenerateRoadmap = async () => {
    if (chapters.length === 0) {
      onToast('Upload an index photo, paste chapters, or tap "Load sample index" first!', 'warm');
      return;
    }
    setCreating(true);
    try {
      const roadmap = buildRoadmapSchedule({
        subject,
        bookTitle: bookTitle.trim() || `${subject} ${totalDays}-Day Roadmap`,
        hoursPerDay,
        totalDays,
        startDate,
        chapters,
      });
      await api.saveRoadmap(roadmap);
      sfx.victory();
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
      await onRefresh();
      setSelectedId(roadmap.id);
      setShowCreator(false);
      setIndexPages([]);
      setPasteBox('');
      setChapters([]);
      onToast(`Created ${roadmap.tasks.length}-task roadmap for ${roadmap.totalDays} days!`, 'good');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleTask = async (rm: StudyRoadmap, task: RoadmapTask) => {
    try {
      const res = await api.toggleRoadmapTask(rm.id, task.id);
      if (res.task.completed) {
        sfx.correct(2);
        onToast('Roadmap task done! +10 Coins · Heatmap updated!', 'good');
      } else {
        sfx.tap();
      }
      await onRefresh();
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleRebalance = async (rm: StudyRoadmap, mode: 'keep_deadline' | 'extend_deadline') => {
    setRebalancing(true);
    try {
      const res = await api.rebalanceRoadmapById(rm.id, mode);
      sfx.powerup();
      await onRefresh();
      onToast(
        mode === 'keep_deadline'
          ? `Rescheduled ${res.movedCount} missed task(s) to still finish by ${formatShortDate(res.updated.endDate)}!`
          : `Adjusted schedule & extended deadline smoothly to ${formatShortDate(res.updated.endDate)}.`,
        'good'
      );
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setRebalancing(false);
    }
  };

  const handleDeleteRoadmap = async (id: string) => {
    try {
      await api.deleteRoadmap(id);
      await onRefresh();
      setSelectedId('new');
      if (roadmaps.length <= 1) setShowCreator(true);
      onToast('Roadmap deleted', 'info');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  // Group active roadmap tasks by date
  const groupedDays = useMemo(() => {
    if (!activeRoadmap) return [];
    const map = new Map<string, RoadmapTask[]>();
    for (const t of activeRoadmap.tasks) {
      const list = map.get(t.date) || [];
      list.push(t);
      map.set(t.date, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [activeRoadmap]);

  const missedCount = activeRoadmap
    ? activeRoadmap.tasks.filter((t) => !t.completed && t.date < todayKey).length
    : 0;
  const doneCount = activeRoadmap ? activeRoadmap.tasks.filter((t) => t.completed).length : 0;
  const totalCount = activeRoadmap ? activeRoadmap.tasks.length : 0;
  const overallPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Switcher between saved roadmaps & Create New */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {roadmaps.map((rm) => {
            const active = !showCreator && activeRoadmap?.id === rm.id;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => {
                  setSelectedId(rm.id);
                  setShowCreator(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition"
                style={{
                  background: active ? 'var(--primary)' : 'var(--surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  color: active ? '#fff' : 'var(--text)',
                }}
              >
                {rm.subject}: {rm.bookTitle}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowCreator((s) => !s)}
          className="px-3 py-1.5 rounded-lg btn-arcade text-xs font-semibold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {showCreator && roadmaps.length > 0 ? 'View Roadmap' : 'New Book Plan'}
        </button>
      </div>

      {/* CREATOR WIZARD */}
      {showCreator && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-4 items-start">
          {/* Step 1: Book, Subject, Hours & Deadline */}
          <div className="surface-card p-4 md:p-5 space-y-4">
            <div className="space-y-0.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                Smart Book-Index Planner
              </div>
              <h2 className="font-display font-bold text-lg">Build Your Day-by-Day Roadmap</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Upload one or multiple index page photos (in order!), pick daily hours & deadline — we’ll merge every chapter in sequence and auto-adjust if you miss a day!
              </p>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>1. Choose Subject</label>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubject(s)}
                    className="px-3 py-1 rounded-md text-xs font-semibold border transition"
                    style={{
                      background: subject === s ? 'var(--primary)' : 'var(--surface-2)',
                      borderColor: subject === s ? 'var(--primary)' : 'var(--border)',
                      color: subject === s ? '#fff' : 'var(--text-muted)',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Book title */}
            <div className="space-y-1">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>2. Book / Course Name (optional)</label>
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder={`e.g. Rakesh Yadav / Lucent ${subject}`}
                className="w-full rounded-xl px-3.5 py-2.5 text-sm surface-soft border outline-none"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>

            {/* Daily Hours */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold" style={{ color: 'var(--text-muted)' }}>3. Hours per day for {subject}</label>
                <span className="font-bold tabular-nums" style={{ color: 'var(--primary)' }}>{hoursPerDay} hr/day</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HOUR_PRESETS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHoursPerDay(h)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border tabular-nums transition"
                    style={{
                      background: hoursPerDay === h ? 'var(--primary-soft)' : 'transparent',
                      borderColor: hoursPerDay === h ? 'var(--primary)' : 'var(--border)',
                      color: hoursPerDay === h ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            {/* Target Duration + Start Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>4. Finish within</label>
              <div className="flex flex-wrap gap-1.5">
                {DAY_PRESETS.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    onClick={() => setTotalDays(p.days)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border transition"
                    style={{
                      background: totalDays === p.days ? 'var(--primary-soft)' : 'transparent',
                      borderColor: totalDays === p.days ? 'var(--primary)' : 'var(--border)',
                      color: totalDays === p.days ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Custom days</span>
                  <input
                    type="number"
                    min={2}
                    max={365}
                    value={totalDays}
                    onChange={(e) => setTotalDays(Math.max(2, Math.min(365, Number(e.target.value) || 30)))}
                    className="w-full rounded-lg px-3 py-1.5 text-sm font-semibold surface-soft border outline-none tabular-nums"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </div>
                <div>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>Start date</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value || todayKey)}
                    className="w-full rounded-lg px-3 py-1.5 text-sm font-semibold surface-soft border outline-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Index Photo OR Paste Chapters + Review List */}
          <div className="surface-card p-4 md:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                5. Book Index Chapters ({chapters.length})
              </label>
              <button
                type="button"
                onClick={handleLoadSample}
                className="text-[11px] font-semibold flex items-center gap-1"
                style={{ color: 'var(--primary)' }}
              >
                <Sparkles className="w-3 h-3" /> Load sample {subject} index
              </button>
            </div>

            {/* Column layout selector for textbook photos */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                Book index layout:
              </span>
              <div className="flex gap-1">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'single', label: '1-Column' },
                    { id: 'double', label: '2-Column' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setColumnLayout(opt.id)}
                    className="px-2 py-0.5 rounded-md font-semibold border transition"
                    style={{
                      background: columnLayout === opt.id ? 'var(--primary-soft)' : 'transparent',
                      borderColor: columnLayout === opt.id ? 'var(--primary)' : 'var(--border)',
                      color: columnLayout === opt.id ? 'var(--primary)' : 'var(--text-muted)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Photo Upload Dropzone (Supports Multiple Index Pages!) */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={scanning}
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl p-4 border-2 border-dashed flex items-center justify-center gap-3 surface-soft transition hover:opacity-95"
              style={{ borderColor: scanning ? 'var(--primary)' : 'var(--border-strong)' }}
            >
              <Upload className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
              <div className="text-left">
                <div className="text-xs font-bold">
                  {scanning
                    ? `Scanning pages... ${scanPct}%`
                    : indexPages.length > 0
                    ? `Add more index page photos (${indexPages.length} added)`
                    : 'Upload 1 or multiple index page photos'}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {scanning
                    ? scanStatus || 'Reading chapters in sequence...'
                    : 'Select multiple pages at once or add them one by one — we keep Page 1 → 2 → 3 order!'}
                </div>
              </div>
            </button>

            {scanning && (
              <div className="h-1.5 rounded-full surface-soft overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${scanPct}%`, background: 'var(--primary)' }}
                />
              </div>
            )}

            {/* Multi-page Queue & Sequence Reordering */}
            {indexPages.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Index Page Sequence ({indexPages.length}) — use arrows to reorder
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={handleRescanAll}
                      className="font-semibold flex items-center gap-1 disabled:opacity-40"
                      style={{ color: 'var(--primary)' }}
                    >
                      <RefreshCw className={`w-3 h-3 ${scanning ? 'animate-spin' : ''}`} />
                      Re-scan all
                    </button>
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={handleClearPages}
                      className="font-medium opacity-70 hover:opacity-100 disabled:opacity-30"
                      style={{ color: 'var(--rose)' }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {indexPages.map((pg, idx) => (
                    <div
                      key={pg.id}
                      className="rounded-xl border surface-soft overflow-hidden flex flex-col"
                      style={{
                        borderColor:
                          pg.status === 'scanning'
                            ? 'var(--primary)'
                            : pg.status === 'error'
                            ? 'rgba(244,63,94,0.5)'
                            : 'var(--border)',
                      }}
                    >
                      <div className="relative h-24 bg-black/10">
                        <img
                          src={pg.dataUrl}
                          alt={`Index page ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                          style={{ background: 'rgba(15,23,42,0.78)' }}
                        >
                          Page {idx + 1}
                        </span>
                        <span
                          className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                          style={{
                            background:
                              pg.status === 'done'
                                ? 'rgba(16,185,129,0.9)'
                                : pg.status === 'error'
                                ? 'rgba(244,63,94,0.9)'
                                : 'rgba(15,23,42,0.78)',
                            color: '#fff',
                          }}
                        >
                          {pg.status === 'done'
                            ? `${pg.chapterCount} ch`
                            : pg.status === 'scanning'
                            ? 'Scanning'
                            : pg.status === 'error'
                            ? 'Retry'
                            : 'Queued'}
                        </span>
                      </div>
                      <div className="px-1.5 py-1 flex items-center justify-between gap-1 text-[10px]">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={scanning || idx === 0}
                            onClick={() => handleMovePage(idx, -1)}
                            className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                            aria-label={`Move page ${idx + 1} earlier`}
                            title="Move earlier"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={scanning || idx === indexPages.length - 1}
                            onClick={() => handleMovePage(idx, 1)}
                            className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                            aria-label={`Move page ${idx + 1} later`}
                            title="Move later"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={scanning}
                          onClick={() => handleRemovePage(pg.id)}
                          className="p-1 rounded opacity-60 hover:opacity-100 disabled:opacity-30"
                          aria-label={`Remove page ${idx + 1}`}
                          title="Remove page"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Paste Box */}
            <div className="space-y-1.5">
              <textarea
                rows={3}
                value={pasteBox}
                onChange={(e) => setPasteBox(e.target.value)}
                placeholder={'Or paste one chapter per line (page ranges optional):\nPercentage 1-18\nProfit & Loss 19-36\nTime & Work 37-54'}
                className="w-full rounded-xl px-3 py-2 text-xs surface-soft border outline-none resize-y"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              />
              <button
                type="button"
                onClick={handleParsePaste}
                className="px-3 py-1.5 rounded-lg surface-soft border text-xs font-semibold flex items-center gap-1.5"
                style={{ borderColor: 'var(--border)' }}
              >
                <ScanText className="w-3.5 h-3.5" /> Extract Chapters from Text
              </button>
            </div>

            {/* Editable chapter review list */}
            {chapters.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {chapters.map((ch, idx) => (
                  <div key={ch.id} className="surface-soft rounded-lg px-2.5 py-1.5 flex items-center gap-2 text-xs">
                    <span className="text-[10px] font-bold w-5 opacity-60 tabular-nums">{idx + 1}.</span>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        setChapters((prev) =>
                          prev.map((x) => (x.id === ch.id ? { ...x, title: e.target.value } : x))
                        )
                      }
                      className="flex-1 bg-transparent outline-none font-medium min-w-0"
                    />
                    {ch.pages && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/15 tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                        {ch.pages}p
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setChapters((prev) => prev.filter((x) => x.id !== ch.id))}
                      className="opacity-50 hover:opacity-100"
                      aria-label="Remove chapter"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add single chapter manually */}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newChTitle}
                onChange={(e) => setNewChTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChapter();
                  }
                }}
                placeholder="Add chapter manually"
                className="flex-1 rounded-lg px-2.5 py-1.5 text-xs surface-soft border outline-none"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              />
              <input
                type="number"
                value={newChPages}
                onChange={(e) => setNewChPages(e.target.value)}
                placeholder="Pages"
                className="w-16 rounded-lg px-2 py-1.5 text-xs surface-soft border outline-none tabular-nums"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              />
              <button
                type="button"
                onClick={handleAddChapter}
                className="px-2.5 rounded-lg surface-soft border text-xs font-semibold"
                style={{ borderColor: 'var(--border)' }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={creating || chapters.length === 0}
              onClick={handleGenerateRoadmap}
              className="w-full py-3 rounded-xl btn-arcade text-sm font-semibold flex items-center justify-center gap-2"
            >
              <CalendarClock className="w-4 h-4" />
              {creating ? 'Building Schedule...' : `Generate ${totalDays}-Day Roadmap (${chapters.length} chapters)`}
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE ROADMAP TIMELINE */}
      {!showCreator && activeRoadmap && (
        <div className="space-y-4">
          {/* Summary Header Card */}
          <div className="surface-card p-4 md:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-md"
                    style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                  >
                    {activeRoadmap.subject}
                  </span>
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatShortDate(activeRoadmap.startDate)} → {formatShortDate(activeRoadmap.endDate)} · {activeRoadmap.hoursPerDay}h/day
                  </span>
                </div>
                <h2 className="font-display font-bold text-xl mt-1">{activeRoadmap.bookTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteRoadmap(activeRoadmap.id)}
                className="text-xs font-medium opacity-60 hover:opacity-100 flex items-center gap-1 self-start"
                style={{ color: 'var(--rose)' }}
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Plan
              </button>
            </div>

            <div className="space-y-1.5 tabular-nums">
              <div className="flex justify-between text-xs font-semibold">
                <span>{doneCount} / {totalCount} tasks completed</span>
                <span style={{ color: 'var(--mint)' }}>{overallPct}%</span>
              </div>
              <div className="h-2 rounded-full surface-soft overflow-hidden">
                <motion.div
                  animate={{ width: `${overallPct}%` }}
                  className="h-full rounded-full"
                  style={{ background: overallPct === 100 ? 'var(--mint)' : 'var(--primary)' }}
                />
              </div>
            </div>
          </div>

          {/* AUTO CATCH-UP BANNER (shown whenever past days have unfinished tasks!) */}
          {missedCount > 0 && (
            <div
              className="surface-card p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                borderColor: 'rgba(245,158,11,0.45)',
                background: 'rgba(245,158,11,0.08)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--amber)' }} />
                <div>
                  <div className="text-xs font-bold">
                    {missedCount} missed task{missedCount > 1 ? 's' : ''} from earlier days
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Auto-adjust redistributes them smoothly into your upcoming days — zero guilt, zero manual rewriting!
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  disabled={rebalancing}
                  onClick={() => handleRebalance(activeRoadmap, 'keep_deadline')}
                  className="px-3 py-2 rounded-xl btn-arcade text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${rebalancing ? 'animate-spin' : ''}`} />
                  Keep Deadline
                </button>
                <button
                  type="button"
                  disabled={rebalancing}
                  onClick={() => handleRebalance(activeRoadmap, 'extend_deadline')}
                  className="px-3 py-2 rounded-xl surface-card text-xs font-semibold border"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Extend Days
                </button>
              </div>
            </div>
          )}

          {/* Day-by-Day Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupedDays.map(([dateKey, dayTasks], idx) => {
              const isToday = dateKey === todayKey;
              const isMissed = dateKey < todayKey && dayTasks.some((t) => !t.completed);
              const allDone = dayTasks.every((t) => t.completed);

              return (
                <div
                  key={dateKey}
                  className="surface-card p-3.5 space-y-2.5"
                  style={{
                    borderColor: isToday
                      ? 'var(--primary)'
                      : isMissed
                      ? 'rgba(245,158,11,0.45)'
                      : 'var(--border)',
                    opacity: allDone ? 0.78 : 1,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-display font-bold tabular-nums">
                        Day {idx + 1} · {formatShortDate(dateKey)}
                      </span>
                      {isToday && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                          style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                        >
                          Today
                        </span>
                      )}
                      {isMissed && (
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                          style={{ background: 'rgba(245,158,11,0.16)', color: 'var(--amber)' }}
                        >
                          Missed
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-medium tabular-nums flex items-center gap-0.5" style={{ color: 'var(--text-muted)' }}>
                      <Clock className="w-3 h-3" />
                      {dayTasks.reduce((s, t) => s + t.minutes, 0)}m
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {dayTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleToggleTask(activeRoadmap, task)}
                        className="w-full text-left surface-soft rounded-xl px-2.5 py-2 flex items-start gap-2.5 transition active:scale-[0.98]"
                      >
                        <span
                          className="w-5 h-5 rounded-md mt-0.5 shrink-0 flex items-center justify-center border"
                          style={{
                            background: task.completed ? 'var(--mint)' : 'var(--surface)',
                            borderColor: task.completed ? 'var(--mint)' : 'var(--border-strong)',
                            color: '#fff',
                          }}
                        >
                          {task.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-medium leading-snug ${
                              task.completed ? 'line-through opacity-70' : ''
                            }`}
                          >
                            {task.kind === 'revision' && <BookOpen className="w-3 h-3 inline mr-1 opacity-70" />}
                            {task.title}
                          </div>
                          <div className="text-[10px] mt-0.5 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {task.minutes} min · {task.kind === 'revision' ? 'Revision Day' : 'Study'}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
