import { useState } from 'react'
import { showAlert, showConfirm } from '../utils/alerts'

function LostPassSection({ pases, onMarkLost }) {
  const [searchTerm, setSearchTerm] = useState('')
  
  const lostCount = pases.filter(p => p.extraviado).length

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      showAlert('error', 'Ingresa un número o nombre para buscar')
      return
    }
    
    const term = searchTerm.trim().toLowerCase()
    const searchNum = parseInt(searchTerm)
    
    const matches = pases.filter(p => 
      p.numero === searchNum || 
      p.nombre.toLowerCase().includes(term)
    )
    
    if (matches.length === 0) {
      showAlert('error', 'No se encontró ningún pase con esos datos')
      return
    }
    
    if (matches.length > 1) {
      showAlert('error', `Se encontraron ${matches.length} coincidencias. Por favor, usa el número exacto del pase.`)
      return
    }
    
    const pase = matches[0]
    
    if (pase.extraviado) {
      showAlert('error', `El pase #${pase.numero} ya está marcado como extraviado`)
      return
    }
    
    const confirmed = await showConfirm(
      '¿Marcar como extraviado?',
      `El pase #${pase.numero} de ${pase.nombre} será marcado como EXTRAVIADO.`,
      'Sí, marcar',
      'warning'
    )
    
    if (confirmed) {
      onMarkLost(pase.id)
      setSearchTerm('')
      showAlert('success', `Pase #${pase.numero} marcado como extraviado`)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="form-card lost-section">
      <h2><i className="bi bi-exclamation-triangle"></i> Marcar Pase Extraviado</h2>
      <p className="section-description">
        Busca por número de pase o nombre para marcar una tarjeta como extraviada.
        {lostCount > 0 && (
          <span className="lost-count"> ({lostCount} extraviados)</span>
        )}
      </p>
      <div className="search-lost-group">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Número de pase o nombre..."
        />
        <button 
          type="button" 
          className="btn btn-warning"
          onClick={handleSearch}
        >
          <i className="bi bi-search"></i> Marcar Extraviado
        </button>
      </div>
    </div>
  )
}

export default LostPassSection
