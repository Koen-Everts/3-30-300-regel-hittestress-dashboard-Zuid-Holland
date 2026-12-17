# 3-30-300-regel-hittestress-dashboard-Zuid-Holland

Dashboard 3-30-300 en hittestress voor de provincie Zuid-Holland, versie 17-12-2026 e.

## Dashboards

| Bestand | Kaart | Met gebruikershandleiding |
|---|---|---|
| `huidige-versie-dashboard-3D-Cesium-combinatie-rekenregels.html` | 3D (Cesium) | nee |
| `huidige-versie-dashboard-3D-Cesium-combinatie-rekenregels-met-gebruikershandleiding.html` | 3D (Cesium) | ja |
| `huidige-versie-dashboard-2D-Leaflet-combinatie-rekenregels.html` | 2D (Leaflet) | nee |
| `huidige-versie-dashboard-2D-Leaflet-combinatie-rekenregels-met-gebruikershandleiding.html` | 2D (Leaflet) | ja |

**Leesbare versie (17-12-2026 d):** `huidige-leesbare-versie-dashboard-3D-Cesium-3-30-300.html` is een eenvoudiger
3D-dashboard in één leesbaar HTML-bestand (ongeveer 1.250 regels), gebouwd op het voorbeeldscript met Cesium, PDOK en de 3D BAG.
Het bevat gemeente, wijk en buurt kiezen, de cijfers per gebied, de normen, hittestress, woning zoeken en een uitleg.

Elk dashboard is één leesbaar HTML-bestand (630 tot 745 regels). De leesbare code en opmaak staan in de map `code/`
(`code/css/` en `code/js/`). Het HTML-bestand laadt die via jsDelivr, vast op commit `e0b684d` (de versie van 17-12-2026 e), met GitHub Pages
als reserve. De instellingen staan bovenaan in `code/js/<dashboard>/2-dashboard.js` (DEEL A).

Het dashboard haalt de gegevens op uit de map `data/` naast het bestand. Staat die map er niet, dan haalt het de
gegevens uit de map `data/` van deze repository.

## Openbare versie

In deze repository staan alleen openbare gegevens (zie `data/README.md`). De 3 (bomen in zicht),
de 30 (boomkroon) en de gegevens per woning staan er niet in, omdat ze uit bronnen komen die niet
openbaar zijn. Met de gegevens uit deze repository toont het dashboard daarom een melding, geen
totaalscore en kleurt het de buurten op de 300. De volledige cijfers staan in het dashboard op de
server van de provincie.
