# Gegevens dashboard 3-30-300 Zuid-Holland (openbare versie)

Deze map bevat de vooraf berekende gegevens die het dashboard 3-30-300 ophaalt als het
HTML-bestand los wordt geopend (bijvoorbeeld na delen via Teams). Op een server gebruikt het
dashboard de map `data/` naast het HTML-bestand.

| Bestand | Inhoud | Bronnen |
|---|---|---|
| `zuid-holland.json` | per buurt de CBS-kerncijfers, het aantal woningen (BAG), de 300 (looproute naar groen), de gemeenten, de gemeentegrenzen en de wijknamen | CBS Kerncijfers wijken en buurten 2024, CBS Wijk- en buurtkaart 2026, BAG, eigen berekening |
| `zuid-holland-parken.json` | parken en ander openbaar groen voor de 300 | BRT TOP10NL (Kadaster), OpenStreetMap |
| `gemeenten/GMxxxx.json` | per gemeente de vormen van de buurten en de isochronen (5 minuten lopen naar groen) | CBS Wijk- en buurtkaart, eigen berekening met OpenStreetMap en TOP10NL |

## Niet in deze openbare versie

- **De 3 (bomen in zicht) en de 30 (boomkroon).** Die komen uit bronnen die niet openbaar zijn,
  zoals het gekochte bomenregister van NEO en BKB 2024. De velden `bomen_hist`, `bomen_bron`,
  `kroon500_hist` en `kroon500_gem` zijn daarom leeg.
- **De gegevens per woning (`woningen/`).** Die bevatten per pand waarden uit dezelfde niet-openbare bronnen.

## Bronvermelding en licenties

- CBS, Kerncijfers wijken en buurten en Wijk- en buurtkaart, CC BY 4.0
- Kadaster, BAG (CC0) en BRT TOP10NL (CC BY 4.0), via PDOK
- © OpenStreetMap-bijdragers, Open Database License (ODbL). De looproutes, ingangen en isochronen
  zijn afgeleid van OpenStreetMap en vallen daarmee onder de ODbL.
