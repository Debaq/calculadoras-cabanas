# Calculadoras de cabañas

**Abrir la app: https://debaq.github.io/calculadoras-cabanas/**

PWA con catorce calculadoras, una página para planear el terreno y un resumen del proyecto. Nueve casas: cabaña rectangular, tiny house con o sin ruedas, casa en el árbol, casa en A, container, domo, casa de troncos, palafito y yurta. Una bodega. Y cuatro comunes: escaleras y terrazas, clima y confort, agua, luz y estufa, y organización de la obra.

```sh
npm install
npm run dev       # desarrollo
npm test          # pruebas de cálculo
npm run build     # genera dist/, listo para cualquier hosting estático con HTTPS
npm run preview   # sirve dist/
```

- `src/comun`: lo que comparten todas las casas. `app.ts` (materiales, costos, cortes, guía, versiones, copias, impresión), `tres.ts` (vista 3D), `hoja.ts` (planos), `cortes.ts`, `suelo.ts` y `fundacion.ts` (resistencia y materiales de la fundación), `secciones.ts` (maderas y perfiles), `viga.ts` (flexión y deformación), `lateral.ts` (viento y sismo), `sismo.ts` (zona sísmica por comuna), `precios.ts` y `terreno.ts` (datos únicos para todas), `paneles.html` (pestañas de la derecha).
- `src/casa-a`, `src/container`, `src/domo`, `src/recta`: cada casa entrega su `modelo` (cálculo, sin pantalla), `planos`, `vista3d` y `ui`.
- `src/recta`: cabaña, tiny house, casa en el árbol, palafito y casa de troncos comparten todo. Sus páginas solo cambian `data-casa`, que elige modelos y límites.
- `src/yurta`, `src/escala` (escaleras y terrazas): usan `src/comun/sencilla.ts`, la pantalla para calculadoras sin aberturas editables.
- `src/elige`: «¿Qué casa me conviene?», compara las nueve casas.
- `src/faena`: modo obra, la etapa del día con piezas, revisión, notas y fotos.
- `src/obra`: tareas, calendario, compras, fletes y trámites. Lee los proyectos guardados.
- `src/confort`: capas, condensación, sol, aire y humedad. Las tablas de la norma chilena están en `norma.ts`, con su fuente.
- `src/comun/version.ts`: muestra la versión (commit y fecha, que pone Vite al compilar) y actualiza sola. Busca cambios al abrir, al volver a la app, al recuperar internet y cada 30 minutos. Recarga tras 5 s sin uso, nunca mientras se escribe, y vuelve a la misma pestaña.
- Un paso cuenta como hecho al cambiar un dato o tocar «Siguiente» (clave `pasos`), no por abrir la página. La estufa sin elegir se guarda con `est0`.
- «Usar esta» en la comparación abre la casa con su modelo, medida y cargas (`#e=` en `compartir.ts`).
- `src/comun/actual.ts` y `flujo.ts`: la casa actual (clave `actual`), las cinco etapas (crear el terreno, crear la casa, ponerla, poner lo demás, construir y mantener) y el paso que sigue. Todas las páginas parten con esa casa; elegir otra en cualquiera la cambia en todas, y mirar otro diseño no. Organizar la obra guarda por casa lo terminado y lo quitado (`obra.por`); Clima y confort, las capas, el rumbo y los recintos (`confort.por`). Pruebas: `test/actual.test.ts` y `node test/flujo.mjs URL carpeta [ancho]`.
- `resumen.html` y `src/resumen`: avance por etapas, presupuesto y pendientes de una casa. Usa los mismos cálculos de cada página, sin copiarlos. «Actualizar el presupuesto» suma instalaciones, calefacción, huerta y mano de obra en la casa; no cambia nada sin ese botón. Prueba: `node test/resumen.mjs URL carpeta [ancho]`.
- `src/resumen/precios.ts`: pestaña Precios, con los materiales de la casa, instalaciones, calefacción y huerta sin repetir y lo que más pesa primero. Baja una planilla CSV para cotizar y la carga de vuelta, con separador `;`, `,` o tabulación y en UTF-8 o Windows-1252. El estimado pone los precios de referencia de `src/elige/precios.ts` donde faltan en la casa y los de `src/instal/precios.ts`, `src/calor/precios.ts` y `src/huerta/precios.ts` en lo demás, que cambian con la medida e interpolan entre las conocidas (`src/comun/refes.ts`). Cada referencia lleva tienda y fecha, y se muestra siempre como estimativa (`origen` en `src/comun/precios.ts`). Prueba: `test/preciosin.test.ts`. Prueba: `test/cotiza.test.ts`.
- Personas y rumbo del frente se escriben una vez por casa (clave `hogar`): los comparten Clima y confort, Calefacción, Huerta y Agua, luz y estufa. «Pasar todo» de Mi terreno también escribe el rumbo.
- `src/comun/app.ts`: cada panel se arma solo cuando se ve; los demás quedan pendientes. Prueba: `node test/version.mjs carpeta`.
- `originales/`: los dos HTML de partida, sin cambios. Se abren solos con doble clic.
- `test/*.mjs`: recorridos en Chromium sobre `npm run preview` (`captura`, `interaccion`, `comun`, `lateral`, `recta`, `instal`, `etapa6`, `offline`). `paridad` compara dos versiones publicadas estado por estado.

Para agregar una casa: crear su `modelo`, `planos` y `vista3d`, y llamar a `calculadora({...})` de `src/comun/app.ts`.

