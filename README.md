# RADAR 60

**Red de Alerta y Datos Ambientales** — proyecto del área de Informática del Colegio Secundario N° 60 (San Pedro de Jujuy).

Estudiantes de 4.º año relevan los micro basurales de su entorno, los envían por una red escolar cliente-servidor que construyen ellos mismos y los convierten en un mapa web, datos y conocimiento propio de la escuela.

- Espacio eje: Tecnología de la Conectividad, Investigación y Desarrollo (4.º año)
- Espacios articulados: Geografía, Sociología y Matemática (4.º año)
- Ciclo lectivo 2027 (marzo a noviembre)
- Docente responsable: Prof. Vega, Bruno Gabriel

Proyecto elaborado para la unidad curricular Proyectos Educativos con TIC — Profesorado de Educación Secundaria en TIC, IES N° 9 "Juana Azurduy".

> Prototipo: los puntos del mapa son ejemplos ficticios. Mapa base © colaboradores de OpenStreetMap.

## Cómo funciona la carga de datos

- Los reportes y comentarios se guardan en la planilla de Google **RADAR 60 - Datos** (hojas `reportes` y `comentarios`), mediante el script de `apps-script/Codigo.gs` publicado como aplicación web.
- Se publican al instante. Para ocultar un reporte o comentario, escribir `FALSE` en su columna `visible`.
- La página registra lugares, nunca personas: no se piden fotos, nombres de vecinos ni domicilios.
