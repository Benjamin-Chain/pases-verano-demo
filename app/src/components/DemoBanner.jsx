import { resetDemoData } from '../services/mockApi';
import { showConfirm } from '../utils/alerts';

export default function DemoBanner() {
  const reset = async () => {
    const ok = await showConfirm(
      '¿Restablecer los datos de ejemplo?',
      'Se borran los cambios que hiciste en esta demo y se vuelven a cargar los datos ficticios.',
      'Sí, restablecer',
      'danger'
    );
    if (!ok) return;
    resetDemoData();
    window.location.reload();
  };

  return (
    <div className="demo-banner" role="note">
      <i className="bi bi-info-circle" aria-hidden="true"></i>
      <span>
        Demo con datos ficticios. Los cambios se guardan solo en tu navegador.
      </span>
      <button type="button" onClick={reset}>
        Restablecer datos
      </button>
    </div>
  );
}
