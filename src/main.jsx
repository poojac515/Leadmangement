import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import App from './App';
import AdminManagementLayout from './AdminManagementLayout';
import './styles.css';
import './typography.css';

function Root() {
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('leadflow_user') || 'null');
  const adminPage = ['/team', '/users', '/roles', '/leads', '/leads/import'].includes(location.pathname);

  if (adminPage && user) {
    return <AdminManagementLayout user={user} />;
  }

  return <App />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Root />
    </BrowserRouter>
  </React.StrictMode>
);
