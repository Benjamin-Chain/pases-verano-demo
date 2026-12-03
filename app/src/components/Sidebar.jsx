import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import './Sidebar.css';
import { IS_DEMO } from '../config';

const Sidebar = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) setIsMobileMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      <button
        className="mobile-menu-toggle"
        onClick={() => setIsMobileMenuOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        <i className={`bi ${isMobileMenuOpen ? 'bi-x' : 'bi-list'}`}></i>
      </button>

      {isMobileMenuOpen && (
        <div className="sidebar-overlay" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      <div className={`sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <i className="bi bi-sun" aria-hidden="true"></i>
            <span>Club de Verano</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to={{ pathname: '/pases', search: location.search }}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <i className="bi bi-person-vcard" aria-label="Pases"></i> Pases
          </NavLink>
          <NavLink
            to={{ pathname: '/remeras', search: location.search }}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <i className="bi bi-people" aria-label="Remeras"></i> Remeras
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="footer-note">
            <i className={`bi ${IS_DEMO ? 'bi-browser-chrome' : 'bi-database'}`}></i>
            <span>{IS_DEMO ? 'Datos en tu navegador' : 'PostgreSQL'}</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;