## Viento y sismo

- Sismo: NCh433 Of.1996 mod. 2009 con DS 61. Método estático con el coeficiente máximo de la tabla 6.4 y 25 % de la sobrecarga de uso. Sin estudio de suelo se usa tipo E (4.2.2.4).
- Zona sísmica: tabla 4.1 por comuna entre Coquimbo y La Araucanía. El resto se leyó de los mapas de la norma; en el límite se tomó la zona mayor.
- Tablero clavado: SDPWS 2015, tabla 4.3A, según el manual de diseño en madera de la UC.
- Giro de la planta (cabañas, tiny, árbol, palafito y troncos): cada muro recibe lo peor entre la mitad del empuje y un techo rígido que gira. El sismo empuja en el centro de peso, con 10 % de excentricidad accidental (NCh433), y los muros resisten en proporción a su largo entero. En casa en A gira entre los dos faldones y en container entre las planchas de cada nivel. En domo y yurta, el corte del muro redondo sube por la puerta y la excentricidad (`anillo`).
- Uniones que llevan el empuje (cabio a muro, muro a piso o losa, viga de piso a maestra, maestra a pilote): `src/comun/fijaciones.ts`, ecuaciones de fluencia de la NDS 12.3 con densidad 0,45, factor 1,6 por viento o sismo y 0,83 en clavo diagonal. Perno a losa con hormigón de 7.500 psi de aplastamiento. La maestra se toma con dos pernos de 12 mm en doble corte.
- Uniones propias: punta del marco, altillo a par y conector de pie en casa en A (el pie suma el empuje del techo cargado); pernos M10 entre placas y placa de base en domo; fleje y tornillos de corona en yurta; cordón de esquina y unión entre pisos en container, con filete de 5 mm y electrodo de 415 MPa.
- Plancha de containers: cargas de ensayo de ISO 1496-1 con factor 1,5, reducidas por las aberturas. Una cara abierta en más de la mitad no cuenta. El piso y la mitad baja de cada nivel empujan directo abajo.
- Apoyos: poste enterrado del IBC 1807.3.2.1 o base que no vuelca, el mayor.
- Viento: la presión la escribe quien usa la app.
- **Falta la norma NCh432:2025.** Trae la tabla de viento por zona, que se compra en el INN. Con ella la app podría proponer la presión según el lugar.

## Materiales naturales

- Techo de paja, junquillo, totora u hojas (cabañas y casa en A): 40 kg/m² con 30 cm de espesor, listones cada 30 cm y 45° como mínimo.
- Colihue o quila: varas de 25 mm en muros, 13 kg/m² (supuesto). En la reja de la yurta, rigidez de 6.600 MPa (Universidad de Concepción, 2009), 650 kg/m³ (supuesto) y la compresión admisible escrita para la madera.
- Quincha: 4 cm de barro con paja sobre varas de 20 mm, por dentro de los muros o en ambas caras de los tabiques. 1.600 kg/m³ y la mezcla (0,8 m³ de tierra, 0,5 m³ de arena y 40 kg de paja por m³) son supuestos. El tablero exterior sigue tomando el sismo: no hay un corte admisible con respaldo para quincha sin tablero.
- La misma elección vale para la casa en A y el container (muros solo si el aislante va por dentro). Domo: varas por dentro. Yurta: estera de quila partida, 3 kg/m² (supuesto).
- Quila o colihue también en cielo, muros por dentro, tabiques, barrotes de baranda (30 mm cada 12 cm) y cerco del terreno.
- Cuero de 3 mm en la yurta: 3 kg/m² (supuesto).

## Tiny house con ruedas

- Ancho máximo 2,60 m y alto máximo 4,20 m: Resolución 1 de 1995 del MTT, según el manual de Vialidad de 2018. El largo máximo de un remolque no está confirmado; sobre 11 m la app pide revisarlo.
- Licencia clase B y registro desde 3.860 kg: Ley 18.290.
- Enganche: entre 10 y 15 % del peso total. En marcha, los muros resisten un empuje lateral de la mitad del peso que cargan.
- Peso del remolque supuesto: 95 kg por metro, 45 kg por metro de lanza y 90 kg por eje. Cada anclaje al suelo, 10 kN.

## Casa en el árbol

- Pernos: 10 kN admisibles por defecto. Es editable; manda el dato del fabricante. Ensayos publicados en roble ceden entre 13 y 20 kN en los modelos más chicos.
- Tronco: flexión en la base por viento o sismo sobre la casa, con 8 MPa admisibles para madera viva (supuesto).
- Viento en la copa: presión escrita, elipse de la copa y arrastre de 0,4 en pinos (Rudnicki, 2004, a 30 m/s) o 0,2 en hoja ancha (Vollsinger, 2005, a 25 m/s). Se suma al viento sobre la casa. Los coeficientes vienen citados en Frontiers in Forests and Global Change, 2021, 719813.
- 8 cm libres alrededor del tronco. Con dos o más árboles, uno fijo y los demás con soporte deslizante.
- Baranda de 1,10 m: cumple los 0,95 m de la OGUC 4.2.7 y el aumento a 1,10 m que el MINVU tiene en consulta.

## Agua, luz y estufa

