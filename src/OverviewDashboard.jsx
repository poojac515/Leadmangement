import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Check,
  Command,
  Flame,
  MoreHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import './overview.css';

const STATUS_META = [
  { key: 'New', color: '#5c7cfa', bg: '#eef2ff', pill: 's-new' },
  { key: 'Contacted', color: '#22a2be', bg: '#e8f7fa', pill: 's-contacted' },
  { key: 'Interested', color: '#8a5cf6', bg: '#f3edff', pill: 's-interested' },
  { key: 'Follow-up', color: '#eb9d34', bg: '#fff6e7', pill: 's-follow' },
  { key: 'Converted', color: '#2eb886', bg: '#e9f8f1', pill: 's-converted' },
  { key: 'Not Interested', color: '#9499ad', bg: '#f0f1f5', pill: 's-not' },
];

const SOURCE_COLORS = [
  'linear-gradient(90deg, #7565f2, #5c4de0)',
  'linear-gradient(90deg, #3f9bff, #2678d9)',
  'linear-gradient(90deg, #35c391, #1f996c)',
  'linear-gradient(90deg, #f3ab4b, #d8831f)',
  'linear-gradient(90deg, #a76df5, #844ae0)',
];

const CONVERSION_GOAL = 25;

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatFullDate(iso) {
  if (!iso) return '—';
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function AvatarBadge({ name, color, small }) {
  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className={`avatar ${small ? 'avatar-small' : ''}`} style={{ background: color || '#e9e5ff' }}>
      {initials}
    </div>
  );
}

function StatusPill({ value }) {
  const match = STATUS_META.find(item => item.key === value);
  return (
    <span className={`status ${match?.pill || 's-new'}`}>
      <i />
      {value}
    </span>
  );
}

