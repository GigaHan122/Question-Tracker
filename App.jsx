/**
 * Question Tracker
 * A structured notepad for capturing questions while reading or learning.
 *
 * Features:
 *  - Topic-based organisation with colour coding
 *  - Three-tier priority system (High / Medium / Low)
 *  - Mark questions as resolved
 *  - Filter by All / Open / Urgent
 *  - Session progress bar
 *  - Keyboard shortcut: Enter to insert next question inline
 *  - LocalStorage persistence — questions survive page refresh
 */

import { useState, useRef, useEffect, useCallback } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const TOPIC_COLORS = [
  '#007aff', '#5856d6', '#ff2d55', '#ff9500',
  '#34c759', '#00c7be', '#bf5af2', '#ff6b35',
]

const PRIORITY_ORDER = ['high', 'medium', 'low']

const PRIORITY = {
  high:   { symbol: '!', bg: 'rgba(255,59,48,0.10)',  color: '#ff3b30', label: 'High' },
  medium: { symbol: '•', bg: 'rgba(255,149,0,0.10)',  color: '#ff9500', label: 'Medium' },
  low:    { symbol: '↓', bg: 'rgba(52,199,89,0.10)',  color: '#34c759', label: 'Low' },
}

const FILTERS = [
  { value: 'all',    label: 'All' },
  { value: 'open',   label: 'Open' },
  { value: 'urgent', label: 'Urgent' },
]

const STORAGE_KEY = 'qt_state_v1'

// ─── Helpers ──────────────────────────────────────────────────────────────────

let _counter = 0
/** Generates a stable unique id that doesn't rely solely on Date.now(). */
const uid = () => `q${Date.now()}${++_counter}`

const sortByPriority = (questions) =>
  [...questions].sort(
    (a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority)
  )

const makeQuestion = (overrides = {}) => ({
  id: uid(),
  text: '',
  priority: 'medium',
  answered: false,
  ...overrides,
})

const makeTopic = (name = 'New Topic') => ({
  id: uid(),
  name,
  questions: [makeQuestion()],
})

