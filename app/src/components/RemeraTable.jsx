import { showAlert, showConfirm } from '../utils/alerts'

function RemeraTable({ remeras, onDelete }) {
  const handleDelete = async (remera) => {
    const confirmed = await showConfirm(
      '¿Eliminar remera?',
      `Se eliminará la remera de ${remera.nombre}. Esta acción no se puede deshacer.`,
      'Sí, eliminar',
      'danger'
    )
    
    if (confirmed) {
      onDelete(remera.id)
      showAlert('success', 'Remera eliminada')
    }
  }

  return (
    <div className="table-card">
      <div className="table-header">
        <h2><i className="bi bi-list-ul"></i> Remeras Registradas</h2>
        <span className="record-count">{remeras.length} registros</span>
      </div>
      
      {remeras.length === 0 ? (
        <p className="empty-message">No hay remeras registradas aún</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nombre y Apellido</th>
                <th>Clase</th>
                <th>Talle</th>
                <th>Color</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {remeras.map(remera => (
                <tr key={remera.id}>
                  <td>{remera.nombre}</td>
                  <td>{remera.clase} {remera.grupo}</td>
                  <td><strong>{remera.talle}</strong></td>
                  <td>{remera.color}</td>
                  <td>
                    <button 
                      className="btn btn-danger btn-small"
                      onClick={() => handleDelete(remera)}
                      title="Eliminar"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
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

export default RemeraTable
