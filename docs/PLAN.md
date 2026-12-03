> Plan de trabajo original, versionado junto al código. Lo uso como hoja de ruta compartida con un asistente de IA: tareas chicas, verificables y tachadas a medida que se completan. En esta versión pública se reemplazó el nombre del cliente.

# Plan: Aplicación de Registro de Pases de Verano y Remeras

## Descripción General

Aplicación web sencilla en React para registrar:

1. **Pases de verano** (número 1-550, nombre y apellido, clase)
2. **Remeras** (nombre y apellido, clase, talle, color)

Los datos se exportan a Excel como "base de datos".

## Paleta de Colores (basada en el logo del cliente)

- **Azul oscuro:** #1a3a5c (borde, textos importantes)
- **Azul celeste:** #5bb5e0 (fondos, acentos)
- **Amarillo/dorado:** #f5c542 (detalles, botones destacados)
- **Blanco:** #ffffff (fondos, textos claros)

## Requisitos Técnicos

- React (usando Vite para simplicidad)
- ExcelJS para exportar a Excel con estilos
- SweetAlert2 para confirmaciones y notificaciones
- Bootstrap Icons para iconografía
- Datos persistidos en localStorage
- Sin backend necesario

## Estructura del Proyecto

```
src/
├── App.jsx                    # Componente principal (~100 líneas)
├── App.css                    # Estilos globales
├── index.css                  # Variables CSS + Bootstrap Icons
├── main.jsx                   # Entry point
├── components/
│   ├── index.js               # Barrel export
│   ├── Header.jsx             # Encabezado
│   ├── NavTabs.jsx            # Navegación
│   ├── PaseForm.jsx           # Formulario de pases
│   ├── PaseTable.jsx          # Tabla de pases
│   ├── LostPassSection.jsx    # Pases extraviados
│   ├── RemeraForm.jsx         # Formulario de remeras
│   └── RemeraTable.jsx        # Tabla de remeras
└── utils/
    ├── constants.js           # Constantes
    ├── storage.js             # localStorage helpers
    ├── excelUtils.js          # Import/export Excel (ExcelJS)
    └── alerts.js              # SweetAlert2 helpers
```

## Plan Detallado

### 1. Configuración del proyecto

✅ 1.1 Crear proyecto React con Vite
✅ 1.2 Instalar dependencias (xlsx, exceljs, sweetalert2, bootstrap-icons)
✅ 1.3 Limpiar archivos innecesarios de Vite

### 2. Estructura de la aplicación

✅ 2.1 Crear componente de navegación (tabs)
✅ 2.2 Crear formulario de Pases de Verano
✅ 2.3 Crear formulario de Remeras
✅ 2.4 Crear tablas para mostrar registros

### 3. Funcionalidades

✅ 3.1 Validación de número de pase (1-550, único)
✅ 3.2 Select para tallas de remera europeas
✅ 3.3 Exportar datos a Excel (con estilos)
✅ 3.4 Almacenar datos en localStorage
✅ 3.5 Eliminar registros individuales

### 4. Estilos

✅ 4.1 CSS con colores del logo del cliente
✅ 4.2 Diseño responsive básico
✅ 4.3 Bootstrap Icons para iconografía

### 5. Funcionalidades v2

✅ 5.1 Importar registros desde archivo Excel
✅ 5.2 Marcar pases como extraviados
✅ 5.3 Exportar con filas rojas para pases extraviados (ExcelJS)

### 6. Modularización

✅ 6.1 Crear utils (constants, storage, excelUtils, alerts)
✅ 6.2 Crear componentes UI (Header, NavTabs)
✅ 6.3 Crear componentes Pases (Form, Table, LostSection)
✅ 6.4 Crear componentes Remeras (Form, Table)
✅ 6.5 Refactorizar App.jsx principal

### 7. UX Improvements

✅ 7.1 SweetAlert2 para confirmaciones y notificaciones
✅ 7.2 Bootstrap Icons en vez de emojis
✅ 7.3 ExcelJS para estilos en exportación

---

**Última actualización:** 15 de diciembre de 2025

---

## Roadmap v3 (Requested): Sidebar menu + Relational DB (DigitalOcean)

### 8. UI v3 - Sidebar Navigation (Inscripciones-style)

🔲 8.1 Add routing (`react-router-dom`) and switch from tabs to routes (`/pases`, `/remeras`)
🔲 8.2 Create layout `Sidebar + Content` (desktop fixed, mobile toggle) inspired by Inscripciones
🔲 8.3 Keep existing forms/tables and Excel import/export working (no functionality loss)
🔲 8.4 Align visual palette with Inscripciones while preserving the client colors (tokens in `index.css`)
🔲 8.5 Add "Export" / "Import" quick actions accessible from each section (Pases/Remeras)
🔲 8.6 Replace current tables with Inscripciones-style scalable list (search + responsive table container + pagination)

### 9. Persistence v3 - Replace localStorage with DigitalOcean Relational DB (PostgreSQL)

✅ 9.1 Confirm hosting model: DigitalOcean Managed PostgreSQL (SSL required)
🔲 9.1.1 Configure backend env vars (DO Postgres): `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGSSLMODE=require`
🔲 9.2 Define relational schema for `passes` and `tshirts` (constraints, unique indexes, timestamps)
🔲 9.3 Create backend API (Node + Express) with CRUD endpoints for Pases/Remeras
✅ 9.4 Authentication/authorization: NONE (no login; open app)
🔲 9.4.1 Add basic safety notes (outside code): DO firewall / private access / rotate creds
🔲 9.5 Frontend: replace `localStorage` reads/writes with API calls; keep Excel import/export (client-side parse + API upsert)
✅ 9.6 Data migration: start from scratch (no import from existing localStorage)
🔲 9.7 Deployment setup notes for DO (env vars, CORS, SPA routing, SSL requirements)

**Última actualización:** 20 de diciembre de 2025