// ─── Persistence ──────────────────────────────────────────────────────────────

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Silently ignore storage errors (private browsing quota limits, etc.)
  }
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  app: {
    minHeight: '100vh',
    background: '#f2f2f7',
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backdropFilter: 'saturate(180%) blur(24px)',
    WebkitBackdropFilter: 'saturate(180%) blur(24px)',
    background: 'rgba(242,242,247,0.88)',
    borderBottom: '0.5px solid rgba(0,0,0,0.12)',
    padding: '0 20px',
  },
  headerTop: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    paddingTop: 16,
    paddingBottom: 10,
  },
  sessionInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: 700,
    letterSpacing: '-0.6px',
    color: '#1c1c1e',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    fontFamily: 'inherit',
    minWidth: 0, // prevents flex overflow
  },
  statPill: {
    background: 'rgba(0,0,0,0.07)',
    borderRadius: 20,
    padding: '4px 11px',
    fontSize: 13,
    fontWeight: 500,
    color: '#636366',
    letterSpacing: '-0.2px',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  progressWrap: {
    height: 3,
    background: 'rgba(0,0,0,0.07)',
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 12,
  },
  filterRow: {
    display: 'flex',
    gap: 7,
    paddingBottom: 13,
    overflowX: 'auto',
    // Hide scrollbar on filter row
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
  },
  content: {
    padding: '12px 16px 110px',
    maxWidth: 500,
    margin: '0 auto',
  },
  card: {
    background: 'white',
    borderRadius: 18,
    marginBottom: 12,
    overflow: 'hidden',
    boxShadow: '0 1px 0 rgba(0,0,0,0.04), 0 4px 20px rgba(0,0,0,0.05)',
  },
  topicHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '13px 16px',
    cursor: 'pointer',
    userSelect: 'none',
  },
  topicDot: {
    width: 11,
    height: 11,
    borderRadius: '50%',
    flexShrink: 0,
  },
  topicNameInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: 600,
    letterSpacing: '-0.3px',
    color: '#1c1c1e',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    fontFamily: 'inherit',
    cursor: 'text',
    minWidth: 0,
  },
  topicBadge: {
    fontSize: 12,
    fontWeight: 500,
    color: '#aeaeb2',
    letterSpacing: '-0.1px',
    flexShrink: 0,
  },
  divider: {
    height: '0.5px',
    background: 'rgba(0,0,0,0.07)',
    margin: '0 16px',
  },
  qRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    padding: '9px 16px',
    transition: 'background 0.12s',
  },
  priorityBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
    flexShrink: 0,
    marginTop: 1,
    fontSize: 12,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'inherit',
    transition: 'transform 0.1s, opacity 0.1s',
  },
  qInput: {
    flex: 1,
    fontSize: 15,
    letterSpacing: '-0.2px',
    lineHeight: 1.5,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    fontFamily: 'inherit',
    resize: 'none',
    overflow: 'hidden',
  },
  resolveBtn: {
    width: 23,
    height: 23,
    borderRadius: '50%',
    border: '1.5px solid #d1d1d6',
    background: 'transparent',
    cursor: 'pointer',
    flexShrink: 0,
    marginTop: 2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.18s cubic-bezier(0.25,1,0.5,1)',
  },
  deleteBtn: {
    width: 20,
    height: 20,
    borderRadius: '50%',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    flexShrink: 0,
    marginTop: 2,
    fontSize: 17,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'color 0.12s',
    lineHeight: 1,
    padding: 0,
    fontFamily: 'inherit',
  },
  addQBtn: {
    width: '100%',
    padding: '10px 16px',
    background: 'transparent',
    border: 'none',
    color: '#007aff',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 15,
    letterSpacing: '-0.2px',
    textAlign: 'left',
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    transition: 'background 0.12s',
  },
  addTopicBtn: {
    width: '100%',
    padding: 15,
    background: 'white',
    border: 'none',
    borderRadius: 18,
    color: '#007aff',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: 500,
    letterSpacing: '-0.2px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    boxShadow: '0 1px 0 rgba(0,0,0,0.04), 0 4px 20px rgba(0,0,0,0.05)',
    transition: 'background 0.12s',
  },
  emptyState: {
    textAlign: 'center',
    color: '#aeaeb2',
    fontSize: 15,
    marginTop: 60,
    lineHeight: 1.6,
  },
  legend: {
    display: 'flex',
    justifyContent: 'center',
    gap: 14,
    padding: '4px 0 14px',
    flexWrap: 'wrap',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 11,
    color: '#aeaeb2',
    letterSpacing: '-0.1px',
    fontWeight: 500,
  },
}

// ─── QuestionRow ──────────────────────────────────────────────────────────────

