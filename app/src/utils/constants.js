// Class and group options
export const CLASES = ['6to', '7mo', '8vo', '9no']
export const GRUPOS = ['A', 'B', 'C', 'D']

// T-shirt sizes (European)
export const TALLES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

// T-shirt colors
export const COLORES = ['Amarillo', 'Celeste']

// Remera owner types
export const REMERA_TIPOS = [
  { value: 'alumno', label: 'Alumno' },
  { value: 'voluntario', label: 'Voluntario' }
]

// Pass number range
export const PASS_MIN = 1
export const PASS_MAX = 550

// LocalStorage keys
export const STORAGE_KEYS = {
  PASES: 'club_verano_pases',
  REMERAS: 'club_verano_remeras'
}

// Default form values
export const DEFAULT_PASE_FORM = {
  numero: '',
  nombre: '',
  clase: '6to',
  grupo: 'A'
}

export const DEFAULT_REMERA_FORM = {
  nombre: '',
  tipo: 'alumno',
  clase: '6to',
  grupo: 'A',
  talle: 'M',
  color: 'Celeste'
}