- `src/instal/calculo.ts` calcula sin DOM; `ui.ts` toma la casa guardada y el calor de Clima y confort (`src/confort/base.ts`). Pruebas: `test/instal.test.ts` y `node test/instal.mjs URL carpeta`.
- `src/instal/guardado.ts`: la casa elegida va arriba en `instal` y las demás en `instal.por`, con la clave de la casa. Acepta versiones guardadas. Con fosa o energía compartida, la fosa, los drenes, los paneles, la batería y el inversor se calculan con las personas (`pmas`), el consumo (`wmas`) y la potencia (`dmas`) de las otras casas, sumados sin descuento por uso no simultáneo (supuesto). Lo compartido se compra en la casa de número menor (`cfos`, `cene`). Con pozo común, el estanque suma el consumo (`amas`); la bomba da el gasto máximo probable de todos los artefactos juntos (`qmas`) a la mayor altura que pide una casa (`hmas`), y se compra y consume electricidad en una sola (`cagu`). Cada casa lleva su propia tubería desde el pozo. Con un pozo en el mapa, «Pasar todo» cambia la red por estanque con bomba.
- Agua y desagüe: RIDAA (DS MOP 50), artículos 52, 88 y 97, anexos 3, 5 y 6-B. Fosa, drenes y pozo absorbente: DS 236 de 1926, artículos 8, 9, 25, 59 y 60.
- Electricidad: RIC 03 (caída de 3 % y 5 %, factor 0,35 sobre 3 kW) y RIC 10 (circuitos, puntos mínimos, diferencial de 30 mA).
- Energía propia: sol, agua, viento y generador se combinan; los paneles cubren lo que falte. Agua: 50 % de rendimiento total y hasta 10 % de roce en la tubería. Viento: distribución de Rayleigh, 20 % de rendimiento total y exponente 0,2 con la altura. Batería e inversor: 15 % de pérdida. Generador: 0,45 L por kWh. Son supuestos.
- Estufa: distancias y cañón del manual Línea Patagonia de Alcázar.
- Supuestos propios: 100 L de lodo por persona en dos años, fosa mínima de 2.000 L, metros de dren según terreno dentro de los 5 a 25 por persona del reglamento, 40 L de agua a 38 °C por persona, 20 % extra de roce por piezas, rendimiento solar de 70 %, leña con 4 kWh/kg y estufa al 70 %.

## Huerta, lluvia y gallinero

- `src/huerta`: `calculo.ts` (sin DOM), `datos.ts` y `ui.ts`. Pruebas: `test/huerta.test.ts` y `node test/huerta.mjs URL carpeta`.
- Lluvia, evapotranspiración y heladas: Open-Meteo (reanálisis ERA5), cinco años completos. Se envía el nombre del lugar o un punto redondeado a 0,01°. Sin datos se usa el reparto por mes de Pucón.
- Estanque: balance diario. Escorrentía de techos de la FAO (0,75 a 0,95; plástico 0,90; teja 0,75); paja 0,5 es supuesto. Se bota 1 L por m² en cada lluvia (supuesto).
- Riego: evapotranspiración de referencia, 30 mm de reserva en el suelo y goteo al 85 % (supuestos).
- Gallinas: 100 g de alimento, 0,25 L de agua y 0,6 huevos al día, y un nido cada 4 (INTA). 4 por m² de caseta, 25 cm de percha y 4 m² de patio son supuestos.
- Compost: mitad verde y mitad café, llenado a 2/3 y 5 a 6 meses (guía del Ministerio del Medio Ambiente). 0,35 kg de restos por persona al día y 0,5 kg/L son supuestos. Dosis: 3 kg por m², entre los 2 y 5 de la FAO.
- Rendimientos y consumo por persona de la huerta: supuestos para el sur de Chile.
- Calendario (`src/huerta/siembra.ts`): un mes sirve para sembrar si su temperatura media está en el rango del cultivo y, desde ahí, junta el calor que pide sin pasar por más heladas o calor de lo que aguanta. Clima: el bajado de Open-Meteo, o el de doce zonas medidas igual (2021 a 2025).
- Calor por cultivo: despejado de las fechas de la «Matriz de labores de cultivos por macro zonas» (Odepa, 2017) y ajustado. Tolerancia a heladas: grupos de Purdue HO-186 y FAO. Los rangos de temperatura, los almácigos y los 4 °C que gana el invernadero son supuestos. `test/siembra.test.ts` exige calzar con Odepa en 47 de 52 siembras y cosechas.
- Invernadero: poste empotrado con 0,8 de la presión del viento, y cabio con nieve; flexión admisible de 7 MPa más 15 %.
- En «Mi terreno»: gallinero y compostera a 20 m del pozo, gallinero a 8 m de la casa y huerta a 5 m de la fosa (supuestos).

## Calefacción

- Una sola decisión por casa: `fu` en la clave `calor` (`src/calor/fuente.ts`). Se elige en Calefacción o en Agua, luz y estufa y vale en las dos. Las otras casas van en `calor.por`; el clima es el de Mi terreno. Lo demás marcado queda como apoyo. Con estufa cohete, rusa, de campana, cocina o bomba de calor no se compra estufa de fierro ni cañón; la bomba de calor y los calefactores eléctricos suman sus circuitos y su consumo en Luz (12 horas al día a plena potencia, supuesto). Leña, pellet, gas, parafina y eléctrica se compran en Agua, luz y estufa. Lo guardado antes se interpreta: primero lo marcado en Calefacción y, si no hay, la estufa de Agua, luz y estufa. Pruebas: `test/fuente.test.ts` y `node test/calor.mjs URL carpeta`.

