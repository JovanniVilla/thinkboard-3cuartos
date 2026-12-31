<h1 align="center">🚀 MERN Thinkboard — Advanced Collaborative Kanban & Task Manager ✨</h1>

<p align="center">
  Una plataforma de gestión de proyectos y tareas moderna, colaborativa y visualmente impactante inspirada en la agilidad y ergonomía de herramientas como Trello y Linear.
</p>

![Demo App](/frontend/public/screenshot-for-readme.png)

---

## 🌟 Características y Funcionalidades Principales

- 🧱 **Stack MERN Moderno:** Construido desde cero con **MongoDB**, **Express**, **React 19 (Vite)** y **Node.js (ES Modules)**.
- 📋 **Vistas Flexibles (Kanban y Lista):** Organiza tus tarjetas en tableros Kanban interactivos o listas detalladas, con filtrado avanzado por estado, prioridad y usuarios asignados.
- 📝 **Gestión de Tareas Detallada (`NoteDetailPage`):**
  - **Prioridades, Estados y Valor Dinámicos:** Modifica el estado (*Pendiente*, *En Progreso*, *Terminado*, etc.), el nivel de prioridad y la métrica de **Valor** aportado al proyecto (*Muy Alto*, *Alto*, *Medio*, *Bajo*) directamente en línea con selectores desplegables configurables.
  - **Gestor del Tablero Personalizable:** Configuración centralizada de estados, prioridades, valores de proyecto, etiquetas, tipos y tamaños de tarea con arrastre y soltado (*drag-and-drop*).
  - **Checklists Interactivas y Editables:** Crea listas de subtareas con barras de progreso en tiempo real. Edita el texto de los ítems directamente en línea y navega cómodamente por listas grandes gracias a un contenedor compacto con scroll automático y botón de expansión ("Ver todas / Contraer").
  - **Descripciones en Markdown:** Editor e intérprete Markdown enriquecido (`MarkdownEditor` / `MarkdownRenderer`) para notas técnicas, especificaciones y documentación de tareas.
  - **Etiquetado Compacto (Labels):** Gestión de etiquetas personalizadas de colores dispuestas en una elegante fila horizontal para maximizar el espacio visual.
  - **Asignación de Miembros:** Asocia colaboradores con iniciales y colores de identificador distintivos.
- 💬 **Comentarios e Hilos de Conversación:**
  - Sistema de debate en cada tarjeta con soporte para comentarios principales y respuestas en hilos (1 nivel de profundidad).
  - Visualización inteligente que muestra inicialmente los 3 comentarios más recientes con botón de expansión para mantener la interfaz limpia y rápida.
- ⚡ **Optimización y Seguridad con Redis:** Limitación de tasa (*Rate Limiting*) y caché manejados e implementados con **Upstash Redis** e **ioredis**.
- 🎨 **Sistema de Diseño *ThinkBoard Cobalt & Violet*:** Construido con **Tailwind CSS**, **daisyUI** e íconos de **Lucide React**, con modo claro de alto contraste (canvas alabastro `#FAF8FF`, superficies blancas `#FFFFFF`, acentos **Cobalt Blue** `#0037B0`, **Electric Violet** `#712AE2` y **Emerald Teal** `#006855`) y modo oscuro profundo (`#11131B`), además de píldoras semánticas de alta legibilidad.
- 🐳 **Despliegue y Contenedores:** Listo para ser paquetizado en Docker y fácilmente desplegable a través de paneles como **EasyPanel** o infraestructura en la nube.

---

## 🧪 Configuración de Variables de Entorno (`.env`)

Crea un archivo `.env` dentro del directorio `/backend`:

```ini
MONGO_URI=<tu_cadena_de_conexion_de_mongodb>

UPSTASH_REDIS_REST_URL=<tu_redis_rest_url>
UPSTASH_REDIS_REST_TOKEN=<tu_redis_rest_token>

NODE_ENV=development
PORT=5000
```

---

## 🔧 Ejecución Local en Desarrollo

### 1. Servidor Backend (`/backend`)
El servidor de backend expone la API REST en Express y conecta a la base de datos y la caché de Redis.

```bash
cd backend
npm install
npm run dev
```

### 2. Cliente Frontend (`/frontend`)
La aplicación en React 19 y Vite se compila de forma instantánea.

```bash
cd frontend
npm install
npm run dev
```

---

## 📐 Estética y Sistema de Diseño (*ThinkBoard Cobalt & Violet*)
- **Paleta de Alto Contraste:** Canvas alabastro frío (`#FAF8FF`) y superficies de datos blancas (`#FFFFFF`) en modo claro (y `#11131B` / `#1A1B23` en modo oscuro), combinadas con **Cobalt Blue** (`#0037B0`) para acciones primarias, **Electric Violet** (`#712AE2`) para filtros personales y contadores, y **Emerald Teal** (`#006855`) para estados completados.
- **Tipografía Especializada:** **Afacad Flux** en títulos y encabezados de sección, **Instrument Sans** para la interfaz y filas de datos, y **Spline Sans Mono** (`tabular-nums`) para cronómetros, conteos de checklists, tallas e identificadores.
- **Ergonomía y Densidad de Escaneo:** Tablas con densidad optimizada (`py-2.5`), divisores sutiles (`#D5D6E6`), bordes de precisión (`6px` en controles y `9999px` tipo píldora en metadatos) y transiciones táctiles rápidas (`120ms ease-out`).
