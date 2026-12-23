---
name: "2026_12_21-content-management"
description: "Administrar el catálogo oficial de BAEMONFLIX con Astro Content Collections y archivos locales, conservando la portada actual."
created_at: "2026-12-22T00:53:33Z"
created_by:
  tool: "Codex"
  model:
    name: "OpenAI GPT"
    version: "unknown"
    reasoning_effort: "unknown"
implemented_by:
  tool: "Codex"
  model:
    name: "OpenAI GPT"
    version: "6"
    reasoning_effort: "unknown"

last_implementation_at: "2026-12-23T00:54:39Z"
has_completed_all_phases: "true"
---

# Gestión de contenido de BAEMONFLIX

## Objetivo

Permitir que una persona publique contenido oficial editando archivos YAML y Markdown sin modificar componentes ni mantener un servidor. Generar el catálogo durante la compilación, conservar la portada y los favoritos actuales, y detectar errores editoriales antes de publicar.

## Contexto

- [AGENTS.md](../../../AGENTS.md): código, comentarios, recursos y documentación de implementación en inglés. Conservar los patrones de Astro, TypeScript y Tailwind CSS y ejecutar `pnpm build` tras cambios de código o recursos. Este plan de trabajo sigue el formato en español solicitado.
- [README.md](../../../README.md): los datos de ejemplo no acreditan procedencia ni duración real. El arte de [public/demo/](../../../public/demo/) es provisional. No publicarlo como material oficial.
- [package.json](../../../package.json), [astro.config.mjs](../../../astro.config.mjs) y [tsconfig.json](../../../tsconfig.json): Astro 5.16.9, generación estática y Tailwind. Hay scripts de desarrollo, compilación y previsualización, pero no comandos propios de typechecking, linting ni tests.
- [src/lib/demo.ts](../../../src/lib/demo.ts): `Video` se infiere del array de ejemplo; `id` coincide con el identificador de YouTube. `featured` depende de la posición y `watch(video)` solo genera enlaces de YouTube.
- [src/pages/index.astro](../../../src/pages/index.astro): el carrusel y las filas dependen de cortes del array. La primera diapositiva utiliza arte específico de SHEESH. El diálogo contiene todas las tarjetas; no añadir otra copia del catálogo al JavaScript del cliente.
- [Card.astro](../../../src/components/Card.astro), [Save.astro](../../../src/components/Save.astro) y [Still.astro](../../../src/components/Still.astro): consumen el tipo de demostración. Las imágenes dependen de `tile` y de una lámina de miniaturas, no de una referencia editorial independiente.
- [src/lib/landing.ts](../../../src/lib/landing.ts): conservar `data-browse`, `data-id`, `data-save`, la búsqueda sin distinción de mayúsculas ni tildes y el array de IDs en `localStorage["baemonflix:saved"]`.
- [src/i18n/en.ts](../../../src/i18n/en.ts) y [src/i18n/index.ts](../../../src/i18n/index.ts): mantener aquí textos de interfaz y accesibilidad. Conservar las claves `musicVideo`, `performance`, `live` y `behindTheScenes`; no usar traducciones como identificadores.

### Alcance y reglas comunes

- Administrar manualmente las colecciones de `src/content/` desde Git. Definir sus esquemas en `src/content.config.ts` y consultar el catálogo desde `src/lib/catalog/` durante el build. No exponer rutas HTTP ni cargar el catálogo desde servicios externos en cada visita.
- Cada entrada tendrá un identificador estable independiente del título, el año, la carpeta y el orden de lectura. Las relaciones usarán IDs, no copias de otras fichas. El esquema validará la estructura y la comprobación conjunta verificará las relaciones que abarcan varias entradas.
- Separar datos editoriales y etiquetas de interfaz. Una categoría nueva requiere su clave y su traducción en inglés. No deducir el carácter oficial de una publicación por el dominio de la plataforma: revisar manualmente la cuenta de origen.
- No incluir CMS, base de datos, backend, importación automática, almacenamiento de originales, contenido de fans, rediseño, nuevas páginas de perfiles, galerías o series ni reproductores integrados. Preparar consultas y enlaces, sin cargar scripts de terceros.
- En cada fase, comprobar la entrega con casos reproducibles antes de pasar a revisión. Ejecutar `pnpm build` y usar `pnpm preview` para las comprobaciones de interfaz. Para los fallos esperados, usar datos temporales aislados, retirarlos y repetir el build válido. Registrar los controles no disponibles; el build no sustituye el análisis de tipos, el linting ni una suite de pruebas.

## Fases

### Fase 1. Catálogo de videos

