# OmniGestion Edge - Frontend

Aplicación web de gestión comercial para pequeños negocios: catálogo de productos y stock, punto de venta (POS), pedidos pendientes de entrega, gastos del negocio y administración de usuarios con permisos. Este repositorio contiene únicamente el cliente (frontend); consume una API REST externa que debe estar en ejecución.

Este proyecto fue generado con [Angular CLI](https://github.com/angular/angular-cli) versión 21.2.

## Tabla de contenidos

- [Stack tecnológico](#stack-tecnológico)
- [Requisitos previos](#requisitos-previos)
- [Instalación y scripts](#instalación-y-scripts)
- [Configuración del backend](#configuración-del-backend)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Rutas](#rutas)
- [Autenticación y permisos](#autenticación-y-permisos)
- [Pantallas](#pantallas)
- [Servicios del núcleo y endpoints](#servicios-del-núcleo-y-endpoints)
- [Servidor de desarrollo](#servidor-de-desarrollo)
- [Generación de código (scaffolding)](#generación-de-código-scaffolding)
- [Compilación](#compilación)
- [Pruebas unitarias](#pruebas-unitarias)
- [Pruebas end-to-end](#pruebas-end-to-end)
- [Recursos adicionales](#recursos-adicionales)

## Stack tecnológico

| Componente | Versión (según `package.json`) |
| --- | --- |
| Angular (common, core, forms, router, platform-browser, compiler) | ^21.2.0 |
| Angular CLI / `@angular/build` | ^21.2.24 |
| TypeScript | ~5.9.2 |
| RxJS | ~7.8.0 |
| Zone.js | ^0.16.3 |
| Vitest (pruebas unitarias) | ^4.0.8 |
| jsdom | ^28.0.0 |
| Prettier | ^3.8.1 |
| Gestor de paquetes | npm 10.9.0 |

Otras características técnicas:

- Componentes standalone (sin NgModules).
- Estilos en SCSS.
- Detección de cambios clásica con Zone.js: `main.ts` importa `zone.js` y `app.config.ts` registra `provideZoneChangeDetection({ eventCoalescing: true })`. Esto se habilitó para corregir un error de doble clic presente en toda la aplicación.
- Formularios con `FormsModule` (`ngModel`) y llamadas HTTP mediante `provideHttpClient(withInterceptors([authInterceptor]))`.
- Los componentes de pantalla usan `ChangeDetectorRef.detectChanges()` tras cargar datos.

## Requisitos previos

- Node.js compatible con Angular 21 y npm 10.9.0 (o superior).
- Backend de OmniGestion en ejecución en `http://localhost:8080` para el servidor de desarrollo (ver [Configuración del backend](#configuración-del-backend)).

## Instalación y scripts

```bash
npm install
```

Scripts definidos en `package.json`:

| Script | Comando | Descripción |
| --- | --- | --- |
| `npm start` | `ng serve` | Servidor de desarrollo (configuración `development` por defecto). |
| `npm run build` | `ng build` | Compilación de producción (configuración por defecto). |
| `npm run watch` | `ng build --watch --configuration development` | Compilación continua en modo desarrollo. |
| `npm test` | `ng test` | Pruebas unitarias con Vitest. |
| `npm run ng` | `ng` | Acceso directo a Angular CLI. |

## Configuración del backend

El frontend usa URLs relativas al origen desde el que se sirve; no hay ningún host del backend escrito en el código ni archivos `src/environments`:

- API REST: `/api/...` (constante `API_URL` en `src/app/core/api.ts`, usada por todos los servicios de `core`).
- Imágenes: `/uploads/products/<nombre-de-archivo>` y `/uploads/expenses/<nombre-de-archivo>` (el campo `image` del producto y `receiptImage` del gasto guardan el nombre del archivo).

Quién reenvía esas rutas al backend depende del entorno:

- **Docker (Nginx):** `nginx.conf` sirve la aplicación compilada y reenvía `/api/` y `/uploads/` a `http://backend:8080` (acepta archivos de hasta 12 MB). Como todo se sirve desde el mismo origen, la aplicación funciona también desde otros equipos de la red local (`http://<ip-del-servidor>:4200`).
- **Desarrollo (`ng serve`):** `angular.json` configura `proxyConfig: "proxy.conf.json"`, que reenvía `/api` y `/uploads` a `http://localhost:8080`.

Para apuntar a otro backend basta con cambiar el destino en `proxy.conf.json` (desarrollo) o en `nginx.conf` (Docker).

## Estructura del proyecto

```
src/
  main.ts                   Punto de entrada (importa zone.js y arranca App)
  index.html
  styles.scss               Estilos globales
  app/
    app.ts / app.html         Componente raíz: navbar, router-outlet y pie de página
    app.config.ts             Providers: Zone.js, router y HttpClient con interceptor
    app.routes.ts             Definición de rutas y guards
    core/                     Servicios y modelos de acceso a la API
      api.ts                    URL base relativa de la API (/api)
      auth.ts                   Login, sesión, token, rol y permisos
      auth.guard.ts             Guard: exige sesión iniciada
      owner.guard.ts            Guard: exige rol owner
      auth.interceptor.ts       Agrega el token y maneja las respuestas 401
      business-config.ts        Datos del negocio (para el ticket)
      user.ts                   CRUD de usuarios y permisos
      action.ts                 Catálogo de acciones (permisos)
      product.ts                Productos e imágenes
      stock.ts                  Stock y movimientos
      sale.ts                   Ventas y pedidos pendientes
      expense.ts                Gastos
    login/                    Pantalla de inicio de sesión
    navbar/                   Barra de navegación
    products/                 Productos y stock
    pos/                      Punto de venta
    pending-orders/           Pedidos pendientes
    expenses/                 Gastos
    users/                    Usuarios y permisos
    sales-history/            Historial de ventas
    ticket/                   Ticket de una venta
```

Cada carpeta de pantalla contiene el componente (`.ts`), su plantilla (`.html`), estilos (`.scss`) y su archivo de pruebas (`.spec.ts`).

## Rutas

Definidas en `src/app/app.routes.ts`:

| Ruta | Pantalla |
| --- | --- |
| `/` | Login |
| `/products` | Productos |
| `/pos` | Punto de venta |
| `/pending-orders` | Pedidos pendientes |
| `/expenses` | Gastos |
| `/users` | Usuarios |
| `/sales-history` | Historial de ventas |
| `/ticket/:id` | Ticket de una venta |

Todas las rutas se cargan de forma directa (no hay lazy loading). Todas, salvo el login, están protegidas por `authGuard`, que redirige a `/` si no hay sesión; `/expenses` y `/users` además exigen el rol `owner` mediante `ownerGuard`, que redirige a `/pos`. Cualquier otra ruta redirige a `/`.

## Autenticación y permisos

- **Login:** `Auth.login()` envía `POST /api/users/login` con `{ username, password }`. La respuesta (objeto `User` con `id`, `name`, `username`, `role`, `active`, `token` y `permissions`) se guarda en `Auth.currentUser` y en `localStorage` bajo la clave `currentUser`. Si falla, la pantalla muestra el mensaje devuelto por el backend.
- **Token:** `authInterceptor` agrega el encabezado `Authorization: Bearer <token>` a todas las solicitudes dirigidas a `/api/`. Si el backend responde 401 (token vencido o inválido) en cualquier solicitud que no sea el login, cierra la sesión y redirige a `/`.
- **Restauración de sesión:** el constructor de `App` llama a `Auth.loadUserFromStorage()`, que rehidrata `currentUser` desde `localStorage`.
- **Cierre de sesión:** `Auth.logout()` limpia `currentUser` y la clave de `localStorage`; la barra de navegación redirige a `/`.
- **Visibilidad de la interfaz:** `app.html` muestra la barra de navegación y el pie de página solo si hay un usuario autenticado. `Auth.isOwner()` devuelve `true` cuando `role === 'owner'`; solo en ese caso la barra muestra los enlaces a Gastos y Usuarios, y `ownerGuard` impide abrir esas rutas escribiendo la URL.
- **Permisos granulares:** el backend expone un catálogo de acciones (`Action`: `id`, `code`, `module`, `description`) y permite asignarlas a cada usuario desde la pantalla de Usuarios. `Auth.hasPermission()` usa la lista `permissions` del login para adaptar la interfaz (el owner tiene todos los permisos); la validación efectiva ocurre en el backend.
- **Encabezado `X-User-Id`:** `ExpenseService` todavía agrega este encabezado a las solicitudes de gastos, pero el backend ya no lo usa: identifica al usuario por el token.

## Pantallas

### Login (`/`)

Formulario de usuario y contraseña. Si la autenticación es correcta, redirige a `/products`; si falla, muestra el mensaje del backend o, si no lo hay, "Usuario o contraseña incorrectos".

### Barra de navegación

Muestra la marca "OmniGestion Edge", los enlaces a Productos, POS y Pedidos pendientes, y, solo para el rol `owner`, Gastos y Usuarios. Incluye el nombre del usuario actual y el botón "Salir".

### Productos (`/products`)

- Listado en tabla con imagen, nombre, código externo, precio de venta y stock actual. El stock se carga con `StockService.getAll()` y se muestra como insignia; se considera "bajo" cuando `currentQuantity <= minimumQuantity`.
- Alta de producto (nombre, código externo opcional, descripción, precio de venta, precio de costo e imagen). El producto se crea primero y, si se seleccionó un archivo, la imagen se sube después con una segunda solicitud.
- Edición de producto, con vista previa de la imagen actual y botón "Seleccionar imagen" para reemplazarla.
- Eliminación con motivo obligatorio en el formulario (se envía como parámetro `reason`).
- Ajuste manual de stock: tipo de movimiento (`in` ingreso / `out` egreso), cantidad y motivo.

### Punto de venta (`/pos`)

- Grilla de productos con imagen, precio y stock; el color de cada tarjeta refleja el estado de stock (`ok`, `low`, `unknown`). Buscador por nombre o código externo (filtrado en el cliente).
- Carrito ("Venta actual"): un clic en un producto lo agrega o incrementa su cantidad; permite quitar ítems y muestra el total (`salePrice * quantity`).
- Método de pago: efectivo (`cash`) o tarjeta (`card`).
- Al confirmar, si todos los ítems tienen stock suficiente se envía la venta completa. Si algún ítem excede el stock disponible, se abre el modal "Stock insuficiente" con tres opciones:
  - **Vender disponible + pedido (venta dividida):** se vende lo disponible y el resto queda como pedido pendiente (`splitSale: true`).
  - **Todo bajo pedido:** toda la cantidad queda como pedido pendiente (`splitSale: false`).
  - **Actualizar stock (ajuste rápido):** registra un ingreso de stock (`in`) con motivo seleccionable ("Stock no registrado", "Devolución de cliente" o "Corrección de conteo") y recarga los productos, para poder continuar la venta.
- Formulario "Venta bajo pedido": solicita nombre y apellido, teléfono y fecha estimada de entrega del cliente, y muestra la información de cantidades (unidades vendidas ahora y pendientes, o el pedido completo). La cantidad se muestra como información de solo lectura, no como campo editable. Tras crear el pedido, los ítems restantes del carrito, si los hay, se envían como una venta normal.
- El pie del carrito (total, método de pago y botón de confirmación) permanece fijo en la interfaz.

### Pedidos pendientes (`/pending-orders`)

Tabla con producto, cliente (nombre y teléfono), cantidad, fecha estimada (formateada `dd/mm/aaaa`) y estado. Los estados mostrados son: Entregado, Cancelado, Atrasado (pendiente con fecha estimada anterior a hoy) y En plazo. Los pedidos en estado `pending` tienen las acciones "Entregar" y "Cancelar".

### Gastos (`/expenses`)

Solo para el rol `owner` (enlace en la navegación y `ownerGuard`). Lista de gastos (categoría, monto, fecha), alta mediante formulario (monto, fecha, categoría) y eliminación con motivo. El servicio también implementa filtros por categoría y rango de fechas, un resumen por categoría (`/summary`), sugerencia de categorías y actualización, pero la pantalla actual usa únicamente listado, alta y baja. El servicio incluye además el campo `receiptImage` en el modelo.

### Usuarios (`/users`)

Solo para el rol `owner` (enlace en la navegación y `ownerGuard`). Tabla con nombre, rol y estado. Permite crear usuarios (nombre, usuario y contraseña), activar o desactivar, eliminar con motivo y gestionar permisos: un modal agrupa las acciones del catálogo por módulo con casillas de verificación y guarda la selección completa como lista de ids de acción.

## Servicios del núcleo y endpoints

Base: `/api` (relativa, ver [Configuración del backend](#configuración-del-backend)). Todos los servicios son `providedIn: 'root'`.

| Servicio | Método | Endpoint |
| --- | --- | --- |
| `Auth` | `login` | `POST /api/users/login` |
| `UserService` | `getAll` | `GET /api/users` |
| | `create` | `POST /api/users` |
| | `toggleActive` | `PUT /api/users/{id}/status?active={bool}` |
| | `delete` | `DELETE /api/users/{id}?reason=...` |
| | `getPermissions` | `GET /api/users/{id}/permissions` |
| | `setPermissions` | `PUT /api/users/{id}/permissions` (cuerpo: lista de ids) |
| `ActionService` | `getAll` | `GET /api/actions` |
| `ProductService` | `getAll` | `GET /api/products[?search=...]` |
| | `create` / `update` | `POST /api/products` / `PUT /api/products/{id}` |
| | `uploadImage` | `POST /api/products/{id}/image` (multipart, campo `file`) |
| | `delete` | `DELETE /api/products/{id}?reason=...` |
| `StockService` | `getAll` | `GET /api/stock` |
| | `adjustStock` | `POST /api/stock/{productId}/movements?type=&quantity=&reason=` |
| `SaleService` | `createSale` | `POST /api/sales` (cuerpo: `{ items, paymentMethod }`) |
| | `getAllSales` | `GET /api/sales` |
| | `getSaleById` | `GET /api/sales/{id}` |
| | `getPendingOrders` | `GET /api/sales/pending-orders` |
| | `markAsDelivered` | `POST /api/sales/pending-orders/{id}/deliver?paymentMethod=` |
| | `cancelPendingOrder` | `POST /api/sales/pending-orders/{id}/cancel` |
| `ExpenseService` | `getAll` | `GET /api/expenses?category=&fromDate=&toDate=` |
| | `create` / `update` | `POST /api/expenses` / `PUT /api/expenses/{id}` |
| | `delete` | `DELETE /api/expenses/{id}?reason=...` |
| | `getSummary` | `GET /api/expenses/summary` |
| | `suggestCategories` | `GET /api/expenses/categories/suggest?q=` |
| `BusinessConfigService` | `getConfig` / `updateConfig` | `GET /api/business-config` / `PUT /api/business-config` |

`authInterceptor` agrega el token a todas las solicitudes. Cada `SaleItem` puede incluir `customerName`, `customerPhone`, `estimatedArrivalDate` y `splitSale` para las ventas bajo pedido.

## Servidor de desarrollo

Para iniciar el servidor de desarrollo local, ejecute:

```bash
ng serve
```

Una vez que el servidor esté en ejecución, abra el navegador en `http://localhost:4200/`. La aplicación se recargará automáticamente al modificar los archivos fuente. Las solicitudes a `/api` y `/uploads` se reenvían al backend en `http://localhost:8080` mediante `proxy.conf.json`.

## Generación de código (scaffolding)

Angular CLI incluye herramientas de generación de código. Para generar un nuevo componente, ejecute:

```bash
ng generate component nombre-del-componente
```

Para ver la lista completa de esquemáticos disponibles (como `components`, `directives` o `pipes`), ejecute:

```bash
ng generate --help
```

El proyecto está configurado para generar componentes con estilos SCSS.

## Compilación

Para compilar el proyecto, ejecute:

```bash
ng build
```

Esto compila la aplicación y guarda los artefactos en el directorio `dist/`. Por defecto, la compilación de producción optimiza la aplicación para rendimiento y velocidad, con presupuestos de 500 kB (advertencia) y 1 MB (error) para el tamaño inicial, y 4 kB / 8 kB para los estilos de cada componente.

## Pruebas unitarias

Para ejecutar las pruebas unitarias con el ejecutor [Vitest](https://vitest.dev/), utilice:

```bash
ng test
```

El proyecto usa el builder `@angular/build:unit-test`, con `jsdom` como entorno de DOM. Existen archivos `.spec.ts` junto al componente raíz, cada pantalla, los servicios de `core` (salvo `business-config`), `authGuard` y `authInterceptor`, con 26 pruebas en total.

## Pruebas end-to-end

Para ejecutar pruebas end-to-end (e2e), utilice:

```bash
ng e2e
```

Angular CLI no incluye por defecto un framework de pruebas end-to-end; puede elegir el que mejor se adapte a sus necesidades. Actualmente este proyecto no tiene un target `e2e` configurado en `angular.json`.

## Recursos adicionales

Para más información sobre Angular CLI, incluida la referencia detallada de comandos, visite la página [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli).
