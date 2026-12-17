# 3-30-300-regel-hittestress-dashboard-Zuid-Holland

Dashboard 3-30-300 en hittestress voor de provincie Zuid-Holland, versie 17-12-2026 c.

## Dashboards

| Bestand | Kaart | Met gebruikershandleiding |
|---|---|---|
| `huidige-versie-dashboard-3D-Cesium-combinatie-rekenregels.html` | 3D (Cesium) | nee |
| `huidige-versie-dashboard-3D-Cesium-combinatie-rekenregels-met-gebruikershandleiding.html` | 3D (Cesium) | ja |
| `huidige-versie-dashboard-2D-Leaflet-combinatie-rekenregels.html` | 2D (Leaflet) | nee |
| `huidige-versie-dashboard-2D-Leaflet-combinatie-rekenregels-met-gebruikershandleiding.html` | 2D (Leaflet) | ja |

Elk dashboard is één HTML-bestand. Het haalt de gegevens op uit de map `data/` naast het bestand.
Staat die map er niet, dan haalt het de gegevens uit de map `data/` van deze repository.

## Openbare versie

In deze repository staan alleen openbare gegevens (zie `data/README.md`). De 3 (bomen in zicht),
de 30 (boomkroon) en de gegevens per woning staan er niet in, omdat ze uit bronnen komen die niet
openbaar zijn. Met de gegevens uit deze repository toont het dashboard daarom een melding, geen
totaalscore en kleurt het de buurten op de 300. De volledige cijfers staan in het dashboard op de
server van de provincie.
