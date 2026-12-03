import Swal from 'sweetalert2'

// SweetAlert2 configuration with the app palette
const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer
    toast.onmouseleave = Swal.resumeTimer
  }
})

/**
 * Show success toast notification
 * @param {string} message - Success message
 */
export const showSuccess = (message) => {
  Toast.fire({
    icon: 'success',
    title: message,
    iconColor: '#27ae60'
  })
}

/**
 * Show error toast notification
 * @param {string} message - Error message
 */
export const showError = (message) => {
  Toast.fire({
    icon: 'error',
    title: message,
    iconColor: '#e74c3c'
  })
}

/**
 * Show confirmation dialog
 * @param {string} title - Dialog title
 * @param {string} text - Dialog text
 * @param {string} confirmText - Confirm button text
 * @param {string} type - 'warning' | 'danger' | 'question'
 * @returns {Promise<boolean>} - True if confirmed
 */
export const showConfirm = async (title, text, confirmText = 'Confirmar', type = 'warning') => {
  const colors = {
    warning: { confirm: '#e67e22', icon: 'warning' },
    danger: { confirm: '#e74c3c', icon: 'warning' },
    question: { confirm: '#5bb5e0', icon: 'question' }
  }
  
  const config = colors[type] || colors.warning
  
  const result = await Swal.fire({
    title,
    text,
    icon: config.icon,
    showCancelButton: true,
    confirmButtonColor: config.confirm,
    cancelButtonColor: '#6c757d',
    confirmButtonText: confirmText,
    cancelButtonText: 'Cancelar',
    reverseButtons: true
  })
  
  return result.isConfirmed
}

/**
 * Show alert based on type
 * @param {string} type - 'success' | 'error'
 * @param {string} message - Alert message
 */
export const showAlert = (type, message) => {
  if (type === 'success') {
    showSuccess(message)
  } else if (type === 'error') {
    showError(message)
  }
}