**Descripción:** sustituir los datos de demostración por fichas YAML. Como primera prueba, agregar una ficha válida debe bastar para verla en el catálogo de la portada sin editar TypeScript.

**Acciones completadas**

- [x] Crear las colecciones `videos` y `categories` y sus contratos `Video`, `Category` y `PublicationStatus = "draft" | "published"`. Validar título, ID estable, fecha de publicación, fuente de YouTube, categorías y estado. Admitir duración en segundos y miniatura cuando estén verificadas. No exigir `tile` ni inventar duraciones.
- [x] Crear `getVideos(filters?: VideoFilters): Promise<Video[]>`, `getVideoById(id: string): Promise<Video | undefined>` y `getCategories(): Promise<Category[]>`. Admitir filtrado por categoría y ordenar de forma determinista por fecha y luego por ID. Excluir borradores en listas, búsquedas y consultas por ID.
- [x] Revisar cada ficha de `src/lib/demo.ts` antes de migrarla. Conservar los IDs de YouTube ya usados por los favoritos. Dejar en borrador los datos sin verificar; usar una selección temporal explícita por ID hasta la fase 6. No convertir el orden de ejemplo en un ranking real.
- [x] Migrar `index.astro`, `Card.astro`, `Save.astro` y `Still.astro` al nuevo contrato. Retirar el array, el tipo inferido y `featured` de la demo al sustituir sus consumidores. Mantener los enlaces de YouTube hasta la fase 2. Asociar arte al contenido correcto, no al índice de la diapositiva, y admitir entradas sin miniatura y una portada sin destacados.
- [x] Adaptar el filtrado de `landing.ts` para reconocer todas las categorías de una tarjeta por clave exacta, manteniendo la categoría principal visible. Comprobar la navegación, el buscador, el diálogo, el carrusel y el alta y baja de favoritos tras recargar.
- [x] Comprobar que una ficha nueva aparece en sus dos categorías, que un borrador no aparece, que un favorito previo sigue guardado y que una referencia inexistente o un ID duplicado impide compilar con un diagnóstico útil.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- Las nueve fichas conservaron sus IDs. Cada YAML registra la fuente consultada para verificar la publicación. La selección temporal y el arte de concepto se vinculan por ID. Las fichas migradas omiten duración y miniatura.
- `pnpm build` pasó en el proyecto. En una copia temporal, el build rechazó IDs duplicados de videos y categorías, una fecha imposible y referencias a categorías inexistentes. Una ficha publicada apareció en sus dos categorías y un borrador quedó fuera de la portada y de las consultas. Se probaron el orden por fecha e ID y la portada con cero, uno y varios destacados.
- Chrome con `pnpm preview` verificó el carrusel, la navegación de escritorio y móvil, la búsqueda sin distinguir tildes, el diálogo y la persistencia de favoritos anteriores y nuevos tras recargar. También verificó que quitar un favorito persiste.
- `astro check` pasó con cero diagnósticos en la copia temporal. El repositorio carece de comandos configurados de linting y tests. Se ejecutaron los casos anteriores con fichas aisladas.

### Fase 2. Fuentes y publicadores oficiales

**Descripción:** permitir abrir contenido de distintas plataformas desde las tarjetas actuales, con una fuente revisada y un enlace de origen válido.

**Acciones completadas**

