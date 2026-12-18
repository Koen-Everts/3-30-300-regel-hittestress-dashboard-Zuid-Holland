# 3-30-300-regel-hittestress-dashboard-Zuid-Holland

Dashboard 3-30-300 en hittestress voor de provincie Zuid-Holland, versie 18-12-2026 b.

## Dashboards

Elk dashboard is één leesbaar HTML-bestand van minder dan 2000 regels, met de opmaak en de code erin.
Alleen bibliotheken komen van internet: Cesium (3D), MapLibre (2D), GeoTIFF.js, togeojson, JSZip en shpjs.

| Bestand | Kaart | Regels |
|---|---|---|
| `huidige-leesbare-versie-dashboard-3D-Cesium-3-30-300.html` | 3D (Cesium) | 1.785 |
| `huidige-leesbare-versie-dashboard-3D-Cesium-3-30-300-met-gebruikershandleiding.html` | 3D (Cesium), met welkomstscherm en rondleiding | 1.891 |
| `huidige-leesbare-versie-dashboard-2D-MapLibre-3-30-300.html` | 2D (MapLibre) | 1.701 |
| `huidige-leesbare-versie-dashboard-2D-MapLibre-3-30-300-met-gebruikershandleiding.html` | 2D (MapLibre), met welkomstscherm en rondleiding | 1.807 |

Wat erin zit: gemeente, wijk en buurt kiezen, de buurten gekleurd op 3-30-300, de cijfers per gebied, de buurten
met de laagste score, een woning zoeken of aanklikken, hittestress (RIVM), de normen en "Groen vanaf" aanpassen
en een uitleg. De instellingen staan bovenaan het programma (deel 1).

## GIS-standaarden en formaten

| Standaard | Gebruik in het dashboard |
|---|---|
| WMTS | achtergrondkaarten en luchtfoto (PDOK), eigen tegellagen |
| WMS | kadastrale kaart (PDOK), eigen kaartlagen |
| WCS | hitte-eiland (RIVM), eigen rasters zoals de hoogte (AHN) |
| WFS | eigen vectorlagen als GeoJSON of als GML, bijvoorbeeld Natura 2000 |
| GeoJSON | buurten en gemeenten (`data/`), BAG-panden, eigen bestanden |
| GML | antwoorden van een WFS en eigen bestanden |
| KML en KMZ | eigen bestanden |
| Shapefile | eigen bestanden (zip, of .shp met .dbf en .prj) |
| COG | eigen rasters via internet of als bestand |

Op het tabblad **Eigen lagen** voeg je een bestand of dienst toe. Vectoren en rasters worden per buurt
geanalyseerd (aantal, lengte, bedekking of gemiddelde waarde) en je kunt de buurten erop kleuren.

## Gegevens

Het dashboard haalt de gegevens op uit de map `data/` naast het bestand. Staat die map er niet, dan haalt het de
gegevens uit de map `data/` van deze repository. Daarin staan alleen openbare gegevens (zie `data/README.md`).

## Openbare versie

De 3 (bomen in zicht), de 30 (boomkroon) en de gegevens per woning staan niet in deze repository, omdat ze uit
bronnen komen die niet openbaar zijn. Met de gegevens uit deze repository toont het dashboard daarom een melding,
geen groenscore en kleurt het de buurten op de 300. De volledige cijfers staan in het dashboard op de server van
de provincie.
