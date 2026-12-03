// Modo demo: se activa al compilar con VITE_DEMO_MODE=true (lo hace el workflow de GitHub Pages).
// En modo demo la app no necesita backend: usa una API simulada con datos ficticios.
export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';