- [x] Crear `publishers` en YAML con el contrato `Publisher`: ID, nombre y cuentas oficiales por plataforma. Registrar solo cuentas verificadas manualmente del grupo, su agencia o medios oficiales. Migrar las referencias de los videos de la fase 1 sin cambiar sus IDs.
- [x] Definir `Provider = "youtube" | "instagram" | "tiktok" | "external"` y `MediaSource` con proveedor, referencia al publicador e ID o URL según el proveedor. Distinguir el ID de la ficha del identificador externo. No admitir HTML de terceros.
- [x] Implementar en `src/lib/providers/` el contrato `ContentProvider`: `getSourceUrl(source: MediaSource): string`, `getEmbedUrl(source: MediaSource): string | null` y `validateSource(source: MediaSource): boolean`. Validar protocolo HTTPS, dominio y formato según proveedor; para `external`, exigir un origen autorizado. Devolver `null` cuando no haya una integración conocida. Una URL de integración no garantiza disponibilidad.
- [x] Sustituir `watch(video)` por el enlace de origen en portada y tarjetas. Retirar `src/lib/demo.ts` cuando no conserve consumidores. Adaptar `ui.watch` y sus llamadas para anunciar el destino correcto en inglés, por ejemplo `Watch {title} on {provider}`, conservando `target="_blank"` y `rel="noopener"`.
- [x] Probar una fuente válida por proveedor, una URL incompatible, un publicador inexistente, una cuenta no autorizada y dos enlaces equivalentes al mismo video. Verificar que los errores bloquean el build y que no se descargan reproductores al navegar.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- Las nueve fichas conservaron sus IDs y sus enlaces de YouTube. Ocho quedaron vinculadas a BABYMONSTER y la actuación de SHEESH al canal de it’s Live. YG Entertainment aporta el origen externo autorizado. Las URLs de YouTube e Instagram requieren la cuenta declarada y su revisión editorial, porque la URL de la publicación carece del nombre de la cuenta.
- `pnpm build` pasó en el proyecto. En una copia temporal se generaron enlaces para los cuatro proveedores. Se rechazaron HTTP, un puerto no estándar, un dominio y una ruta incompatibles, un publicador inexistente, una cuenta y un origen sin autorización y varios alias duplicados de YouTube e Instagram.
- Chrome con `pnpm preview` verificó los enlaces y sus nombres accesibles, el carrusel, la categoría, el buscador y un favorito previo tras recargar. La navegación solo solicitó recursos locales.
- `astro check` pasó con cero diagnósticos en la copia temporal. El repositorio carece de comandos configurados de linting y tests. Los casos anteriores se ejecutaron con fichas aisladas.

### Fase 3. Biografías, integrantes y eras

**Descripción:** consultar la biografía del grupo y las de sus integrantes y obtener videos relacionados sin mantener listas duplicadas.

**Acciones completadas**

- [x] Crear `group` y `members` en Markdown con los contratos `Group` y `Member`. Separar metadatos del cuerpo biográfico y registrar referencias oficiales. Preparar una ficha del grupo y una por integrante; mantener en borrador cualquier biografía pendiente de revisión.
- [x] Crear `eras` en YAML con el contrato `Era`. Ampliar `Video` con referencias opcionales a `members` y `era`. Ampliar `VideoFilters` para combinar integrante, era y categoría. No interpretar la ausencia de integrantes como participación individual de todas.
- [x] Implementar `getMembers(): Promise<Member[]>`, `getMemberById(id: string): Promise<Member | undefined>`, `getGroup(): Promise<Group>` y `getEras(): Promise<Era[]>`. Exigir una única ficha publicada del grupo al ejecutar `getGroup()`; informar si falta o hay más de una.
- [x] Ejecutar consultas con datos de prueba para comprobar la lectura del cuerpo Markdown, el filtro combinado, un video compartido por dos integrantes, una búsqueda sin coincidencias y la exclusión de borradores. Rechazar referencias rotas sin crear nuevas páginas.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- Se registraron el perfil del grupo, siete biografías breves y cinco eras con referencias oficiales. Las nueve fichas de video tienen una era y la ficha de SHEESH registra participación individual a partir de la cobertura oficial.
- Una copia aislada comprobó la lectura del cuerpo Markdown, tres filtros combinados, un video compartido, consultas vacías y exclusión de borradores. El build rechazó referencias rotas, IDs duplicados y listas con una integrante repetida. También se comprobó el error de `getGroup()` con cero o dos fichas publicadas.
- `pnpm build` pasó y `astro check` informó cero errores, advertencias y sugerencias. La portada y los recursos generados coincidieron byte a byte con la compilación anterior, y `pnpm preview` sirvió esa portada con HTTP 200. El proyecto carece de comandos configurados de linting y tests.

### Fase 4. Series, temporadas y episodios

**Descripción:** incorporar un episodio como video y comprobar que la serie se actualiza sin editar su ficha ni crear un segundo registro.

**Acciones completadas**

