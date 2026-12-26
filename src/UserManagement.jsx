import { useEffect, useState } from 'react';
import { Check, Eye, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import api from './api';

const starterUsers = [
  { id: 2, name: 'Olivia Rhye', email: 'olivia@acme.co', role: 'Admin', is_active: 1 },
  { id: 3, name: 'Phoenix Baker', email: 'phoenix@acme.co', role: 'User', is_active: 1 },
  { id: 4, name: 'Lana Steiner', email: 'lana@stack.co', role: 'User', is_active: 1 },
];
const builtInRoles = [
  { name: 'Admin', description: 'Manage the workspace.', is_system: 1, is_active: 1 },
  { name: 'User', description: 'Manage own leads.', is_system: 1, is_active: 1 },
];
const readSavedRoles = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('leadflow_roles') || 'null');
    return Array.isArray(saved) && saved.length ? saved : builtInRoles;
  } catch {
    return builtInRoles;
  }
};
const readSavedUsers = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('leadflow_users') || 'null');
    return Array.isArray(saved) ? saved : starterUsers;
  } catch {
    return starterUsers;
  }
};

function getInitials(name) {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function UserManagement({ user, live, notify }) {
  const [users, setUsers] = useState(() => (live ? starterUsers : readSavedUsers()));
  const [roles, setRoles] = useState(readSavedRoles);
  const [tab, setTab] = useState('list');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'User' });

  const [viewingUser, setViewingUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'User', is_active: 1, password: '' });
  const [editError, setEditError] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  useEffect(() => {
    if (live) {
      api.get('/users').then(({ data }) => setUsers(data.data || [])).catch(() => notify('Could not load users.'));
      api.get('/roles').then(({ data }) => setRoles((data.data || []).filter(role => Number(role.is_active)))).catch(() => notify('Could not load roles from the API.'));
    } else {
      setUsers(readSavedUsers());
      setRoles(readSavedRoles());
    }
  }, [live]);

  useEffect(() => {
    if (live) return;
    try {
      localStorage.setItem('leadflow_users', JSON.stringify(users));
    } catch {
      // ignore storage quota errors
    }
  }, [users, live]);

  if (user?.role !== 'Admin' && !user?.permissions?.includes('users_manage')) {
    return (
      <section className="panel access-denied">
        <ShieldCheck size={24} />
        <h2>User management access required</h2>
        <p>Your role does not include permission to manage users.</p>
      </section>
    );
  }

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const submit = async event => {
    event.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || form.password.length < 8 || !roles.some(role => role.name === form.role)) {
      setError('Enter a name, valid email, and password with at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      if (live) {
        const { data } = await api.post('/users', form);
        setUsers(current => [...current, data.data]);
      } else {
        setUsers(current => [
          ...current,
          { id: Date.now(), name: form.name.trim(), email: form.email.trim(), role: form.role, is_active: 1 },
        ]);
      }
      setForm({ name: '', email: '', password: '', role: 'User' });
      setTab('list');
      notify('User added to the workspace.');
    } catch (e) {
      setError(e.response?.data?.message || 'Could not add this user. Check the email and try again.');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = member => {
    setEditError('');
    setEditingUser(member);
    setEditForm({
      name: member.name || '',
      email: member.email || '',
      role: member.role || 'User',
      is_active: Number(member.is_active) ? 1 : 0,
      password: '',
    });
  };

  const submitEdit = async event => {
    event.preventDefault();
    if (!editingUser) return;
    setEditError('');
    if (!editForm.name.trim() || !editForm.email.trim()) {
      setEditError('Name and email address are required.');
      return;
    }
    if (editForm.password && editForm.password.length < 8) {
      setEditError('New password must have at least 8 characters.');
      return;
    }
    if (String(editingUser.id) === String(user.id) && !Number(editForm.is_active)) {
      setEditError('You cannot deactivate your own account.');
      return;
    }

    setEditBusy(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
        is_active: Number(editForm.is_active),
      };
      if (editForm.password) payload.password = editForm.password;
      if (live) {
        await api.put(`/users/${editingUser.id}`, payload);
      }
      setUsers(current =>
        current.map(item =>
          String(item.id) === String(editingUser.id)
            ? { ...item, name: payload.name, email: payload.email, role: payload.role, is_active: payload.is_active }
            : item
        )
      );
      setEditingUser(null);
      notify('User updated.');
    } catch (e) {
      setEditError(e.response?.data?.message || 'Could not update this user.');
    } finally {
      setEditBusy(false);
    }
  };

  const deleteUser = async member => {
    if (String(member.id) === String(user.id)) {
      notify('You cannot delete your own account.');
      return;
    }
    try {
      if (live) await api.delete(`/users/${member.id}`);
      setUsers(current => {
        const next = current.filter(item => String(item.id) !== String(member.id));
        if (!live) {
          try {
            localStorage.setItem('leadflow_users', JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
        }
        return next;
      });
      if (viewingUser && String(viewingUser.id) === String(member.id)) setViewingUser(null);
      notify('User deleted.');
    } catch (e) {
      notify(e.response?.data?.message || 'Could not delete this user.');
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>User management</h1>
          <p className="heading-sub">Add users and assign workspace roles.</p>
        </div>
      </div>

      <div className="management-tabs">
        <button className={tab === 'list' ? 'active' : ''} onClick={() => setTab('list')}>
          List of users <span>{users.length}</span>
        </button>
        <button className={tab === 'add' ? 'active' : ''} onClick={() => { setError(''); setTab('add'); }}>
          <Plus size={15} /> Add a user
        </button>
      </div>

      {tab === 'list' && (
        <section className="panel list-panel">
          <div className="panel-heading team-heading">
            <div>
              <h2>Users in your workspace</h2>
              <p>{users.length} accounts · {roles.length} available roles</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="leads-table team-table full-table">
              <thead>
                <tr>
                  <th>USER</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th className="actions-col">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {users.map((member, index) => {
                  const isSelf = String(member.id) === String(user.id);
                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="lead-cell">
                          <div
                            className="avatar"
                            style={{ background: ['#e9e5ff', '#d9f5e9', '#ffe8d6', '#dbeafe'][index % 4] }}
                          >
                            {getInitials(member.name)}
                          </div>
                          <div>
                            <b>{member.name}</b>
                            <small>{member.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`role-pill ${member.role === 'Admin' ? 'role-admin' : ''}`}>
                          {member.role === 'Admin' && <ShieldCheck size={13} />} {member.role}
                        </span>
                      </td>
                      <td>
                        <span className={Number(member.is_active) ? 'member-active' : 'member-inactive'}>
                          <i />{Number(member.is_active) ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="row-action-btn row-action-view"
                            title="View user"
                            aria-label={`View ${member.name}`}
                            onClick={() => setViewingUser(member)}
                          >
                            <Eye size={14} /><span>View</span>
                          </button>
                          <button
                            type="button"
                            className="row-action-btn row-action-edit"
                            title="Edit user"
                            aria-label={`Edit ${member.name}`}
                            onClick={() => openEdit(member)}
                          >
                            <Pencil size={14} /><span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="row-action-btn row-action-delete"
                            title={isSelf ? 'Cannot delete your own account' : 'Delete user'}
                            aria-label={`Delete ${member.name}`}
                            disabled={isSelf}
                            onClick={() => deleteUser(member)}
                          >
                            <Trash2 size={14} /><span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'add' && (
        <section className="panel add-user-panel">
          <div className="panel-heading">
            <div>
              <h2>Add a user</h2>
              <p>Enter account details and choose the permissions role.</p>
            </div>
          </div>
          {error && <div className="form-error add-user-error">{error}</div>}
          <form className="add-user-form" onSubmit={submit}>
            <label className="field">
              <span>Full name <i>*</i></span>
              <input autoFocus value={form.name} onChange={event => update('name', event.target.value)} placeholder="e.g. Jordan Lee" />
            </label>
            <label className="field">
              <span>Email address <i>*</i></span>
              <input type="email" value={form.email} onChange={event => update('email', event.target.value)} placeholder="jordan@company.com" />
            </label>
            <label className="field">
              <span>Temporary password <i>*</i></span>
              <input type="password" value={form.password} onChange={event => update('password', event.target.value)} placeholder="At least 8 characters" minLength={8} />
              <small>Share this securely and ask them to update it after signing in.</small>
            </label>
            <label className="field">
              <span>Workspace role <i>*</i></span>
              <select value={form.role} onChange={event => update('role', event.target.value)}>
                {roles.map(role => (
                  <option key={role.name} value={role.name}>
                    {role.name}{role.description ? ` — ${role.description}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <div className="add-user-actions">
              <button className="btn-primary" disabled={busy}>
                {busy ? 'Adding…' : <><Check size={16} /> Add a user</>}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* View User Modal */}
      {viewingUser && (
        <div className="user-modal-backdrop" onClick={() => setViewingUser(null)}>
          <div className="user-modal" onClick={event => event.stopPropagation()}>
            <div className="user-modal-heading">
              <div>
                <h2>User details</h2>
                <p>Account profile and workspace access.</p>
              </div>
              <button type="button" className="user-modal-close" aria-label="Close" onClick={() => setViewingUser(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-profile-card">
              <div className="avatar" style={{ background: '#e9e5ff', width: 44, height: 44, fontSize: 14 }}>
                {getInitials(viewingUser.name)}
              </div>
              <div>
                <b>{viewingUser.name}</b>
                <small>{viewingUser.email}</small>
              </div>
            </div>
            <div className="modal-detail-grid">
              <div>
                <span>ROLE</span>
                <b>{viewingUser.role}</b>
              </div>
              <div>
                <span>STATUS</span>
                <b className={Number(viewingUser.is_active) ? 'member-active' : 'member-inactive'}>
                  <i />{Number(viewingUser.is_active) ? 'Active' : 'Inactive'}
                </b>
              </div>
            </div>
            <div className="user-modal-actions">
              <button type="button" className="btn-outline" onClick={() => setViewingUser(null)}>Close</button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const target = viewingUser;
                  setViewingUser(null);
                  openEdit(target);
                }}
              >
                <Pencil size={14} /> Edit user
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="user-modal-backdrop" onClick={() => setEditingUser(null)}>
          <div className="user-modal" onClick={event => event.stopPropagation()}>
            <div className="user-modal-heading">
              <div>
                <h2>Edit user</h2>
                <p>Update account details, role, or status.</p>
              </div>
              <button type="button" className="user-modal-close" aria-label="Close" onClick={() => setEditingUser(null)}>
                <X size={16} />
              </button>
            </div>
            {editError && <div className="form-error">{editError}</div>}
            <form onSubmit={submitEdit}>
              <label className="field">
                <span>Full name <i>*</i></span>
                <input
                  value={editForm.name}
                  onChange={event => setEditForm(current => ({ ...current, name: event.target.value }))}
                  placeholder="Full name"
                />
              </label>
              <label className="field">
                <span>Email address <i>*</i></span>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={event => setEditForm(current => ({ ...current, email: event.target.value }))}
                  placeholder="email@company.com"
                />
              </label>
              <label className="field">
                <span>Workspace role <i>*</i></span>
                <select
                  value={editForm.role}
                  onChange={event => setEditForm(current => ({ ...current, role: event.target.value }))}
                >
                  {roles.map(role => (
                    <option key={role.name} value={role.name}>{role.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Status</span>
                <select
                  value={String(editForm.is_active)}
                  disabled={String(editingUser.id) === String(user.id)}
                  onChange={event => setEditForm(current => ({ ...current, is_active: Number(event.target.value) }))}
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </label>
              <label className="field">
                <span>New password <small>(leave blank to keep current)</small></span>
                <input
                  type="password"
                  value={editForm.password}
                  onChange={event => setEditForm(current => ({ ...current, password: event.target.value }))}
                  placeholder="At least 8 characters"
                  minLength={8}
                />
              </label>
              <div className="user-modal-actions">
                <button type="button" className="btn-outline" onClick={() => setEditingUser(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={editBusy}>
                  {editBusy ? 'Saving…' : <><Check size={15} /> Save changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="page-footer">
        <span>Role permissions are enforced by the API.</span>
        <span>{users.length} workspace members</span>
      </div>
    </>
  );
}
