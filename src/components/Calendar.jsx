import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
  differenceInCalendarDays,
  isAfter,
  isBefore,
  isWithinInterval,
  isToday,
  getDay,
  setMonth,
  setYear,
} from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  StickyNote,
  CalendarRange,
  X,
  Trash2,
  Sun,
  Moon,
  ChevronDown,
} from 'lucide-react';
import { monthsData } from '../data/monthsData';
import './Calendar.css';

/* ────────── CONSTANTS ────────── */
const HOLIDAYS = {
  '01-01': { emoji: '🎆', label: "New Year's Day" },
  '02-14': { emoji: '❤️', label: "Valentine's Day" },
  '03-17': { emoji: '🍀', label: "St. Patrick's Day" },
  '04-01': { emoji: '🤡', label: "April Fool's Day" },
  '05-01': { emoji: '🌸', label: 'May Day' },
  '06-21': { emoji: '☀️', label: 'Summer Solstice' },
  '07-04': { emoji: '🎇', label: 'Independence Day' },
  '08-15': { emoji: '🕊️', label: 'Independence Day (IN)' },
  '09-22': { emoji: '🍂', label: 'Autumn Equinox' },
  '10-31': { emoji: '🎃', label: 'Halloween' },
  '11-11': { emoji: '🎖️', label: 'Veterans Day' },
  '12-25': { emoji: '🎄', label: 'Christmas Day' },
  '12-31': { emoji: '🥂', label: "New Year's Eve" },
};

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

/* ────────── CUSTOM HOOK: useSwipe ────────── */
function useSwipe(onLeft, onRight) {
  const ref = useRef(null);
  const startX = useRef(0);
  const startY = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onTouchStart = (e) => {
      startX.current = e.touches[0].clientX;
      startY.current = e.touches[0].clientY;
    };

    const onTouchEnd = (e) => {
      const dx = e.changedTouches[0].clientX - startX.current;
      const dy = e.changedTouches[0].clientY - startY.current;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
        if (dx < 0) onLeft();
        else onRight();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [onLeft, onRight]);

  return ref;
}