function QuestionRow({ q, onUpdate, onDelete, onKeyDown }) {
  const textareaRef = useRef(null)

  // Auto-focus newly created (fresh) questions once mounted
  useEffect(() => {
    if (q.fresh && textareaRef.current) {
      textareaRef.current.focus()
      // Remove the fresh flag so it doesn't re-focus on re-renders
      onUpdate({ ...q, fresh: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep textarea height in sync with content
  const autoResize = useCallback((el) => {
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [])

  // Sync height on mount and when text changes externally
  useEffect(() => {
    if (textareaRef.current) autoResize(textareaRef.current)
  }, [q.text, autoResize])

  const p = PRIORITY[q.priority]

  const cyclePriority = useCallback(() => {
    const next = PRIORITY_ORDER[(PRIORITY_ORDER.indexOf(q.priority) + 1) % PRIORITY_ORDER.length]
    onUpdate({ ...q, priority: next })
  }, [q, onUpdate])

  const toggleAnswered = useCallback(() => {
    onUpdate({ ...q, answered: !q.answered })
  }, [q, onUpdate])

  return (
    <div
      style={S.qRow}
      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,0,0,0.015)' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
    >
      {/* Priority badge — click to cycle */}
      <button
        style={{ ...S.priorityBtn, background: p.bg, color: p.color }}
        title={`Priority: ${p.label} — click to cycle`}
        aria-label={`Priority ${p.label}, click to change`}
        onClick={cyclePriority}
      >
        {p.symbol}
      </button>

      {/* Question text */}
      <textarea
        ref={textareaRef}
        rows={1}
        value={q.text}
        placeholder="Type your question…"
        aria-label="Question text"
        style={{
          ...S.qInput,
          color: q.answered ? '#aeaeb2' : '#1c1c1e',
          textDecoration: q.answered ? 'line-through' : 'none',
        }}
        onChange={e => {
          autoResize(e.target)
          onUpdate({ ...q, text: e.target.value })
        }}
        onKeyDown={e => onKeyDown(e, q)}
      />

      {/* Resolve toggle */}
      <button
        style={{
          ...S.resolveBtn,
          background: q.answered ? '#34c759' : 'transparent',
          borderColor: q.answered ? '#34c759' : '#d1d1d6',
        }}
        title={q.answered ? 'Mark as unanswered' : 'Mark as answered'}
        aria-label={q.answered ? 'Mark as unanswered' : 'Mark as answered'}
        aria-pressed={q.answered}
        onClick={toggleAnswered}
      >
        {q.answered && (
          <svg width="11" height="9" viewBox="0 0 11 9" fill="none" aria-hidden="true">
            <path
              d="M1.5 4.5L4 7L9.5 1.5"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Delete */}
      <button
        style={{ ...S.deleteBtn, color: '#c7c7cc' }}
        title="Delete question"
        aria-label="Delete question"
        onClick={() => onDelete(q.id)}
        onMouseEnter={e => { e.currentTarget.style.color = '#ff3b30' }}
        onMouseLeave={e => { e.currentTarget.style.color = '#c7c7cc' }}
      >
        ×
      </button>
    </div>
  )
}

// ─── TopicCard ────────────────────────────────────────────────────────────────

function TopicCard({ topic, colorIdx, onUpdate, onDelete, onAddQuestion, onUpdateQuestion, onDeleteQuestion }) {
  const [collapsed, setCollapsed] = useState(false)
  const color = TOPIC_COLORS[colorIdx % TOPIC_COLORS.length]

  const sorted = sortByPriority(topic.questions)
  const openCount = topic.questions.filter(q => !q.answered).length
  const urgentCount = topic.questions.filter(q => q.priority === 'high' && !q.answered).length

  // Enter key in a question row inserts a new question directly below
  const handleQuestionKeyDown = useCallback((e, q) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onAddQuestion(topic.id, q.id)
    }
  }, [topic.id, onAddQuestion])

  return (
    <div style={S.card} role="region" aria-label={`Topic: ${topic.name}`}>
      {/* ── Header ── */}
      <div
        style={S.topicHeader}
        onClick={() => setCollapsed(c => !c)}
        role="button"
        aria-expanded={!collapsed}
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setCollapsed(c => !c) }}
      >
        <div style={{ ...S.topicDot, background: color }} aria-hidden="true" />

        {/* Topic name — click to edit without collapsing */}
        <input
          style={S.topicNameInput}
          value={topic.name}
          aria-label="Topic name"
          onClick={e => e.stopPropagation()}
          onChange={e => onUpdate({ ...topic, name: e.target.value })}
          onKeyDown={e => { if (e.key === 'Enter') e.target.blur() }}
        />

        {/* Stats badge */}
        <span style={S.topicBadge} aria-live="polite">
          {openCount > 0 && `${openCount} open`}
          {urgentCount > 0 && (
            <span style={{ color: '#ff3b30' }}>{' · '}{urgentCount}!</span>
          )}
        </span>

        {/* Chevron */}
        <svg
          width="16" height="16" viewBox="0 0 16 16" fill="none"
          aria-hidden="true"
          style={{
            flexShrink: 0,
            opacity: 0.3,
            transition: 'transform 0.2s cubic-bezier(0.25,1,0.5,1)',
            transform: collapsed ? 'rotate(0deg)' : 'rotate(90deg)',
          }}
        >
          <path d="M6 4l4 4-4 4" stroke="#1c1c1e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        {/* Delete topic */}
        <button
          aria-label={`Delete topic ${topic.name}`}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#c7c7cc',
            cursor: 'pointer',
            fontSize: 19,
            lineHeight: 1,
            padding: '0 0 0 2px',
            fontFamily: 'inherit',
            flexShrink: 0,
            transition: 'color 0.12s',
          }}
          onClick={e => { e.stopPropagation(); onDelete(topic.id) }}
          onMouseEnter={e => { e.currentTarget.style.color = '#ff3b30' }}
          onMouseLeave={e => { e.currentTarget.style.color = '#c7c7cc' }}
        >
          ×
        </button>
      </div>

      {/* ── Question list ── */}
      {!collapsed && (
        <>
          <div style={S.divider} />
          <div>
            {sorted.length === 0 ? (
              <p style={{ color: '#c7c7cc', fontSize: 14, padding: '12px 16px', fontStyle: 'italic' }}>
                No questions yet
              </p>
            ) : (
              sorted.map(q => (
                <QuestionRow
                  key={q.id}
                  q={q}
                  onUpdate={updated => onUpdateQuestion(topic.id, updated)}
                  onDelete={qid => onDeleteQuestion(topic.id, qid)}
                  onKeyDown={handleQuestionKeyDown}
                />
              ))
            )}
          </div>
          <div style={S.divider} />

          {/* Add question button */}
          <button
            style={S.addQBtn}
            aria-label="Add new question"
            onClick={() => onAddQuestion(topic.id)}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,122,255,0.05)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
          >
            <PlusIcon color="#007aff" />
            New Question
          </button>
        </>
      )}
    </div>
  )
}