- [x] Crear la colección YAML `series` con `Series` y `SeriesStatus = "ongoing" | "completed"`. Separar `releaseStatus` de `status`: una serie en emisión puede estar publicada. Admitir descripción, categorías, era y referencias de portada y póster.
- [x] Extender `Video` con `series`, `season` y `episode`. Permitir los tres campos juntos o ninguno. Exigir enteros positivos y unicidad de la combinación de serie, temporada y episodio. No crear una colección paralela de episodios.
- [x] Implementar `getSeriesById(id: string): Promise<Series | undefined>` y `getEpisodes(seriesId: string): Promise<Video[]>`. Ordenar numéricamente por temporada y episodio. Derivar del resultado publicado las temporadas, el número de episodios, el último publicado por fecha y los vecinos anterior y siguiente. Mostrar una duración total únicamente cuando se conozcan todas las duraciones.
- [x] Comprobar con dos temporadas los episodios 2 y 10, los extremos de navegación, los saltos entre temporadas, un borrador intermedio y un video independiente. Verificar que se rechazan campos incompletos, series inexistentes y episodios duplicados.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- Se añadieron BAEMON HOUSE y su primer episodio como borradores, con referencias oficiales de YG Entertainment y BABYMONSTER. El episodio se registra en `videos`.
- Una copia aislada verificó el orden numérico, el salto entre temporadas, los extremos de navegación, el último episodio por fecha, el recuento y la duración total. El borrador intermedio quedó fuera de la navegación y el video independiente quedó fuera de los episodios. La duración total se omitió para una serie vacía y cuando faltó la duración de un episodio publicado.
- El build rechazó campos incompletos, una temporada cero, un episodio fraccionario, referencias a series y eras inexistentes, IDs de series repetidos y episodios duplicados, incluso en borrador.
- Pasaron `pnpm build` y `astro check`, con cero diagnósticos de tipos en la copia aislada. `pnpm preview` sirvió la portada con HTTP 200. El proyecto carece de comandos configurados de linting y tests.

### Fase 5. Fotografías y galerías externas

**Descripción:** registrar una publicación oficial con una o varias fotografías y recuperarla por integrante, categoría o era sin copiar los originales.

**Acciones completadas**