- Consumo al año: siempre el balance mensual de Calefacción (`faltaDe` en `src/calor/datos.ts`), también en Agua, luz y estufa y en la leñera de la huerta. El costo de cada fuente sale de `src/calor/energia.ts`: precio de la energía de la persona o, si falta, el de referencia con lugar y fecha. No cuenta el equipo.
- `src/calor`: `calculo.ts` (balance, sistemas y medidas, sin DOM), `fichas.ts` (pasos, origen de cada dato, advertencias y compras), `dibujos.ts` (cortes), `climas.ts` (climas de respaldo), `datos.ts` y `ui.ts`. `src/confort/termica.ts` entrega las pérdidas de la casa a esta página y a Agua, luz y estufa. Pruebas: `test/calor.test.ts` y `node test/calor.mjs URL carpeta`.
- Clima: temperatura media y sol global por mes, Open-Meteo (ERA5), cinco años. Sin clima bajado usa el de latitud más parecida entre los de `climas.ts`; sin lugar, Pucón 2021 a 2025.
- Sol sobre un plano: difusa mensual de Erbs, reparto por hora de Collares-Pereira y Rabl, cielo isótropo y suelo con 20 % de reflejo. Descuenta los cerros si la casa está puesta en Mi terreno.
- Balance: método mensual de ISO 13790. Inercia de 110 o 165 kJ/m²K, 60 W por persona y 2 W/m² de aparatos (supuestos).
- Muro Trombe: régimen medio con vidrio, cámara y muro, por 0,6 para repetir el 13 % que NREL midió en Zion (supone 12 °C de diferencia allá). Las rejillas no suman calor.
- Colector: medidas y rendimiento de Build It Solar; se cuenta 35 % en el año (supuesto). Invernadero: equilibrio medio, con 20 % del sol que pasa directo (supuesto).
- Cohete: Evans y Jackson. Campana: Peter van den Berg y Yasin Gach. Rusa: en proporción a una de 1.900 ladrillos. Cocina con muro y masa: 0,5 kW/m² y 40 °C (supuestos).
- Agua, aire y tierra: tubos enterrados, agua caliente con la estufa, piso radiante, bomba de calor con aire y con el suelo. El suelo sigue la onda anual de Kusuda; solo los tubos entran al balance, porque los demás reparten calor o usan electricidad. Rendimiento anual 2,7 con aire y 3,3 con el suelo (punto medio de lo medido por Fraunhofer ISE y Energy Saving Trust). Extracción del suelo según VDI 4640 y piso radiante según EN 1264.
- Lo marcado «Lo voy a hacer» pasa al costo de la casa (`B.cal`), a Organizar la obra y Modo obra (`Datos.ca`, tareas `k…` con rendimientos supuestos) y al dibujo de Mi terreno (`calor.tam`: campo de tubos, toma de aire y lo que va en el muro del sol).

## Respaldo, calendario y costo de la huerta

- `src/comun/respaldo.ts`: un archivo con todo lo guardado. Al cargar se aceptan solo claves conocidas y texto sin signos de HTML; manda el archivo, y se conservan las versiones y precios que solo están en el equipo. Se puede deshacer. Pruebas: `test/respaldo.test.ts` y `node test/respaldo.mjs URL carpeta`.
- La huerta pertenece a una casa (`huerta.casa`). «Organizar la obra» suma sus tareas solo a esa casa (`src/huerta/datos.ts`). Las horas por tarea son supuestos editables.
- «Sumar al costo de la casa» escribe `B.hue` en el presupuesto de la casa. Los fletes no incluyen la huerta.

## Terreno en pendiente y palafito

- La pendiente vale para todas las casas sobre pilotes o postes. `src/comun/ladera.ts` calcula el alto de cada apoyo; las casas de `recta` tienen su propia versión en `modelo.ts`. Con losa o dados sin piso, avisa que hay que cortar una plataforma.
- Cada pilote tiene su alto. El empuje de costado se reparte según la rigidez: sin tensores, los más cortos toman casi todo. El corto se revisa con su propio peso, que es menor.
- El terreno baja en un solo sentido y parejo. No se revisa el deslizamiento de la ladera; sobre 33 % la app pide un especialista.
- Oleaje y corriente: FEMA CCM, con coeficiente 1,75 en pilotes redondos y 2,25 en cuadrados, y ola rota de 0,78 de la profundidad.
- Supuesto propio: el agua socava dos veces el diámetro del pilote. Tsunami, hielo y choque de objetos no se calculan; la sección Agua explica el riesgo.

