# Compras y progreso en la nube

Lo que hay que configurar en Google Play Console para que funcionen las compras de energía, el VIP y el guardado en la nube.

## Productos (Monetizar → Productos → Productos integrados en la aplicación)

| ID del producto       | Qué da                                    | Precio sugerido |
| --------------------- | ----------------------------------------- | --------------- |
| `enigma_vip_unlock`   | Sin anuncios y energía de vuelta en 10 s, para siempre | US$4.99 |
| `enigma_energy_150`   | +150 de energía                           | US$0.99         |
| `enigma_energy_500`   | +500 de energía (etiqueta «Popular»)      | US$2.99         |
| `enigma_energy_1200`  | +1200 de energía                          | US$5.99         |
| `enigma_energy_3000`  | +3000 de energía (etiqueta «Mejor valor») | US$11.99        |

- El VIP ya existe; solo cambia su descripción en la ficha.
- Los paquetes de energía son productos normales (la app los consume al sumarlos, así se pueden volver a comprar).
- La app muestra el precio que devuelve Google Play; los de la tabla solo se ven si la tienda no responde.
- Las cantidades están en `data/energy.ts` (`ENERGY_PACKS`). Si cambias un ID allí, crea el producto con el mismo ID.

## Progreso en la nube (Play Juegos)

1. Play Console → **Play Juegos → Configuración**: crea el proyecto de juegos y enlázalo con la app.
2. En **Credenciales**, añade una credencial de Android con el SHA-1 de la firma de la app
   (Play Console → Configuración → Integridad de la aplicación → firma de apps; y el de la clave de subida si pruebas builds propias).
3. Activa **Partidas guardadas** en las propiedades del proyecto de Play Juegos.
4. Copia el **ID del proyecto** (un número) en `app.json`:
   ```json
   ["./plugins/withPlayGames", { "projectId": "123456789012" }]
   ```
5. Publica los cambios de Play Juegos y genera una build nueva (`eas build -p android`).

Sin `projectId` la app funciona igual, solo que sin nube (Ajustes lo indica).

### Cómo funciona

- Al abrir la app se inicia sesión en Play Juegos sin pedir nada; si no hay sesión, Ajustes muestra «Conectar».
- Se guarda nivel, orden de niveles, energía, compras ya sumadas, VIP y tutorial. Se sube a los 5 s de cada cambio,
  al salir de la app y en cuanto se compra energía.
- En una instalación nueva, si la nube va más adelantada, se recupera sola. Nunca se escribe en la nube antes de
  haberla leído, así una instalación nueva no pisa la partida guardada.
- El VIP también se recupera desde Google Play (Ajustes → Plus → Restaurar compra).

## Orden de los niveles

Cada jugador recibe los niveles mezclados según su semilla (guardada con su progreso); el número de nivel sigue seguido.
La mezcla va por bloques de 500: **añade niveles nuevos en grupos de 500** para que nadie vea cambiar el orden de los que
tiene por delante.