// ─── Shared icon ─────────────────────────────────────────────────────────────

function PlusIcon({ color = '#007aff' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  // Restore from localStorage or fall back to a default session
  const [session, setSession] = useState(() => {
    const saved = loadState()
    return saved?.session ?? 'My Reading Session'
  })

  const [filter, setFilter] = useState('all')

  const [topics, setTopics] = useState(() => {
    const saved = loadState()
    if (saved?.topics?.length) return saved.topics
    return [makeTopic('General')]
  })

  // Persist any change to localStorage
  useEffect(() => {
    saveState({ session, topics })
  }, [session, topics])

  // ── Derived stats ──
  const allQuestions = topics.flatMap(t => t.questions)
  const answeredCount = allQuestions.filter(q => q.answered).length
  const totalCount = allQuestions.length
  const progressPct = totalCount ? (answeredCount / totalCount) * 100 : 0

  // ── Topic handlers ──
  const addTopic = useCallback(() => {
    setTopics(prev => [...prev, makeTopic('New Topic')])
  }, [])

  const updateTopic = useCallback((updated) => {
    setTopics(prev => prev.map(t => t.id === updated.id ? updated : t))
  }, [])

  const deleteTopic = useCallback((id) => {
    setTopics(prev => prev.filter(t => t.id !== id))
  }, [])

  // ── Question handlers ──
  const addQuestion = useCallback((topicId, afterId = null) => {
    const newQ = makeQuestion({ fresh: true })
    setTopics(prev => prev.map(t => {
      if (t.id !== topicId) return t
      if (!afterId) return { ...t, questions: [...t.questions, newQ] }
      const idx = t.questions.findIndex(q => q.id === afterId)
      const updated = [...t.questions]
      updated.splice(idx + 1, 0, newQ)
      return { ...t, questions: updated }
    }))
  }, [])

  const updateQuestion = useCallback((topicId, updated) => {
    setTopics(prev => prev.map(t =>
      t.id !== topicId ? t : {
        ...t,
        questions: t.questions.map(q => q.id === updated.id ? updated : q),
      }
    ))
  }, [])

  const deleteQuestion = useCallback((topicId, qid) => {
    setTopics(prev => prev.map(t =>
      t.id !== topicId ? t : {
        ...t,
        questions: t.questions.filter(q => q.id !== qid),
      }
    ))
  }, [])

  // ── Filtered view ──
  const visibleTopics = topics
    .map(t => {
      if (filter === 'open')   return { ...t, questions: t.questions.filter(q => !q.answered) }
      if (filter === 'urgent') return { ...t, questions: t.questions.filter(q => q.priority === 'high' && !q.answered) }
      return t
    })
    .filter(t => filter === 'all' || t.questions.length > 0)

  return (
    <div style={S.app}>
      {/* ── Header ── */}
      <header style={S.header}>
        <div style={S.headerTop}>
          <input
            style={S.sessionInput}
            value={session}
            onChange={e => setSession(e.target.value)}
            placeholder="Session title…"
            aria-label="Session title"
          />
          <span style={S.statPill} aria-live="polite">
            {answeredCount}/{totalCount} resolved
          </span>
        </div>

        {/* Progress bar */}
        <div style={S.progressWrap} role="progressbar" aria-valuenow={Math.round(progressPct)} aria-valuemin={0} aria-valuemax={100}>
          <div
            style={{
              height: '100%',
              borderRadius: 99,
              background: 'linear-gradient(90deg, #007aff, #34c759)',
              width: `${progressPct}%`,
              transition: 'width 0.5s cubic-bezier(0.25,1,0.5,1)',
            }}
          />
        </div>

        {/* Filter pills */}
        <nav style={S.filterRow} aria-label="Filter questions">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              style={{
                padding: '5px 15px',
                borderRadius: 20,
                border: 'none',
                fontSize: 13,
                fontWeight: 500,
                fontFamily: 'inherit',
                letterSpacing: '-0.2px',
                cursor: 'pointer',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
                background: filter === value ? '#007aff' : 'rgba(0,0,0,0.07)',
                color:      filter === value ? 'white'   : '#636366',
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* ── Body ── */}
      <main style={S.content}>
        {/* Priority legend */}
        <div style={S.legend} aria-label="Priority legend">
          {Object.entries(PRIORITY).map(([key, p]) => (
            <span key={key} style={S.legendItem}>
              <span
                style={{ width: 8, height: 8, borderRadius: 3, background: p.color, opacity: 0.7, display: 'inline-block' }}
                aria-hidden="true"
              />
              {p.label}
            </span>
          ))}
          <span style={{ ...S.legendItem, color: '#c7c7cc' }}>↵ adds next row</span>
        </div>

        {/* Empty state */}
        {visibleTopics.length === 0 && (
          <div style={S.emptyState} role="status">
            <div style={{ fontSize: 44, marginBottom: 12 }}>🔍</div>
            <div>No questions match this filter</div>
          </div>
        )}

        {/* Topic cards */}
        {visibleTopics.map((topic, i) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            colorIdx={i}
            onUpdate={updateTopic}
            onDelete={deleteTopic}
            onAddQuestion={addQuestion}
            onUpdateQuestion={updateQuestion}
            onDeleteQuestion={deleteQuestion}
          />
        ))}

        <div style={{ height: 12 }} />

        {/* Add topic */}
        <button
          style={S.addTopicBtn}
          aria-label="Add new topic"
          onClick={addTopic}
          onMouseEnter={e => { e.currentTarget.style.background = '#f9f9fb' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'white' }}
        >
          <PlusIcon />
          New Topic
        </button>
      </main>
    </div>
  )
}