## Mi terreno
- `lugar.html` es un asistente por pasos y sirve a tres etapas, según el `#`: sin nada, el terreno (deslinde; alturas y objetos; suelo y clima); `#casa`, ponerla (ubicar, sol); `#equipos`, lo demás (equipos, resumen). Los pasos están en `TRAMO` (`src/lugar/ui.ts`). El mapa queda fijo, los controles van en una hoja con su propio desplazamiento y, mientras se dibuja o se edita algo, solo se ve eso. Sin una casa creada no se pone ninguna en el mapa.
- Único lugar donde se escribe dónde se construye (`src/lugar/zona.ts`). Claves: `terreno` (comuna, punto, altura, zonas, pendiente, árboles, agua, otras cosas, acceso, suelo, viento, nieve) y `clima` (cinco años de Open-Meteo). Las demás páginas lo leen con `comun/terreno.ts`, `comun/clima.ts` y la caja de `comun/milugar.ts`; ninguna lo pregunta.
- Al fijar el punto se piden comuna (Nominatim; si falla, Photon) y clima con altura, con el punto redondeado a 0,01°. En comunas con franjas, la zona térmica sale de la altura y la longitud. A menos de 2 km no se baja de nuevo. Sin internet basta escribir la comuna.
- Cambiar una carga la actualiza en las casas guardadas que seguían al terreno; la puesta a mano en una casa se conserva.
- La pendiente sale de las alturas: un plano ajustado a 80 m alrededor del punto marcado o, con el deslinde cerrado, de la casa elegida; las esquinas medidas mandan. En cinco aeropuertos ese plano da a lo más 9 % (medido el 28-12-2026), por eso no se usan distancias menores. Un lugar buscado por nombre no la mide, porque es el centro del pueblo. La escrita a mano manda hasta que se borra. Sobre 12 % (`CERRO`, criterio propio) cuenta como terreno en pendiente en la comparación de casas.
- Árboles, orilla o inundación, acceso y otras cosas los describe la persona, y pueden darse juntos. El alto de los árboles da la sombra desde el deslinde. «Otras cosas» solo sale en el resumen. Lo guardado con la lista antigua (`ter`, `sitio.arb`) se interpreta al leer.
- Lo que ya hay (`sitio.cosas`, `src/lugar/cosas.ts` y `editor.ts`): cauces con un ancho por punto, rocas como bloques, árboles y cascadas. Rocas y árboles dan sombra a la casa, a los paneles y en Calefacción; el árbol, tupido todo el año (supuesto). La casa queda a `rag` metros del agua (10 de partida, supuesto) y a 1 m de rocas y copas. Fosa, gallinero y compostera, a 20 m del cauce, igual que del pozo. Avisa si un árbol alcanza la casa al caer.
- GPS caminando: descarta lecturas con más de 15 m de error, promedia cada 4 m y quita desvíos menores a 1,5 m. Solo funciona con la pantalla encendida.
- Alto con el celular (`src/lugar/alto.ts`): distancia y dos ángulos, con la cámara o el canto, o por la sombra. El error que muestra supone 1° en cada ángulo.
- Alturas medidas (`sitio.niv`): corrigen el relieve hasta 40 m alrededor (supuesto). El del mapa queda en `sitio.crudo` y vuelve al borrarlas. Pruebas: `test/cosas.test.ts` y `node test/cosas.mjs URL carpeta [ancho]`.
- Viento, nieve y suelo no salen del mapa: se escriben.
- Medidas: metros locales en el elipsoide WGS84 (`src/lugar/exacto.ts`, `v: 2` en la clave `sitio`; lo anterior se ajusta al abrir). UTM por serie de Krüger, con ida y vuelta bajo 1 mm. Los largos son en el suelo: en UTM cambian hasta 0,1 % según la distancia al centro del huso.
- `src/lugar/medidas.ts`: cotas, medir, GPS promediado y punto exacto por coordenadas, medida y rumbo, dos medidas o pasos de 1 cm a 10 m. Una cota queda atada a la esquina, lado, casa o equipo que mide. `src/lugar/plano.ts`: plano de ubicación. Pruebas: `test/exacto.test.ts` y `node test/cotas.mjs URL carpeta [ancho]`.

- `src/lugar`: `calculo.ts` (sin DOM), `alturas.ts` (mapa de alturas), `casa.ts` (trae la casa guardada), `vista.ts` (3D) y `ui.ts`. Pruebas: `test/lugar.test.ts` y `node test/lugar.mjs URL carpeta`, que necesita internet.
- Buscador: `src/lugar/buscador.ts`. Photon (OpenStreetMap), con el centro del mapa redondeado a 0,1°; si falla, Open-Meteo. También acepta coordenadas.
- Mapa: Leaflet con imágenes y nombres de Esri, o calles de OpenStreetMap. Alturas: Terrain Tiles de AWS, con un dato cada 30 m aproximadamente; quedan guardadas para usar sin internet. Las alturas medidas en las esquinas reemplazan a las del mapa.
- Varias casas: hasta 12, del mismo tipo o de tipos distintos. `sitio.lote` las guarda todas y `sitio.act` dice cuál es la elegida, que también queda en `casa`, `c`, `az`, `man`, `medi` y `esq`. La clave de una casa es la letra de su calculadora, `letra:id` para una versión guardada, o `M` a mano. Entre casas sueltas se piden 6 m de partida, supuesto propio, de 0 a 50 m. Dos casas que se tocan (5 cm de holgura) cuentan como pareadas y no se les pide distancia; «Parear» alinea los frentes, y las redondas no se parean. Las pareadas se mueven y giran como un bloque, y «Buscar el mejor lugar» busca espacio para todas; «Acercar» las separa. «Acercar» deja la casa elegida a los metros pedidos de otra (de 0,1 a 50, 2 de partida), de muro a muro y sin girarla, por el lado en que ya está o el más cercano donde quepa; esa distancia (`cer`) reemplaza a la mínima en sus avisos. La sombra de una sobre otra usa su planta y su altura, vista desde el centro de la casa. Prueba: `node test/varias.mjs URL carpeta [ancho]`.
- Equipos por casa: `sitio.eq` son los comunes. Cada casa guarda en `suyo` los grupos que tiene aparte y en `pro` dónde están; todo parte común. La electricidad (empalme, paneles, generador y turbinas) es un solo grupo: se comparte o se aparta completa. Los avisos revisan los comunes y los de cada casa. «Pasar todo» escribe Agua, luz y estufa de cada casa puesta; dos casas con el mismo proyecto comparten registro.
- Ampliación: cabañas y tiny house fija de marco, sobre pilotes o losa y sin muro grueso. `ampliar` crea un proyecto con `ant`, la casa a la que se pega por atrás (puede tener su propio `ant`). Ancho, muros, techo, aleros y apoyo (`IGUAL`) salen de ella. El muro del frente queda fuera del largo y no se construye; las aberturas en `F` son el paso. Los pilotes nuevos parten a un ancho de base de la casa. `modelo` revisa la casa que ya está con ese muro abierto y contado a la mitad para cada parte. Mi terreno usa `entera`; Confort y Agua, luz y estufa suman las partes en `casaR`; Organizar la obra cuenta solo la nueva. Los pernos de unión cada 60 cm son un supuesto.
- Muro compartido: cabañas, tiny house fija y palafito guardan `mcI` y `mcD` (`no`, `pone`, `usa`). «Compartir el muro» en Mi terreno los escribe en los dos proyectos o versiones; construye la casa de número menor. Pide proyectos distintos, mismo largo, terraza, alto y grueso, y ninguna abertura ahí. La que lo construye pone marco, tablero y aislante; ninguna pone forro ni membrana, y cada una termina su cara. Ese muro frena la mitad para cada casa, y su marco y su fundación cargan también el techo de la vecina, supuesta igual (supuesto). Cada casa cuenta sus propios pilotes o losa. Confort lo toma sin pérdida de calor.
- Bodega en el terreno: ocupa lugar, da sombra, se puede parear y cuenta como una de las 12, pero no lleva agua, fosa, energía ni huerta. Esos equipos se reparten solo entre las casas.
- Mejor lugar: pendiente 40 %, sol del día más corto 35 %, que no sea un bajo 15 % y cercanía al acceso 10 %. Los pesos son un supuesto.
- Sol: hora solar y cielo despejado. Cuenta cerros hasta 7 km, lomas cercanas y, si se indican, árboles en el deslinde. La luz por las ventanas descuenta aleros, techo de la terraza y tabiques con sus puertas cerradas; en container y domo no cuenta aleros.
- Distancias supuestas: generador a 6 m de la casa, torre de viento a su propia altura de la casa y del deslinde, fosa a 20 m del pozo.

