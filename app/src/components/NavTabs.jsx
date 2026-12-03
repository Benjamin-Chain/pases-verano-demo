function NavTabs({ activeTab, onTabChange }) {
  return (
    <nav className="nav-tabs">
      <button 
        className={`nav-tab ${activeTab === 'pases' ? 'active' : ''}`}
        onClick={() => onTabChange('pases')}
      >
        <i className="bi bi-ticket-perforated"></i> Pases de Verano
      </button>
      <button 
        className={`nav-tab ${activeTab === 'remeras' ? 'active' : ''}`}
        onClick={() => onTabChange('remeras')}
      >
        <i className="bi bi-tshirt"></i> Remeras
      </button>
    </nav>
  )
}

export default NavTabs
