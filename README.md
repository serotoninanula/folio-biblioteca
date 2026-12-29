# Folio · Biblioteca

Aplicación local para controlar el préstamo de ejemplares únicos. React consume una API REST de Express. SQLite conserva el catálogo, los lectores y el historial entre reinicios.

## Ejecución

Con Node 24 o superior y npm, desde la carpeta del proyecto

```sh
npm ci
npm start
```

Abrir http://127.0.0.1:3066. El primer arranque crea folio.sqlite con seis libros, dos lectores ficticios y una salida activa. Se puede cambiar el puerto mediante PORT. El servidor queda limitado al equipo local. Es una demostración sin autenticación. Usar exclusivamente datos ficticios.

## Pruebas

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Con Chromium ya instalado se puede omitir la instalación e indicar su ruta en CHROME. Las pruebas usan bases en memoria. El mensaje de tabla inexistente se induce en la última prueba para confirmar que el cliente recibe un 500 sin detalles internos. El recorrido crea un título, recarga, filtra ignorando acentos, presta, devuelve y registra evidencias en escritorio y móvil.

## Contrato REST

Cada recurso admite GET y POST en /api/recurso y GET, PUT y DELETE en /api/recurso/id. PUT sustituye todos los campos editables. El cuerpo es JSON.

| Recurso | Campos de escritura | Restricciones |
|---|---|---|
| libros | titulo, autor, tema | Combinación única de autor y título |
| usuarios | nombre, codigo | Código único normalizado a mayúsculas |
| prestamos | libro, usuario | Dos identificadores enteros positivos existentes. Solo un préstamo abierto por ejemplar |

PATCH /api/prestamos/id/devolver fija fin en UTC. Los textos admiten entre 1 y 100 caracteres. GET de colección entrega una lista. POST devuelve 201 y el recurso creado. GET individual y PUT devuelven 200 con el registro. DELETE devuelve 200 con eliminado=true. Una devolución correcta indica devuelto=true. Los errores traen un campo error.

| Estado | Ejemplo |
|---|---|
| 400 | Campo vacío o identificador mal formado |
| 404 | Registro ausente |
| 409 | Duplicado, clave foránea inválida, préstamo activo o devolución repetida |
| 413 | Cuerpo de más de 12 KB |
| 500 | Fallo interno |

```sh
curl -i http://127.0.0.1:3066/api/libros
curl -i -H 'Content-Type: application/json' -d '{"libro":2,"usuario":2}' http://127.0.0.1:3066/api/prestamos
```

Con la semilla original, el segundo ejemplo da 409. Las claves externas impiden borrar un lector o libro con movimientos. La baja física de préstamos se reserva para corrección de datos de prueba. Un despliegue real exigiría roles, registro de cambios, bajas lógicas, protección de datos y copias de seguridad.
