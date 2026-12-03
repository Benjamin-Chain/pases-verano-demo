import { useState, useRef } from 'react'
import { CLASES, GRUPOS, TALLES, COLORES, DEFAULT_REMERA_FORM } from '../utils/constants'
import { importRemerasFromFile, exportRemerasToExcel } from '../utils/excelUtils'
import { showAlert, showConfirm } from '../utils/alerts'

function RemeraForm({ remeras, onAddRemera, onImportRemeras }) {
  const [form, setForm] = useState(DEFAULT_REMERA_FORM)
  const fileInputRef = useRef(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!form.nombre.trim()) {
      showAlert('error', 'El nombre es obligatorio')
      return
    }
    
    const newRemera = {
      id: Date.now(),
      nombre: form.nombre.trim(),
      clase: form.clase,
      grupo: form.grupo,
      talle: form.talle,
      color: form.color
    }
    
    onAddRemera(newRemera)
    setForm(DEFAULT_REMERA_FORM)
    showAlert('success', 'Remera registrada correctamente')
  }

  const handleImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    try {
      const importedRemeras = await importRemerasFromFile(file)
      
      if (importedRemeras.length === 0) {
        showAlert('error', 'No se encontraron registros válidos en el archivo')
        return
      }
      
      const confirmed = await showConfirm(
        '¿Importar remeras?',
        `Se importarán ${importedRemeras.length} remeras. Los datos actuales serán reemplazados.`,
        'Sí, importar',
        'question'
      )
      
      if (confirmed) {
        onImportRemeras(importedRemeras)
        showAlert('success', `${importedRemeras.length} remeras importadas correctamente`)
      }
    } catch (error) {
      showAlert('error', 'Error al leer el archivo Excel')
      console.error(error)
    }
    
    e.target.value = ''
  }

  const handleExport = async () => {
    if (remeras.length === 0) {
      showAlert('error', 'No hay datos para exportar')
      return
    }
    await exportRemerasToExcel(remeras)
    showAlert('success', 'Archivo remeras_verano.xlsx descargado')
  }

  return (
    <div className="form-card">
      <h2><i className="bi bi-plus-circle"></i> Registrar Remera</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Nombre y Apellido</label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm({...form, nombre: e.target.value})}
              placeholder="Ej: María García"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Clase</label>
            <div className="class-group">
              <select
                value={form.clase}
                onChange={(e) => setForm({...form, clase: e.target.value})}
              >
                {CLASES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={form.grupo}
                onChange={(e) => setForm({...form, grupo: e.target.value})}
              >
                {GRUPOS.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="form-group">
            <label>Talle</label>
            <select
              value={form.talle}
              onChange={(e) => setForm({...form, talle: e.target.value})}
            >
              {TALLES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label>Color</label>
            <select
              value={form.color}
              onChange={(e) => setForm({...form, color: e.target.value})}
            >
              {COLORES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="btn-group">
          <button type="submit" className="btn btn-primary">
            <i className="bi bi-plus-lg"></i> Registrar Remera
          </button>
          <button 
            type="button" 
            className="btn btn-success"
            onClick={handleExport}
          >
            <i className="bi bi-file-earmark-excel"></i> Exportar
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".xlsx,.xls"
            style={{ display: 'none' }}
          />
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => fileInputRef.current.click()}
          >
            <i className="bi bi-upload"></i> Importar
          </button>
        </div>
      </form>
    </div>
  )
}

export default RemeraForm
