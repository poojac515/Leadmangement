import { useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Activity, CalendarDays, FileUp, LayoutDashboard, LogOut, ShieldCheck, Users, X } from 'lucide-react';

function getInitials(name) {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  return (parts.map(part => part[0]).join('').slice(0, 2) || 'U').toUpperCase();
}

function SidebarItem({ to, icon, children, badge, end = false, onNavigate, isActiveOverride }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) => `nav-link ${isActive || isActiveOverride ? 'active' : ''}`}
    >
      <span className="nav-icon" aria-hidden="true">{icon}</span>
      <span className="nav-text">{children}</span>
      {badge != null && <span className="nav-badge">{badge}</span>}
    </NavLink>
  );
}

export default function Sidebar({ user, open = false, onClose, onLogout, leadsCount }) {
  const navigate = useNavigate();
  const location = useLocation();

  const canManageUsers = user?.role === 'Admin' || user?.permissions?.includes('users_manage');
  const canManageRoles = user?.role === 'Admin' || user?.permissions?.includes('roles_manage');
  const hasManageLinks = Boolean(canManageUsers || canManageRoles);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose?.();
    };
    const handleResize = () => {
      if (window.innerWidth > 780) onClose?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [open, onClose]);

  const handleNavigate = () => {
    if (open) onClose?.();
  };

  const handleLogout = () => {
    localStorage.removeItem('leadflow_token');
    localStorage.removeItem('leadflow_user');
    onClose?.();
    if (onLogout) {
      onLogout();
    } else {
      navigate('/login');
    }
  };

  return (
    <>
      <button
        type="button"
        className={`admin-sidebar-scrim ${open ? 'scrim-open' : ''}`}
        aria-label="Close navigation"
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside className={`sidebar admin-sidebar ${open ? 'sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-header">
          <Link to="/" className="brand" onClick={handleNavigate} aria-label="Leadflow home">
            <span className="brand-mark" aria-hidden="true">
              <span />
            </span>
            <span className="brand-text">leadflow</span>
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-scroll">
          <div className="nav-label">WORKSPACE</div>
          <nav className="nav-main" aria-label="Workspace">
            <SidebarItem to="/" end icon={<LayoutDashboard size={18} />} onNavigate={handleNavigate}>
              Dashboard
            </SidebarItem>
            <SidebarItem
              to="/leads"
              icon={<Users size={18} />}
              badge={leadsCount}
              onNavigate={handleNavigate}
            >
              Leads
            </SidebarItem>
            <SidebarItem to="/activity" icon={<Activity size={18} />} onNavigate={handleNavigate}>
              Activity
            </SidebarItem>
            <SidebarItem to="/follow-ups" icon={<CalendarDays size={18} />} onNavigate={handleNavigate}>
              Follow-ups
            </SidebarItem>
          </nav>

          {hasManageLinks && (
            <>
              <div className="nav-label nav-label-second">MANAGE</div>
              <nav className="nav-main" aria-label="Management">
                {canManageUsers && (
                  <SidebarItem
                    to="/users"
                    icon={<Users size={18} />}
                    isActiveOverride={location.pathname === '/team'}
                    onNavigate={handleNavigate}
                  >
                    User management
                  </SidebarItem>
                )}
                {canManageRoles && (
                  <SidebarItem to="/roles" icon={<ShieldCheck size={18} />} onNavigate={handleNavigate}>
                    Role management
                  </SidebarItem>
                )}
                {(user?.role === 'Admin' || user?.permissions?.includes('leads_import')) && (
                  <SidebarItem to="/leads/import" icon={<FileUp size={18} />} onNavigate={handleNavigate}>
                    Import leads
                  </SidebarItem>
                )}
              </nav>
            </>
          )}
        </div>

        <div className="admin-sidebar-bottom">
          <div className="user-profile">
            <div className="avatar">{getInitials(user?.name)}</div>
            <div className="profile-text">
              <b>{user?.name || 'Workspace user'}</b>
              <small>{user?.email || user?.role || ''}</small>
            </div>
            <button
              type="button"
              className="sidebar-logout"
              title="Sign out"
              aria-label="Sign out"
              onClick={handleLogout}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
