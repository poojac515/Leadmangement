import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function getInitials(name) {
  const parts = (name || 'Workspace').trim().split(/\s+/).filter(Boolean);
  return (parts.map(part => part[0]).join('').slice(0, 2) || 'W').toUpperCase();
}

export default function Header({ user, title, onMenu, onLogout }) {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const initials = getInitials(user?.name);

  useEffect(() => {
    if (!showMenu) return undefined;
    const handleClickOutside = event => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    const handleKeyDown = event => {
      if (event.key === 'Escape') setShowMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMenu]);

  const logout = () => {
    localStorage.removeItem('leadflow_token');
    localStorage.removeItem('leadflow_user');
    setShowMenu(false);
    if (onLogout) {
      onLogout();
    } else {
      navigate('/login');
    }
  };

  return (
    <header className="topbar admin-header theme-header">
      <button type="button" className="admin-mobile-toggle" aria-label="Open navigation" onClick={onMenu}>
        <Menu size={20} />
      </button>
      <button type="button" className="header-brand" onClick={() => navigate('/')} aria-label="Lead Management home">
        <b>Lead Management</b>
        <small>CRM WORKSPACE</small>
      </button>
      <span className="header-divider" aria-hidden="true" />
      <button type="button" className="theme-search" onClick={() => navigate('/leads')} aria-label="Search leads">
        <Search size={18} />
        <span>Search anything...</span>
        <kbd>⌘ K</kbd>
      </button>
      <span className="header-divider action-divider" aria-hidden="true" />
      <button type="button" className="header-notification" aria-label="Notifications" onClick={() => navigate('/activity')}>
        <Bell size={20} />
        <i />
      </button>
      <span className="header-divider profile-divider" aria-hidden="true" />
      <div className="header-profile-wrap" ref={menuRef}>
        <button
          type="button"
          className="header-profile"
          aria-expanded={showMenu}
          aria-haspopup="menu"
          onClick={() => setShowMenu(value => !value)}
        >
          <span className="header-avatar">{initials}</span>
          <span className="header-profile-name">{user?.name || title}</span>
          <ChevronDown size={16} />
        </button>
        {showMenu && (
          <div className="header-profile-menu" role="menu">
            <b>{user?.email || user?.name || 'Signed in'}</b>
            <button type="button" role="menuitem" onClick={logout}>Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}