## Casa de troncos

- Asentamiento de 6 % del alto, según ICC 400. Holgura sobre puertas y ventanas, tabiques con junta deslizante y soportes ajustables en los pilares.
- Supuestos propios: 6 kN por barra entre hiladas, coeficiente R = 2 ante sismo y 500 kg/m³.

## Bodega

- `bodega.html`: el motor de `src/recta` con `guarda` distinto de `no`. Letra `G`, clave `bodega`. Cuatro modelos: herramientas, taller, leñera cerrada y carga pesada sobre losa.
- Carga del piso según lo que se guarda: cajas y sacos livianos 6 kPa, mercadería pesada 12 kPa (NCh1537.Of86, tabla 3); leña apilada hasta 1,5 m, 9 kPa, a 600 kg por estéreo (FAO, pino radiata parcialmente seco, 550 a 650); herramientas 3 kPa, supuesto. Se puede cambiar de 1,5 a 15.
- Sismo: 50 % de lo guardado, en vez del 25 % de una casa (NCh433, 5.5.1).
- El tablero de 18 mm del piso se revisa entre vigas, con 5 MPa a flexión y 4.500 MPa de rigidez (supuestos) y flecha de L/360. Si no alcanza, la corrección junta las vigas hasta 30 cm.
- Sin aislante, forro, piso terminado ni barrera de vapor; el tablero de los muros queda y frena el viento y el sismo. No comparte muro ni se amplía.
- Aparece en Mi terreno, Organizar la obra y Modo obra. No aparece en Confort, Agua, luz y estufa, Calefacción, Huerta, Mantención ni en la comparación de casas. En la obra, las horas de faena, electricidad y repisas son supuestos.
- Pruebas: `test/bodega.test.ts` y `node test/bodega.mjs URL carpeta [ancho]`.

## Yurta

- El techo es un cono: los cabios comprimen la corona y el cable toma el empuje del muro, con un tercio de la rotura del cable.
- Supuestos propios: forma 0,7 para el empuje del viento y 0,8 para el levante.
- Nieve a un solo lado: un sector de 90° con toda la nieve, que baja a cero en 22,5° por lado (ASCE 7-10, 7.6.1 y 7.6.4). Carga pareja, sin acumulación en el borde. Se revisan los cabios, tomados con giro impedido en la corona, y la corona que se ovala. Con pilares interiores no se aplica.

## Escaleras y terrazas

- OGUC 4.2.7 y 4.2.11: baranda de 0,95 m o más desde 1 m de altura, con 50 kg por metro, barrotes que no dejen pasar 12,5 cm, huella de 28 cm o más y contrahuella entre 13 y 18 cm. Para el paso cómodo, dos contrahuellas más una huella entre 60 y 64 cm.
- La zanca recortada se calcula solo con la madera que queda bajo el recorte.
- Supuestos propios: 2,2 kN por perno de 12 mm en el larguero y una pisada de 1,35 kN por peldaño.

## Organización de la obra

- Las horas por unidad son supuestos propios para gente con práctica básica. Se editan en la app.
- Una tarea empieza cuando terminan las anteriores y hay gente libre. Descuenta feriados de fecha fija y Semana Santa; no los que se mueven.
- Fletes: el mayor entre peso y volumen. El volumen supone 10 cm de aislamiento y 900 kg/m³ para el resto.

## Publicación

