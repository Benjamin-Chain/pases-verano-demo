import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './App.css';

import { Sidebar } from './components';
import DemoBanner from './components/DemoBanner';
import { IS_DEMO } from './config';

// GitHub Pages no reescribe rutas: en la demo se usa HashRouter.
const Router = IS_DEMO ? HashRouter : BrowserRouter;
import PasesPage from './pages/PasesPage';
import RemerasPage from './pages/RemerasPage';

function RedirectToPases() {
  const location = useLocation();
  return <Navigate to={{ pathname: '/pases', search: location.search }} replace />;
}

function App() {
  return (
    <Router>
      <div className="app-layout">
        <Sidebar />
        <div className="app-content">
          {IS_DEMO && <DemoBanner />}
          <Routes>
            <Route path="/" element={<RedirectToPases />} />
            <Route path="/pases" element={<PasesPage />} />
            <Route path="/remeras" element={<RemerasPage />} />
            <Route path="*" element={<RedirectToPases />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
