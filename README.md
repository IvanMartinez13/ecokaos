# EcoKaos · Tot Inclòs

**Tu ciudad. Tu poder. Tus consecuencias.**

EcoKaos es un juego web narrativo de simulación, sátira social y toma de decisiones sobre sostenibilidad. Está ambientado en Bahía Verde, una ciudad mediterránea ficticia. La primera versión está pensada para una demostración en un hackatón empresarial.

Los seis personajes, los acontecimientos, las reglas jurídicas del juego y las puntuaciones son ficticios. Las explicaciones educativas se basan en principios generales de sostenibilidad ambiental, económica y social.

## Instalación y ejecución

Requisitos: Node.js 22.13 o superior y npm. Desde el directorio del proyecto:

```bash
npm install
npm run dev
```

Abre la dirección que indique Vite, normalmente [http://localhost:5173](http://localhost:5173).

```bash
npm run build    # Verificación de TypeScript y compilación de producción
npm run preview  # Sirve el contenido compilado de dist
npm test         # Pruebas del motor y persistencia
```

La instalación inicial necesita acceso al registro de npm. Una vez instalada y cargada, la partida funciona con el servidor local y recursos locales. El modo manual funciona sin servicios externos. La decisión mediante OpenAI requiere una clave y conexión a Internet.

## Publicación en Vercel

1. Importa el repositorio en Vercel. La configuración de `vercel.json` establece Vite, `npm run build` y `dist`. El proyecto utiliza Node.js 22.
2. En **Settings → Environment Variables**, añade `OPENAI_API_KEY` con tu clave y `OPENAI_MODEL` con `gpt-4.1-mini` (opcional). Selecciona Production y, si lo necesitas, Preview.
3. Despliega el proyecto. Si cambias variables, vuelve a desplegar para aplicarlas.
4. Comprueba una decisión y una respuesta del Director IA en la URL publicada.

Las rutas `/api/ai/decision` y `/api/ai/director` se ejecutan como funciones de servidor. La clave permanece en el entorno del servidor. Mantén `.env.local` fuera del repositorio y nunca uses el prefijo `VITE_` para la clave.

Para una publicación abierta al público, configura límites de gasto en OpenAI y protección de solicitudes en Vercel. El límite en memoria de la aplicación es por instancia y no garantiza un límite global entre funciones serverless.

## Tecnologías

- React y TypeScript para la interfaz y el modelo de datos.
- Vite para desarrollo y compilación.
- Tailwind CSS y CSS para el diseño adaptable.
- Motion para animación de pantallas e indicadores.
- Zustand para el estado global.
- Tabler Icons para iconografía.
- LocalStorage para el guardado automático en el navegador.

## Mecánica de juego

1. Elige uno de seis personajes, cada uno con cinco indicadores iniciales diferentes.
2. Elige el modo Clásico (dos misiones base) o Tot Inclòs (cuatro misiones). En el mapa puedes elegir cualquiera de las dos primeras. Las posteriores se desbloquean al completarlas y reciben narrativa generada por el Director IA.
3. En cada misión elige una de las tres alternativas. Los cambios se aplican una sola vez y se limitan al intervalo 0–100.
4. Consulta la noticia de **El Eco de Bahía**, la explicación educativa y las consecuencias de tu decisión. Si se abre un expediente, atiende los requerimientos del Inspector Verdós o la Comisaria Tramuntana. En Tot Inclòs, acontecimientos inesperados también modifican los indicadores.
5. Los efectos pendientes se aplican al iniciar la siguiente misión o antes de calcular el resultado final. Si la economía o el cumplimiento legal alcanza cero, la partida termina anticipadamente con una explicación.
6. Tras completar las misiones o una detención confirmada, consulta el resumen, puntuación, perfil final, historial, evidencias y expedientes.

El progreso se guarda automáticamente tras cada transición. Volver al menú y pulsar «Continuar partida» restaura la fase exacta. Para iniciar una aventura diferente, selecciona «Nueva partida» y confirma la sustitución del progreso anterior. El menú también permite borrar el progreso mediante confirmación.

### EcoHeat y expedientes

| Estrellas | Estado |
| --- | --- |
| 0 | Sin sospechas |
| 1 | Alerta administrativa |
| 2 | Investigación ambiental |
| 3 | Expediente sancionador |
| 4 | Investigación grave |
| 5 | Posible detención |

Las decisiones marcadas por las reglas ficticias abren un expediente con indicios registrados. Una investigación grave con dos registros corroborables alcanza cuatro estrellas mientras persisten los indicios. La revisión del expediente verifica esos registros. Dos evidencias verificadas confirman la infracción. La documentación puede descartar un expediente con evidencias insuficientes. Una corrección requiere recursos (5 puntos de economía, o 10 si es grave) y reduce el impacto de EcoHeat. Una sanción mantiene el nivel asociado a la gravedad y la reincidencia. Los niveles se calculan sobre el historial de expedientes.

La detención exige una infracción grave confirmada mediante dos evidencias verificadas, una infracción previa confirmada y ausencia de corrección válida. La partida registra la intervención de Tramuntana y termina. Estas reglas son específicas de la ficción.

**Ruta de demostración:** elige El Pachuli. En «La moda rápida, la multa lenta», selecciona mantener la campaña y asume la sanción. Después inicia «El negocio de los trapos sucios», elige la retirada irregular y aporta documentación o acepta la sanción. El expediente grave y la reincidencia producen las cinco estrellas y el fin de partida. Para demostrar la corrección, ejecuta la reparación financiada durante la investigación.

### Puntuación

| Indicador | Peso |
| --- | ---: |
| Medio ambiente | 25% |
| Cumplimiento legal | 25% |
| Economía | 20% |
| Bienestar social | 15% |
| Reputación pública | 15% |

La suma ponderada se redondea al entero más cercano. El perfil se asigna de forma determinista con los indicadores y el historial mediante `getProfile` en `src/utils/engine.ts`. Las reglas se evalúan en orden:

- Desastre ambiental por ambiente inferior a 30 o decisiones arriesgadas con legalidad por debajo de 20.
- Visionario sostenible por ambiente de al menos 70, legalidad de al menos 55 y alternativas con impacto previsto positivo para el ambiente (incluso si el indicador alcanzó su máximo).
- Populista de escaparate por reputación de al menos 65, decisiones de riesgo y una diferencia superior a 15 respecto al ambiente.
- Empresario pragmático por economía de al menos 65 y superior al ambiente.
- Líder equilibrado cuando no se cumplen los criterios anteriores.

## Estructura

```text
src/
  assets/          Referencias a recursos locales
  components/      HUD, barras, botones, retratos y elementos reutilizables
  data/            Personajes, zonas, misiones y alternativas
  screens/         Menú, ayuda, selección, mapa, misión, consecuencia, investigación y resultados
  store/           Navegación, Zustand y persistencia
  types/           Tipos de dominio
  utils/           Motor, EcoHeat, Director IA y validación de esquemas
  App.tsx          Pantallas y transiciones
  main.tsx         Entrada React
  styles.css       Identidad visual, HUD y diseño adaptable
public/assets/
  brand/           Logotipo EcoKaos en PNG transparente
  backgrounds/     Panorama de Bahía Verde y mapa cenital
  characters/      Seis retratos jugables y tres personajes secundarios
  scenarios/       Escenarios urbanos, embalse y escena de intervención
server/
  openai.mjs       Endpoint de decisiones y Director IA
tests/
  game.test.ts     Motor, reglas y guardado
  ecoheat.test.ts  Expedientes, correcciones, detención y modo ampliado
  openai.test.ts   Validación de respuestas y fallo de API
```

### Recursos gráficos

Las ilustraciones provisionales son originales y se generaron utilizando el generador de imágenes integrado de OpenAI. Se guardaron en formato WebP para reducir su peso y permitir la carga local:

- `public/assets/brand/ecokaos.png` — Logotipo horizontal original de EcoKaos, generado con el generador de imágenes integrado de OpenAI sobre fondo transparente. La parte Eco lleva tonos lima, halo dorado y ala; Kaos lleva tonos naranja y coral, cuernos y cola. La propuesta utiliza tipografía dinámica, gruesa y legible.
- `public/assets/backgrounds/bahia-verde.webp` — Panorama cinematográfico de una ciudad mediterránea ficticia al atardecer, con edificios blancos, tejados de terracota, bahía turquesa, jardines, distrito tecnológico, puerto y aerogeneradores. Sombras verde azulado y luz dorada.
- `public/assets/characters/portrait-0.webp` a `portrait-5.webp` — Atlas de seis retratos originales en cuadrícula 3×2, personajes ficticios de aspecto diferenciado, fondos urbanos desenfocados y estética de arte de videojuego cinematográfico. El atlas se dividió en seis imágenes.
- `public/assets/backgrounds/mapa-bahia.webp` — Vista cenital ilustrada con centro cívico, viviendas mediterráneas, campus tecnológico, puerto, playas y humedales; sin etiquetas integradas para permitir marcadores interactivos.
- `public/assets/scenarios/scene-0.webp` a `scene-5.webp` — Atlas 3×2 de escenas urbanas originales: plaza institucional, barrio y residuos domésticos, puerto y fábricas, centro de datos, humedales costeros y embalse en sequía. El atlas se dividió en seis imágenes.

- `public/assets/characters/verdos.webp`, `tramuntana.webp`, `pepa.webp` — Atlas original de tres retratos cinematográficos cuadrados, inspector ambiental con carpeta, comisaria investigadora con chaqueta azul y periodista con libreta y bufanda. Personajes ficticios, luces doradas y sombras verde azulado.
- `public/assets/scenarios/intervention.webp` — Escena original de una intervención oficial tranquila ante un edificio cívico mediterráneo al atardecer, con vehículos y dos investigadores, sin violencia gráfica.

Los retratos y escenas solicitaron ambientación original, iluminación cinematográfica y una paleta común. Los originales se conservaron y las copias optimizadas están dentro del proyecto.

## Extender el contenido

Para añadir un personaje en una versión futura:

1. Agrega su estructura `Character` en `src/data/characters.ts`, con identificador único, cinco indicadores, retrato, rol, descripción, personalidad, fortaleza y debilidad.
2. Incorpora su retrato en `public/assets/characters/`.
3. Define sus misiones en `src/data/missions.ts`. Cada misión debe tener identificador único, propietario `characterId`, zona, título, contexto y tres alternativas.
4. Cada alternativa contiene cambios de cinco indicadores, consecuencia inmediata, noticia, explicación educativa y, opcionalmente, un efecto diferido. La función `choice` crea los datos de noticia y `later` define el efecto futuro.
5. Las misiones posteriores están en `src/data/expanded.ts` y las reglas de expedientes en `src/utils/ecoheat.ts`. Mantén identificadores y efectos deterministas para cada alternativa.

Los datos de misiones son independientes del motor. El límite de indicadores, las comprobaciones de exclusividad, la resolución de efectos y el cálculo de puntuación se encuentran en `src/utils/engine.ts`.

### Director IA y decisiones con OpenAI

1. Introduce `OPENAI_API_KEY` en el archivo privado `.env.local`.
2. Opcionalmente cambia `OPENAI_MODEL`. El valor inicial es `gpt-4.1-mini`.
3. Reinicia Vite con `npm run dev`.
4. El Director IA genera narrativas, noticias, diálogos y resúmenes durante ambos modos. En Tot Inclòs también contextualiza las misiones, sus tres alternativas y eventos inesperados. Pulsa «Dejar decidir a la IA» para delegar una elección.

El servidor solicita JSON estructurado y valida los resultados mediante `src/utils/director-schema.ts`. El cliente vuelve a comprobarlos antes de aplicarlos. Las acciones canónicas, cambios de indicadores, evidencias, estrellas, sanciones y desenlaces pertenecen al motor. Los textos se renderizan como texto React.

La clave se lee únicamente en el servidor local de Vite mediante `server/openai.mjs`. `.env.local` está excluido de Git. La plantilla `.env.example` no contiene credenciales. Las consultas son potencialmente facturables. El servidor permite una consulta simultánea, hasta 24 solicitudes por minuto y 15 segundos de espera de OpenAI (18 segundos en el cliente).

Si falla la consulta, se guarda el relato local de respaldo. También puedes pulsar «Usar relato local» durante la espera. Las partidas y los relatos generados se guardan automáticamente. Las partidas guardadas de la versión anterior se migran al modo clásico.

`npm run preview` sirve el endpoint local junto a la compilación. Para publicar el juego en un servidor externo se necesita alojar el endpoint del servidor y añadir controles de acceso y límites de uso. La carpeta `dist` por sí sola no ejecuta la integración.

## Verificación

`npm test` comprueba:

- 6 personajes, 12 misiones y 36 alternativas completas.
- Las 108 rutas posibles de personaje, orden y alternativas, incluidos finales anticipados y los cinco perfiles.
- Resolución única de consecuencias diferidas, exclusividad de misiones, límites de indicadores, decisiones repetidas y cálculo de puntuación.
- Guardado, hidratación, reanudación y borrado en un almacenamiento de prueba.
- EcoHeat limpio, investigación leve, corrección financiada, reincidencia, detención y desbloqueo del modo ampliado.
- Esquemas del Director IA, rechazo de respuestas incorrectas y recuperación ante fallo de API.

También se ha verificado una partida de Tot Inclòs en el navegador con respuestas reales de OpenAI. Se generaron misiones, noticias, diálogo de investigación y detención y resumen final. Se recuperó un expediente tras recargar y se comprobó el respaldo local. Otra campaña ampliada completó las cuatro misiones con EcoHeat 0, incluyendo el evento inesperado y el desbloqueo de las misiones posteriores. El endpoint de generación de una misión adicional también devolvió una respuesta real válida.

## Limitaciones y posibles mejoras

Tot Inclòs ofrece una campaña de dos o cuatro misiones por personaje. Las alternativas generadas conservan las acciones y efectos de las plantillas. El Director IA utiliza OpenAI cuando está disponible y contenidos locales de respaldo. El mapa es interactivo y simplificado. El progreso se conserva en un único espacio de guardado local por navegador. El guardado depende de la disponibilidad de LocalStorage. La aplicación no incorpora un service worker para volver a abrir una versión desplegada sin conexión.

Futuras mejoras posibles:

- Más plantillas narrativas y acontecimientos con consecuencias a largo plazo.
- Campañas más largas y nuevos acontecimientos como evolución del diseño de esta primera versión.
- Retratos, escenarios y efectos sonoros definitivos.
- Ajustes de equilibrio a partir de las sesiones de juego del hackatón.
- Instalación como aplicación web progresiva con caché persistente opcional.
