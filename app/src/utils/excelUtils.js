import * as XLSX from 'xlsx'
import ExcelJS from 'exceljs'

/**
 * Get value from row trying multiple possible column names
 * @param {Object} row - Excel row object
 * @param {Array} possibleKeys - Array of possible column names
 * @param {*} defaultValue - Default value if not found
 */
const getRowValue = (row, possibleKeys, defaultValue = '') => {
  for (const key of possibleKeys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key]
    }
  }
  return defaultValue
}

/**
 * Import pases from Excel file
 * @param {File} file - Excel file
 * @returns {Promise<Array>} Parsed pases array
 */
export const importPasesFromFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        
        const importedPases = jsonData.map((row, index) => {
          // Try multiple possible column names for each field
          const numero = getRowValue(row, ['Número', 'numero', 'Numero', 'NUMERO', 'N°', 'Nro'], 0)
          const nombre = getRowValue(row, ['Nombre y Apellido', 'nombre', 'Nombre', 'NOMBRE', 'NombreApellido'], '')
          const clase = getRowValue(row, ['Clase', 'clase', 'CLASE'], '6to')
          const grupo = getRowValue(row, ['Grupo', 'grupo', 'GRUPO'], 'A')
          const estado = getRowValue(row, ['Estado', 'estado', 'ESTADO', 'extraviado', 'Extraviado', 'EXTRAVIADO'], 'OK')
          
          // Check if pass is marked as lost
          const isExtraviado = typeof estado === 'string' && 
            (estado.toLowerCase().includes('extraviado') || estado.toLowerCase() === 'sí' || estado.toLowerCase() === 'si')
          
          return {
            id: Date.now() + index,
            numero: parseInt(numero) || 0,
            nombre: String(nombre).trim(),
            clase: String(clase),
            grupo: String(grupo),
            extraviado: isExtraviado
          }
        }).filter(p => p.numero >= 1 && p.numero <= 550 && p.nombre !== '')
        
        resolve(importedPases)
      } catch (error) {
        reject(error)
      }
    }
    
    reader.onerror = () => reject(new Error('Error reading file'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Import remeras from Excel file
 * @param {File} file - Excel file
 * @returns {Promise<Array>} Parsed remeras array
 */
export const importRemerasFromFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        
        const normalizeTipo = (value) => {
          const v = String(value || '').trim().toLowerCase()
          if (v === 'voluntario') return 'voluntario'
          return 'alumno'
        }

        const normalizeColor = (value) => {
          const v = String(value || '').trim()
          if (v.toLowerCase() === 'amarillo') return 'Amarillo'
          if (v.toLowerCase() === 'celeste') return 'Celeste'
          return 'Celeste'
        }

        const importedRemeras = jsonData.map((row, index) => {
          const nombre = getRowValue(row, ['Nombre y Apellido', 'nombre', 'Nombre', 'NOMBRE', 'NombreApellido'], '')
          const tipoRaw = getRowValue(row, ['Tipo', 'tipo', 'TIPO', 'Persona', 'persona', 'PERSONA'], 'Alumno')
          const tipo = normalizeTipo(tipoRaw)
          const clase = getRowValue(row, ['Clase', 'clase', 'CLASE'], '6to')
          const grupo = getRowValue(row, ['Grupo', 'grupo', 'GRUPO'], 'A')
          const talle = getRowValue(row, ['Talle', 'talle', 'TALLE', 'Size'], 'M')
          const colorRaw = getRowValue(row, ['Color', 'color', 'COLOR'], 'Celeste')
          const color = normalizeColor(colorRaw)
          
          return {
            id: Date.now() + index,
            nombre: String(nombre).trim(),
            tipo,
            clase: tipo === 'voluntario' ? null : String(clase),
            grupo: tipo === 'voluntario' ? null : String(grupo),
            talle: String(talle),
            color
          }
        }).filter(r => r.nombre !== '')
        
        resolve(importedRemeras)
      } catch (error) {
        reject(error)
      }
    }
    
    reader.onerror = () => reject(new Error('Error reading file'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Export pases to Excel file with styled rows for lost passes
 * @param {Array} pases - Pases array
 * @param {string} filename - Output filename
 */
export const exportPasesToExcel = async (pases, filename = 'pases_verano.xlsx') => {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Club de Verano'
  workbook.created = new Date()
  
  const worksheet = workbook.addWorksheet('Pases', {
    properties: { tabColor: { argb: '1A3A5C' } }
  })
  
  // Define columns
  worksheet.columns = [
    { header: 'Número', key: 'numero', width: 12 },
    { header: 'Nombre y Apellido', key: 'nombre', width: 35 },
    { header: 'Clase', key: 'clase', width: 10 },
    { header: 'Grupo', key: 'grupo', width: 10 },
    { header: 'Estado', key: 'extraviado', width: 15 }
  ]
  
  // Style header row
  const headerRow = worksheet.getRow(1)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A3A5C' }
  }
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' }
  headerRow.height = 25
  
  // Add data rows
  pases.forEach((pase, index) => {
    const row = worksheet.addRow({
      numero: pase.numero,
      nombre: pase.nombre,
      clase: pase.clase,
      grupo: pase.grupo,
      extraviado: pase.extraviado ? 'EXTRAVIADO' : 'OK'
    })
    
    // Apply red style to lost passes
    if (pase.extraviado) {
      row.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFCE4E4' }
        }
        cell.font = { 
          color: { argb: 'FFC0392B' },
          bold: true
        }
      })
    }
    
    // Alternate row colors for non-lost passes
    if (!pase.extraviado && index % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF5F7FA' }
        }
      })
    }
    
    row.alignment = { vertical: 'middle' }
  })
  
  // Add borders to all cells
  worksheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        left: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        bottom: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        right: { style: 'thin', color: { argb: 'FFE0E4E8' } }
      }
    })
  })
  
  // Auto-filter
  worksheet.autoFilter = {
    from: 'A1',
    to: `E${pases.length + 1}`
  }
  
  // Generate and download file
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * Export remeras to Excel file
 * @param {Array} remeras - Remeras array
 * @param {string} filename - Output filename
 */
