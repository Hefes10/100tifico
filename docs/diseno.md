# Guía de diseño de 100tifi.co

## Base visual

- Usá el fondo gris claro `#f4f4f4` y el texto general `#3c484e`. Conservá el verde oscuro `#15302c` para los enlaces del encabezado y el azul petróleo `#026c86` para los nombres enlazados de la grilla.
- Usá Open Sans con alternativa sans serif. En las tarjetas de inicio, el nombre va en 18 px y peso 300, con el espacio interior existente de 5 px arriba y abajo y 10 px a los lados.
- Conservá el ancho máximo de 976 px del contenido principal, centrado, con 10 px de margen interior. Usá sombras suaves y un radio de 5 px en las tarjetas.

## Inicio · Grilla de personajes

- Conservá el encabezado de 100tifi.co. Debajo, mostrá una tarjeta por personaje en el orden recibido. La imagen ocupa todo el ancho de la tarjeta, mantiene su proporción y redondea las esquinas superiores. El nombre va debajo. La imagen y el nombre forman un único enlace al detalle.
- Usá una columna con menos de 600 px de ancho disponible para la grilla, dos desde 600 px y tres desde 900 px. Mantené una separación de 1,5 rem entre columnas y filas. Dejá que los nombres largos ocupen varias líneas y ajustá las imágenes al ancho disponible. Verificá que el inicio no tenga desplazamiento horizontal a 320 px.

### Estados del listado

- **Cargando.** Debajo del encabezado, centrá el indicador circular existente, con aro gris `#f3f3f3` y segmento azul `#3498db`. Acompañalo con el texto visible «Cargando personajes…». Mantenelo mientras la consulta esté pendiente.
- **Éxito.** Retirá el indicador y el texto de carga al mostrar la grilla.
- **Vacío.** Si la consulta se completa correctamente con una lista vacía, retirá la carga y mostrá «No hay personajes para mostrar.» en el área del listado.
- **Error.** Si falla la consulta, retirá la carga y mostrá «No se pudieron cargar los personajes.» en el área del listado.

### Textos y accesibilidad

- Escribí los mensajes nuevos en español, en frases breves y directas. Conservá los nombres tal como llegan de la API. Identificá el idioma español de los mensajes para que los lectores de pantalla los pronuncien correctamente.
- Anunciá la carga y su resultado con una región de estado, sin mover el foco. Si hay resultados, alcanza con anunciar «Personajes cargados.» sin leer toda la grilla. El indicador circular es decorativo. Si la persona prefiere movimiento reducido, dejalo estático y omití el fundido de entrada de las tarjetas.
- Mantené un solo paso de tabulación por tarjeta, en el orden de la grilla, y un foco visible con buen contraste alrededor del enlace. Usá el nombre visible como nombre accesible del enlace. Si el retrato solo identifica al personaje ya nombrado, usá texto alternativo vacío para evitar la repetición.
