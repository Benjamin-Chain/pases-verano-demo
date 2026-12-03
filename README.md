# Club de Verano: pases y remeras

Aplicación web para registrar los pases de un programa de verano (numerados del 1 al 550) y los pedidos de remeras por talle y color, con importación y exportación a Excel.

**Demo en vivo:** https://benjamin-chain.github.io/pases-verano-demo/

> Versión pública de un sistema que desarrollé para un cliente real. El nombre, la marca y todos los datos de esta versión son ficticios.

## Qué hace

- Registro de pases con validación de número único dentro del rango 1–550.
- Búsqueda por número o nombre y paginación.
- Marcado de pases extraviados.
- Pedidos de remeras para alumnos (con clase y grupo) y voluntarios.
- Importación desde Excel y exportación con estilos: los pases extraviados salen en rojo.

## Stack

| Capa | Tecnologías |
|---|---|
| Frontend | React 19, Vite, React Router, ExcelJS, SheetJS, SweetAlert2, Bootstrap Icons |
| Backend | Node.js, Express 5 |
| Base de datos | PostgreSQL (esquema en `server/schema.sql`, se aplica al iniciar) |
| Infra | Docker Compose para correrlo en local, GitHub Actions + GitHub Pages para la demo |

## Dos formas de correrlo

### 1. Modo demo (sin backend)

La app trae una API simulada (`app/src/services/mockApi.js`) con la misma interfaz que el cliente HTTP. Guarda los datos en el navegador y arranca con datos de ejemplo.

```bash
cd app
npm install
VITE_DEMO_MODE=true npm run dev
```

### 2. Completo (frontend + API + PostgreSQL)

Con Docker:

```bash
docker compose up --build        # PostgreSQL en :5432 y la API en :3001
cd app && npm install && npm run dev   # http://localhost:5173 (el proxy de Vite apunta a la API)
```

Sin Docker, con un PostgreSQL propio:

```bash
cd server
cp .env.example .env   # completá los datos de conexión
npm install
npm start
```

## Estructura

```
app/
  src/
    services/api.js       # cliente HTTP; en modo demo exporta la API simulada
    services/mockApi.js   # API simulada con datos ficticios (localStorage)
    pages/                # Pases y Remeras
    components/           # formularios, tablas, sidebar, banner de demo
    utils/                # Excel, alertas, constantes
server/
  server.js               # Express: CORS, health check, rutas
  src/routes/             # /api/pases y /api/remeras (CRUD + importación masiva transaccional)
  schema.sql              # tablas, índices y restricciones
docs/PLAN.md              # plan de trabajo por versiones
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado de la API y la base |
| GET | `/api/pases?q=&page=&pageSize=&all=` | Lista con búsqueda y paginación |
| POST | `/api/pases` | Crea un pase (409 si el número ya existe) |
| PATCH | `/api/pases/:id` | Actualiza nombre, clase, grupo o extraviado |
| DELETE | `/api/pases/:id` | Elimina un pase |
| POST | `/api/pases/bulk/replace` | Reemplaza todo en una transacción (importación de Excel) |
| … | `/api/remeras/...` | Mismas operaciones para remeras |

## Cómo lo trabajé

El proyecto avanzó por versiones, con un plan versionado en `docs/PLAN.md`: primero lo mínimo útil con localStorage, después importación de Excel y pases extraviados, y por último la API con PostgreSQL. Usé un asistente de IA como pair programmer para cada etapa, con tareas chicas y verificables.

Autor: [Benjamín Chaín](https://benjamin-chain.github.io/)
