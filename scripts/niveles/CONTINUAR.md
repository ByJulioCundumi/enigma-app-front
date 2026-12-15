# Cómo continuar con los niveles

Estado al dejarlo (diciembre 2026):

- **Publicados:** niveles 1–1500. No se quitan ni se reordenan; solo se corrigen en su sitio.
- **En el juego:** 6.000 niveles (`TOTAL_LEVELS = 6000` en `data/levels.ts`), bloques `nuevos/<idioma>/03.txt` a `14.txt`.
- **A medias:** el bloque 15 (niveles 6001–6500) está en `pendiente/15/`.
  - Terminado y revisado (0 avisos): `es`, `en`, `pt`, `fr`, `it`, `de`, `ru`.
  - Falta: `ja`, `zh`, `ko`.
- **Objetivo:** 10.000 niveles (bloques 15 a 22).

## Criterio de los niveles

Cada nivel tiene que poder adivinarse con las 4 pistas, o resolverse preguntando a un amigo.

- Sí: palabras y expresiones de uso diario (BUENAS TARDES, ECHAR LA SIESTA, HACER LA MALETA, QUÉ VERGÜENZA).
- No: listas de enciclopedia (lagos, minerales, estrellas, heráldica, razas raras, términos técnicos).
- No: dos niveles que nombren lo mismo (QUINOA / QUINUA). Si alguien escribe la otra palabra, falla.

## Formato

Un nivel por línea: `RESPUESTA|pista1|pista2|pista3|pista4`.
La línea N de un bloque es el mismo nivel en los 10 idiomas (es en pt fr it de ru ja zh ko).

Límites de la respuesta (los espacios no cuentan):

| Idioma | Letras | Largo |
|---|---|---|
| es | A-Z, ÁÉÍÓÚÜÑ | máx. 12 |
| en, fr, it | solo A-Z (sin tildes ni apóstrofos) | máx. 12 |
| pt | A-Z con tildes | máx. 12 |
| de | A-Z, ÄÖÜ (nada de ß: escribir SS) | máx. 12 |
| ru | cirílico | máx. 12 |
| ja | solo kana (sin letras latinas) | máx. 6 |
| zh | hanzi | 2 a 4 |
| ko | solo hangul | 2 a 5 |

Ninguna pista puede contener la respuesta, y cada pista tiene como mucho 24 caracteres.

## Herramientas

Todas se ejecutan desde la raíz del repo.

- `node scripts/niveles/herramientas/libres.mjs <idioma> <archivo>`: recibe una palabra candidata por línea y dice cuáles están libres (FREE) y cuáles ya se usan o son demasiado largas (TAKEN). Para ja/zh/ko pasa el largo máximo como tercer argumento (`6`, `4`, `5`).
- `node scripts/niveles/herramientas/revisar-bloque.mjs <idioma> <archivo>`: añade el archivo al final de los niveles de ese idioma y pasa la revisión real. Los avisos salen como `L<número de línea>`.
- `node scripts/niveles/herramientas/reemplazar.mjs <archivo> <cambios>`: cada línea de `<cambios>` es `RESPUESTA ACTUAL => NUEVA|p1|p2|p3|p4` y sustituye esa línea entera.

## Pasos para terminar el bloque 15

1. Escribir `pendiente/15/ja.txt`, `zh.txt` y `ko.txt`: 500 líneas, alineadas con `pendiente/15/es.txt`.
2. Revisar cada uno con `revisar-bloque.mjs` y corregir hasta 0 avisos. Cuando una respuesta ya existe o es muy larga, cambiarla por otra libre con el mismo sentido (comprobar con `libres.mjs`) y ajustar sus pistas.
3. Mover los 10 archivos: `pendiente/15/<idioma>.txt` → `nuevos/<idioma>/15.txt`, y borrar `pendiente/15/`.
4. `node scripts/niveles/construir.mjs`. Debe dar 5.112 niveles nuevos por idioma y `TOTAL_LEVELS = 6500`.
5. `node scripts/niveles/verificar.mjs`. Deben salir solo los 72 avisos antiguos, todos en ids ≤ 1500.
6. `npx tsc --noEmit -p .` y `npm test`.
7. Comprobar a mano que algunas líneas coinciden entre idiomas.

## Bloques siguientes (16 en adelante)

Igual que el 15: primero el español (`es`), con temas nuevos de uso diario, comprobando con `libres.mjs es` que las respuestas estén libres; después traducir línea a línea a los otros 9 idiomas.

Las palabras sueltas comunes están casi agotadas en todos los idiomas; lo que mejor funciona son expresiones y frases verbales cortas (QUÉ + adjetivo, HACE + tiempo, DAR/TENER/ECHAR/IR + algo, formas de cocinar, sonidos de animales, juegos infantiles, situaciones cotidianas).
