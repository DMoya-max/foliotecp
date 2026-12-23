# FolioTec — Informes Contractuales SENA (GCCON-F-087 V3)

[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3-149ECA?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-Offline--First-39A900)](./public/manifest.json)
[![Ley 1581 de 2012](https://img.shields.io/badge/Privacidad-Ley_1581_de_2012-1F6E00)](#privacidad-local-ley-1581-de-2012)

**FolioTec** es una **Progressive Web App (PWA) offline-first** de uso personal diseñada para contratistas del **SENA**, que desacopla la captura mensual de actividades y evidencias de la maquetación manual en Word/PDF del formato oficial **GCCON-F-087 V3** (*Informe Mensual de Ejecución Contractual*).

---

## Privacidad Local (Ley 1581 de 2012)

- **Sin base de datos centralizada:** FolioTec no almacena cédulas, firmas, contratos ni capturas en servidores propios.
- **Persistencia 100 % en el navegador:** Todo el perfil, historial mensual, borradores, firma digital e imágenes se guardan exclusivamente en **IndexedDB** (vía **Dexie.js**) dentro del dispositivo del contratista.
- **Difuminado local de datos sensibles:** El editor integrado permite censurar rostros, cédulas, teléfonos o correos con desenfoque gaussiano (`12 px`) directamente en `<canvas>` HTML5 antes de incrustar cada evidencia en el documento final.

---

## Características Principales

### 1. Flujo Guiado en 4 Estaciones (*Spatial Studio*)
- **Estación 01 — Perfil y Firma (`/app/paso-1`):** Datos contractuales (contratista, cédula, contrato SECOP, supervisor, centro de formación, objeto, plazo y forma de pago), lienzo de firma digital en vivo con recorte automático de márgenes vacíos y carga de firma en PNG.
- **Estación 02 — Periodo Mensual (`/app/paso-2`):** Selección del mes/año, fechas de inicio y fin, planilla de seguridad social (PILA / Pago Simple), valor mensual y registro opcional de desplazamientos/comisiones.
- **Estación 03 — Tarjetas y Evidencias (`/app/paso-3`):** Navegación rápida por **Órbita (`01..N`)**, edición controlada de obligaciones (con candado de cláusula literal), redacción de acciones realizadas con recuperación del mes anterior, **Live Peek** en tiempo real y estudio visual de anexos (`Anexo N` / `Anexo N.M`).
- **Estación 04 — Vista Previa SENA (`/app/paso-4`):** Hoja oficial **GCCON-F-087 V3** en vivo con selector de **Clasificación de la Información** (*Pública*, *Pública Clasificada*, *Pública Reservada*), control de tipografía (`Calibri`, `Arial`, `Times New Roman`, `Carlito` de `9 pt` a `14 pt`, predeterminado `Calibri 11 pt`), auditoría estructural/semántica y exportación oficial.

### 2. Importación Unificada (Word, PDF y Excel)
- **Informes anteriores o contratos (`.docx`, `.pdf`, `.txt`, `.md`):** Extracción híbrida (parser determinístico + apoyo opcional de Gemini) de datos del contratista, cláusulas literales, acciones del mes anterior, clasificación de la información y firma digital incrustada en `word/media/`.
- **Carga masiva desde Excel/CSV (`.xlsx`, `.xls`, `.csv`):** Importación directa de obligaciones y acciones mediante **SheetJS (`xlsx`)**, incluyendo descarga de plantilla oficial en Excel lista para diligenciar.

### 3. Estudio Visual de Evidencias y Firma Digital
- **Recorte interactivo (`Crop`)** con proporciones `Libre`, `4:3` y `16:9` sobre `react-image-crop` y renderizado a resolución nativa en `<canvas>`.
- **Difuminado de privacidad (`Blur 12 px`)** con pincel local en `<canvas>` (Ley 1581).
- **Numeración cruzada automática:** Sincroniza las referencias `Anexo N.M` entre la tabla de 4 columnas y la sección secuencial de **ANEXOS**.
- **Firma digital vectorial/PNG:** Trazado con `react-signature-canvas`, recorte automático de bordes transparentes e inyección directa en el bloque oficial de firma.

### 4. Exportación Oficial `.docx` y `.pdf`
- Generación de archivo Word (`.docx`) con la estructura exacta del formato **GCCON-F-087 V3** (encabezado institucional SENA, tabla de clasificación marcada con `x`, oficio de remisión, tabla de 4 columnas, tabla de desplazamientos, firma del contratista y sección de anexos con pies de foto).
- Respaldo automático offline-first en cliente (`docx`) y soporte de exportación `.pdf` respetando tipografía y clasificación seleccionada.

### 5. Integración Opcional con IA (Gemini BYOK)
- Arquitectura **BYOK (*Bring Your Own Key*)**: el usuario puede conectar gratuitamente su propia API Key de **Google AI Studio** (guardada solo en su IndexedDB local) o trabajar 100 % manual/offline sin llave.
- **Redacción y complemento de acciones:** Mejora o redacta en pasado impersonal institucional (*"Se desarrolló..."*) conservando siempre las ideas del contratista y con botón *Revertir a mi texto*.
- **Análisis visual de evidencias:** Genera etiqueta corta para tabla y pie de foto técnico a partir de cada captura.
- **Auditoría previa a exportación:** Revisa coherencia entre obligaciones, acciones, anexos y cumplimiento Ley 1581.

### 6. PWA Instalable y Diseño Responsivo
- **Manifiesto UTF-8** (`/manifest.json`), íconos `192x192`, `512x512` y `maskable`, y **Service Worker (`foliotec-pwa-v2`)** con caché de App Shell para trabajo sin conexión.
- **Botón físico de instalación PWA** (`InstallPwaButton`) cuando el navegador soporta `beforeinstallprompt`.
- **Diseño adaptable:** Dock inferior compacto con indicadores numéricos (`01–04`) en móvil, y cápsulas flotantes completas con paneles divididos en tablet, portátil y escritorio.

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Framework & UI** | Next.js `16.5` (App Router), React `19.3`, TypeScript `5`, Tailwind CSS `4`, Radix UI, Lucide React |
| **Almacenamiento Local** | IndexedDB con `dexie` (`4.4`) y `dexie-react-hooks` |
| **PWA & Offline** | `@ducanh2912/next-pwa`, Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.json`) |
| **Documentos & Hojas de Cálculo** | `docx`, `docxtemplater`, `pizzip`, `fast-xml-parser`, `unpdf`, `xlsx` (SheetJS), `sharp` |
| **Firma & Edición Visual** | `react-signature-canvas`, `react-image-crop`, HTML5 Canvas API |
| **Validación & Formularios** | `zod`, `react-hook-form`, `@hookform/resolvers` |
| **IA Opcional (BYOK)** | `@google/genai` (Google AI Studio / Gemini) |

---

## Estructura del Proyecto

```text
foliotec/
├── public/
│   ├── icons/                  # Íconos PWA (192x192, 512x512, maskable)
│   ├── templates/              # Plantilla maestra GCCON-F-087 V3 (.docx)
│   ├── manifest.json           # Manifiesto PWA UTF-8
│   ├── sw.js                   # Service Worker (caché foliotec-pwa-v2)
│   ├── logo-foliotec.png       # Logotipo principal de FolioTec
│   └── sena-logo.png           # Escudo institucional SENA para encabezados
└── src/
    ├── app/
    │   ├── page.tsx            # Pantalla de inicio (Landing)
    │   ├── historial/          # Historial local de informes en IndexedDB
    │   ├── api/                # Endpoints: /api/ai, /api/parse-docx, /api/parser, /api/generar-informe
    │   └── app/                # Wizard guiado (Estaciones 01 a 04)
    │       ├── layout.tsx      # App Shell (cápsulas flotantes + dock inferior)
    │       ├── paso-1/         # Estación 01: Perfil, importador y firma en vivo
    │       ├── paso-2/         # Estación 02: Periodo, PILA y desplazamientos
    │       ├── paso-3/         # Estación 03: Órbita, obligaciones y evidencias
    │       └── paso-4/         # Estación 04: Vista previa oficial y exportación
    ├── components/             # Arquitectura Atomic Design
    │   ├── atoms/              # Badges, GlassCard, StationEyebrow, botones base
    │   ├── molecules/          # FormField, OrbitStepButton, EvidenceToolbar, ControlledStableTextarea
    │   ├── organisms/          # Cápsulas de cabecera, Dock inferior, ImportReportCard, OfficialDocxSheet, ImageEditor
    │   ├── templates/          # SpatialAppTemplate y plantillas de layout
    │   ├── modals/             # ApiKeyModal (configuración BYOK)
    │   ├── pwa/                # Registro SW, banner offline y botón InstallPwaButton
    │   └── ui/                 # Primitivos Radix / Tailwind
    ├── features/               # Lógica de dominio desacoplada de la UI
    │   ├── evidence/           # Normalización, recorte y difuminado de capturas
    │   ├── report/             # Generador .docx, numeración de anexos e importador Excel
    │   └── signature/          # Recorte automático y procesamiento de firma
    ├── hooks/                  # useWizard, useOffline, useBlobUrl
    ├── lib/                    # db.ts (Dexie), gemini.ts, parsers .docx/.pdf y validadores Zod
    └── types/                  # Modelos TypeScript (UserProfile, MonthlyReport, Obligation, Evidence)
```

---

## Instalación Local y Scripts

### Requisitos Previos
- **Node.js** `>= 20`
- **npm** `>= 10`

### Pasos de Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/DMoya-max/foliotecp.git
cd foliotecp

# 2. Instalar dependencias
npm install

# 3. Ejecutar en modo desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

### Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo de Next.js con Turbopack. |
| `npm run build` | Compila la aplicación optimizada para producción y valida tipos TypeScript. |
| `npm run start` | Ejecuta el servidor de producción sobre el build generado. |
| `npm run lint` | Ejecuta ESLint (`eslint-config-next` + React 19 Compiler rules). |

### Configuración de IA (Opcional — BYOK)
No se requieren variables de entorno obligatorias para ejecutar FolioTec. Si deseas habilitar la redacción asistida, análisis visual de capturas y auditoría con Gemini:
1. Genera una llave gratuita en [Google AI Studio](https://aistudio.google.com/apikey).
2. En la aplicación, abre el modal **"Configurar IA gratis"** y pega tu API Key (se valida y guarda únicamente en tu navegador).

---

## Uso como PWA y Despliegue en Vercel

### Instalación como Aplicación (PWA)
1. Abre FolioTec desplegado sobre **HTTPS** (o `localhost`) en Chrome, Edge o navegador móvil compatible.
2. Haz clic en el botón **Instalar App** del encabezado (o en el ícono de instalación de la barra de direcciones).
3. Una vez instalada, el Service Worker (`foliotec-pwa-v2`) mantiene disponibles las 4 estaciones y el historial local incluso sin conexión a internet.

### Despliegue en Vercel
1. Conecta el repositorio [`DMoya-max/foliotecp`](https://github.com/DMoya-max/foliotecp) en [Vercel](https://vercel.com/).
2. Selecciona **Framework Preset: Next.js** (comando de build `npm run build`, salida `.next`).
3. Despliega sin necesidad de configurar bases de datos externas ni variables secretas obligatorias.

---

## Flujo de Trabajo en Git y Créditos

- **Repositorio principal de despliegue:** [`DMoya-max/foliotecp`](https://github.com/DMoya-max/foliotecp) (rama activa `dmoya`).
- **Convención de commits:** Conventional Commits (`feat(...)`, `fix(...)`, `refactor(...)`, `docs(...)`).
- **Verificación antes de cada push:**
  ```bash
  npm run lint && npm run build
  ```

Desarrollado y mantenido por **DMoya-max** para facilitar la gestión mensual contractual de contratistas del **SENA** bajo principios de privacidad local y autonomía offline.
