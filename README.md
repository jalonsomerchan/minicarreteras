# MINICARRETERAS

Juego web de planificación urbana. Cada día cambia el color que concentra la hora punta. El punto junto al calendario indica dónde aumentará la demanda. Cada casa dispone de dos vehículos y cada entrega completa suma un viaje.

## Desarrollo

Usa Node 24 y ejecuta `npm ci` y `npm run dev`. Para probar la instalación y la caché sin conexión, usa `npm run build` y `npm run preview`. El service worker se registra en producción y deja que las pestañas abiertas terminen antes de activar la siguiente versión.

| Comando | Comprobación |
| --- | --- |
| `npm test` | Reglas de simulación con Vitest |
| `npm run lint` | Oxlint |
| `npm run e2e` | Construcción, cámara, guardado, velocidad, derrota y modos con Chromium |
| `npm run offline` | Compilación, carga inicial y apertura de los 28 escenarios sin red |

Las pruebas del navegador requieren Chromium de Playwright. Si falta, ejecuta `npx playwright install chromium`.

## Controles

Arrastra entre las casas y los marcadores del mismo color. Usa dos dedos para desplazar y ampliar, o Mayús y arrastre y la rueda del ratón. También puedes mover la cámara con las flechas, WASD o la herramienta de mano. La mira restaura el encuadre. Espacio alterna pausa y marcha. F activa la velocidad triple. Las teclas 1 a 7 seleccionan herramientas. El botón derecho borra. Escape abre el menú.

En mando, usa el stick izquierdo como cursor, el derecho para la cámara, A para seleccionar o dibujar, X para borrar, B para el menú, los botones superiores para zoom y Start para pausar. La asignación presupone un mando estándar de Gamepad API.

## Simulación

- `src/game.ts` usa 20 pasos por segundo. En cada mitad de semana aparecen casas de refuerzo según la demanda y la distancia natural de los destinos; las nuevas parejas se sitúan en terreno conectado y al principio con trayectos cortos. Las estaciones tienen su propia casa de apoyo. Los coches escogen la ruta de ida y vuelta más corta entre las casas disponibles. Los guardados antiguos reciben un refuerzo de transición sin mover sus edificios ni carreteras. El grafo dirige la circulación en las rotondas y permite ambos sentidos en las demás vías. Dijkstra pondera las autopistas por tiempo. Las rutas se almacenan por revisión de red. Los coches reservan solicitudes y guardan un recorrido de vuelta. Una vía retirada deja de admitir viajes nuevos y conserva las reservas existentes.
- `src/maps.ts` define las costas, cauces y montañas en un plano de 32 × 20. La máscara de terreno se calcula en los centros de las casillas. La vista vertical gira el plano y transforma las coordenadas del puntero.
- `src/rules.ts` configura los lotes, los umbrales de acceso y las líneas de transporte. En la primera ampliación de una ciudad con línea fija, se genera un destino rojo cerca del segundo punto del trazado. Los trenes aportan tres solicitudes cada 14 segundos y los ferris cada 18. Las líneas son referencias de servicio y no bloquean la construcción.
- `src/render.ts` dibuja el terreno y la red en una capa Canvas 2D cacheada, con vehículos y demanda por encima. La ilustración del menú muestra un trazado de demostración sobre el terreno de cada ciudad.
- Dexie guarda partidas en IndexedDB. Los récords y ajustes se almacenan en localStorage del origen actual. No hay servidor ni validación remota. Los periodos diarios utilizan UTC y los semanales empiezan el lunes. Borrar los datos del navegador borra el progreso.

## Publicación

El flujo de GitHub Actions en `.github/workflows/pages.yml` usa la rama master. El repositorio debe tener habilitado Pages con GitHub Actions y el dominio minicarreteras.alon.one vinculado y configurado en DNS. El archivo public/CNAME se incluye en dist.

## Alcance

Los escenarios son interpretaciones esquemáticas. Las reglas de crecimiento y los retos comparten parámetros entre ciudades. La guía comprueba hitos de la red. El editor permite cambiar edificios sin vehículos en tránsito. El modelo de tráfico aproxima los cruces mediante reservas por paso y colas por tramo. No se ha certificado el rendimiento con miles de coches, en dispositivos físicos móviles ni en Steam Deck.