export default function OverviewDashboard({ leads, user, navigate }) {
  const [range, setRange] = useState('all');
  const [hoveredBar, setHoveredBar] = useState(null);
  const [activeSlice, setActiveSlice] = useState(null);

  const mine = useMemo(
    () => (user?.role === 'Admin' ? leads : leads.filter(lead => lead.created_by === user?.id)),
    [leads, user]
  );

  const analytics = useMemo(() => {
    const total = mine.length;
    const statusCounts = STATUS_META.map(meta => ({
      ...meta,
      count: mine.filter(lead => lead.status === meta.key).length,
    }));
    const countOf = status => statusCounts.find(item => item.key === status)?.count || 0;

    const earlyCount = countOf('New') + countOf('Contacted');
    const qualifiedCount = countOf('Interested') + countOf('Follow-up');
    const activeCount = earlyCount + qualifiedCount;
    const convertedCount = countOf('Converted');
    const conversionRate = total ? Math.round((convertedCount / total) * 100) : 0;
    const activeRate = total ? Math.round((activeCount / total) * 100) : 0;

    const upcoming = mine
      .filter(lead => lead.next)
      .sort((a, b) => a.next.localeCompare(b.next));

    const missingFollowup = mine.filter(
      lead => !lead.next && !['Converted', 'Not Interested'].includes(lead.status)
    ).length;

    const recent = [...mine]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .slice(0, 5);

    // Group by created_at date for the real intake + cumulative trend chart
    const dateMap = new Map();
    mine.forEach(lead => {
      const key = lead.created_at || 'Unknown';
      if (!dateMap.has(key)) {
        dateMap.set(key, { date: key, count: 0, qualified: 0, converted: 0 });
      }
      const entry = dateMap.get(key);
      entry.count += 1;
      if (['Interested', 'Follow-up'].includes(lead.status)) entry.qualified += 1;
      if (lead.status === 'Converted') entry.converted += 1;
    });

    const sortedDates = [...dateMap.values()].sort((a, b) => a.date.localeCompare(b.date));
    let running = 0;
    const fullTrend = sortedDates.map(item => {
      running += item.count;
      return { ...item, cumulative: running };
    });

    // Source performance breakdown
    const sourceMap = new Map();
    mine.forEach(lead => {
      const key = (lead.source || 'Other').trim() || 'Other';
      if (!sourceMap.has(key)) {
        sourceMap.set(key, { name: key, count: 0, converted: 0, qualified: 0 });
      }
      const entry = sourceMap.get(key);
      entry.count += 1;
      if (lead.status === 'Converted') entry.converted += 1;
      if (['Interested', 'Follow-up', 'Converted'].includes(lead.status)) entry.qualified += 1;
    });
    const sources = [...sourceMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((item, index) => ({
        ...item,
        share: total ? Math.round((item.count / total) * 100) : 0,
        qualRate: item.count ? Math.round((item.qualified / item.count) * 100) : 0,
        gradient: SOURCE_COLORS[index % SOURCE_COLORS.length],
      }));

    const focusStage = [...statusCounts]
      .filter(item => ['New', 'Contacted', 'Interested', 'Follow-up'].includes(item.key))
      .sort((a, b) => b.count - a.count)[0];

    const goalTargetCount = Math.ceil((total * CONVERSION_GOAL) / 100);
    const goalGap = Math.max(0, goalTargetCount - convertedCount);

    return {
      total,
      statusCounts,
      earlyCount,
      qualifiedCount,
      activeCount,
      convertedCount,
      conversionRate,
      activeRate,
      upcoming,
      missingFollowup,
      recent,
      fullTrend,
      sources,
      topSource: sources[0] || null,
      focusStage,
      goalGap,
    };
  }, [mine]);

  const trendData = useMemo(() => {
    const base = analytics.fullTrend;
    if (range === 'recent') return base.slice(-7);
    if (range === 'qualified') {
      return base.map(item => ({ ...item, value: item.qualified + item.converted }));
    }
    return base.map(item => ({ ...item, value: item.count }));
  }, [analytics.fullTrend, range]);

  const chartSeries = useMemo(() => {
    const rows = trendData.map(item => ({
      ...item,
      value: item.value != null ? item.value : item.count,
    }));
    const width = 540;
    const height = 190;
    const padX = 28;
    const padTop = 18;
    const padBottom = 26;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const maxVal = Math.max(2, ...rows.map(item => item.value), ...rows.map(item => item.count));
    const step = rows.length > 1 ? innerW / (rows.length - 1) : 0;
    const barW = Math.min(28, Math.max(12, rows.length ? (innerW / Math.max(rows.length, 4)) * 0.44 : 18));

    const points = rows.map((item, idx) => {
      const x = rows.length > 1 ? padX + idx * step : width / 2;
      const y = padTop + innerH - (item.value / maxVal) * innerH;
      const barH = Math.max(item.value ? 6 : 2, (item.value / maxVal) * innerH);
      return { ...item, x, y, barH, barX: x - barW / 2, barW };
    });

    // Smooth cubic bezier line
    let lineD = '';
    if (points.length === 1) {
      lineD = `M ${points[0].x - 24} ${points[0].y} L ${points[0].x + 24} ${points[0].y}`;
    } else if (points.length > 1) {
      lineD = points.reduce((acc, pt, idx, arr) => {
        if (idx === 0) return `M ${pt.x} ${pt.y}`;
        const prev = arr[idx - 1];
        const cx = (prev.x + pt.x) / 2;
        return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
      }, '');
    }

    const areaD = points.length > 1
      ? `${lineD} L ${points[points.length - 1].x} ${padTop + innerH} L ${points[0].x} ${padTop + innerH} Z`
      : '';

    return { width, height, padX, padTop, innerH, maxVal, points, lineD, areaD };
  }, [trendData]);

  // Mini cumulative sparkline for KPI card
  const sparkPath = useMemo(() => {
    const pts = analytics.fullTrend;
    if (pts.length < 2) return 'M0 24 C 40 20, 80 14, 160 6';
    const maxC = Math.max(1, ...pts.map(p => p.cumulative));
    const coords = pts.map((p, i) => ({
      x: (i / (pts.length - 1)) * 180,
      y: 26 - (p.cumulative / maxC) * 20,
    }));
    return coords.reduce((acc, pt, i, arr) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = arr[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    }, '');
  }, [analytics.fullTrend]);

  // Donut segments
  const donutSegments = useMemo(() => {
    const radius = 64;
    const circ = 2 * Math.PI * radius;
    let offset = 0;
    const total = Math.max(1, analytics.total);
    return analytics.statusCounts.map(item => {
      const length = (item.count / total) * circ;
      const segment = {
        ...item,
        radius,
        circ,
        dasharray: `${Math.max(0, length)} ${circ}`,
        dashoffset: -offset,
        pct: analytics.total ? Math.round((item.count / analytics.total) * 100) : 0,
      };
      offset += length;
      return segment;
    });
  }, [analytics.statusCounts, analytics.total]);

  const focusedSlice = activeSlice
    ? donutSegments.find(item => item.key === activeSlice)
    : null;

  const ringRadius = 23;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringProgress = Math.min(100, (analytics.conversionRate / CONVERSION_GOAL) * 100);
  const ringOffset = ringCirc - (ringProgress / 100) * ringCirc;

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hoveredPoint = hoveredBar != null ? chartSeries.points[hoveredBar] : null;
  const chartMetricLabel = range === 'qualified' ? 'Qualified & won' : 'Leads added';
  const chartTotal = chartSeries.points.reduce((sum, item) => sum + item.value, 0);

  return (
    <>
      <div className="ov-aurora" aria-hidden="true">
        <span className="ov-orb ov-orb-1" />
        <span className="ov-orb ov-orb-2" />
        <span className="ov-orb ov-orb-3" />
        <span className="ov-grid-mesh" />
      </div>

      <div className="ov-root">
        {/* Hero */}
        <section className="ov-hero ov-enter" style={{ '--d': '0ms' }}>
          <div>
            <div className="ov-eyebrow">
              <span className="ov-live-dot" />
              Live Workspace Analytics
            </div>
            <h1>
              {getGreeting()}, <span className="ov-hero-accent">{firstName}</span>
            </h1>
            <p>
              Real-time snapshot of your {analytics.total} leads, pipeline momentum, and next best actions.
            </p>
          </div>
          <div className="ov-hero-actions">
            <button type="button" className="ov-btn-glass" onClick={() => navigate('/leads')}>
              <Users size={16} />
              View Leads
            </button>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="ov-kpi-grid" aria-label="Key metrics">
          <article className="ov-glass ov-kpi ov-enter" style={{ '--d': '60ms' }}>
            <span className="ov-kpi-glow ov-glow-indigo" aria-hidden="true" />
            <div className="ov-kpi-top">
              <div className="ov-kpi-icon ov-icon-indigo"><Users size={18} /></div>
              <span className="ov-pill ov-pill-indigo">
                <TrendingUp size={12} />
                {analytics.activeRate}% active
              </span>
            </div>
            <div className="ov-kpi-body">
              <div>
                <div className="ov-kpi-num">{analytics.total.toLocaleString()}</div>
                <div className="ov-kpi-label">Total leads</div>
                <div className="ov-kpi-sub">{analytics.fullTrend.length} active intake days</div>
              </div>
            </div>
            <div className="ov-kpi-spark" aria-hidden="true">
              <svg viewBox="0 0 180 30" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="ovSparkGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8d80ff" />
                    <stop offset="100%" stopColor="#4396ff" />
                  </linearGradient>
                </defs>
                <path className="ov-spark-line" d={sparkPath} />
              </svg>
            </div>
          </article>

          <article className="ov-glass ov-kpi ov-enter" style={{ '--d': '120ms' }}>
            <span className="ov-kpi-glow ov-glow-blue" aria-hidden="true" />
            <div className="ov-kpi-top">
              <div className="ov-kpi-icon ov-icon-blue"><Activity size={18} /></div>
              <span className="ov-pill ov-pill-blue">{analytics.qualifiedCount} qualified</span>
            </div>
            <div className="ov-kpi-body">
              <div>
                <div className="ov-kpi-num">{analytics.activeCount}</div>
                <div className="ov-kpi-label">Active pipeline</div>
                <div className="ov-kpi-sub">Across 4 open stages</div>
              </div>
            </div>
            <div className="ov-stage-bar" aria-hidden="true">
              <span
                style={{
                  width: `${analytics.total ? Math.max(10, (analytics.earlyCount / analytics.total) * 100) : 0}%`,
                  background: 'linear-gradient(90deg, #5c7cfa, #4aa3ff)',
                }}
              />
              <span
                style={{
                  width: `${analytics.total ? Math.max(10, (analytics.qualifiedCount / analytics.total) * 100) : 0}%`,
                  background: 'linear-gradient(90deg, #8a5cf6, #b08cff)',
                }}
              />
              <span
                style={{
                  flex: 1,
                  background: 'rgba(132, 145, 200, 0.16)',
                }}
              />
            </div>
            <div className="ov-stage-legend">
              <span><i className="ov-dot" style={{ background: '#4aa3ff' }} />Early ({analytics.earlyCount})</span>
              <span><i className="ov-dot" style={{ background: '#8a5cf6' }} />Qualified ({analytics.qualifiedCount})</span>
            </div>
          </article>

          <article className="ov-glass ov-kpi ov-enter" style={{ '--d': '180ms' }}>
            <span className="ov-kpi-glow ov-glow-emerald" aria-hidden="true" />
            <div className="ov-kpi-top">
              <div className="ov-kpi-icon ov-icon-emerald"><Check size={18} /></div>
              <span className="ov-pill ov-pill-green">Goal {CONVERSION_GOAL}%</span>
            </div>
            <div className="ov-kpi-body">
              <div>
                <div className="ov-kpi-num">{analytics.conversionRate}<small>%</small></div>
                <div className="ov-kpi-label">Conversion rate</div>
                <div className="ov-kpi-sub">{analytics.convertedCount} leads converted</div>
              </div>
              <div className="ov-ring-wrap" aria-label={`${Math.round(ringProgress)}% of conversion goal`}>
                <svg viewBox="0 0 58 58">
                  <defs>
                    <linearGradient id="ovRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#35c391" />
                      <stop offset="100%" stopColor="#6557e8" />
                    </linearGradient>
                  </defs>
                  <circle className="ov-ring-track" cx="29" cy="29" r={ringRadius} />
                  <circle
                    className="ov-ring-fill"
                    cx="29"
                    cy="29"
                    r={ringRadius}
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="ov-ring-label">{Math.round(ringProgress)}%</span>
              </div>
            </div>
          </article>

          <article className="ov-glass ov-kpi ov-enter" style={{ '--d': '240ms' }}>
            <span className="ov-kpi-glow ov-glow-amber" aria-hidden="true" />
            <div className="ov-kpi-top">
              <div className="ov-kpi-icon ov-icon-amber"><CalendarClock size={18} /></div>
              <span className="ov-pill ov-pill-amber">
                {analytics.missingFollowup > 0 ? `${analytics.missingFollowup} unscheduled` : 'All set'}
              </span>
            </div>
            <div className="ov-kpi-body">
              <div>
                <div className="ov-kpi-num">{analytics.upcoming.length}</div>
                <div className="ov-kpi-label">Follow-ups booked</div>
                <div className="ov-kpi-sub">
                  {analytics.upcoming[0] ? `Next: ${formatShortDate(analytics.upcoming[0].next)}` : 'No dates queued'}
                </div>
              </div>
            </div>
            <button type="button" className="ov-kpi-action" onClick={() => navigate('/follow-ups')}>
              Review schedule <ArrowRight size={13} />
            </button>
          </article>
        </section>

        {/* Primary Analytics Row */}
        <section className="ov-analytics-grid">
          <article className="ov-glass ov-card ov-enter" style={{ '--d': '280ms' }}>
            <div className="ov-card-head">
              <div>
                <h2 className="ov-card-title">Lead Intake & Momentum</h2>
                <p className="ov-card-sub">Hover any date point to inspect lead count and stage mix</p>
              </div>
              <div className="ov-segmented" role="tablist" aria-label="Chart range">
                {[
                  ['all', 'All'],
                  ['recent', 'Last 7'],
                  ['qualified', 'Qualified'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={range === key}
                    className={range === key ? 'is-active' : ''}
                    onClick={() => {
                      setRange(key);
                      setHoveredBar(null);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ov-chart-summary">
              <div className="ov-chart-stat">
                <b>{chartTotal}</b>
                <span>{chartMetricLabel.toLowerCase()}</span>
              </div>
              <div className="ov-chart-stat">
                <b>{chartSeries.points.length}</b>
                <span>dates tracked</span>
              </div>
              <div className="ov-chart-stat">
                <b>{chartSeries.points.length ? (chartTotal / chartSeries.points.length).toFixed(1) : '0'}</b>
                <span>avg per day</span>
              </div>
            </div>

            <div className="ov-chart-stage" onMouseLeave={() => setHoveredBar(null)}>
              {hoveredPoint && (
                <div
                  className="ov-tooltip"
                  style={{ left: `${Math.min(86, Math.max(14, (hoveredPoint.x / chartSeries.width) * 100))}%` }}
                >
                  <b>{formatFullDate(hoveredPoint.date)}</b>
                  <span>{hoveredPoint.count} total · {hoveredPoint.qualified} qualified · {hoveredPoint.converted} won</span>
                </div>
              )}

              <svg viewBox={`0 0 ${chartSeries.width} ${chartSeries.height}`} preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="ovBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7768f4" stopOpacity="0.62" />
                    <stop offset="100%" stopColor="#4aa3ff" stopOpacity="0.16" />
                  </linearGradient>
                  <linearGradient id="ovBarGradActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5e4ee2" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#358ef5" stopOpacity="0.4" />
                  </linearGradient>
                  <linearGradient id="ovAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6557e8" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#6557e8" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="ovTrendStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6557e8" />
                    <stop offset="55%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#2eb886" />
                  </linearGradient>
                </defs>

                {[0, 0.5, 1].map(frac => {
                  const y = chartSeries.padTop + chartSeries.innerH * (1 - frac);
                  return (
                    <g key={frac}>
                      <line
                        className="ov-grid-line"
                        x1={chartSeries.padX - 8}
                        x2={chartSeries.width - chartSeries.padX + 8}
                        y1={y}
                        y2={y}
                      />
                      <text className="ov-axis-text" x={4} y={y + 3}>
                        {Math.round(chartSeries.maxVal * frac)}
                      </text>
                    </g>
                  );
                })}

                {chartSeries.areaD && <path d={chartSeries.areaD} fill="url(#ovAreaGrad)" />}

                {chartSeries.points.map((pt, idx) => (
                  <g
                    key={pt.date}
                    onMouseEnter={() => setHoveredBar(idx)}
                    onClick={() => navigate('/leads')}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      className="ov-bar-rect"
                      x={pt.barX}
                      y={chartSeries.padTop + chartSeries.innerH - pt.barH}
                      width={pt.barW}
                      height={pt.barH}
                      rx={6}
                      fill={hoveredBar === idx ? 'url(#ovBarGradActive)' : 'url(#ovBarGrad)'}
                      opacity={hoveredBar == null || hoveredBar === idx ? 1 : 0.45}
                    />
                    {(chartSeries.points.length <= 8 || idx % 2 === 0 || idx === chartSeries.points.length - 1) && (
                      <text
                        className="ov-axis-text"
                        x={pt.x}
                        y={chartSeries.height - 6}
                        textAnchor="middle"
                      >
                        {formatShortDate(pt.date)}
                      </text>
                    )}
                  </g>
                ))}

                {chartSeries.lineD && <path className="ov-trend-path" d={chartSeries.lineD} />}

                {chartSeries.points.map((pt, idx) => (
                  <circle
                    key={`dot-${pt.date}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredBar === idx ? 5.5 : 3.5}
                    fill="#ffffff"
                    stroke={hoveredBar === idx ? '#5547d2' : '#6557e8'}
                    strokeWidth={hoveredBar === idx ? 2.8 : 2}
                    style={{ transition: 'r 0.16s ease', cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredBar(idx)}
                  />
                ))}
              </svg>
            </div>
          </article>

          <article className="ov-glass ov-card ov-enter" style={{ '--d': '340ms' }}>
            <div className="ov-card-head">
              <div>
                <h2 className="ov-card-title">Pipeline Distribution</h2>
                <p className="ov-card-sub">Interactive share by lead status</p>
              </div>
              <button type="button" className="ov-link-btn" onClick={() => navigate('/leads')}>
                Explore <ArrowRight size={13} />
              </button>
            </div>

            <div className="ov-donut-layout">
              <div className="ov-donut-box" onMouseLeave={() => setActiveSlice(null)}>
                <svg viewBox="0 0 170 170">
                  <circle cx="85" cy="85" r={64} fill="none" stroke="rgba(132,145,200,0.14)" strokeWidth="18" />
                  {donutSegments.map(seg => {
                    const isFocused = activeSlice === seg.key;
                    const dimmed = activeSlice != null && !isFocused;
                    if (seg.count === 0) return null;
                    return (
                      <circle
                        key={seg.key}
                        className="ov-donut-seg"
                        cx="85"
                        cy="85"
                        r={seg.radius}
                        stroke={seg.color}
                        strokeWidth={isFocused ? 23 : 18}
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                        opacity={dimmed ? 0.32 : 1}
                        onMouseEnter={() => setActiveSlice(seg.key)}
                        onClick={() => navigate('/leads')}
                      />
                    );
                  })}
                </svg>
                <div className="ov-donut-center">
                  <b>{focusedSlice ? focusedSlice.count : analytics.total}</b>
                  <span>{focusedSlice ? focusedSlice.key : 'Total leads'}</span>
                  <small>{focusedSlice ? `${focusedSlice.pct}% share` : `${analytics.activeCount} active`}</small>
                </div>
              </div>

              <div className="ov-legend-list">
                {donutSegments.map(seg => (
                  <button
                    key={seg.key}
                    type="button"
                    className={`ov-legend-item ${activeSlice === seg.key ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveSlice(seg.key)}
                    onMouseLeave={() => setActiveSlice(null)}
                    onClick={() => navigate('/leads')}
                  >
                    <i className="ov-dot" style={{ background: seg.color }} />
                    <span className="ov-legend-name">{seg.key}</span>
                    <b>{seg.count}</b>
                  </button>
                ))}
              </div>
            </div>
          </article>
        </section>

        {/* Secondary Insights Row */}
        <section className="ov-insights-grid">
          <article className="ov-glass ov-card ov-enter" style={{ '--d': '380ms' }}>
            <div className="ov-card-head">
              <div>
                <h2 className="ov-card-title">Lead Sources Breakdown</h2>
                <p className="ov-card-sub">Volume and qualification rate by acquisition channel</p>
              </div>
            </div>

            <div className="ov-source-list">
              {analytics.sources.map(src => (
                <div key={src.name} className="ov-source-row">
                  <div className="ov-source-top">
                    <span className="ov-source-name">{src.name}</span>
                    <span className="ov-source-meta">
                      <b>{src.count}</b> ({src.share}%) · {src.qualRate}% qualified
                    </span>
                  </div>
                  <div className="ov-source-track">
                    <div
                      className="ov-source-fill"
                      style={{ width: `${Math.max(6, src.share)}%`, background: src.gradient }}
                    />
                  </div>
                </div>
              ))}
              {!analytics.sources.length && (
                <span className="ov-empty-note">Add leads with sources to unlock channel analysis.</span>
              )}
            </div>
          </article>

          <article className="ov-glass ov-card ov-enter" style={{ '--d': '420ms' }}>
            <div className="ov-card-head">
              <div>
                <h2 className="ov-card-title">
                  <Sparkles size={16} color="#6557e8" />
                  Smart Insights
                </h2>
                <p className="ov-card-sub">Actionable takeaways computed directly from your pipeline</p>
              </div>
            </div>

            <div className="ov-insight-cards">
              <button type="button" className="ov-insight-item" onClick={() => navigate('/leads')}>
                <span className="ov-insight-kicker"><Flame size={12} color="#e6772e" /> Top Source</span>
                <b className="ov-insight-value">{analytics.topSource?.name || '—'}</b>
                <span className="ov-insight-desc">
                  {analytics.topSource
                    ? `${analytics.topSource.count} leads (${analytics.topSource.share}% of total) with ${analytics.topSource.qualRate}% qualified.`
                    : 'No source data available yet.'}
                </span>
              </button>

              <button type="button" className="ov-insight-item" onClick={() => navigate('/leads')}>
                <span className="ov-insight-kicker"><Activity size={12} color="#5c4de0" /> Focus Stage</span>
                <b className="ov-insight-value">{analytics.focusStage?.key || 'Balanced'}</b>
                <span className="ov-insight-desc">
                  {analytics.focusStage
                    ? `${analytics.focusStage.count} active leads currently waiting in this stage.`
                    : 'Pipeline stages are evenly distributed.'}
                </span>
              </button>

              <button type="button" className="ov-insight-item" onClick={() => navigate('/follow-ups')}>
                <span className="ov-insight-kicker"><CalendarClock size={12} color="#c97a1d" /> Follow-up Gap</span>
                <b className="ov-insight-value">
                  {analytics.missingFollowup} {analytics.missingFollowup === 1 ? 'lead' : 'leads'}
                </b>
                <span className="ov-insight-desc">
                  {analytics.missingFollowup > 0
                    ? 'Active leads without a scheduled next interaction date.'
                    : 'Every open lead has a follow-up planned.'}
                </span>
              </button>

              <button type="button" className="ov-insight-item" onClick={() => navigate('/leads')}>
                <span className="ov-insight-kicker"><Target size={12} color="#1f996c" /> Goal Tracker</span>
                <b className="ov-insight-value">
                  {analytics.goalGap === 0 ? 'Goal reached' : `${analytics.goalGap} more to win`}
                </b>
                <span className="ov-insight-desc">
                  {analytics.goalGap === 0
                    ? `Exceeding your ${CONVERSION_GOAL}% conversion target.`
                    : `Convert ${analytics.goalGap} lead${analytics.goalGap === 1 ? '' : 's'} to hit ${CONVERSION_GOAL}%.`}
                </span>
              </button>
            </div>
          </article>
        </section>

        {/* Recent Leads Table */}
        <section className="ov-glass ov-table-card ov-enter" style={{ '--d': '460ms' }}>
          <div className="ov-table-head">
            <div>
              <h2 className="ov-card-title">Recent Leads</h2>
              <p className="ov-card-sub">Latest additions moving through your pipeline</p>
            </div>
            <button type="button" className="ov-link-btn" onClick={() => navigate('/leads')}>
              View all <ArrowRight size={13} />
            </button>
          </div>

          <div className="table-wrap">
            <table className="leads-table dashboard-table">
              <thead>
                <tr>
                  <th>LEAD</th>
                  <th>STATUS</th>
                  <th>SOURCE</th>
                  <th>CREATED</th>
                  <th>OWNER</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {analytics.recent.map(lead => (
                  <tr key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)}>
                    <td>
                      <div className="lead-cell">
                        <AvatarBadge name={lead.name} color={lead.color} />
                        <div>
                          <b>{lead.name}</b>
                          <small>{lead.email || lead.company}</small>
                        </div>
                      </div>
                    </td>
                    <td><StatusPill value={lead.status} /></td>
                    <td className="date-cell">{lead.source || 'Website'}</td>
                    <td className="date-cell">{formatFullDate(lead.created_at)}</td>
                    <td>
                      <div className="owner-cell">
                        <AvatarBadge name={lead.creator} color="#fce7f3" small />
                        <span>{lead.creator?.split(' ')[0]}</span>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="row-more"
                        aria-label={`Open ${lead.name}`}
                        onClick={event => {
                          event.stopPropagation();
                          navigate(`/leads/${lead.id}`);
                        }}
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Coming Up Next */}
        <section className="ov-glass ov-strip ov-enter" style={{ '--d': '500ms' }}>
          <div className="ov-strip-intro">
            <div className="ov-strip-icon"><CalendarDays size={18} /></div>
            <div>
              <b>Coming up next</b>
              <span>Your scheduled follow-ups</span>
            </div>
          </div>

          <div className="ov-followup-list">
            {analytics.upcoming.length ? (
              analytics.upcoming.slice(0, 3).map(lead => {
                const dateObj = new Date(`${lead.next}T12:00:00`);
                return (
                  <button
                    type="button"
                    key={lead.id}
                    className="ov-followup-chip"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                  >
                    <span className="ov-date-badge">
                      <b>{dateObj.getDate()}</b>
                      <small>{dateObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</small>
                    </span>
                    <span className="ov-followup-copy">
                      <b>{lead.name}</b>
                      <small>{lead.company || lead.status} · Follow-up</small>
                    </span>
                    <ArrowRight size={14} color="#7e84a3" />
                  </button>
                );
              })
            ) : (
              <span className="ov-empty-note">You’re all caught up on follow-ups.</span>
            )}
          </div>

          <button type="button" className="ov-link-btn" onClick={() => navigate('/follow-ups')}>
            See calendar <ArrowRight size={13} />
          </button>
        </section>

        <div className="ov-footer">
          <span><Command size={13} /> Built for thoughtful follow-up</span>
          <span>Live metrics from {analytics.total} leads <i className="footer-pulse" /></span>
        </div>
      </div>
    </>
  );
}
