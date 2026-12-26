import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './partials/Sidebar';
import Header from './partials/Header';
import UserManagement from './UserManagement';
import RoleManagement from './RoleManagement';
import ImportLeads from './ImportLeads';
import LeadListPage from './LeadListPage';

export default function AdminManagementLayout({ user }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isRoles = location.pathname === '/roles';
  const isImport = location.pathname === '/leads/import';
  const isLeads = location.pathname === '/leads';
  const live = Boolean(localStorage.getItem('leadflow_token'));
  const notify = message => window.alert(message);
  if (isImport) return <div className="app-shell"><Sidebar user={user} open={sidebarOpen} onClose={()=>setSidebarOpen(false)}/><main className="main-area"><Header user={user} title="Import leads" onMenu={()=>setSidebarOpen(true)}/><div className="page-wrap admin-management-content"><ImportLeads user={user}/></div></main></div>;
  if (isLeads) return <div className="app-shell"><Sidebar user={user} open={sidebarOpen} onClose={()=>setSidebarOpen(false)}/><main className="main-area"><Header user={user} title="Leads" onMenu={()=>setSidebarOpen(true)}/><div className="page-wrap admin-management-content"><LeadListPage user={user}/></div></main></div>;

  const handleLogout = () => {
    localStorage.removeItem('leadflow_token');
    localStorage.removeItem('leadflow_user');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />
      <main className="main-area">
        <Header
          user={user}
          title={isRoles ? 'Role management' : 'User management'}
          onMenu={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />
        <div className="page-wrap admin-management-content">
          {isRoles
            ? <RoleManagement user={user} live={live} notify={notify} />
            : <UserManagement user={user} live={live} notify={notify} />}
        </div>
      </main>
    </div>
  );
}
