import { showAlert, showConfirm } from '../utils/alerts'

function PaseTable({ pases, onDelete, onRestore }) {
  const lostCount = pases.filter(p => p.extraviado).length

  const handleDelete = async (pase) => {
    const confirmed = await showConfirm(
      '¿Eliminar pase?',
      `Se eliminará el pase #${pase.numero} de ${pase.nombre}. Esta acción no se puede deshacer.`,
      'Sí, eliminar',
      'danger'
    )
    
    if (confirmed) {
      onDelete(pase.id)
      showAlert('success', 'Pase eliminado')
    }
  }

  const handleRestore = async (pase) => {
    const confirmed = await showConfirm(
      '¿Restaurar pase?',
      `Se quitará la marca de extraviado del pase #${pase.numero}.`,
      'Sí, restaurar',
      'question'
    )
    
    if (confirmed) {
      onRestore(pase.id)
    }
  }

  return (
    <div className="table-card">
      <div className="table-header">
        <h2><i className="bi bi-list-ul"></i> Pases Registrados</h2>
        <div className="header-badges">
          <span className="record-count">{pases.length} registros</span>
          {lostCount > 0 && (
            <span className="record-count lost">{lostCount} extraviados</span>
          )}
        </div>
      </div>
      
      {pases.length === 0 ? (
        <p className="empty-message">No hay pases registrados aún</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Número</th>
                <th>Nombre y Apellido</th>
                <th>Clase</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pases.map(pase => (
                <tr key={pase.id} className={pase.extraviado ? 'row-lost' : ''}>
                  <td><strong>#{pase.numero}</strong></td>
                  <td>{pase.nombre}</td>
                  <td>{pase.clase} {pase.grupo}</td>
                  <td>
                    {pase.extraviado ? (
                      <span className="badge badge-lost">
                        <i className="bi bi-exclamation-triangle-fill"></i> Extraviado
                      </span>
                    ) : (
                      <span className="badge badge-ok">
                        <i className="bi bi-check-circle-fill"></i> OK
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="action-buttons">
                      {pase.extraviado && (
                        <button 
                          className="btn btn-small btn-restore"
                          onClick={() => handleRestore(pase)}
                          title="Quitar marca de extraviado"
                        >
                          <i className="bi bi-arrow-counterclockwise"></i>
                        </button>
                      )}
                      <button 
                        className="btn btn-danger btn-small"
                        onClick={() => handleDelete(pase)}
                        title="Eliminar"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default PaseTable