- [x] Crear `photos` en YAML con el contrato `PhotoGallery`: ID, título, fecha, `MediaSource`, categorías, integrantes y era opcionales y estado editorial. Representar una publicación de varias fotos mediante una sola ficha y su enlace original.
- [x] Implementar `getPhotoGalleries(filters?: PhotoFilters): Promise<PhotoGallery[]>` con filtros combinables por categoría, integrante y era. Reutilizar las reglas de publicación, validación de fuentes y orden estable de los videos, sin mezclar fotos con los resultados del buscador actual de videos.
- [x] Probar una fotografía individual, una galería compartida por varias integrantes, una consulta vacía y un borrador. Verificar que el enlace original funciona sin una URL de integración y que se rechazan fuentes duplicadas o referencias inválidas.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- Se registró el póster oficial de DRIP como una ficha con enlace a la [publicación original de YG LIFE](https://yg-life.com/archives/190917?lang=en). Una ficha representa toda la publicación, tenga una foto o varias. Las categorías, las integrantes y la era pueden omitirse.
- Una copia aislada comprobó una foto individual, una galería compartida, los filtros combinados, una consulta vacía, la exclusión de borradores y el orden por fecha e ID. El póster conservó su enlace de origen y el proveedor devolvió una URL de integración nula.
- El build rechazó IDs repetidos, fuentes duplicadas dentro de fotos y entre fotos y videos, y categorías, integrantes, eras, publicadores y orígenes inválidos. También detectó alias de Instagram.
- Pasaron `pnpm build` y `astro check`. La vista previa sirvió el HTML compilado y los archivos generados coincidieron byte a byte con los de la fase 4. El proyecto carece de comandos configurados de linting y tests.

### Fase 6. Selección editorial de la portada

**Descripción:** permitir cambiar los destacados, las filas y su orden desde YAML sin modificar el diseño de la portada.

**Acciones completadas**

- [x] Crear `playlists` y `homepage` en YAML con los contratos `Playlist` y `HomepageConfig`. Definir listas ordenadas de IDs de videos, destacados y secciones con claves estables. Distinguir selección manual por IDs o playlist y selección automática por filtros, orden y límite. No usar etiquetas traducidas como claves.
- [x] Implementar `getPlaylistById(id: string): Promise<Playlist | undefined>` y `getHomepage(): Promise<Homepage>`. Resolver referencias a videos publicados, respetar el orden manual y aplicar desempate por ID en filas automáticas. Rechazar referencias explícitas inexistentes o no publicadas, modos contradictorios y límites inválidos.
- [x] Sustituir la selección temporal de `index.astro` por `getHomepage()`. Mantener los textos de las filas en `src/i18n/en.ts`. Omitir filas automáticas vacías y adaptar los controles al número real de destacados, incluidos cero y uno. No presentar una selección manual como una métrica de reproducciones.
- [x] Verificar que cambiar el primer destacado cambia también su imagen, título, enlace y favorito; que una publicación nueva entra en una fila automática sin alterar las manuales; y que las playlists conservan su orden. Comparar el diseño en escritorio y móvil con la portada de referencia.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- La portada toma sus destacados y secciones de YAML. La fila de selección conserva el orden manual de la playlist y la fila automática excluye los destacados y las selecciones manuales.
- Una copia aislada comprobó que dos videos publicados entran en la fila automática y preservan el orden manual. También verificó los filtros, el límite, ambos órdenes por fecha, el desempate por ID, la consulta de una playlist inexistente y los casos con cero, uno y varios destacados. Las filas automáticas vacías se omiten.
- El build rechazó videos inexistentes o en borrador como referencias explícitas, playlists inexistentes, IDs de playlist y claves de sección repetidos, filtros con referencias desconocidas, modos contradictorios y límites no válidos.
- Las capturas de Chrome con `pnpm preview` coincidieron píxel a píxel con la referencia a 1440 × 900 y 390 × 844. Al cambiar el primer destacado, Chrome verificó su imagen, título, enlace y favorito, incluida la persistencia tras recargar.
- Pasaron `pnpm build` y `astro check`. La compilación con la selección editorial original coincidió byte a byte con la referencia. El proyecto carece de comandos configurados de linting y tests.

### Fase 7. Integridad del catálogo y guía editorial

**Descripción:** comprobar el catálogo completo en cada compilación y permitir que otra persona publique una ficha siguiendo únicamente la documentación del repositorio.

**Acciones completadas**

- [x] Consolidar las comprobaciones de las fases anteriores en la compilación estática, incluidas las colecciones todavía no consumidas por páginas. Validar esquemas, IDs, referencias, fuentes normalizadas, publicadores, episodios, playlists y portada. Revisar los IDs antes de que una entrada pueda sobrescribir silenciosamente otra. Identificar colección, archivo o ID, campo y motivo en cada error.
- [x] Repetir los casos válidos e inválidos por colección con datos aislados. Comprobar además que ningún borrador llegue a los resultados publicados, que dos alias de la misma fuente se detecten y que un cambio de carpeta no rompa favoritos ni referencias. Retirar los datos de prueba antes de la verificación final.
- [x] Actualizar `README.md` en inglés con la estructura real, plantillas mínimas de YAML y Markdown, IDs estables, fechas, fuentes oficiales, revisión manual de cuentas, alta de categorías y traducciones, paso de borrador a publicado, orden de portada y recuperación ante un error del build. Sustituir las instrucciones obsoletas de la demo.
- [x] Seguir la guía para agregar un video, vincularlo a una serie, incorporarlo a una playlist y localizarlo en la portada. Verificar que el HTML generado no incluya borradores, reproductores externos precargados ni una segunda copia serializada del catálogo. Registrar el resultado y las limitaciones de la búsqueda actual sin rediseñarla.
- [x] Verificar los cambios mediante typechecking, linting y tests con el comando de verificación del proyecto (consultarlo en AGENTS.md o en la configuración del proyecto). Corregir cualquier problema encontrado.
- [x] DETENERSE. Presentar los cambios al usuario para su revisión y sugerir mensajes de commit (o títulos de pull request cuando las fases se implementen mediante pull requests). No continuar con la siguiente fase hasta que el usuario lo solicite explícitamente.

**Validación realizada**

- La generación estática comprueba los diez esquemas y las relaciones del catálogo, incluidas las biografías sin una página pública. El cargador usa la ruta de cada archivo como clave interna y relee la colección desde el disco. Así detecta IDs editoriales duplicados y evita que una compilación reutilice fichas tras retirar el último archivo de una colección.
- En una copia aislada, cada colección rechazó datos fuera del esquema e IDs repetidos en carpetas distintas. Se comprobaron perfiles sin biografía, ausencia o multiplicidad del perfil publicado, ausencia de configuración de portada, referencias rotas, cuentas no autorizadas, episodios duplicados y alias de YouTube dentro de videos y entre videos y fotos.
- La guía permitió crear un episodio en borrador, asignarlo a una serie y publicarlo en una playlist. Las consultas excluyeron borradores y mover la ficha conservó las referencias y el ID de favoritos. El HTML no incluyó los borradores ni reproductores externos y el JavaScript no incluyó una copia serializada del catálogo.
- Chrome con `pnpm preview` verificó la fila, el enlace original, la búsqueda sin distinguir mayúsculas ni tildes y el favorito tras recargar. La vista previa solo solicitó recursos locales. El buscador actual cubre el texto de las tarjetas de video y las etiquetas de categoría.
- Pasaron `pnpm build` y `astro check`, este último en la copia aislada y con cero diagnósticos. Tras retirar las fichas de prueba, la compilación recuperó el marcado HTML de referencia. El repositorio carece de comandos configurados de linting y tests.

## Próximo paso

Revisar la fase 7. El plan queda implementado en su totalidad.
