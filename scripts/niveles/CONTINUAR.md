# Cómo continuar con los niveles

Estado al dejarlo (diciembre 2026):

- **Publicados:** niveles 1–1500. No se quitan ni se reordenan; solo se corrigen en su sitio.
- **En el juego:** 10.000 niveles (`TOTAL_LEVELS = 10000` en `data/levels.ts`), bloques `nuevos/<idioma>/03.txt` a `22.txt`.
- **Siguiente:** nada pendiente; si se quieren más, bloque 23 (niveles 10001–10500).
- **Objetivo:** 10.000 niveles, alcanzado con el bloque 22.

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

Ninguna pista puede contener la respuesta, y cada pista tiene entre 2 y 24 caracteres. Dos niveles no pueden tener las mismas cuatro pistas, y ninguna pista debe ser la palabra principal de la respuesta. En alemán, siempre Ä/Ö/Ü (KÄSE, no KAESE).

Los niveles nuevos (ids ≥ 1501) se corrigen en `nuevos/<idioma>/*.txt` y después se ejecuta `construir.mjs`: los cambios hechos a mano en `moreLevels*.ts` se pierden al construir.

## Herramientas

Todas se ejecutan desde la raíz del repo.

- `node scripts/niveles/herramientas/libres.mjs <idioma> <archivo>`: recibe una palabra candidata por línea y dice cuáles están libres (FREE) y cuáles ya se usan o son demasiado largas (TAKEN). Para ja/zh/ko pasa el largo máximo como tercer argumento (`6`, `4`, `5`).
- `node scripts/niveles/herramientas/revisar-bloque.mjs <idioma> <archivo>`: añade el archivo al final de los niveles de ese idioma y pasa la revisión real. Los avisos salen como `L<número de línea>`.
- `node scripts/niveles/herramientas/reemplazar.mjs <archivo> <cambios>`: cada línea de `<cambios>` es `RESPUESTA ACTUAL => NUEVA|p1|p2|p3|p4` y sustituye esa línea entera.

## Pasos para cada bloque

Mientras se escribe, el bloque `N` va en `pendiente/N/<idioma>.txt`.

1. Escribir `es.txt` (500 líneas) y traducirlo línea a línea a los otros 9 idiomas.
2. Revisar cada idioma con `revisar-bloque.mjs` y corregir hasta 0 avisos. Cuando una respuesta ya existe o es muy larga, cambiarla por otra libre con el mismo sentido (comprobar con `libres.mjs`) y ajustar sus pistas.
3. Mover los 10 archivos: `pendiente/N/<idioma>.txt` → `nuevos/<idioma>/N.txt`, y borrar `pendiente/N/`. Ojo: `git mv -k` se salta sin avisar los archivos que git aún no sigue.
4. `node scripts/niveles/construir.mjs`. `TOTAL_LEVELS` debe subir 500.
5. `node scripts/niveles/verificar.mjs`. Deben salir solo los 13 avisos antiguos, todos en ids ≤ 1500.
6. `npx tsc --noEmit -p .` y `npm test`.
7. Comprobar a mano que algunas líneas coinciden entre idiomas.

## Temas

Igual que en el 15, el 16, el 17, el 18, el 19, el 20, el 21 y el 22: primero el español (`es`), con temas nuevos de uso diario, comprobando con `libres.mjs es` que las respuestas estén libres; después traducir línea a línea a los otros 9 idiomas.

Las palabras sueltas comunes están casi agotadas en todos los idiomas; lo que mejor funciona son expresiones y frases verbales cortas (QUÉ + adjetivo, HACE + tiempo, DAR/TENER/ECHAR/IR + algo, formas de cocinar, sonidos de animales, juegos infantiles, situaciones cotidianas).

El bloque 21 gastó muchos pares de cosa + cualidad (COCHE VIEJO, SOPA FRÍA, PELO RIZADO): el 22 usó SIN / EN / MUY + algo, frases hechas (TENGO SED, NO ES MIO) y verbo + cosa (COMER PAN), que también quedan casi agotadas. Y al traducir pistas, vigilar las de doble sentido (Caja, Muñeca, Dirección, Estrecho, Patas): la herramienta no lo detecta.