Cada commit en `main` corre las pruebas y, si pasan, publica en GitHub Pages (`.github/workflows/publicar.yml`). La app abierta se actualiza sola.
- `npm run recorridos` corre todos los recorridos de navegador sobre `dist` (antes, `npm run build`; usa Chromium en `/usr/bin/chromium`). GitHub los corre antes de publicar: si uno falla dos veces, no publica.

## Accesibilidad

- `src/comun/acceso.ts` va en todas las páginas: pestañas con flechas, Inicio y Fin; zonas que se desplazan alcanzables con Tab; cada dibujo toma el nombre de su lámina o sección. El 3D gira con las flechas.
- `node test/acceso.mjs URL carpeta [páginas]` revisa cada página y pestaña a 360 y 1300 px con axe-core (WCAG 2.2 AA) y prueba el teclado.

## Pasar datos y versiones

- `src/comun/versiones.ts`: cada parte (terreno, cada casa, huerta, obra, precios…) lleva la lista de revisiones por las que pasó. Al recibir datos se toma la que viene después; si cambió en los dos lados, se pregunta y la descartada queda como versión. No depende de la hora de los equipos.
- `src/comun/pasar.ts` y `cuadros.ts`: todo se comprime y se reparte en QR de 400 bytes que se van turnando; el otro equipo los lee con la cámara. Sin internet ni servidor. Las fotos de la obra y las versiones anteriores del terreno no pasan.
- Falta probar en teléfonos reales, sobre todo con cámaras simples y en iPhone.
- Lector de QR: [jsQR](https://github.com/cozmo/jsQR), Apache 2.0.

## Licencia

MIT. Ver `LICENSE`. Los resultados son de anteproyecto: la estructura definitiva la calcula un profesional.

## ¿Qué casa me conviene?

- Usa los modelos de cada calculadora (`src/elige/casas.ts`). Alarga o acorta el más parecido a los m² pedidos, solo si su estructura resiste.
- Costo: lista de materiales por precio. Manda el precio de la persona; si no hay, el de referencia de `src/elige/precios.ts` (marcado `t` si se vio en tienda el 26-12-2026; los demás son estimados). Baño, cocina, agua y electricidad se suman igual a todas y se sacan de la lista del container.
- Plazo: `programa()` de la obra, con las horas por 1,5 sin experiencia y por 0,8 con un maestro. Supuesto propio.
- Leña: balance mensual de Calefacción con las capas de partida de cada casa y el clima elegido (Open-Meteo, 2021 a 2025).
- Dificultad: criterio propio, en `DIF`.

## Modo obra

- Las etapas y fechas son las de «Organizar la obra» y comparten lo terminado (`obra.hecho`).
- Los textos de cada etapa están en `src/faena/pasos.ts`; ahí mismo se dice qué cortes y materiales lleva. `test/faena.test.ts` exige que ninguna pieza quede sin etapa.
- Horas: se anotan por día, personas y horas de cada una (`bitacora`, `hr`). Avance compara lo real con lo previsto en las etapas terminadas, ajusta en la misma proporción las que faltan (`obra.r`) y baja un CSV con las horas por unidad.
- Las notas van en `bitacora` (entra al respaldo). Las fotos van en IndexedDB, `cabanas-fotos`, y no entran al respaldo.

## Medidas: lo principal primero

- Una casa nueva muestra modelo, tamaño, resultados y avisos; el resto queda en una lista con su valor y se abre al tocarlo. Quien ya tenía un proyecto ve todos los detalles. La elección se guarda en `vista` (`src/comun/app.ts`).
- El 3D tiene vista interior en casa en A, domo, cabañas y yurta: solo se dibujan las caras que miran a la cámara. `Cara.tras` cambia el orden al mirar desde el fondo.
- `node test/simple.mjs URL [páginas]` recorre ambas cosas a 360 y 1300 px.

## Compras de la obra

- `src/gastos`: `calculo.ts` (compras contra presupuesto, sin DOM) y `ui.ts` (pestaña Compras de Modo obra y ventana para anotar). Se guardan en `gastos`, por casa, y entran al respaldo.
- El presupuesto es el de la calculadora (`src/comun/presupuesto.ts`). Sin precio propio usa el de referencia (`src/elige/precios.ts`), solo si la moneda es `$`. Sin mano de obra escrita usa la de Organizar la obra.
- Lo que falta de un material es la cantidad pendiente al precio pagado. Si alguna compra no dice cantidad, se descuenta la plata. «Con esto alcanza» lo deja en cero. «Terminaría en» no suma imprevistos.
- Pruebas: `test/gastos.test.ts` y `node test/gastos.mjs URL carpeta [ancho]`.

## Compartir y cuidar

- `src/comun/enlace.ts` mete el proyecto comprimido en la parte `#c=` del enlace, que no llega a ningún servidor. `qr.ts` dibuja el código y `compartir.ts` las ventanas. Lo que llega pasa por `sana` de cada casa; el proyecto propio queda como versión.
- `mantencion.html` y `src/cuidado`: tareas según techo, muros, apoyo, estufa y desagüe de la casa guardada, con próxima fecha y `.ics`. Se guarda en `cuidado`. Los plazos son guía de oficio.
- Pruebas: `test/enlace.test.ts`, `test/cuidado.test.ts` y `node test/compartir.mjs URL carpeta [ancho]`, que lee el QR con `zbarimg`.

## Muebles, pendiente y fletes

- `src/comun/muebles.ts` ubica muebles de ejemplo contra los muros sin tapar puertas, pasos ni ventanas. Lo usan cabañas y yurta en la vista interior y en la planta. No entran a la lista de materiales.
- Terrazas: `desn` y `bajaA` dan el alto de cada poste; el pie de la escalera cae donde está el suelo y desde ahí se reparten las contrahuellas. `h` se mide donde el terreno está más alto.
- Fletes: `CARGA` en `src/obra/calculo.ts` da kg y m³ por unidad de huerta y calefacción. Son supuestos.

## Muros gruesos y techo vivo

- Muros gruesos en cabaña y tiny house sin ruedas: fardo de paja, adobe, tierra apisonada y piedra, en «Muros por fuera». Van por fuera del marco, sobre losa con borde más ancho y sobrecimiento de 30 cm, hasta el alto de los muros largos. Arriba sigue tabla.
- El marco carga el techo. En un sismo cada muro grueso resiste a lo largo lo que él mismo pesa (25 kPa en tierra, 50 en piedra) y de través empuja al marco con la mitad de su peso.
- Pesos (supuestos): fardo 110 kg/m³, adobe 1.700, tierra apisonada 2.000, piedra 2.400. Alto máximo 10 veces el espesor, amarras cada 60 cm y alero de 30 cm más que el muro (supuestos).
- Fardos: 20 % de humedad como máximo y revoque de barro de 25 a 51 mm (IRC, apéndice de fardos).
- Techo vivo en las casas rectangulares: 120 kg/m² mojado con 10 cm de sustrato (proveedores: 100 a 125), de 3° a 20°, con tablero de 18 mm sobre cámara ventilada. No cuenta como aislante.
- En Clima y confort: adobe 0,8 W/mK, tierra apisonada 1,1, piedra 2,3, sustrato 1,0 y fardo 0,06 (supuestos). Por fuera del aislante guardan poco calor para el interior.
- En los fletes no viaja la tierra del adobe ni la del tapial: sale del terreno.
- Pruebas: `test/natural.test.ts` y `node test/natural.mjs URL carpeta`.

## Construir con lo que hay

- `con-lo-que-hay.html`: se anotan maderas, tubos, troncos, puertas, ventanas y tableros, y la página prueba cabaña, casa en A, tiny house fija, yurta y domo (y troncos, si hay).
- Por cada casa prueba tamaños de 10 a 50 m² y las secciones que hay, corrige la estructura y se queda con la que deja menos por comprar según los precios de referencia. Sin superficie pedida propone la más grande a la que le alcanza el 80 % de la madera (criterio propio).
- Una puerta o ventana se usa si difiere hasta 60 cm de la del modelo; conserva su borde de arriba.
- «Abrir esta casa» lleva la lista a la calculadora: sus materiales van en «Ya lo tienes» y salen de la compra y del plan de cortes. El proyecto que había queda en Proyectos.
- Pruebas: `test/tengo.test.ts` y `node test/tengo.mjs URL carpeta`.

## Muebles y altillos

- `src/muebles`: `modelo.ts` (sin DOM), `planchas.ts` (cortes de tablero), `planos.ts`, `vista3d.ts` y `ui.ts`. Cada pieza es una caja con su medida real; de esa lista salen el 3D, los planos, los cortes y las compras. Se guarda en `muebles`.
- Camarote según 16 CFR 1213: baranda 13 cm o más sobre el colchón, abertura de hasta 38 cm y cama de arriba desde los 6 años. Baranda del altillo de 0,95 m, OGUC 4.2.7.
- Supuestos: 100 kg por persona, el doble al sentarse de golpe en largueros y viga central; en listones el colchón reparte la carga en 0,60 × 0,40 m; terciado de 6 MPa y 6.000 MPa; en repisas la flecha se duplica por carga permanente.
- Pruebas: `test/mobiliario.test.ts` (ninguna pieza se mete en otra, nada flota, todo llega a los cortes) y `node test/muebles.mjs URL carpeta`.

## Distribución de domo y yurta

- `src/comun/redonda.ts` reparte baño y dormitorios al fondo del círculo. Un ambiente sirve si caben sus muebles. Los tabiques entran a materiales, cortes, peso, armado y organización de la obra.

## Calefacción dentro de la casa

- Calefacción guarda en `calor.dentro` las medidas de lo elegido. `src/comun/calor3d.ts` lo lee y `src/comun/muebles.ts` lo ubica primero, con la medida calculada; si no cabe, lo dice bajo el dibujo.
- Prueba: `test/calor3d.test.ts` y `node test/calor3d.mjs URL carpeta`.

## Uniones

- `src/uniones`: `fichas.ts` (qué uniones lleva cada casa, según sus piezas y materiales, sin DOM), `dibujos.ts` (perspectiva en SVG) y `ver.ts` (ventana). Salen en Armado, Modo obra y la impresión. Pruebas: `test/uniones.test.ts` y `node test/uniones.mjs URL carpeta`.
- Clavos: tabla R602.3(1) del IRC, con el clavo chileno igual o más grueso (90 × 3,9, 75 × 3,5 y 65 × 3,1 mm). Clavo en diagonal: manual de CORMA.
- Larguero y postes de baranda: DCA 6 del American Wood Council. Perno a la punta de la pieza: 7 diámetros en tracción (NDS).
- Cada fijación dice su origen. Se calculan: cabio con tirante, larguero, postes de baranda y las que llevan el empuje de viento y sismo (`M.fij`): si la tabla no alcanza, la ficha sube la cantidad.