export const exportRemerasToExcel = async (remeras, filename = 'remeras_verano.xlsx') => {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Club de Verano'
  workbook.created = new Date()
  
  const worksheet = workbook.addWorksheet('Remeras', {
    properties: { tabColor: { argb: '5BB5E0' } }
  })
  
  // Define columns
  worksheet.columns = [
    { header: 'Nombre y Apellido', key: 'nombre', width: 35 },
    { header: 'Tipo', key: 'tipo', width: 14 },
    { header: 'Clase', key: 'clase', width: 10 },
    { header: 'Grupo', key: 'grupo', width: 10 },
    { header: 'Talle', key: 'talle', width: 10 },
    { header: 'Color', key: 'color', width: 15 }
  ]
  
  // Style header row
  const headerRow = worksheet.getRow(1)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A3A5C' }
  }
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' }
  headerRow.height = 25
  
  // Add data rows
  remeras.forEach((remera, index) => {
    const row = worksheet.addRow({
      nombre: remera.nombre,
      tipo: remera.tipo === 'voluntario' ? 'Voluntario' : 'Alumno',
      clase: remera.tipo === 'voluntario' ? '' : (remera.clase || ''),
      grupo: remera.tipo === 'voluntario' ? '' : (remera.grupo || ''),
      talle: remera.talle,
      color: remera.color
    })
    
    // Alternate row colors
    if (index % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF5F7FA' }
        }
      })
    }
    
    row.alignment = { vertical: 'middle' }
  })
  
  // Add borders to all cells
  worksheet.eachRow((row) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        left: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        bottom: { style: 'thin', color: { argb: 'FFE0E4E8' } },
        right: { style: 'thin', color: { argb: 'FFE0E4E8' } }
      }
    })
  })
  
  // Auto-filter
  worksheet.autoFilter = {
    from: 'A1',
    to: `F${remeras.length + 1}`
  }
  
  // Generate and download file
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