/* ────────── MAIN COMPONENT ────────── */
export default function Calendar() {
  /* ── State ── */
  const [currentDate, setCurrentDate] = useState(new Date());
  const [rangeStart, setRangeStart] = useState(null);
  const [rangeEnd, setRangeEnd] = useState(null);
  const [hoverDate, setHoverDate] = useState(null);
  const [notes, setNotes] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [flipDir, setFlipDir] = useState(''); // 'next' | 'prev' | ''
  const [isFlipping, setIsFlipping] = useState(false);
  const [imgReady, setImgReady] = useState(false);
  const [imgSrc, setImgSrc] = useState('');
  const [tooltip, setTooltip] = useState(null);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const monthData = monthsData[currentDate.getMonth()];
  const yearPickerRef = useRef(null);

  /* ── Image pre-loader ── */
  useEffect(() => {
    setImgReady(false);
    const img = new Image();
    img.src = monthData.image;
    img.onload = () => { setImgSrc(monthData.image); setImgReady(true); };
    img.onerror = () => { setImgSrc(''); setImgReady(true); };
  }, [monthData.image]);

  /* ── Theme variables ── */
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary', monthData.themePrimary);
    root.style.setProperty('--primary-light', monthData.themeLight);
    root.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [monthData, darkMode]);

  /* ── Notes persistence ── */
  const notesKey = useMemo(() =>
    rangeStart && rangeEnd
      ? `notes-${format(rangeStart, 'yyyy-MM-dd')}-${format(rangeEnd, 'yyyy-MM-dd')}`
      : `notes-month-${format(currentDate, 'yyyy-MM')}`,
    [rangeStart, rangeEnd, currentDate]
  );

  useEffect(() => {
    setNotes(localStorage.getItem(notesKey) || '');
  }, [notesKey]);

  const onNotesChange = (e) => {
    setNotes(e.target.value);
    localStorage.setItem(notesKey, e.target.value);
  };

  const clearNotes = () => { setNotes(''); localStorage.removeItem(notesKey); };

  /* ── Month navigation with smooth page flip ── */
  const changeMonth = useCallback((dir) => {
    if (isFlipping) return;
    setFlipDir(dir);
    setIsFlipping(true);

    // Phase 1: flip-out runs for 300ms, content is hidden at this point
    setTimeout(() => {
      // Swap state while content is invisible
      setCurrentDate(d => dir === 'next' ? addMonths(d, 1) : subMonths(d, 1));
      setRangeStart(null);
      setRangeEnd(null);
      setHoverDate(null);
    }, 280);

    // Phase 2: flip-in completes at 600ms total
    setTimeout(() => {
      setIsFlipping(false);
      setFlipDir('');
    }, 600);
  }, [isFlipping]);

  /* ── Keyboard & close picker on outside click ── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') changeMonth('prev');
      if (e.key === 'ArrowRight') changeMonth('next');
      if (e.key === 'Escape') setShowYearPicker(false);
    };
    const onClick = (e) => {
      if (yearPickerRef.current && !yearPickerRef.current.contains(e.target)) {
        setShowYearPicker(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [changeMonth]);

  /* ── Touch swipe ── */
  const swipeRef = useSwipe(
    useCallback(() => changeMonth('next'), [changeMonth]),
    useCallback(() => changeMonth('prev'), [changeMonth])
  );

  /* ── Parallax on hero hover ── */
  const onHeroMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setParallax({ x, y });
  }, []);
  const onHeroMouseLeave = useCallback(() => setParallax({ x: 0, y: 0 }), []);

  /* ── Range logic ── */
  const onDateClick = (day) => {
    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(day);
      setRangeEnd(null);
    } else if (isSameDay(day, rangeStart)) {
      setRangeStart(null);
    } else if (isBefore(day, rangeStart)) {
      setRangeStart(day);
      setRangeEnd(null);
    } else {
      setRangeEnd(day);
    }
  };

  const clearSelection = () => { setRangeStart(null); setRangeEnd(null); };

  const effectiveEnd = rangeStart && !rangeEnd && hoverDate && isAfter(hoverDate, rangeStart)
    ? hoverDate : rangeEnd;

  const dayCount = rangeStart && rangeEnd
    ? differenceInCalendarDays(rangeEnd, rangeStart) + 1
    : null;

  /* ── Year picker jump ── */
  const jumpToMonth = (monthIdx) => {
    setCurrentDate(d => setMonth(d, monthIdx));
    setShowYearPicker(false);
    setRangeStart(null);
    setRangeEnd(null);
  };

  const jumpToYear = (yr) => {
    setCurrentDate(d => setYear(d, yr));
  };

  const currentYear = currentDate.getFullYear();
  const years = Array.from({ length: 11 }, (_, i) => currentYear - 5 + i);

  /* ── Build grid cells ── */
  const cells = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const result = [];
    let day = gridStart;
    while (day <= gridEnd) {
      result.push(day);
      day = addDays(day, 1);
    }
    return result;
  }, [currentDate]);

  /* ── Hero style ── */
  const heroImgStyle = imgReady && imgSrc
    ? {
        backgroundImage: `url(${imgSrc})`,
        transform: `translate(${parallax.x}px, ${parallax.y}px) scale(1.06)`,
      }
    : {
        background: `linear-gradient(135deg, ${monthData.themePrimary}44, ${monthData.themePrimary}aa)`,
      };

  return (
    <>
      {/* Tooltip */}
      {tooltip && (
        <div className="tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          {tooltip.text}
        </div>
      )}

      <article
        className={`wall-cal ${darkMode ? 'dark' : ''}`}
        id="wall-calendar"
        ref={swipeRef}
      >
        {/* ── Spiral Binding ── */}
        <div className="spirals" aria-hidden="true">
          {Array.from({ length: 13 }).map((_, i) => <div className="coil" key={i} />)}
        </div>

        {/* ── Hero Image with 3D Flip ── */}
        <header
          className={`hero ${imgReady ? 'loaded' : ''} ${flipDir ? `flip-${flipDir}` : ''}`}
          onMouseMove={onHeroMouseMove}
          onMouseLeave={onHeroMouseLeave}
        >
          <div className="hero-img-layer" style={heroImgStyle} />
          <div className="hero-shimmer" />
          <div className="hero-badge">
            <span className="badge-yr">{format(currentDate, 'yyyy')}</span>
            <span className="badge-mo">{format(currentDate, 'MMMM').toUpperCase()}</span>
          </div>

          {/* Dark mode toggle */}
          <button
            className="theme-toggle"
            onClick={() => setDarkMode(d => !d)}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            id="theme-toggle-btn"
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </header>

        {/* ── Lower Panel ── */}
        <div className="lower">

          {/* Notes Sidebar */}
          <aside className="notes-side">
            <div className="notes-inner">
              <div className="notes-lbl">
                <StickyNote size={13} strokeWidth={2.5} />
                <span>Notes</span>
              </div>
              <textarea
                id="notes-input"
                className="notes-ta"
                placeholder="Jot down memos, tasks, or reminders…"
                value={notes}
                onChange={onNotesChange}
                spellCheck="true"
              />
            </div>
            <div className="notes-ft">
              <div className="notes-ctx">
                {rangeStart && rangeEnd
                  ? <><CalendarRange size={11} /> {format(rangeStart, 'MMM d')} – {format(rangeEnd, 'MMM d')}</>
                  : format(currentDate, 'MMMM')
                }
              </div>
              {notes.trim() && (
                <button className="trash-btn" onClick={clearNotes} aria-label="Clear notes">
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          </aside>

          {/* Calendar Grid */}
          <main className="cal-main">
            {/* Nav row */}
            <div className="cal-nav">
              <button className="arrow" onClick={() => changeMonth('prev')} aria-label="Previous month" id="prev-month-btn">
                <ChevronLeft size={18} />
              </button>

              {/* Clickable month title → opens year picker */}
              <div className="cal-title-wrap" ref={yearPickerRef}>
                <button
                  className="cal-title-btn"
                  onClick={() => setShowYearPicker(v => !v)}
                  aria-label="Open month/year picker"
                  id="month-year-picker-btn"
                >
                  <h1 className="cal-title">{format(currentDate, 'MMMM yyyy')}</h1>
                  <ChevronDown size={14} className={`title-chevron ${showYearPicker ? 'open' : ''}`} />
                </button>

                {/* Year/Month Picker Dropdown */}
                {showYearPicker && (
                  <div className="picker-dropdown" role="dialog" aria-label="Month and year picker">
                    <div className="picker-years">
                      {years.map(yr => (
                        <button
                          key={yr}
                          className={`yr-btn ${yr === currentYear ? 'active' : ''}`}
                          onClick={() => jumpToYear(yr)}
                        >
                          {yr}
                        </button>
                      ))}
                    </div>
                    <div className="picker-months">
                      {MONTH_NAMES.map((m, i) => (
                        <button
                          key={m}
                          className={`mo-btn ${i === currentDate.getMonth() ? 'active' : ''}`}
                          onClick={() => jumpToMonth(i)}
                        >
                          {m.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button className="arrow" onClick={() => changeMonth('next')} aria-label="Next month" id="next-month-btn">
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Day-of-week headers */}
            <div className="dow-row">
              {DOW.map((d, i) => (
                <div key={d} className={`dow ${i >= 5 ? 'dow-we' : ''}`}>{d}</div>
              ))}
            </div>

            {/* Date grid with flip animation */}
            <div className={`grid ${flipDir ? `flip-grid-${flipDir}` : ''}`} role="grid">
              {cells.map((day) => {
                const inMonth = isSameMonth(day, currentDate);
                const isStart = rangeStart && isSameDay(day, rangeStart);
                const isEnd = effectiveEnd && isSameDay(day, effectiveEnd);
                const todayCell = isToday(day) && inMonth;
                const dow = getDay(day);
                const weekend = (dow === 0 || dow === 6) && inMonth;
                const hk = format(day, 'MM-dd');
                const holiday = HOLIDAYS[hk];

                // range logic
                let inRange = false;
                if (rangeStart && effectiveEnd && inMonth) {
                  inRange = isWithinInterval(day, { start: rangeStart, end: effectiveEnd });
                }

                const cls = [
                  'cell',
                  inMonth ? '' : 'out',
                  isStart ? 'rs' : '',
                  isEnd && !isSameDay(day, rangeStart) ? 're' : '',
                  inRange && !isStart && !(isEnd && !isSameDay(day, rangeStart)) ? 'ir' : '',
                  todayCell ? 'td' : '',
                  weekend ? 'we' : '',
                ].filter(Boolean).join(' ');

                return (
                  <div
                    key={day.toISOString()}
                    className={cls}
                    onClick={() => inMonth && onDateClick(day)}
                    onMouseEnter={(e) => {
                      if (!inMonth) return;
                      setHoverDate(day);
                      if (holiday) {
                        const r = e.currentTarget.getBoundingClientRect();
                        setTooltip({ text: holiday.label, x: r.left + r.width / 2, y: r.top - 6 });
                      }
                    }}
                    onMouseLeave={() => { setHoverDate(null); setTooltip(null); }}
                  >
                    {(inRange || isStart || (isEnd && !isSameDay(day, rangeStart))) && (
                      <div className={`bar ${isStart ? 'bar-s' : ''} ${isEnd && !isSameDay(day, rangeStart) ? 'bar-e' : ''}`} />
                    )}
                    <span className="num">{format(day, 'd')}</span>
                    {holiday && inMonth && <span className="hol">{holiday.emoji}</span>}
                    {todayCell && <span className="td-ring" />}
                  </div>
                );
              })}
            </div>

            {/* Bottom bar — range info */}
            <div className="bot">
              {rangeStart ? (
                <div className="chip" id="selection-chip">
                  <CalendarRange size={13} />
                  <span>
                    {rangeEnd
                      ? `${format(rangeStart, 'MMM d')} → ${format(rangeEnd, 'MMM d, yyyy')}`
                      : `${format(rangeStart, 'MMM d, yyyy')} — pick end`
                    }
                  </span>
                  {dayCount && <span className="day-count">{dayCount}d</span>}
                  <button className="chip-x" onClick={clearSelection} aria-label="Clear"><X size={12} /></button>
                </div>
              ) : (
                <p className="hint">Click a date to start range · Swipe or ← → to change months</p>
              )}
            </div>
          </main>
        </div>
      </article>
    </>
  );
}
