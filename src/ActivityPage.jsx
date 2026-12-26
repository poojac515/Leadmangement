import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  Check,
  Command,
  MessageSquareText,
  Search,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import './overview.css';
import './pages.css';

const STATUSES = ['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'Not Interested'];

const statusClass = status => (
  {
    New: 's-new',
    Contacted: 's-contacted',
    Interested: 's-interested',
    'Follow-up': 's-follow',
    Converted: 's-converted',
    'Not Interested': 's-not',
  }[status] || 's-new'
);

function getInitials(name) {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function normalizeDateKey(raw) {
  if (!raw) return 'Unknown';
  const match = String(raw).match(/\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return 'Recent';
}

function formatGroupHeading(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (dateKey === today) return 'Today';
  if (dateKey === yesterday) return 'Yesterday';
  const date = new Date(`${dateKey}T12:00:00`);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDate(raw) {
  if (!raw) return '—';
  const key = normalizeDateKey(raw);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return String(raw);
  return new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ActivityPage({ leads, navigate }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [eventType, setEventType] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const events = useMemo(() => {
    const rows = [];
    leads.forEach(lead => {
      if (Array.isArray(lead.history) && lead.history.length > 0) {
        lead.history.forEach((entry, index) => {
          rows.push({
            id: `h-${lead.id}-${entry.id || index}`,
            leadId: lead.id,
            leadName: lead.name,
            company: lead.company || lead.email || 'Lead',
            color: lead.color || '#e9e5ff',
            status: entry.status || lead.status,
            type: 'note',
            channel: entry.channel || 'Update',
            summary: 'logged a follow-up update',
            message: entry.message || '',
            actor: entry.user || lead.creator || 'Team',
            dateKey: normalizeDateKey(entry.created_at || lead.updated_at),
            displayDate: entry.created_at || lead.updated_at,
          });
        });
      }

      if (lead.updated_at) {
        const hasHistorySameDay = (lead.history || []).some(
          item => normalizeDateKey(item.created_at) === normalizeDateKey(lead.updated_at)
        );
        if (!hasHistorySameDay) {
          rows.push({
            id: `u-${lead.id}`,
            leadId: lead.id,
            leadName: lead.name,
            company: lead.company || lead.email || 'Lead',
            color: lead.color || '#e9e5ff',
            status: lead.status,
            type: lead.updated_at === lead.created_at ? 'created' : 'update',
            channel: lead.source || 'Pipeline',
            summary: lead.updated_at === lead.created_at ? 'was added to the pipeline' : 'is currently in stage',
            message: lead.next ? `Next follow-up scheduled for ${formatShortDate(lead.next)}.` : '',
            actor: lead.creator || 'Team',
            dateKey: normalizeDateKey(lead.updated_at),
            displayDate: lead.updated_at,
          });
        }
      }
    });
    return rows;
  }, [leads]);

  const stats = useMemo(() => {
    const notesLogged = events.filter(item => item.type === 'note').length;
    const activeLeads = leads.filter(lead => !['Converted', 'Not Interested'].includes(lead.status)).length;
    const converted = leads.filter(lead => lead.status === 'Converted').length;
    return { totalEvents: events.length, activeLeads, notesLogged, converted };
  }, [events, leads]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = events.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (eventType !== 'all' && item.type !== eventType) return false;
      if (!needle) return true;
      return `${item.leadName} ${item.company} ${item.actor} ${item.status} ${item.channel} ${item.message}`
        .toLowerCase()
        .includes(needle);
    });
    return list.sort((a, b) => (
      sortOrder === 'newest'
        ? b.dateKey.localeCompare(a.dateKey)
        : a.dateKey.localeCompare(b.dateKey)
    ));
  }, [events, query, statusFilter, eventType, sortOrder]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach(item => {
      if (!map.has(item.dateKey)) map.set(item.dateKey, []);
      map.get(item.dateKey).push(item);
    });
    return [...map.entries()];
  }, [filtered]);

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setEventType('all');
    setSortOrder('newest');
  };

  return (
    <>
      <div className="ov-aurora" aria-hidden="true">
        <span className="ov-orb ov-orb-1" />
        <span className="ov-orb ov-orb-2" />
        <span className="ov-orb ov-orb-3" />
        <span className="ov-grid-mesh" />
      </div>

      <div className="pg-root">
        <section className="ov-hero ov-enter" style={{ '--d': '0ms' }}>
          <div>
            <div className="ov-eyebrow">
              <span className="ov-live-dot" />
              Pipeline Activity
            </div>
            <h1>
              Lead <span className="ov-hero-accent">Activity</span>
            </h1>
            <p>Searchable timeline of every lead update, status change, and follow-up note.</p>
          </div>
          <div className="ov-hero-actions">
            <button type="button" className="ov-btn-glass" onClick={() => navigate('/follow-ups')}>
              <CalendarClock size={16} />
              Take follow-up
            </button>
          </div>
        </section>

        <section className="pg-stats ov-enter" style={{ '--d': '60ms' }}>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-indigo"><Activity size={18} /></div>
            <div className="pg-stat-copy">
              <b>{stats.totalEvents}</b>
              <span>Total events</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-blue"><Users size={18} /></div>
            <div className="pg-stat-copy">
              <b>{stats.activeLeads}</b>
              <span>Active leads</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-amber"><MessageSquareText size={18} /></div>
            <div className="pg-stat-copy">
              <b>{stats.notesLogged}</b>
              <span>Follow-up notes</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-emerald"><Check size={18} /></div>
            <div className="pg-stat-copy">
              <b>{stats.converted}</b>
              <span>Converted</span>
            </div>
          </div>
        </section>

        <section className="ov-glass pg-toolbar ov-enter" style={{ '--d': '110ms' }}>
          <div className="pg-toolbar-row">
            <label className="pg-search">
              <Search size={16} />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search lead, company, note, or owner..."
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  style={{ border: 0, background: 'transparent', padding: 2, display: 'grid' }}
                >
                  <X size={15} />
                </button>
              )}
            </label>

            <select className="pg-select" value={eventType} onChange={event => setEventType(event.target.value)}>
              <option value="all">All activity</option>
              <option value="note">Follow-up notes</option>
              <option value="update">Stage updates</option>
              <option value="created">New leads</option>
            </select>

            <select className="pg-select" value={sortOrder} onChange={event => setSortOrder(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          <div className="pg-chips" role="group" aria-label="Filter by status">
            {['All', ...STATUSES].map(status => {
              const count = status === 'All'
                ? events.length
                : events.filter(item => item.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  className={`pg-chip ${statusFilter === status ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                  <em>{count}</em>
                </button>
              );
            })}
          </div>
        </section>

        <section className="ov-enter" style={{ '--d': '160ms' }}>
          {grouped.length ? (
            grouped.map(([dateKey, items]) => (
              <div className="act-group" key={dateKey}>
                <div className="act-date-head">
                  <Sparkles size={12} color="#6557e8" />
                  {formatGroupHeading(dateKey)} · {items.length}
                </div>
                <div className="act-list">
                  {items.map(item => (
                    <article className="ov-glass act-item" key={item.id}>
                      <div
                        className={`act-type-icon ${
                          item.type === 'note'
                            ? 'act-type-note'
                            : item.type === 'created'
                              ? 'act-type-created'
                              : 'act-type-update'
                        }`}
                      >
                        {item.type === 'note' ? (
                          <MessageSquareText size={16} />
                        ) : item.type === 'created' ? (
                          <UserPlus size={16} />
                        ) : (
                          <Activity size={16} />
                        )}
                      </div>

                      <div className="act-main">
                        <div className="act-top">
                          <button
                            type="button"
                            className="act-lead-btn"
                            onClick={() => navigate(`/leads/${item.leadId}`)}
                          >
                            <div className="avatar avatar-small" style={{ background: item.color }}>
                              {getInitials(item.leadName)}
                            </div>
                            <span>{item.leadName}</span>
                          </button>
                          <span className="act-meta-text">{item.summary} · {item.company}</span>
                          <span className={`status ${statusClass(item.status)}`}><i />{item.status}</span>
                          <span className="act-channel">{item.channel}</span>
                        </div>

                        {item.message && <p className="act-note">{item.message}</p>}

                        <div className="act-bottom">
                          <span className="act-author">
                            <div className="avatar avatar-small" style={{ background: '#f2f0ff' }}>
                              {getInitials(item.actor)}
                            </div>
                            {item.actor} · {formatShortDate(item.displayDate)}
                          </span>

                          <div className="act-actions">
                            <button
                              type="button"
                              className="pg-action-btn pg-action-primary"
                              onClick={() => navigate(`/follow-ups?lead=${item.leadId}`)}
                            >
                              <CalendarClock size={13} />
                              Follow-up
                            </button>
                            <button
                              type="button"
                              className="pg-action-btn"
                              onClick={() => navigate(`/leads/${item.leadId}`)}
                            >
                              Open <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="ov-glass pg-empty">
              <div className="empty-icon"><Search size={20} /></div>
              <b>No matching activity found</b>
              <span>Try adjusting your search query or status filter.</span>
              <button type="button" className="pg-action-btn pg-action-primary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}
        </section>

        <div className="ov-footer">
          <span><Command size={13} /> Built for thoughtful follow-up</span>
          <span>Showing {filtered.length} of {events.length} events <i className="footer-pulse" /></span>
        </div>
      </div>
    </>
  );
}
