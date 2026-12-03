import { useState, useRef } from 'react'
import { CLASES, GRUPOS, DEFAULT_PASE_FORM, PASS_MIN, PASS_MAX } from '../utils/constants'
import { importPasesFromFile, exportPasesToExcel } from '../utils/excelUtils'
import { showAlert, showConfirm } from '../utils/alerts'

function PaseForm({ pases, onAddPase, onImportPases }) {
  const [form, setForm] = useState(DEFAULT_PASE_FORM)
  const fileInputRef = useRef(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    
    const numero = parseInt(form.numero)
    
    if (numero < PASS_MIN || numero > PASS_MAX) {
      showAlert('error', `El número debe estar entre ${PASS_MIN} y ${PASS_MAX}`)
      return
    }
    
    if (pases.some(p => p.numero === numero)) {
      showAlert('error', `El pase número ${numero} ya está registrado`)
      return
    }
    
    if (!form.nombre.trim()) {
      showAlert('error', 'El nombre es obligatorio')
      return
    }
    
    const newPase = {
      id: Date.now(),
      numero,
      nombre: form.nombre.trim(),
      clase: form.clase,
      grupo: form.grupo,
      extraviado: false
    }
    
    onAddPase(newPase)
    setForm(DEFAULT_PASE_FORM)
    showAlert('success', `Pase #${numero} registrado correctamente`)
  }

  const handleImport = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    try {
      const importedPases = await importPasesFromFile(file)
      
      if (importedPases.length === 0) {
        showAlert('error', 'No se encontraron registros válidos en el archivo')
        return
      }
      
      const confirmed = await showConfirm(
        '¿Importar pases?',
        `Se importarán ${importedPases.length} pases. Los datos actuales serán reemplazados.`,
        'Sí, importar',
        'question'
      )
      
      if (confirmed) {
        onImportPases(importedPases)
        showAlert('success', `${importedPases.length} pases importados correctamente`)
      }
    } catch (error) {
      showAlert('error', 'Error al leer el archivo Excel')
      console.error(error)
    }
    
    e.target.value = ''
  }

  const handleExport = async () => {
    if (pases.length === 0) {
      showAlert('error', 'No hay datos para exportar')
      return
    }
    await exportPasesToExcel(pases)
    showAlert('success', 'Archivo pases_verano.xlsx descargado')
  }

  return (
    <div className="form-card">
      <h2><i className="bi bi-plus-circle"></i> Registrar Pase</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Número de Pase ({PASS_MIN}-{PASS_MAX})</label>
            <input
              type="number"
              min={PASS_MIN}
              max={PASS_MAX}
              value={form.numero}
              onChange={(e) => setForm({...form, numero: e.target.value})}
              placeholder="Ej: 123"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Nombre y Apellido</label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm({...form, nombre: e.target.value})}
              placeholder="Ej: Juan Pérez"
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
        </div>
        
        <div className="btn-group">
          <button type="submit" className="btn btn-primary">
            <i className="bi bi-plus-lg"></i> Registrar Pase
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

export default PaseForm
