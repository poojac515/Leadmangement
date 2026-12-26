import { useEffect, useState } from 'react';
import { Check, Eye, Pencil, Plus, ShieldCheck, Trash2, UserRound, X } from 'lucide-react';
import api from './api';

const defaults = [
  { id: 'admin', name: 'Admin', description: 'Manage users, roles, and all workspace leads.', permissions: ['leads_view','leads_view_all','leads_create','leads_edit','leads_edit_all','leads_delete','leads_delete_all','leads_import','leads_export','users_manage','roles_manage'], is_system: 1, is_active: 1 },
  { id: 'user', name: 'User', description: 'Manage leads created by this account.', permissions: ['leads_view','leads_create','leads_edit','leads_delete'], is_system: 1, is_active: 1 },
];
const permissionGroups = [
  { title: 'Leads', items: [['leads_view','View leads'],['leads_view_all','View all leads'],['leads_create','Create leads'],['leads_edit','Edit own leads'],['leads_edit_all','Edit any lead'],['leads_delete','Delete own leads'],['leads_delete_all','Delete any lead']] },
  { title: 'Data transfer', items: [['leads_import','Import leads'],['leads_export','Export leads']] },
  { title: 'Workspace', items: [['users_manage','Manage users'],['roles_manage','Manage roles']] },
];

