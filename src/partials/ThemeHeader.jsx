import { useState } from 'react';
import { Bell, ChevronDown, Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ThemeHeader({ user, title, onMenu }) {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const initials = (user?.name || 'Workspace').split(' ').map(part => part[0]).join('').slice(0, 2);
  const logout = () => { localStorage.removeItem('leadflow_token'); localStorage.removeItem('leadflow_user'); navigate('/login'); };
  return <header className="topbar admin-header theme-header">
    <button className="admin-mobile-toggle" aria-label="Open navigation" onClick={onMenu}><Menu size={20}/></button>
    <button className="header-brand" onClick={()=>navigate('/')} aria-label="Leadflow home"><span className="brand-mark"><span/></span><b>leadflow</b></button>
    <span className="header-divider"/>
    <button className="theme-search" onClick={()=>navigate('/leads')}><Search size={19}/><span>Search anything...</span><kbd>⌘ K</kbd></button>
    <span className="header-divider action-divider"/>
    <button className="header-notification" aria-label="Notifications"><Bell size={21}/><i/></button>
    <span className="header-divider profile-divider"/>
    <div className="header-profile-wrap"><button className="header-profile" onClick={()=>setShowMenu(value=>!value)}><span className="header-avatar">{initials}</span><span className="header-profile-name">{user?.name||title}</span><ChevronDown size={16}/></button>{showMenu&&<div className="header-profile-menu"><b>{user?.email}</b><button onClick={logout}>Sign out</button></div>}</div>
  </header>;
}
