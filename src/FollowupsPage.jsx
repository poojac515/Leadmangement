import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Check,
  Command,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Send,
  Users,
  Video,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import './overview.css';
import './pages.css';

const STATUSES = ['New', 'Contacted', 'Interested', 'Follow-up', 'Converted', 'Not Interested'];

const CHANNELS = [
  { id: 'Call', label: 'Call', icon: Phone },
  { id: 'WhatsApp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'Email', label: 'Email', icon: Mail },
  { id: 'Meeting', label: 'Meeting', icon: Video },
];

const QUICK_NOTES = [
  'No answer, will try again',
  'Requested a callback',
  'Interested — demo discussed',
  'Sent pricing & proposal',
  'Needs a few days to confirm',
];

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

function addDaysIso(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function getUrgency(dateStr) {
  if (!dateStr) return 'none';
  const today = new Date().toISOString().slice(0, 10);
  if (dateStr < today) return 'overdue';
  if (dateStr === today) return 'today';
  return 'upcoming';
}

export default function FollowupsPage({ leads, user, onHistory, navigate }) {
  const location = useLocation();
  const formRef = useRef(null);
  const preselectedId = new URLSearchParams(location.search).get('lead');

  const [tab, setTab] = useState('scheduled');
  const [query, setQuery] = useState('');
  const [leadId, setLeadId] = useState(() => {
    if (preselectedId && leads.some(item => String(item.id) === String(preselectedId))) {
      return String(preselectedId);
    }
    const firstScheduled = leads.filter(item => item.next).sort((a, b) => a.next.localeCompare(b.next))[0];
    return String(firstScheduled?.id || leads[0]?.id || '');
  });
  const [channel, setChannel] = useState('Call');
  const [status, setStatus] = useState('Follow-up');
  const [message, setMessage] = useState('');
  const [nextDate, setNextDate] = useState(() => addDaysIso(1));
  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedLead = useMemo(
    () => leads.find(item => String(item.id) === String(leadId)) || null,
    [leads, leadId]
  );

  useEffect(() => {
    if (preselectedId && leads.some(item => String(item.id) === String(preselectedId))) {
      setLeadId(String(preselectedId));
    }
  }, [preselectedId, leads]);

  useEffect(() => {
    if (selectedLead) {
      setStatus(selectedLead.status || 'Follow-up');
    }
  }, [selectedLead?.id]);

  const counts = useMemo(() => {
    const scheduled = leads.filter(item => Boolean(item.next));
    const overdue = scheduled.filter(item => getUrgency(item.next) === 'overdue').length;
    const today = scheduled.filter(item => getUrgency(item.next) === 'today').length;
    const upcoming = scheduled.filter(item => getUrgency(item.next) === 'upcoming').length;
    const unscheduled = leads.filter(
      item => !item.next && !['Converted', 'Not Interested'].includes(item.status)
    ).length;
    const allOpen = leads.filter(item => !['Converted', 'Not Interested'].includes(item.status)).length;
    return {
      scheduled: scheduled.length,
      overdue,
      today,
      upcoming,
      unscheduled,
      allOpen,
    };
  }, [leads]);

  const queue = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = leads;
    if (tab === 'scheduled') {
      list = leads.filter(item => Boolean(item.next)).sort((a, b) => a.next.localeCompare(b.next));
    } else if (tab === 'unscheduled') {
      list = leads.filter(item => !item.next && !['Converted', 'Not Interested'].includes(item.status));
    } else {
      list = leads
        .filter(item => !['Converted', 'Not Interested'].includes(item.status))
        .sort((a, b) => (a.next || '9999-99-99').localeCompare(b.next || '9999-99-99'));
    }

    if (!needle) return list;
    return list.filter(item => (
      `${item.name} ${item.company || ''} ${item.phone || ''} ${item.email || ''} ${item.status}`
        .toLowerCase()
        .includes(needle)
    ));
  }, [leads, tab, query]);

  const pickLeadForFollowup = (item, scrollToForm = false) => {
    setLeadId(String(item.id));
    setStatus(item.status || 'Follow-up');
    setError('');
    setSavedBanner('');
    if (scrollToForm && window.innerWidth <= 1050 && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');
    setSavedBanner('');

    if (!selectedLead) {
      setError('Please select a lead to log a follow-up.');
      return;
    }
    if (!message.trim()) {
      setError('Please enter a short follow-up note about the conversation.');
      return;
    }

    setBusy(true);
    try {
      const formattedMessage = message.trim().startsWith(`[${channel}]`)
        ? message.trim()
        : `[${channel}] ${message.trim()}`;

      await onHistory(selectedLead.id, {
        status,
        channel,
        message: formattedMessage,
        next_interaction_date: nextDate || '',
        user: user?.name || 'Workspace user',
        created_at: new Date().toISOString().slice(0, 10),
      });

      setMessage('');
      setSavedBanner(`Follow-up saved for ${selectedLead.name}.`);
    } catch {
      setError('Could not save this follow-up. Please try again.');
    } finally {
      setBusy(false);
    }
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
              Follow-up Workspace
            </div>
            <h1>
              Take <span className="ov-hero-accent">Follow-ups</span>
            </h1>
            <p>Pick any lead from your queue and log calls, notes, status updates, and next follow-up dates right here.</p>
          </div>
          <div className="ov-hero-actions">
            <button type="button" className="ov-btn-glass" onClick={() => navigate('/activity')}>
              <CalendarDays size={16} />
              View activity
            </button>
          </div>
        </section>

        <section className="pg-stats ov-enter" style={{ '--d': '60ms' }}>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-indigo"><CalendarDays size={18} /></div>
            <div className="pg-stat-copy">
              <b>{counts.scheduled}</b>
              <span>Scheduled</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-amber"><AlertCircle size={18} /></div>
            <div className="pg-stat-copy">
              <b>{counts.overdue + counts.today}</b>
              <span>Overdue / Today</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-emerald"><CalendarClock size={18} /></div>
            <div className="pg-stat-copy">
              <b>{counts.upcoming}</b>
              <span>Upcoming</span>
            </div>
          </div>
          <div className="ov-glass pg-stat">
            <div className="pg-stat-icon ov-icon-blue"><Users size={18} /></div>
            <div className="pg-stat-copy">
              <b>{counts.unscheduled}</b>
              <span>Needs date</span>
            </div>
          </div>
        </section>

        <section className="fu-grid">
          {/* Queue */}
          <article className="ov-glass fu-queue-card ov-enter" style={{ '--d': '120ms' }}>
            <div className="fu-tabs" role="tablist" aria-label="Follow-up queue tabs">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'scheduled'}
                className={tab === 'scheduled' ? 'is-active' : ''}
                onClick={() => setTab('scheduled')}
              >
                Scheduled <span>{counts.scheduled}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'unscheduled'}
                className={tab === 'unscheduled' ? 'is-active' : ''}
                onClick={() => setTab('unscheduled')}
              >
                No date <span>{counts.unscheduled}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'open'}
                className={tab === 'open' ? 'is-active' : ''}
                onClick={() => setTab('open')}
              >
                All open <span>{counts.allOpen}</span>
              </button>
            </div>

            <label className="pg-search">
              <Search size={16} />
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search leads by name, phone, or company..."
              />
            </label>

            <div className="fu-list">
              {queue.length ? (
                queue.map(item => {
                  const urgency = getUrgency(item.next);
                  const dateObj = item.next ? new Date(`${item.next}T12:00:00`) : null;
                  const isSelected = String(item.id) === String(leadId);
                  return (
                    <div
                      key={item.id}
                      className={`fu-item ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => pickLeadForFollowup(item, false)}
                    >
                      <div className={`fu-date is-${urgency}`}>
                        {dateObj ? (
                          <>
                            <b>{dateObj.getDate()}</b>
                            <small>{dateObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</small>
                          </>
                        ) : (
                          <>
                            <b>—</b>
                            <small>NONE</small>
                          </>
                        )}
                      </div>

                      <div className="fu-copy">
                        <div className="fu-name-row">
                          <b>{item.name}</b>
                          <span className={`status ${statusClass(item.status)}`}><i />{item.status}</span>
                          {urgency !== 'none' && (
                            <span className={`fu-urgency fu-urgency-${urgency}`}>
                              {urgency === 'overdue' ? 'Overdue' : urgency === 'today' ? 'Today' : 'Upcoming'}
                            </span>
                          )}
                        </div>
                        <div className="fu-sub">
                          <span>{item.company || item.email || 'Lead'}</span>
                          {item.phone && (
                            <a
                              className="fu-phone"
                              href={`tel:${(item.code || '') + item.phone}`}
                              onClick={event => event.stopPropagation()}
                            >
                              <Phone size={11} />
                              {item.code} {item.phone}
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="fu-item-actions">
                        <button
                          type="button"
                          className="pg-action-btn pg-action-primary"
                          onClick={event => {
                            event.stopPropagation();
                            pickLeadForFollowup(item, true);
                          }}
                        >
                          Take follow-up
                        </button>
                        <button
                          type="button"
                          className="pg-action-btn"
                          aria-label={`Open ${item.name} profile`}
                          onClick={event => {
                            event.stopPropagation();
                            navigate(`/leads/${item.id}`);
                          }}
                        >
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="pg-empty">
                  <div className="empty-icon"><CalendarDays size={20} /></div>
                  <b>No leads in this view</b>
                  <span>Try another tab or select a lead directly in the follow-up form.</span>
                </div>
              )}
            </div>
          </article>

          {/* Follow-up Form */}
          <aside className="ov-glass fu-form-card ov-enter" style={{ '--d': '180ms' }} ref={formRef}>
            <div className="fu-form-head">
              <div className="fu-form-icon"><CalendarClock size={19} /></div>
              <div>
                <h2>Log a Follow-up</h2>
                <p>Record conversation outcome & schedule next step</p>
              </div>
            </div>

            {selectedLead && (
              <div className="fu-lead-preview">
                <div className="avatar" style={{ background: selectedLead.color || '#e9e5ff' }}>
                  {getInitials(selectedLead.name)}
                </div>
                <div className="fu-lead-preview-copy">
                  <b>{selectedLead.name}</b>
                  <small>{selectedLead.company || selectedLead.email || 'Lead'} · {selectedLead.code} {selectedLead.phone}</small>
                </div>
                {selectedLead.phone && (
                  <a
                    href={`tel:${(selectedLead.code || '') + selectedLead.phone}`}
                    className="pg-action-btn"
                    title="Call lead"
                    aria-label={`Call ${selectedLead.name}`}
                  >
                    <Phone size={14} />
                  </a>
                )}
              </div>
            )}

            <form className="fu-form" onSubmit={handleSubmit}>
              {error && <div className="form-error" style={{ marginBottom: 0 }}>{error}</div>}
              {savedBanner && (
                <div className="fu-success">
                  <Check size={15} />
                  {savedBanner}
                </div>
              )}

              <label className="field">
                <span>Select lead <i>*</i></span>
                <select value={leadId} onChange={event => setLeadId(event.target.value)}>
                  {leads.map(item => (
                    <option key={item.id} value={String(item.id)}>
                      {item.name} — {item.status}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field">
                <span>Follow-up channel</span>
                <div className="fu-channels" role="group" aria-label="Interaction channel">
                  {CHANNELS.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`fu-channel-btn ${channel === item.id ? 'is-active' : ''}`}
                        onClick={() => setChannel(item.id)}
                      >
                        <Icon size={13} />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="field">
                <span>Updated status <i>*</i></span>
                <select value={status} onChange={event => setStatus(event.target.value)}>
                  {STATUSES.map(item => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </label>

              <div className="field">
                <span>What happened? <i>*</i></span>
                <textarea
                  rows={4}
                  value={message}
                  onChange={event => setMessage(event.target.value)}
                  placeholder="Write a quick summary of your call, message, or client response..."
                />
                <div className="fu-quick-notes">
                  {QUICK_NOTES.map(note => (
                    <button key={note} type="button" onClick={() => setMessage(note)}>
                      + {note}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span>Next follow-up date <small>(optional)</small></span>
                <input
                  type="date"
                  value={nextDate}
                  onChange={event => setNextDate(event.target.value)}
                />
                <div className="fu-quick-dates">
                  <button type="button" onClick={() => setNextDate(addDaysIso(1))}>Tomorrow</button>
                  <button type="button" onClick={() => setNextDate(addDaysIso(3))}>+3 days</button>
                  <button type="button" onClick={() => setNextDate(addDaysIso(7))}>Next week</button>
                  <button type="button" onClick={() => setNextDate('')}>Clear</button>
                </div>
              </div>

              <button type="submit" className="ov-btn-primary fu-submit" disabled={busy}>
                <Send size={15} />
                {busy ? 'Saving follow-up…' : 'Save follow-up'}
              </button>
            </form>
          </aside>
        </section>

        <div className="ov-footer">
          <span><Command size={13} /> Built for thoughtful follow-up</span>
          <span>{counts.scheduled} follow-ups scheduled <i className="footer-pulse" /></span>
        </div>
      </div>
    </>
  );
}