export default function RoleManagement({ user, live, notify }) {
  const [roles, setRoles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('leadflow_roles') || 'null');
      return Array.isArray(saved) && saved.length ? saved : defaults;
    } catch {
      return defaults;
    }
  });
  const [tab, setTab] = useState('list');
  const [form, setForm] = useState({ name: '', description: '', permissions: [] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [viewingRole, setViewingRole] = useState(null);
  const [editingRole, setEditingRole] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', permissions: [] });
  const [editError, setEditError] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  useEffect(() => {
    if (live) {
      api.get('/roles').then(({ data }) => setRoles(data.data || [])).catch(() => notify('Could not load workspace roles from the API.'));
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem('leadflow_roles') || 'null');
        if (Array.isArray(saved) && saved.length) setRoles(saved);
      } catch {
        setRoles(defaults);
      }
    }
  }, [live]);

  if (user?.role !== 'Admin' && !user?.permissions?.includes('roles_manage')) {
    return (
      <section className="panel access-denied">
        <ShieldCheck size={25} />
        <h2>Role management access required</h2>
        <p>Your role does not include permission to create roles.</p>
      </section>
    );
  }

  const persistDemo = next => {
    if (!live) {
      try {
        localStorage.setItem('leadflow_roles', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const submit = async event => {
    event.preventDefault();
    setError('');
    const name = form.name.trim();
    if (name.length < 2 || name.length > 50) {
      setError('Role name must be between 2 and 50 characters.');
      return;
    }
    if (roles.some(role => role.name.toLowerCase() === name.toLowerCase())) {
      setError('A role with this name already exists.');
      return;
    }
    setBusy(true);
    try {
      let created = {
        id: Date.now(),
        name,
        description: form.description.trim(),
        permissions: form.permissions,
        is_system: 0,
        is_active: 1,
      };
      if (live) {
        created = (await api.post('/roles', { name, description: form.description.trim(), permissions: form.permissions })).data.data;
      }
      setRoles(current => {
        const next = [...current, created];
        persistDemo(next);
        return next;
      });
      setForm({ name: '', description: '', permissions: [] });
      notify(`Role “${name}” created. It is now available when adding a user.`);
      setTab('list');
    } catch (e) {
      setError(e.response?.data?.errors?.name || e.response?.data?.message || 'Could not create this role.');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = role => {
    setEditError('');
    setEditingRole(role);
    setEditForm({
      name: role.name || '',
      description: role.description || '',
      permissions: Array.isArray(role.permissions) ? [...role.permissions] : [],
    });
  };

  const submitEdit = async event => {
    event.preventDefault();
    if (!editingRole) return;
    setEditError('');
    const name = editingRole.is_system ? editingRole.name : editForm.name.trim();
    if (name.length < 2 || name.length > 50) {
      setEditError('Role name must be between 2 and 50 characters.');
      return;
    }
    if (
      !editingRole.is_system &&
      roles.some(role => String(role.id) !== String(editingRole.id) && role.name.toLowerCase() === name.toLowerCase())
    ) {
      setEditError('A role with this name already exists.');
      return;
    }

    setEditBusy(true);
    try {
      let updated = {
        ...editingRole,
        name,
        description: editForm.description.trim(),
        permissions: editForm.permissions,
      };
      if (live) {
        updated = (await api.put(`/roles/${editingRole.id}`, {
          name,
          description: editForm.description.trim(),
          permissions: editForm.permissions,
        })).data.data;
      }
      setRoles(current => {
        const next = current.map(role => (String(role.id) === String(editingRole.id) ? updated : role));
        persistDemo(next);
        return next;
      });
      setEditingRole(null);
      notify(`Role “${name}” updated.`);
    } catch (e) {
      setEditError(e.response?.data?.errors?.name || e.response?.data?.message || 'Could not update this role.');
    } finally {
      setEditBusy(false);
    }
  };

  const deleteRole = async role => {
    if (Number(role.is_system)) {
      notify('Built-in roles cannot be deleted.');
      return;
    }
    try {
      if (live) await api.delete(`/roles/${role.id}`);
      setRoles(current => {
        const next = current.filter(item => String(item.id) !== String(role.id));
        persistDemo(next);
        return next;
      });
      if (viewingRole && String(viewingRole.id) === String(role.id)) setViewingRole(null);
      notify(`Role “${role.name}” deleted.`);
    } catch (e) {
      notify(e.response?.data?.message || 'Could not delete this role.');
    }
  };

  const toggleEditPermission = key => {
    setEditForm(current => ({
      ...current,
      permissions: current.permissions.includes(key)
        ? current.permissions.filter(item => item !== key)
        : [...current.permissions, key],
    }));
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>Role management</h1>
          <p className="heading-sub">Create workspace roles and assign them to users.</p>
        </div>
      </div>

      <div className="management-tabs">
        <button className={tab === 'list' ? 'active' : ''} onClick={() => setTab('list')}>
          List of roles <span>{roles.length}</span>
        </button>
        <button className={tab === 'add' ? 'active' : ''} onClick={() => { setError(''); setTab('add'); }}>
          <Plus size={15} /> Add a role
        </button>
      </div>

      {tab === 'list' && (
        <section className="role-overview">
          <div className="role-overview-heading">
            <div>
              <div className="eyebrow">CURRENT ROLES</div>
              <h2>Workspace access</h2>
              <p>Each role shows the permissions selected for its members.</p>
            </div>
          </div>
          <div className="role-cards">
            {roles.map(role => {
              const isSystem = Boolean(Number(role.is_system));
              return (
                <article className="role-card role-card-with-actions" key={role.id}>
                  <div className="role-card-top">
                    <div className={`role-card-icon ${role.name === 'Admin' ? 'role-admin-icon' : 'role-user-icon'}`}>
                      {role.name === 'Admin' ? <ShieldCheck size={18} /> : <UserRound size={18} />}
                    </div>
                    <div className="role-card-body">
                      <b>{role.name}</b>
                      <p>{role.description || 'Workspace role'}</p>
                      <small>{(role.permissions || []).length} permissions</small>
                    </div>
                    <span className="role-card-kind">{isSystem ? 'Built-in' : 'Custom role'}</span>
                  </div>
                  <div className="role-card-actions row-actions">
                    <button
                      type="button"
                      className="row-action-btn row-action-view"
                      title="View role"
                      aria-label={`View ${role.name}`}
                      onClick={() => setViewingRole(role)}
                    >
                      <Eye size={14} /><span>View</span>
                    </button>
                    <button
                      type="button"
                      className="row-action-btn row-action-edit"
                      title="Edit role"
                      aria-label={`Edit ${role.name}`}
                      onClick={() => openEdit(role)}
                    >
                      <Pencil size={14} /><span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="row-action-btn row-action-delete"
                      title={isSystem ? 'Built-in roles cannot be deleted' : 'Delete role'}
                      aria-label={`Delete ${role.name}`}
                      disabled={isSystem}
                      onClick={() => deleteRole(role)}
                    >
                      <Trash2 size={14} /><span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'add' && (
        <section className="panel role-form-panel">
          <div className="panel-heading">
            <div>
              <h2>Add a role</h2>
              <p>Choose exactly which actions members with this role can access.</p>
            </div>
          </div>
          <form className="role-create-form" onSubmit={submit}>
            {error && <div className="form-error role-form-error">{error}</div>}
            <label className="field">
              <span>Role name <i>*</i></span>
              <input
                value={form.name}
                onChange={event => setForm(current => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Sales Manager"
                maxLength={50}
              />
            </label>
            <label className="field">
              <span>Description</span>
              <input
                value={form.description}
                onChange={event => setForm(current => ({ ...current, description: event.target.value }))}
                placeholder="Describe this role for your team"
                maxLength={255}
              />
            </label>
            <div className="role-permission-grid">
              {permissionGroups.map(group => (
                <fieldset className="permission-group" key={group.title}>
                  <legend>{group.title}</legend>
                  {group.items.map(([key, label]) => (
                    <label className="permission-option" key={key}>
                      <input
                        type="checkbox"
                        checked={form.permissions.includes(key)}
                        onChange={event =>
                          setForm(current => ({
                            ...current,
                            permissions: event.target.checked
                              ? [...current.permissions, key]
                              : current.permissions.filter(item => item !== key),
                          }))
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <div className="role-permission-note">
              <ShieldCheck size={16} />
              <span>“View all”, “Edit any”, and “Delete any” are separate permissions. Without them, lead access stays limited to records the user created.</span>
            </div>
            <button className="btn-primary" disabled={busy}>
              <Plus size={16} />{busy ? 'Creating…' : 'Create role'}
            </button>
          </form>
        </section>
      )}

      {/* View Role Modal */}
      {viewingRole && (
        <div className="user-modal-backdrop" onClick={() => setViewingRole(null)}>
          <div className="user-modal role-modal-wide" onClick={event => event.stopPropagation()}>
            <div className="user-modal-heading">
              <div>
                <h2>{viewingRole.name}</h2>
                <p>{viewingRole.description || 'Workspace role permissions overview.'}</p>
              </div>
              <button type="button" className="user-modal-close" aria-label="Close" onClick={() => setViewingRole(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="role-permission-grid modal-perm-grid">
              {permissionGroups.map(group => (
                <fieldset className="permission-group" key={group.title}>
                  <legend>{group.title}</legend>
                  {group.items.map(([key, label]) => {
                    const enabled = (viewingRole.permissions || []).includes(key);
                    return (
                      <div className={`modal-perm-item ${enabled ? 'is-on' : ''}`} key={key}>
                        <span>{enabled ? '✓' : '—'}</span>
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </fieldset>
              ))}
            </div>
            <div className="user-modal-actions">
              <button type="button" className="btn-outline" onClick={() => setViewingRole(null)}>Close</button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  const target = viewingRole;
                  setViewingRole(null);
                  openEdit(target);
                }}
              >
                <Pencil size={14} /> Edit role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Role Modal */}
      {editingRole && (
        <div className="user-modal-backdrop" onClick={() => setEditingRole(null)}>
          <div className="user-modal role-modal-wide" onClick={event => event.stopPropagation()}>
            <div className="user-modal-heading">
              <div>
                <h2>Edit role</h2>
                <p>Update role details and assigned permissions.</p>
              </div>
              <button type="button" className="user-modal-close" aria-label="Close" onClick={() => setEditingRole(null)}>
                <X size={16} />
              </button>
            </div>
            {editError && <div className="form-error">{editError}</div>}
            <form onSubmit={submitEdit}>
              <div className="modal-two-col">
                <label className="field">
                  <span>Role name <i>*</i></span>
                  <input
                    value={editForm.name}
                    disabled={Boolean(Number(editingRole.is_system))}
                    onChange={event => setEditForm(current => ({ ...current, name: event.target.value }))}
                    maxLength={50}
                  />
                </label>
                <label className="field">
                  <span>Description</span>
                  <input
                    value={editForm.description}
                    onChange={event => setEditForm(current => ({ ...current, description: event.target.value }))}
                    maxLength={255}
                  />
                </label>
              </div>
              <div className="role-permission-grid modal-perm-grid">
                {permissionGroups.map(group => (
                  <fieldset className="permission-group" key={group.title}>
                    <legend>{group.title}</legend>
                    {group.items.map(([key, label]) => (
                      <label className="permission-option" key={key}>
                        <input
                          type="checkbox"
                          checked={editForm.permissions.includes(key)}
                          onChange={() => toggleEditPermission(key)}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
              <div className="user-modal-actions">
                <button type="button" className="btn-outline" onClick={() => setEditingRole(null)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={editBusy}>
                  {editBusy ? 'Saving…' : <><Check size={15} /> Save changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="page-footer">
        <span>Roles assigned to a user are available in User Management.</span>
        <span>{roles.length} roles</span>
      </div>
    </>
  );
}
