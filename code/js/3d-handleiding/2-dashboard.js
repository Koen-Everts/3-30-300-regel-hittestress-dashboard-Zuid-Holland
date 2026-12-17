// #####################################################################
//
//   DEEL A: INSTELLINGEN
//
//   Dit deel kun je aanpassen zonder programmeerkennis. Elke laag staat
//   op een eigen regel tussen { en }. Wil je een laag toevoegen?
//   Kopieer dan een bestaande regel en pas de naam en het webadres (url)
//   aan. Let op dat je de komma's en aanhalingstekens laat staan.
//
//   aan: true   = laag staat aan bij het openen van de pagina
//   aan: false  = laag staat uit bij het openen van de pagina
//
// #####################################################################

// =====================================================================
//  1. ONDERGROND (quantized-mesh terrein)
//     Dit bepaalt de hoogte van de grond: zonder terrein zou de kaart
//     helemaal plat zijn. Hier gebruiken we het Digitaal Terreinmodel
//     van het Kadaster (via PDOK).
//     Elke server die de quantized-mesh standaard volgt werkt hier.
//     De URL wijst naar de map waarin layer.json staat.
// =====================================================================
const TERREIN_URL = 'https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1/collections/digitaalterreinmodel/quantized-mesh';

// =====================================================================
//  2. KAARTTEGELS (worden over het terrein gedrapeerd)
//     Dit zijn "platte" kaarten die als een kleed over het terrein
//     worden gelegd, zoals een luchtfoto of een topografische kaart.
//     ➜ Voeg hier een regel toe voor een nieuwe kaart.
//        type 'xyz' : url met {z}/{x}/{y}  (zoomniveau / kolom / rij)
//        type 'wmts': url + layer + matrixset (zoals de luchtfoto in het voorbeeldscript)
//        type 'wms' : url + layers         (naam van de laag in de dienst)
// =====================================================================
const KAARTTEGELS = [
  // Actuele luchtfoto van heel Nederland (PDOK)
  { naam: 'Luchtfoto',     type: 'wmts', aan: false,
    url: 'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0?', layer: 'Actueel_orthoHR', formaat: 'image/jpeg',
    matrixset: 'EPSG:3857', maxNiveau: 20 },
  // Lichtgrijze topografische kaart: rustige achtergrond waarop de 3-30-300-kleuren goed uitkomen
  { naam: 'BRT kaart (grijs)', type: 'xyz', aan: true,
    url: 'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png' },
  // Standaard topografische achtergrondkaart (BRT = Basisregistratie Topografie)
  { naam: 'BRT kaart',     type: 'xyz', aan: false,
    url: 'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/standaard/EPSG:3857/{z}/{x}/{y}.png' },
  // Kadastrale kaart (percelen), doorzichtig over de ondergrond (17-12-2026, uit het voorbeeldscript)
  { naam: 'Kadastrale kaart', type: 'wms', aan: false,
    url: 'https://service.pdok.nl/kadaster/kadastralekaart/wms/v5_0', layers: 'Kadastralekaart' },
];

// =====================================================================
//  3. 3D-TILES (gebouwen, bomen, puntenwolken ...)
//     Echte driedimensionale objecten die op de kaart "staan".
//     ➜ Voeg hier een regel toe met de URL naar een tileset.json.
//        De 3D BAG wordt geladen zoals in het voorbeeldscript (17-12-2026):
//        Cesium3DTileset.fromUrl met dit vaste adres.
//     detail = hoe scherp de objecten in de verte zijn (in pixels fout op
//        het scherm). Cesium gebruikt standaard 16; hoger = minder detail
//        in de verte, minder te laden en een snellere kaart. Dichtbij blijft
//        alles even scherp.
//     geheugenMB = zoveel MB aan 3D-tegels mag de browser bewaren
// =====================================================================
const TILES_3D = [
  // Alle gebouwen van Nederland in 3D (3DBAG, gemaakt door de TU Delft)
  { naam: '3DBAG gebouwen', aan: true, detail: 24, geheugenMB: 256,
    url: 'https://data.3dbag.nl/v20250903/cesium3dtiles/lod22/tileset.json' },
];

// =====================================================================
//  4. WFS-LAGEN (vector-objecten, geladen als GeoJSON)
//     Losse objecten (bijv. de omtrek van panden) die als gekleurde
//     vlakken, lijnen of punten op de kaart verschijnen.
//     ➜ Voeg hier een regel toe. bbox = [minLon, minLat, maxLon, maxLat]
//        kleur = kleur op de kaart, max = maximaal aantal objecten
// =====================================================================
const WFS_LAGEN = [];   // BAG panden (centrum) weg (keuzetabel kaartlagen, 10-12-2026)

// =====================================================================
//  5. PROVINCIE ZUID-HOLLAND (lagen worden uit de GetCapabilities gelezen)
//     Hier geef je alleen het adres van een dienst op. Het script vraagt
//     zelf aan de dienst welke lagen er allemaal zijn en zet die
//     automatisch in het paneel.
//     ➜ Voeg hier een regel toe voor een nieuwe WMS- of WFS-dienst.
//        De lijst met lagen, stijlen, legenda's en extents komt
//        automatisch uit de GetCapabilities van de dienst.
//        infoFormaat = formaat voor GetFeatureInfo (klikken op de kaart)
// =====================================================================

// WMS-diensten: leveren kaartplaatjes
const PZH_WMS = [
  { naam: 'Ruimte (WMS)',         infoFormaat: 'application/json',
    url: 'https://geodata.zuid-holland.nl/geoserver/ruimte/wms' },
  { naam: 'Klimaat (WMS)',        infoFormaat: 'application/json',
    url: 'https://geodata.zuid-holland.nl/geoserver/klimaat/wms' },
];

// WFS-diensten: leveren losse objecten
// max = hoeveel objecten er maximaal tegelijk worden opgehaald
const PZH_WFS = [];   // Ruimte (WFS) weg: dubbel met Ruimte (WMS) (keuzetabel kaartlagen, 10-12-2026)
// Groepen uit Ruimte (WMS) die niet over de 3-30-300-regel gaan (keuzetabel kaartlagen, 10-12-2026)
const PZH_WEG_GROEPEN = ['GEBPROFIEL', 'KWALITEITSKAART'];

// Leesbare namen voor groepen (sleutel = eerste deel van de laagnaam)
// Voorbeeld: alle lagen waarvan de technische naam begint met "HITTE_"
// komen samen in een groep met de titel "Hitte".
const GROEPNAMEN = {
  BAG: 'BAG', BP: 'Bestemmingsplannen', CBS: 'CBS Bodemgebruik', SVZH: 'Staat van Zuid-Holland',
  GEBPROFIEL: 'Gebiedsprofielen ruimtelijke kwaliteit', KWALITEITSKAART: 'Kwaliteitskaarten',
  GEZONDZH: 'Gezond Zuid-Holland', MOLO: 'Monitor Leefomgeving', VOORZIENINGEN: 'Voorzieningen',
  VSK: 'Groen en verharding 2024 (KEA)', HITTE: 'Hitte', HITTESTRESS: 'Hittestress',
  BODEMDALING: 'Bodemdaling', WATEROVERLAST: 'Wateroverlast', WATERDIEPTE: 'Waterdiepte',
  GROOTSCHALIGE: 'Grootschalige wateroverlast', OVERSTROMING: 'Overstroming',
  KLIMAATONDERLEGGER: 'Klimaatonderlegger', WARMTEPROFIELEN: 'Warmteprofielen',
};

// Kleuren voor WFS-lagen zonder eigen kleur
// (de lagen krijgen om de beurt een kleur uit deze lijst)
// Okabe-Ito: acht kleuren die ook bij kleurenblindheid verschillend blijven
const WFS_KLEUREN = ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#000000'];

// =====================================================================
//  6. GROEN (RIVM): Struikenkaart, Groenkaart en Bomenkaart
//     Dezelfde kaarten die pzh_data_actualiseren.py als bestand ophaalt,
//     maar dan als WMS rechtstreeks van het RIVM. Het script zoekt in de
//     inhoudsopgave van de dienst de laag met het zoekwoord in de naam,
//     en kiest altijd de NIEUWSTE versie (op datum in de laagnaam,
//     bijv. rivm_20231221_struikenkaart_2022).
//     ➜ zoek = woord dat in de laagnaam moet staan
// =====================================================================
const RIVM_GROEN = [
  { naam: 'Groenkaart', zoek: 'groenkaart', infoFormaat: 'application/json',
    url: 'https://data.rivm.nl/geo/alo/wms' },
];

// =====================================================================
//  7. ACTUALISATIE
//     Hoeveel dagen een laag het label "nieuw" houdt nadat hij voor het
//     eerst is gezien. Zet op 0 om het label nooit te tonen.
// =====================================================================
const NIEUW_DAGEN = 14;

// =====================================================================
//  8. DASHBOARD
//     DASH_TELLEN  = per WFS-laag het aantal objecten tellen (true/false)
//     GELIJKTIJDIG = zoveel WFS-lagen tegelijk tellen (niet te hoog: ontziet de server)
// =====================================================================
const DASH_TELLEN = true;
const GELIJKTIJDIG = 4;

// =====================================================================
//  9. 3-30-300-REGEL
//     REKENDATA_URLS   = waar het bestand van bereken_3_30_300.py staat
//                        (de eerste die werkt wordt gebruikt)
//     NORM_STANDAARD   = de normen bij het eerste bezoek
//     STRAAL_30_M      = de 30 telt de boomkroon binnen deze afstand (meter)
//                        van de woning (standaard 500 m). Na een wijziging
//                        rekent het dashboard elke gemeente opnieuw door.
//     VOORBEELDEN      = knoppen met kant-en-klare normen
//                        ➜ voeg een regel toe voor een eigen variant
//     GEWICHT_STANDAARD= weegfactoren bij het eerste bezoek (0-100)
//     NORM_BEREIK      = kleinste/grootste waarde van de schuifbalken
//     PARK_VELD        = standaardkeuze voor "300 meten tot" (ook in het dashboard te kiezen):
//                        'top10nl'          : parken uit TOP10NL (instelling 13), zonder sportvelden
//                        'afstand_park_km'  : afstand tot park of plantsoen (CBS)
//                        'afstand_groen_km' : afstand tot openbaar groen (ruimer)
//     REKENDATA_MAX_DAGEN = na zoveel dagen een waarschuwing "draai het script opnieuw"
//     START_GEMEENTE   = gemeente bij het eerste bezoek
//     PROVINCIE        = alleen gemeenten in deze provincie zijn te kiezen en
//                        alleen hun gemeentegrenzen staan op de kaart
//                        (code = CBS-code, PV28 = Zuid-Holland;
//                         bbox = ruime rechthoek om de provincie)
//     GRENS_KLEUR      = kleur van de gemeentegrenzen (gekozen gemeente: GRENS_KLEUR_GEKOZEN)
//     RELEVANT_WOORDEN = lagen met een van deze woorden in de naam horen
//                        bij het filter "Alleen lagen voor 3-30-300"
// =====================================================================
const REKENDATA_URLS = ['data/3_30_300_buurten.geojson', '/static/data/3_30_300_buurten.geojson'];
const NORM_STANDAARD = { bomen: 3, kroon: 30, park: 300 };
const STRAAL_30_M = 500;
const VOORBEELDEN = [
  { naam: '3-30-300', bomen: 3, kroon: 30, park: 300 },
  { naam: '2-50-400', bomen: 2, kroon: 50, park: 400 },
  { naam: '4-25-500', bomen: 4, kroon: 25, park: 500 },
];
const GEWICHT_STANDAARD = { bomen: 50, kroon: 50, park: 50 };
const NORM_BEREIK = {
  bomen: { min: 1,   max: 10,   stap: 1,  eenheid: 'bomen', label: 'Bomen in zicht vanuit de woning' },
  kroon: { min: 5,   max: 60,   stap: 1,  eenheid: '%',     label: `Boomkroon binnen ${STRAAL_30_M} m van de woning` },
  park:  { min: 100, max: 1000, stap: 50, eenheid: 'meter', label: 'Maximale afstand tot groen' },
};
const PARK_VELD = 'top10nl';
// Keuzes voor "300 meten tot" (veldnaam in de gegevens: tekst in het dashboard)
const AFSTAND_VELDEN = { top10nl: 'groen park (vooraf berekend)', afstand_park_km: 'park of plantsoen (CBS)', afstand_groen_km: 'openbaar groen (CBS)' };
const AFSTAND_KORT = { top10nl: 'park', afstand_park_km: 'park', afstand_groen_km: 'groen' };
// "wijk Wijk 21 Regentessekwartier" voorkomen: de CBS-naam begint vaak al met "Wijk" (10-12-2026)
function wijkMetWoord(naam, hoofd = false) {
  const s = String(naam || '');
  return /^wijk\b/i.test(s) ? s : `${hoofd ? 'Wijk' : 'wijk'} ${s}`;
}
const REKENDATA_MAX_DAGEN = 90;
const START_GEMEENTE = "'s-Gravenhage";
const PROVINCIE = { code: 'PV28', naam: 'Zuid-Holland', bbox: [3.8, 51.6, 5.2, 52.4] };
const GRENS_KLEUR = '#ffd34d';
const GRENS_KLEUR_GEKOZEN = '#ff6d00';
const CBS_API = 'https://api.pdok.nl/cbs/wijken-en-buurten-{jaar}/ogc/v1';
const GEBIED_API = 'https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1';
// =====================================================================
//  10. GEVOELSTEMPERATUUR (klassen)
//      PET_GRENZEN = klassen voor de gevoelstemperatuur (PET, °C):
//                    vanaf matig = matige, vanaf sterk = sterke en vanaf
//                    extreem = extreme hittestress
// =====================================================================
const PET_GRENZEN = { matig: 29, sterk: 35, extreem: 41 };

// =====================================================================
//  11. KLEUREN VAN DE KAART
//      Klassen van Cobra Groeninzicht (3-30-300-regel, demo Utrecht), met
//      twee kleurensets (deel Z):
//      - standaard: de kleuren van Cobra, donkerrood = niet groen, donkergroen
//        = zeer groen;
//      - kleurenblind modus: roestrood = niet groen, via lichtgrijs, naar
//        blauwgroen = zeer groen. Deze kleuren blijven bij elke vorm van
//        kleurenblindheid te onderscheiden, rood naast groen niet (deel Y).
//      De gebruiker wisselt met de knop met het oog bovenin het dashboard of
//      het vinkje onder de legenda. De browser onthoudt die keuze.
//      KLEURENBLIND_START = kleurenblind modus bij het eerste bezoek (true/false)
//      tot = bovengrens van de klasse, op de score van 0 tot 100
//            (Cobra gebruikt 0 tot 10: 35 hier is 3,5 daar). Beide sets
//            hebben dezelfde klassen, alleen de kleur verschilt.
//      KLEUR_GEEN_DATA_... = kleur van buurten zonder gegevens (in de
//                        kleurenblind modus donkergrijs: lichtgrijs lijkt dan
//                        te veel op blauwgroen)
//      KLEUR_GEBOUWEN_DEKKING = dekking van de kleur op de gebouwen (3DBAG);
//                        1 = precies de kleur uit de legenda
//      KLEUR_GROND_DEKKING    = dekking van de kleur op de grond (0 = geen kleur)
//      START_ZICHTBAAR = wat bij het openen aangevinkt en zichtbaar is in de
//                        groep "3-30-300 (per buurt)" van het lagenpaneel
//      KLEUR_OP_START  = waarop de buurten bij het openen kleuren
//                        ('totaal', 'bomen', 'kroon' of 'park')
//      LABEL_ZICHTBAAR_TOT = labels per buurt pas tonen als de camera dichterbij
//                        is dan dit aantal meter (ingezoomd op een wijk of buurt)
// =====================================================================
const KLEURENBLIND_START = false;
const KLASSE_GRENZEN = [35, 45, 55, 65, 75, 85, 101];
//                           0–3,5      3,5–4,5    4,5–5,5    5,5–6,5    6,5–7,5    7,5–8,5    8,5–10
const KLEURKLASSEN_COBRA        = ['#b03719', '#d17a00', '#db9a02', '#fcd93d', '#abba00', '#558c22', '#005c2b'];
const KLEURKLASSEN_KLEURENBLIND = ['#9c3d10', '#cf7f2e', '#e6c27a', '#e9e4d6', '#86cfc3', '#2f948a', '#01665e'];
const KLEUR_GEEN_DATA_COBRA = '#9e9e9e', KLEUR_GEEN_DATA_KLEURENBLIND = '#2e2e2e';
// De klassen die de rest van het dashboard gebruikt. Deel Z zet hier de kleuren
// van de gekozen set in (standaard of kleurenblind modus).
const KLEURKLASSEN = KLASSE_GRENZEN.map((tot, i) => ({ tot, kleur: KLEURKLASSEN_COBRA[i] }));
var KLEUR_GEEN_DATA = KLEUR_GEEN_DATA_COBRA;
const KLEUR_GEBOUWEN_DEKKING = 1.0;
const KLEUR_GROND_DEKKING = 0.5;
const START_ZICHTBAAR = { kleur: true, bomen: true, kroon: true, park: true, labels: true, boomkronen: false, parken: true, grenzen: true };
const KLEUR_OP_START = 'totaal';
const LABEL_ZICHTBAAR_TOT = 9000;

// =====================================================================
//  12. LIVE BEREKENING VAN DE 3 EN DE 30 (gemeenten zonder rekendata)
//      Het dashboard leest dan zelf de RIVM Bomenkaart in (WCS) en
//      berekent de 3 en de 30 per buurt. Beide tellen per woning, met het
//      aantal woningen per CBS-vierkant van 100 m. De 30 is het
//      percentage boomkroon binnen STRAAL_30_M (instelling 9) van de
//      woning. Lukt het ophalen van de vierkanten niet, dan telt elk
//      stukje buurtoppervlak.
//      LIVE_BEREKENEN    = aan (true) of uit (false)
//      BOMENKAART        = adressen bij het RIVM; de nieuwste versie uit het
//                          lagenpaneel wordt automatisch gebruikt
//      GEOTIFF_JS        = bibliotheek die het rasterbestand leest
//      LIVE_CEL_M        = rastercel in meter (groter = sneller, grover)
//      LIVE_MAX_CELLEN   = bij een grotere gemeente wordt de cel vanzelf groter
//      LIVE_STRAAL_3_M, LIVE_KROON_PER_BOOM_M2, LIVE_MAX_BOMEN:
//                          zelfde betekenis als in bereken_3_30_300.py
//      LIVE_BOOMCEL_PCT  = cellen met meer boomkroon dan dit tellen niet mee
//                          voor de 3 (daar staat een boom, geen woning)
//      LIVE_BEWAAR_DAGEN = uitkomst per gemeente zoveel dagen onthouden
// =====================================================================
const LIVE_BEREKENEN = false;   // alles is vooraf berekend (deel AE)
const BOMENKAART = { wms: 'https://data.rivm.nl/geo/ank/wms', wcs: 'https://data.rivm.nl/geo/ank/wcs',
                     werkruimte: 'ank', laag: 'rivm_20231221_bomenkaart_2022' };
const GEOTIFF_JS = 'https://cdn.jsdelivr.net/npm/geotiff@2.1.3/dist-browser/geotiff.js';
const LIVE_CEL_M = 10;
const LIVE_MAX_CELLEN = 8000000;
const LIVE_STRAAL_3_M = 30;
const LIVE_KROON_PER_BOOM_M2 = 30;
const LIVE_MAX_BOMEN = 20;
const LIVE_BOOMCEL_PCT = 50;
const LIVE_BEWAAR_DAGEN = 30;

// =====================================================================
//  13. PARKEN VOOR DE 300 (TOP10NL)
//      PARKEN_URLS      = waar maak_parken_top10nl.py het parkenbestand neerzet
//      PARK_MIN_HA      = kleinste park dat meetelt (hectare). De 3-30-300-regel:
//                         binnen 300 m van een park van minstens 1 hectare
//      PARK_MIN_KEUZES  = keuzes bij "Park vanaf" in het dashboard. Met één
//                         keuze staat de ondergrens vast en is er niets te kiezen
//      PARK_CEL_M       = rastercel voor de afstandsberekening (meter)
//      PARK_MAX_CELLEN  = bij een grotere gemeente wordt de cel vanzelf groter
//      PARK_HIST_STAP_M = stap van de afstandsverdeling per buurt (meter)
//      PARK_HIST_MAX_M  = verder dan dit telt als "ver weg"; parken tot zo ver
//                         buiten de gemeente tellen ook mee
//      PARK_KLEUR       = kleur van de parken op de kaart
//      GROEN_TYPEN      = typen groen uit TOP10NL waaruit de gebruiker kiest wat
//                         meetelt voor de 300 (naam en uitleg bij het vinkje)
//      GROEN_TYPEN_START = wat bij het eerste bezoek meetelt (standaard alleen park)
// =====================================================================
const PARKEN_URLS = [...new Set([window.DATA_MAP + 'zuid-holland-parken.json', 'data/zuid-holland-parken.json', '/static/data/zuid-holland-parken.json', window.DATA_ONLINE + 'zuid-holland-parken.json'])];   // waar zuid-holland.json gevonden is, daarna de andere plekken
const PARK_MIN_HA = 1;                     // standaard: park vanaf 1 ha (3-30-300-regel); ook te kiezen: groen vanaf 300 m² (deel AE)
const PARK_MIN_KEUZES = [1, 0.03];     // beide rekenregels: park vanaf 1 ha, groen vanaf 300 m²
const PARK_CEL_M = 10;
const PARK_MAX_CELLEN = 8000000;
const PARK_HIST_STAP_M = 10;
const PARK_HIST_MAX_M = 2000;
const PARK_KLEUR = '#1b6b2f';
const GROEN_TYPEN = {
  park:            { naam: 'park',            uitleg: 'Openbaar park (TOP10NL type park). Sportterreinen, volkstuinen en begraafplaatsen tellen niet mee.' },
  heemtuin:        { naam: 'heemtuin',        uitleg: 'Heemtuin: openbare tuin met wilde planten, meestal vrij toegankelijk.' },
  landgoed:        { naam: 'landgoed',        uitleg: 'Landgoed met bos en tuinen. Let op: niet elk landgoed is vrij toegankelijk.' },
  recreatiegebied: { naam: 'recreatiegebied', uitleg: 'Groen recreatiegebied, zoals Vlietland of De Groenzoom. Stranden tellen niet mee.' },
  natuurgebied:    { naam: 'natuurgebied',    uitleg: 'Natuurgebied op land, zoals duinen (Meijendel, Westduinpark). Grote watergebieden tellen niet mee. Niet overal mag je van het pad af.' },
  botanischetuin:  { naam: 'botanische tuin', uitleg: 'Botanische tuin uit TOP10NL.' },
  nationaalpark:   { naam: 'nationaal park',  uitleg: 'Nationaal park uit TOP10NL. Water telt niet mee.' },
  openbaar:        { naam: 'park (OpenStreetMap)', uitleg: 'Parken uit OpenStreetMap (leisure=park) vanaf 300 m², niet afgesloten. Zoals de voorzieningenkaart van de provincie die de repository gebruikt.' },
};
// nieuwe rekenregels: het groen van de repository 3-30-300-regel (indicator_300_park, PARKS_SOURCES),
// zonder begraafplaatsen en volkstuinen (besloten met Roberto, 01-12-2026)
const GROEN_TYPEN_START = ['park', 'heemtuin', 'botanischetuin', 'landgoed', 'recreatiegebied', 'natuurgebied', 'nationaalpark', 'openbaar'];

// =====================================================================
//  14. LOOPROUTES EN WONINGEN AANKLIKKEN
//      PARK_AFSTAND_METHODE = 'route' (looproute over het wegennet) of
//                             'lucht' (hemelsbreed); ook in het dashboard te kiezen
//      OVERPASS_URLS        = diensten die het wegennet van OpenStreetMap leveren
//                             (de eerste die werkt wordt gebruikt)
//      NETWERK_PER_BUURT    = ook de buurtkleuring met looproutes berekenen (true/false)
//      NETWERK_RAND_M       = wegennet tot zo ver buiten de gemeente ophalen
//      NETWERK_CEL_M        = rastercel voor de looproutes per buurt (meter)
//      NETWERK_SNAP_M       = een plek telt alleen mee als er binnen deze afstand een weg of pad is
//      OSM_TEGEL_GRAD       = het wegennet wordt opgehaald in vaste tegels van deze grootte
//                             (graden, ongeveer 2 bij 2 km), zodat gemeente en woning ze delen
//      OSM_TEGEL_BEWAAR_DAGEN = zo lang blijft een tegel wegennet in de browser bewaard
//      OVERPASS_LIMIET_MS   = tijdslimiet per verzoek bij het ophalen voor een gemeente
//      OVERPASS_WONING_LIMIET_MS = tijdslimiet per verzoek bij een woning
//      OVERPASS_WACHT_MS    = bij een woning: na zoveel ms zonder antwoord ook de volgende dienst vragen
//      NETWERK_WONING_MAX_M = bij een aangeklikte woning: wegennet in deze straal ophalen
//      BAG_OGC              = BAG-dienst van PDOK voor panden en woningen
// =====================================================================
const PARK_AFSTAND_METHODE = 'route';
const OVERPASS_URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
                       'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const NETWERK_PER_BUURT = false;   // de 300 is vooraf berekend (deel AE)
const NETWERK_RAND_M = 1500;
const NETWERK_CEL_M = 20;
const NETWERK_SNAP_M = 150;
const OSM_TEGEL_GRAD = { lon: 0.03, lat: 0.02 };
const OSM_TEGEL_BEWAAR_DAGEN = 30;
const OVERPASS_LIMIET_MS = 45000;
const OVERPASS_WONING_LIMIET_MS = 20000;
const OVERPASS_WACHT_MS = 2500;
const NETWERK_WONING_MAX_M = 2500;
const BAG_OGC = 'https://api.pdok.nl/kadaster/bag/ogc/v2/collections';

// =====================================================================
//  15. WONING ZOEKEN
//      LOCATIESERVER = adreszoeker van PDOK (alleen adressen in de provincie)
//      ZOEK_AANTAL   = zoveel suggesties onder de zoekbalk
// =====================================================================
const LOCATIESERVER = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1';
const ZOEK_AANTAL = 8;

// =====================================================================
//  16. HITTE (RIVM, direct op het tabblad Hittestress)
//      HITTE_AAN         = aan (true) of uit (false)
//      HITTE_KAARTEN     = rasterkaarten van het RIVM (Atlas Natuurlijk Kapitaal, WCS)
//                          uhi        : stedelijk hitte-eilandeffect (°C warmer dan het buitengebied)
//                          verkoeling : verkoelend effect van groen (°C)
//      HITTE_CEL_M       = rastercel voor het gemiddelde per buurt (meter)
//      HITTE_UHI_GRENZEN = klassen van het hitte-eilandeffect (°C)
//      HITTE_UHI_SCHAAL  = vanaf zoveel °C krijgt een buurt de warmste (donkerrode) kleur
//      HITTE_MIN/MAX     = waarden daarbuiten tellen als "geen gegevens"
// =====================================================================
const HITTE_AAN = true;
const HITTE_KAARTEN = { uhi: 'Stedelijk_hitte_eiland_effect_01062022_v2', verkoeling: 'Verkoelend_effect_van_groen_bevolkingskern_01062022' };
const HITTE_CEL_M = 20;
const HITTE_UHI_GRENZEN = { matig: 1.0, sterk: 1.5, zeer: 2.0 };
const HITTE_UHI_SCHAAL = 2.5;
const HITTE_MIN = -10, HITTE_MAX = 15;

// =====================================================================
//  17. RESULTATEN HITTESTRESS UIT EEN EXTERNE KAART (gevoelstemperatuur)
//      Vult het blok "Resultaten hittestress" op het tabblad Hittestress.
//      Altijd gemarkeerd als "Externe bron".
//      PET_EXTERN_AAN       = aan (true) of uit (false)
//      wms / wcs / laag     = kaartdienst en laag (eerst WCS, anders WMS)
//      celM                 = rastercel voor de berekening per buurt (meter)
//      tegelPx              = grootste kaartbeeld per verzoek (pixels)
//      kleurMarge           = hoeveel een kleur van de legenda mag afwijken
//      min / max            = waarden daarbuiten tellen als "geen gegevens"
//      proxy                = leeg laten; alleen invullen als de dienst niet
//                             rechtstreeks bereikbaar is, bijv. '/proxy?url='
// =====================================================================
const PET_EXTERN_AAN = true;
const PET_EXTERN = {
  organisatie: 'Provincie Zuid-Holland',
  titel: 'Hittestress - Gevoelstemperatuur',
  wms: 'https://geodata.zuid-holland.nl/geoserver/klimaat/wms',
  wcs: 'https://geodata.zuid-holland.nl/geoserver/klimaat/wcs',
  werkruimte: 'klimaat',
  laag: 'Hittestress_-_Gevoelstemperatuur',
  info: 'https://geodata.zuid-holland.nl/geoserver/klimaat/wms?service=WMS&request=GetCapabilities',
  celM: 10,
  tegelPx: 2000,
  kleurMarge: 24,
  min: 10, max: 60,
  proxy: '',
};

// =====================================================================
//  18. SNELHEID
//      TEKENEN_OP_VERZOEK    = de kaart alleen opnieuw tekenen als er iets
//                              verandert (true): minder rekenwerk, de rest
//                              van het dashboard reageert sneller.
//                              Op false zetten als de kaart ergens niet
//                              bijwerkt.
//      UITSTEL_LAGEN_MS      = de lagenlijsten van de provincie (WMS/WFS)
//                              pas ophalen als de eerste gemeente op de kaart
//                              staat, maar uiterlijk na zoveel milliseconden
//      TELLEN_BEWAAR_UUR     = aantallen objecten per WFS-laag zoveel uur onthouden
//      BUURTEN_BEWAAR_DAGEN  = buurtgrenzen van het CBS zoveel dagen in de browser bewaren
//      OVERPASS_PER_DIENST   = hoeveel delen van het wegennet tegelijk per Overpass-dienst
// =====================================================================
const TEKENEN_OP_VERZOEK = true;
const UITSTEL_LAGEN_MS = 6000;
const TELLEN_BEWAAR_UUR = 24;
const BUURTEN_BEWAAR_DAGEN = 7;
const OVERPASS_PER_DIENST = 2;

// =====================================================================
//  19. EFFECT VAN VERGROENING (indicatie op het tabblad Hittestress)
//      VERGROEN_MIN_BUURTEN = minimaal aantal buurten voor een schatting
//      VERGROEN_MIN_R       = minimale sterkte van het verband (correlatie)
// =====================================================================
const VERGROEN_MIN_BUURTEN = 8;
const VERGROEN_MIN_R = 0.2;
const VERGROEN_MIN_CELLEN = 20;   // minimaal aantal cellen onder kroon voor een eigen schaduwverschil per buurt

// =====================================================================
//  20. PER WONING REKENEN (CBS Vierkantstatistieken 100 m)
//      WONINGEN_AAN          = de 3 en de 300 per woning tellen (true) of per
//                              buurtoppervlak (false)
//      VIERKANT_API          = PDOK-dienst met de vierkanten van 100 m
//      VIERKANT_BEWAAR_DAGEN = zoveel dagen in de browser bewaren
//      VIERKANT_WACHT_MS     = zolang wachten de 3 en de 300 op de vierkanten
// =====================================================================
const WONINGEN_AAN = true;
const VIERKANT_API = 'https://api.pdok.nl/cbs/vierkantstatistieken100m/ogc/v1';
const VIERKANT_BEWAAR_DAGEN = 30;
const VIERKANT_WACHT_MS = 30000;

// =====================================================================
//  21. WEERGAVE, VERANTWOORDING EN BEHEER
//      WEERGAVE_START   = 'eenvoudig' (vier stappen, voor iedereen) of 'uitgebreid'
//                         (alle instellingen, grafieken en kaartlagen)
//      WONINGNIVEAU_AAN = analyse per woning aan (true) of uit (false). Of het dashboard
//                         tot op woningniveau gaat, is een keuze van de provincie.
//      DISCLAIMER_KORT  = korte disclaimer onder het dashboard en in de exports
//      BEHEER           = wie het dashboard beheert (rollen, geen namen)
// =====================================================================
const WEERGAVE_START = 'eenvoudig';
const WONINGNIVEAU_AAN = true;
const DISCLAIMER_KORT = 'Indicatie op basis van open data, geen officieel oordeel van de Provincie Zuid-Holland.';
const BEHEER = {
  technisch: 'team GEO, Provincie Zuid-Holland (technisch beheerder, rol nog vast te leggen)',
  inhoudelijk: 'beleidsdomein groen, Provincie Zuid-Holland (inhoudelijk aanspreekpunt, rol nog vast te leggen)',
  contact: '',
};

// =====================================================================
//  22. BOOMHOOGTE (AHN, Actueel Hoogtebestand Nederland, PDOK)
//      AHN               = hoogtedienst (WCS): oppervlak (dsm, met bomen en
//                          gebouwen) en maaiveld (dtm), cellen van 0,5 m.
//                          limietMs = tijdslimiet per verzoek
//      BOOMHOOGTE_AAN    = boomhoogte gebruiken (true) of niet (false)
//      BOOM_MIN_HOOGTE_M = lager telt niet als boom, bij het eerste bezoek
//                          (2,5 m, zoals de Bomenkaart)
//      BOOM_MIN_KEUZES   = keuzes bij "Boom telt vanaf" in het dashboard
//      BOOM_HOOG_M       = vanaf deze hoogte telt een boom als hoog
//      BOOM_TOP_AFSTAND_M = twee boomtoppen dichter bij elkaar zijn één boom
// =====================================================================
const AHN = { wcs: 'https://service.pdok.nl/rws/ahn/wcs/v1_0', dsm: 'dsm_05m', dtm: 'dtm_05m', limietMs: 20000 };
const BOOMHOOGTE_AAN = true;
const BOOM_MIN_HOOGTE_M = 2.5;
const BOOM_MIN_KEUZES = [2.5, 4, 6, 8];
const BOOM_HOOG_M = 10;
const BOOM_TOP_AFSTAND_M = 3;

// =====================================================================
//  23. BOMEN IN 3D (deel X)
//      BOMEN3D_AAN          = bomen als 3D-model beschikbaar (true/false)
//      BOMEN3D_START        = staan ze bij het openen al aan? Standaard wel
//                             (sinds 26-11-2026): bij inzoomen staan de bomen
//                             als echte 3D-bomen op de kaart. Uitzetten kan
//                             onder Kaart (de keuze wordt onthouden)
//      BOMEN3D_TOT_M        = bomen verschijnen als de camera lager is dan dit (meter)
//      BOMEN3D_TEGEL_M      = de bomen worden per tegel van deze maat berekend
//      BOMEN3D_MAX_TEGELS   = hoeveel tegels rond het midden van het beeld tegelijk
//      BOMEN3D_BEWAAR_DAGEN = zo lang blijven de bomen van een tegel in de browser bewaard
// =====================================================================
const BOMEN3D_AAN = true;
const BOMEN3D_START = true;
const BOMEN3D_TOT_M = 1500;
const BOMEN3D_TEGEL_M = 500;
const BOMEN3D_MAX_TEGELS = 9;
const BOMEN3D_BEWAAR_DAGEN = 30;

const RELEVANT_WOORDEN = ['boom', 'bomen', 'kroon', 'groen', 'park', 'plantsoen', 'struik', 'bos', 'natuur',
  'recreatie', 'hitte', 'gras', 'tuin', 'begraafplaats', 'landschap', 'bodemgebruik', 'buurt', 'wijk',
  'verharding', 'pand', 'woning', 'luchtfoto', 'brt', '3dbag'];

// Startpositie camera (Den Haag)
// lon/lat = positie in graden, hoogte = meters boven de grond,
// kantel  = hoe schuin je naar beneden kijkt (-90 is recht naar beneden)
const START = { lon: 4.3133, lat: 52.068, hoogte: 900, kantel: -35 };


// #####################################################################
//
//   DEEL B: HET PROGRAMMA
//
//   Hieronder hoef je niets aan te passen. Dit deel leest de
//   instellingen hierboven en bouwt daarmee de kaart en het paneel op.
//
// #####################################################################

// ---------------------------------------------------------------------
//  De 3D-kaart aanmaken
//  We zetten een aantal standaardknoppen van Cesium uit die we niet
//  gebruiken (zoekbalk, tijdlijn, enz.) en koppelen het terrein.
// ---------------------------------------------------------------------
const viewer = new Cesium.Viewer('kaart', {
  baseLayer: false,              // geen standaard achtergrondkaart; die stellen we zelf in
  baseLayerPicker: false,        // geen knop om een achtergrondkaart te kiezen
  geocoder: false,               // geen adreszoekbalk
  timeline: false,               // geen tijdlijn onderin
  animation: false,              // geen afspeelknop/klok
  navigationHelpButton: false,   // geen hulpknop
  terrain: new Cesium.Terrain(
    Cesium.CesiumTerrainProvider.fromUrl(TERREIN_URL, { requestVertexNormals: false })   // geen belichting: normalen niet nodig (kleinere tegels)
  ),
});
// Objecten achter een heuvel of dijk worden verborgen, zoals in het echt
viewer.scene.globe.depthTestAgainstTerrain = true;
// Geen dag/nacht-schaduw: de kaart is altijd overal even licht
viewer.scene.globe.enableLighting = false;

// Snelheid (instelling 18): alleen tekenen als er iets verandert. Cesium tekent zelf
// opnieuw bij bewegen van de camera en bij binnenkomende tegels; na een klik, invoer,
// binnengekomen gegevens of een nieuwe kleuring tekent de kaart nog even door.
let tekenTot = performance.now() + 8000;
function blijfTekenen(ms = 1500) { tekenTot = Math.max(tekenTot, performance.now() + ms); }
if (TEKENEN_OP_VERZOEK) {
  viewer.scene.requestRenderMode = true;
  viewer.scene.maximumRenderTimeChange = Infinity;
  const tekenLus = () => {
    if (performance.now() < tekenTot || !viewer.dataSourceDisplay.ready) viewer.scene.requestRender();
    requestAnimationFrame(tekenLus);
  };
  requestAnimationFrame(tekenLus);
  for (const t of ['pointerdown', 'pointerup', 'wheel', 'keydown', 'input', 'change', 'click']) {
    document.addEventListener(t, () => blijfTekenen(), { capture: true, passive: true });
  }
  const eigenFetch = window.fetch.bind(window);
  window.fetch = (...a) => eigenFetch(...a).finally(() => blijfTekenen(1000));
}

// Wordt vervuld zodra de eerste gemeente op de kaart staat (of na UITSTEL_LAGEN_MS):
// minder dringende dingen wachten daarop, zodat de kaart eerst klaar is
let eersteKaartKlaar;
const EERSTE_KAART = new Promise(klaar => { eersteKaartKlaar = klaar; setTimeout(klaar, UITSTEL_LAGEN_MS); });

// Camera naar de startpositie zetten
viewer.camera.setView({
  destination: Cesium.Cartesian3.fromDegrees(START.lon, START.lat, START.hoogte),
  orientation: { pitch: Cesium.Math.toRadians(START.kantel) },
});
// Huisje rechtsboven: terug naar deze startpositie (deel AB). Zonder dit vliegt Cesium
// naar zijn eigen standaardbeeld: de hele aarde boven Noord-Amerika.
viewer.homeButton.viewModel.command.beforeExecute.addEventListener(e => {
  e.cancel = true;
  viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(START.lon, START.lat, START.hoogte),
                        orientation: { heading: 0, pitch: Cesium.Math.toRadians(START.kantel), roll: 0 }, duration: 1.5 });
  if (typeof blijfTekenen === 'function') blijfTekenen(2500);
});

// Het vak in het paneel waar alle lagen in komen te staan
const lagenDiv = document.getElementById('lagen');
// Alle lagen in het paneel, op sleutel (zodat het dashboard ze kan aanzetten)
const LAAG_RIJEN = new Map();


// ---------------------------------------------------------------------
//  Actualisatie: bijhouden wat er sinds het vorige bezoek is veranderd
//  (net als het actualisatierapport van pzh_data_actualiseren.py)
//  De browser onthoudt per dienst welke lagen er waren en wanneer een
//  laag voor het eerst is gezien. Zo kunnen nieuwe lagen het label
//  "nieuw" krijgen en worden verdwenen of hernoemde lagen gemeld.
// ---------------------------------------------------------------------

// Moment waarop de gegevens zijn opgehaald (voor het rapport)
const OPGEHAALD = new Date().toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' });
// Korte regels van het rapport; komen in de tooltip van het kopje "Lagen"
const RAPPORT = [];

// Iets onthouden in / teruglezen uit het geheugen van de browser
// (lukt dat niet, bijv. in een privévenster, dan gaat alles gewoon door)
function leesOpslag(sleutel) {
  try { return JSON.parse(localStorage.getItem(keuzeOpslag('pzh-viewer-regels:', sleutel))); } catch { return null; }
}
function schrijfOpslag(sleutel, waarde) {
  try { localStorage.setItem(keuzeOpslag('pzh-viewer-regels:', sleutel), JSON.stringify(waarde)); } catch { /* geen opslag */ }
}

// Voegt een regel toe aan het rapport (tooltip op "Lagen" en de console)
function meld(tekst) {
  RAPPORT.push(tekst);
  console.info('[actualisatie] ' + tekst);
  document.querySelector('#kop h2').title = `Actualisatie ${OPGEHAALD}\n` + RAPPORT.join('\n');
}

// Vergelijkt de lagen van een dienst met het vorige bezoek.
// - zet bij elke laag "nieuw" op true als die recent is bijgekomen
// - meldt hoeveel lagen erbij, eraf en van titel veranderd zijn
function actualiseer(dienstNaam, sleutel, lagen) {
  const nu = Date.now();
  const vorig = leesOpslag(sleutel);
  const huidig = { sinds: vorig?.sinds || nu, lagen: {} };
  const erbij = [], eraf = [], hernoemd = [];

  for (const l of lagen) {
    const id = l.typeName || l.naam;
    const oud = vorig?.lagen?.[id];
    const gezien = oud ? oud.gezien : nu;          // wanneer deze laag voor het eerst is gezien
    huidig.lagen[id] = { titel: l.titel, gezien };
    if (vorig && !oud) { erbij.push(`${id}  (${l.titel})`); dashLog(dienstNaam, '+', id, l.titel); }
    if (oud && oud.titel !== l.titel) {
      hernoemd.push(`${id}: '${oud.titel}' → '${l.titel}'`);
      dashLog(dienstNaam, '~', id, `'${oud.titel}' → '${l.titel}'`);
    }
    // "nieuw": niet al bij het allereerste bezoek aanwezig, en korter dan NIEUW_DAGEN geleden gezien
    l.nieuw = !!vorig && gezien > huidig.sinds && nu - gezien < NIEUW_DAGEN * 864e5;
  }
  if (vorig) {
    for (const id in vorig.lagen) {
      if (!huidig.lagen[id]) { eraf.push(`${id}  (${vorig.lagen[id].titel})`); dashLog(dienstNaam, '-', id, vorig.lagen[id].titel); }
    }
  }
  schrijfOpslag(sleutel, huidig);

  // Rapportregel, en de details in de console
  meld(`${dienstNaam}: ${lagen.length} ${lagen.length === 1 ? 'laag' : 'lagen'}` +
       (vorig ? ` (+${erbij.length} / -${eraf.length} / ${hernoemd.length} titel gewijzigd)` : ''));
  if (erbij.length || eraf.length || hernoemd.length) {
    console.groupCollapsed(`[actualisatie] ${dienstNaam}: verschillen t.o.v. vorig bezoek`);
    erbij.forEach(t => console.log('+ ' + t));
    eraf.forEach(t => console.log('- ' + t));
    hernoemd.forEach(t => console.log('~ ' + t));
    console.groupEnd();
  }
  // Voor het dashboard: hoeveel lagen erbij, eraf en hernoemd (null bij het eerste bezoek)
  return vorig ? { erbij: erbij.length, eraf: eraf.length, hernoemd: hernoemd.length } : null;
}

// Zit er ergens in deze (deel)boom een nieuwe laag? (voor het label op een groep)
function bevatNieuw(knopen) {
  return knopen.some(k => (k.kinderen?.length && !k.typeName ? bevatNieuw(k.kinderen) : k.nieuw));
}

// Alle "echte" lagen (geen groepslagen) uit een lijst met sublagen
function bladeren(lagen) {
  return lagen.flatMap(l => (l.kinderen.length ? bladeren(l.kinderen) : l.naam ? [l] : []));
}


// ---------------------------------------------------------------------
//  Paneel-bouwstenen
//  Kleine hulpfuncties ("bouwstenen") waarmee het lagenpaneel wordt
//  opgebouwd: kopjes, regels met een vinkje, foutmeldingen, enz.
// ---------------------------------------------------------------------

// Maakt een nieuw schermonderdeel (bijv. een vak, knop of tekst)
// met optioneel een opmaakklasse en een tekst erin
function element(tag, klasse, tekst) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (tekst !== undefined) el.textContent = tekst;
  return el;
}

// Inklapbare sectie of groep; geeft het element terug waar de inhoud in komt
// Voorbeeld: het kopje "Kaarttegels" met daaronder de lagen.
// aantal = optioneel getal dat tussen haakjes achter de titel komt
// nieuw  = toon het label "nieuw" als er een nieuwe laag in de groep zit
function groep(ouder, titel, { klasse = 'groep', open = false, aantal, nieuw = false } = {}) {
  const details = element('details', klasse);
  details.open = open;
  const summary = element('summary', '', titel);
  if (aantal !== undefined) summary.appendChild(element('span', 'aantal', `(${aantal})`));
  if (nieuw) summary.appendChild(element('span', 'nieuw', 'nieuw'));
  const inhoud = element('div', 'inhoud');
  details.append(summary, inhoud);
  ouder.appendChild(details);
  return inhoud;
}

// Eén laag met vinkje, optioneel zoomknop en een optievak dat zichtbaar wordt als de laag aan staat
// - tekst        : naam van de laag in het paneel
// - tooltip      : extra uitleg die verschijnt als je met de muis over de naam gaat
// - aan          : of het vinkje meteen aan staat
// - bbox         : gebied van de laag; als dat bekend is komt er een zoomknop (⌖)
// - nieuw        : laag is sinds het vorige bezoek bijgekomen (label "nieuw")
// - sleutel      : naam waaronder het dashboard de laag kan vinden en aanzetten
// - bijWijziging : wat er moet gebeuren als iemand het vinkje aan- of uitzet
// - altijd       : laag blijft zichtbaar bij het filter "Alleen lagen voor 3-30-300"
function laagRij(ouder, { tekst, tooltip, aan = false, bbox, nieuw = false, sleutel, bijWijziging, altijd = false }) {
  const rij = element('div', 'laag');
  // Hoort deze laag bij de 3-30-300-regel? (voor het filter)
  rij.dataset.relevant = altijd || isRelevant(tekst + ' ' + (tooltip || '')) ? '1' : '0';
  // Tekst waarop het zoekveld later kan zoeken (naam + tooltip, in kleine letters)
  // Nieuwe lagen zijn ook te vinden door "nieuw" in te typen
  rij.dataset.zoek = (tekst + ' ' + (tooltip || '') + (nieuw ? ' nieuw' : '')).toLowerCase();

  // Het vinkje met de naam van de laag
  const regel = element('div', 'regel');
  const label = element('label');
  const box = element('input');
  box.type = 'checkbox';
  box.checked = aan;
  label.append(box, ' ' + tekst);
  if (nieuw) label.appendChild(element('span', 'nieuw', 'nieuw'));
  if (tooltip) label.title = tooltip;
  regel.appendChild(label);

  // Zoomknop: vliegt met de camera naar het gebied van de laag
  if (bbox) {
    const zoom = element('button', 'zoom', '⌖');
    zoom.title = 'Zoom naar laag';
    zoom.onclick = () => zoomNaar(bbox);
    regel.appendChild(zoom);
  }

  // Het (voorlopig verborgen) optievak onder de laag
  const opties = element('div', 'opties');
  opties.hidden = true;
  rij.append(regel, opties);
  ouder.appendChild(rij);

  // Als het vinkje verandert: voer de opgegeven actie uit
  box.onchange = () => bijWijziging(box.checked);
  // Onthouden, zodat het dashboard deze laag kan aanzetten
  if (sleutel) LAAG_RIJEN.set(sleutel, { rij, box, bbox });
  return { rij, box, opties, label };
}

// Toont een rode foutmelding in het paneel
function toonFout(ouder, tekst) {
  ouder.appendChild(element('div', 'fout', tekst));
}

// Laat de camera naar een gebied vliegen: [west, zuid, oost, noord]
function zoomNaar([w, z, o, n]) {
  viewer.camera.flyTo({ destination: Cesium.Rectangle.fromDegrees(w, z, o, n) });
}

// Paneel in-/uitklappen
// Bij een klik op de knop wordt het paneel kleiner of weer groter,
// en verandert het teken op de knop tussen "–" en "+".
document.getElementById('inklappen').onclick = e => {
  const paneel = document.getElementById('paneel');
  paneel.classList.toggle('dicht');
  e.target.textContent = paneel.classList.contains('dicht') ? '+' : '–';
};

// Hoort een laag bij de 3-30-300-regel? Ja als een van de RELEVANT_WOORDEN in de naam staat
const RELEVANT_PATROON = new RegExp(RELEVANT_WOORDEN.join('|'), 'i');
function isRelevant(t) { return RELEVANT_PATROON.test(t); }

// Zoekveld en het vinkje "Alleen lagen voor 3-30-300": filteren samen de lagenlijst
const zoekVeld = document.getElementById('zoek');
const relevantVinkje = document.getElementById('alleenRelevant');
relevantVinkje.checked = leesOpslag('alleen-relevant') ?? true;
function filterLagen() {
  const term = zoekVeld.value.trim().toLowerCase();
  const alleenRelevant = relevantVinkje.checked;
  // Stap 1: elke laag tonen of verbergen
  for (const rij of lagenDiv.querySelectorAll('.laag')) {
    rij.hidden = (term !== '' && !rij.dataset.zoek.includes(term)) || (alleenRelevant && rij.dataset.relevant !== '1');
  }
  // Stap 2: groepen zonder zichtbare lagen verbergen, groepen mét treffers openklappen
  // Diepste groepen eerst, zodat lege bovenliggende groepen ook verdwijnen.
  // Groepen met een melding ("laden…" of een fout) blijven zichtbaar.
  const groepen = [...lagenDiv.querySelectorAll('details')].reverse();
  for (const d of groepen) {
    const treffer = d.querySelector('.laag:not([hidden])');
    const melding = d.querySelector('.bezig, .fout');
    d.hidden = (term !== '' || alleenRelevant) && !treffer && !melding;
    if (term !== '' && treffer) d.open = true;
  }
}
zoekVeld.oninput = filterLagen;
relevantVinkje.onchange = () => { schrijfOpslag('alleen-relevant', relevantVinkje.checked); filterLagen(); planDash(); };


// ---------------------------------------------------------------------
//  Kaarttegels
//  Voor elke kaart uit instelling 2 (KAARTTEGELS) maken we een laag op
//  de kaart en een regel met vinkje in het paneel.
// ---------------------------------------------------------------------
{
  const sectie = groep(lagenDiv, 'Kaarttegels', { klasse: 'sectie', open: true });
  for (const laag of KAARTTEGELS) {
    // Afhankelijk van het type (wms of xyz) een andere manier van ophalen
    const provider = laag.type === 'wms'
      ? new Cesium.WebMapServiceImageryProvider({
          url: laag.url, layers: laag.layers,
          parameters: { transparent: true, format: 'image/png' },
        })
      : laag.type === 'wmts'
      ? new Cesium.WebMapTileServiceImageryProvider({
          url: laag.url, layer: laag.layer, style: 'default', format: laag.formaat,
          tileMatrixSetID: laag.matrixset, maximumLevel: laag.maxNiveau,
        })
      : new Cesium.UrlTemplateImageryProvider({ url: laag.url, maximumLevel: 19 });

    // Laag aan de kaart toevoegen en het vinkje eraan koppelen
    const kaartlaag = viewer.imageryLayers.addImageryProvider(provider);
    kaartlaag.show = laag.aan;
    laagRij(sectie, { tekst: laag.naam, aan: laag.aan, altijd: true, bijWijziging: v => (kaartlaag.show = v) });
  }
}


// ---------------------------------------------------------------------
//  3D-tiles
//  Voor elke 3D-laag uit instelling 3 (TILES_3D) de 3D-objecten laden,
//  zoals in het voorbeeldscript (17-12-2026): Cesium3DTileset.fromUrl en
//  het vinkje in het lagenpaneel gekoppeld aan de laag. Mislukt het laden,
//  dan verschijnt er een foutmelding achter de naam.
// ---------------------------------------------------------------------
{
  const sectie = groep(lagenDiv, '3D-tiles', { klasse: 'sectie', open: true });
  for (const laag of TILES_3D) {
    let tileset = null;   // wordt gevuld zodra de 3D-objecten binnen zijn
    const { box, label } = laagRij(sectie, {
      tekst: laag.naam, aan: laag.aan, altijd: true,
      bijWijziging: v => { if (tileset) tileset.show = v; },
    });
    (async () => {
      try {
        tileset = await Cesium.Cesium3DTileset.fromUrl(laag.url, {
          maximumScreenSpaceError: laag.detail ?? 16,                   // minder detail in de verte = sneller
          cacheBytes: (laag.geheugenMB ?? 512) * 1024 * 1024,
        });
        tileset.show = box.checked;
        viewer.scene.primitives.add(tileset);
        const versie = (laag.url.match(/\/v(\d{4})(\d{2})(\d{2})\//) || []).slice(1).join('-');
        if (versie) label.title = `Versie ${versie}\n${laag.url}`;
        dashTiles(laag, laag.url);
      } catch (e) {
        console.error(`${laag.naam} laden mislukt:`, e);
        toonFout(label, 'Laden mislukt');
        dashVersie(laag.naam, { status: 'fout', toelichting: 'Laden mislukt' });
      }
    })();
  }
}


// ---------------------------------------------------------------------
//  WFS (vaste lagen)
//  Voor elke laag uit instelling 4 (WFS_LAGEN) een regel in het paneel.
//  Het eigenlijke werk gebeurt in maakWfsLaag (verderop).
// ---------------------------------------------------------------------
if (WFS_LAGEN.length) {   // geen vaste WFS-lagen meer: dan ook geen lege groep (10-12-2026)
  const sectie = groep(lagenDiv, 'WFS', { klasse: 'sectie', open: true });
  for (const laag of WFS_LAGEN) maakWfsLaag(laag, sectie);
  filterLagen();
}


// ---------------------------------------------------------------------
//  Provincie Zuid-Holland: WMS en WFS uit GetCapabilities
//  Voor elke dienst uit instelling 5 wordt de "inhoudsopgave" opgevraagd
//  en worden alle lagen daaruit in het paneel gezet.
// ---------------------------------------------------------------------
{
  const hoofd = groep(lagenDiv, 'Provincie Zuid-Holland', { klasse: 'sectie', open: true });
  // Snelheid: pas ophalen als de eerste gemeente op de kaart staat (instelling 18)
  const wacht = element('div', 'bezig', 'Lagen worden geladen zodra de kaart klaar is…');
  hoofd.appendChild(wacht);
  EERSTE_KAART.then(() => {
    wacht.remove();
    for (const dienst of PZH_WMS) laadWmsDienst(dienst, hoofd);
    PZH_WFS.forEach(dienst => laadWfsDienst(dienst, hoofd));
  });
}


// ---------------------------------------------------------------------
//  Groen (RIVM): nieuwste Struikenkaart en Groenkaart
//  Voor elke regel uit instelling 6 (RIVM_GROEN) wordt de nieuwste
//  versie opgezocht en als WMS-laag in het paneel gezet.
// ---------------------------------------------------------------------
{
  const sectie = groep(lagenDiv, 'Groen (RIVM)', { klasse: 'sectie', open: true });
  for (const dienst of RIVM_GROEN) laadRivmLaag(dienst, sectie);
}

// Haalt een XML-document (een gestructureerd tekstbestand) op van internet
// en controleert of het goed is binnengekomen.
// cache: 'no-cache' = altijd bij de dienst controleren of er een nieuwere
// versie is, in plaats van een oude kopie uit de browser te gebruiken.
async function haalXml(url) {
  const antwoord = await fetch(url, { cache: 'no-cache', priority: 'low' });   // lagenlijsten: na de kaart
  if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
  const xml = new DOMParser().parseFromString(await antwoord.text(), 'text/xml');
  if (xml.querySelector('parsererror')) throw new Error('Ongeldige XML');
  return xml.documentElement;
}

// Hulpfuncties om onderdelen uit een XML-document te lezen
// Directe kind-elementen op lokale naam (negeert namespaces)
function kinderen(el, naam) {
  return [...el.children].filter(k => k.localName === naam);
}
// De tekst van het eerste onderdeel met deze naam (of een lege tekst)
function tekst(el, naam) {
  return kinderen(el, naam)[0]?.textContent.trim() || '';
}

// Laadt één WMS-dienst:
// 1. toont "… laden…" in het paneel
// 2. vraagt de inhoudsopgave (GetCapabilities) op
// 3. leest daar alle lagen uit, vergelijkt ze met het vorige bezoek
//    en ordent ze in groepen
// 4. zet de groepen en lagen in het paneel
// Gaat er iets mis, dan verschijnt er een foutmelding.
async function laadWmsDienst(dienst, ouder) {
  const bezig = element('div', 'bezig', `${dienst.naam} laden…`);
  ouder.appendChild(bezig);
  const start = performance.now();   // voor de reactietijd in het dashboard
  try {
    const caps = await haalXml(dienst.url + '?service=WMS&request=GetCapabilities&version=1.3.0');
    const ms = Math.round(performance.now() - start);
    const capability = kinderen(caps, 'Capability')[0];
    const wortel = kinderen(capability, 'Layer')[0];
    const lagen = kinderen(wortel, 'Layer').map(leesWmsLaag);
    const blad = bladeren(lagen);
    const verschil = actualiseer(dienst.naam, 'wms:' + dienst.url, blad);
    dashDienstKlaar(dienst.naam, { status: 'ok', ms, aantal: blad.length, verschil, nieuw: blad.filter(l => l.nieuw).length },
      bladerenMetOuder(lagen).map(l => ({ sleutel: `${dienst.naam}|${l.naam}`, titel: l.titel, laagnaam: l.naam, ouder: l.ouder })));
    const boom = bouwBoom(lagen);

    // Groep voor deze dienst op de plek van de "laden…"-tekst zetten
    const inhoud = groep(ouder, dienst.naam, { klasse: 'groep', aantal: telBladeren(boom), nieuw: bevatNieuw(boom) });
    ouder.insertBefore(inhoud.parentElement, bezig);
    tekenBoom(boom, inhoud, (laag, container) => maakWmsLaag(dienst, laag, container));
  } catch (e) {
    console.error(dienst.url, e);
    toonFout(ouder, `${dienst.naam}: laden mislukt (${e.message})`);
    meld(`${dienst.naam}: laden mislukt (${e.message})`);
    dashDienstKlaar(dienst.naam, { status: 'fout', fout: e.message, ms: Math.round(performance.now() - start) });
  }
  bezig.remove();
  filterLagen();
}

// Leest één <Layer> uit een WMS-capabilities (recursief voor groepslagen)
// Haalt per laag op: technische naam, leesbare titel, het gebied (bbox),
// de beschikbare stijlen met bijbehorende legenda, en eventuele sublagen.
function leesWmsLaag(el) {
  const naam = tekst(el, 'Name');

  // Het gebied waar de laag gegevens heeft
  const extent = kinderen(el, 'EX_GeographicBoundingBox')[0];
  const bbox = extent
    ? ['westBoundLongitude', 'southBoundLatitude', 'eastBoundLongitude', 'northBoundLatitude']
        .map(t => parseFloat(tekst(extent, t)))
    : null;

  // De stijlen (verschillende weergaven van dezelfde laag) met hun legenda-plaatje
  const stijlen = kinderen(el, 'Style').map(s => {
    const legendaUrl = kinderen(s, 'LegendURL')[0];
    const bron = legendaUrl && kinderen(legendaUrl, 'OnlineResource')[0];
    const href = bron?.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || bron?.getAttribute('xlink:href');
    return {
      naam: tekst(s, 'Name'),
      titel: tekst(s, 'Title') || tekst(s, 'Name'),
      legenda: href ? href.replace(/%26/g, '&') : null,
    };
  });

  return {
    naam,
    sleutel: naam,
    // Titel leesbaarder maken: liggende streepjes (_) worden spaties
    titel: (tekst(el, 'Title') || naam).replace(/_-_/g, ' - ').replace(/_/g, ' '),
    bbox,
    stijlen,
    kinderen: kinderen(el, 'Layer').map(leesWmsLaag),
  };
}

// Laadt één WFS-dienst; werkt hetzelfde als laadWmsDienst hierboven,
// maar dan voor een dienst die losse objecten levert
async function laadWfsDienst(dienst, ouder) {
  const bezig = element('div', 'bezig', `${dienst.naam} laden…`);
  ouder.appendChild(bezig);
  const start = performance.now();   // voor de reactietijd in het dashboard
  try {
    const caps = await haalXml(dienst.url + '?service=WFS&request=GetCapabilities&version=2.0.0');
    const ms = Math.round(performance.now() - start);
    const lijst = kinderen(caps, 'FeatureTypeList')[0];
    // Elke objectsoort (FeatureType) in de inhoudsopgave wordt een laag
    const typen = kinderen(lijst, 'FeatureType').map((ft, i) => {
      // Het gebied waarin deze objecten liggen (linksonder en rechtsboven)
      const box = kinderen(ft, 'WGS84BoundingBox')[0];
      const [w, z] = tekst(box, 'LowerCorner').split(/\s+/).map(Number);
      const [o, n] = tekst(box, 'UpperCorner').split(/\s+/).map(Number);
      const naam = tekst(ft, 'Name');
      return {
        naam: tekst(ft, 'Title') || naam,
        sleutel: naam.split(':').pop(),
        titel: tekst(ft, 'Title') || naam,
        url: dienst.url,
        typeName: naam,
        max: dienst.max,
        bereik: [w, z, o, n],
        bbox: null,                       // null = laden voor het huidige kaartbeeld
        kleur: WFS_KLEUREN[i % WFS_KLEUREN.length],   // om de beurt een kleur uit de lijst
        kinderen: [],
      };
    });
    const verschil = actualiseer(dienst.naam, 'wfs:' + dienst.url, typen);
    const dashLagen = typen.map(t => ({ sleutel: `wfs|${t.typeName}`, titel: t.titel, laagnaam: t.sleutel,
                                        dienst: dienst.naam, url: dienst.url, typeName: t.typeName }));
    dashDienstKlaar(dienst.naam, { status: 'ok', ms, aantal: typen.length, verschil, nieuw: typen.filter(t => t.nieuw).length }, dashLagen);
    if (DASH_TELLEN) {                           // loopt op de achtergrond; TELLEN_BEWAAR_UUR onthouden
      const geteld = leesOpslag('tellen:' + dienst.url);
      const vers = geteld && Date.now() - geteld < TELLEN_BEWAAR_UUR * 36e5 && dashLagen.every(l => DASH.objecten[l.sleutel]);
      if (!vers) telObjecten(dashLagen).then(() => schrijfOpslag('tellen:' + dienst.url, Date.now()));
    }
    const boom = bouwBoom(typen);

    const inhoud = groep(ouder, dienst.naam, { klasse: 'groep', aantal: typen.length, nieuw: bevatNieuw(boom) });
    ouder.insertBefore(inhoud.parentElement, bezig);
    tekenBoom(boom, inhoud, (laag, container) => maakWfsLaag(laag, container));
  } catch (e) {
    console.error(dienst.url, e);
    toonFout(ouder, `${dienst.naam}: laden mislukt (${e.message})`);
    meld(`${dienst.naam}: laden mislukt (${e.message})`);
    dashDienstKlaar(dienst.naam, { status: 'fout', fout: e.message, ms: Math.round(performance.now() - start) });
  }
  bezig.remove();
  filterLagen();
}

// Laadt de nieuwste versie van één RIVM-kaart (Struikenkaart, Groenkaart):
// 1. vraagt de inhoudsopgave van de RIVM-dienst op
// 2. zoekt alle lagen met het zoekwoord in de naam
// 3. kiest de nieuwste op datum in de laagnaam (rivm_JJJJMMDD_...)
// 4. zet die als gewone WMS-laag in het paneel (met dekking en legenda)
async function laadRivmLaag(dienst, ouder) {
  const bezig = element('div', 'bezig', `${dienst.naam} laden…`);
  ouder.appendChild(bezig);
  const start = performance.now();   // voor de reactietijd in het dashboard
  try {
    const caps = await haalXml(dienst.url + '?service=WMS&request=GetCapabilities&version=1.3.0');
    const ms = Math.round(performance.now() - start);
    const wortel = kinderen(kinderen(caps, 'Capability')[0], 'Layer')[0];
    const zoek = dienst.zoek.toLowerCase();
    const treffers = bladeren([leesWmsLaag(wortel)])
      .filter(l => (l.naam + ' ' + l.titel).toLowerCase().includes(zoek));
    if (!treffers.length) throw new Error(`geen laag met "${dienst.zoek}" gevonden`);

    // Nieuwste versie: hoogste datum (8 cijfers) in de laagnaam
    const datum = l => (l.naam.match(/(\d{8})/) || [])[1] || '';
    treffers.sort((a, b) => datum(a).localeCompare(datum(b)) || a.naam.localeCompare(b.naam));
    const laag = treffers[treffers.length - 1];
    // Het jaartal aan het eind van de naam (bijv. _2022) komt achter de naam in het paneel
    const jaar = (laag.naam.match(/_(\d{4})$/) || [])[1];
    laag.kort = jaar ? `${dienst.naam} ${jaar}` : dienst.naam;
    const verschil = actualiseer(dienst.naam, `rivm:${dienst.url}:${zoek}`, [laag]);
    dashDienstKlaar(`${dienst.naam} (RIVM)`, { status: 'ok', ms, aantal: 1, verschil, nieuw: laag.nieuw ? 1 : 0 },
      [{ sleutel: `${dienst.naam}|${laag.naam}`, titel: laag.kort, categorie: 'Groen (RIVM)' }]);
    dashVersie(dienst.naam, {
      status: 'ok', versie: laag.naam, datum: datumUit8(datum(laag)), nieuw: laag.nieuw,
      toelichting: `${treffers.length} ${treffers.length === 1 ? 'versie' : 'versies'} bij het RIVM` + (jaar ? `, gegevensjaar ${jaar}` : ''),
    });

    // Op de plek van de "laden…"-tekst zetten, zodat de volgorde gelijk blijft
    const plek = element('div');
    ouder.insertBefore(plek, bezig);
    maakWmsLaag(dienst, laag, plek);
  } catch (e) {
    console.error(dienst.url, e);
    toonFout(ouder, `${dienst.naam}: laden mislukt (${e.message})`);
    meld(`${dienst.naam}: laden mislukt (${e.message})`);
    dashDienstKlaar(`${dienst.naam} (RIVM)`, { status: 'fout', fout: e.message, ms: Math.round(performance.now() - start) });
    dashVersie(dienst.naam, { status: 'fout', toelichting: e.message });
  }
  bezig.remove();
  filterLagen();
}


// ---------------------------------------------------------------------
//  Lagen groeperen tot een overzichtelijke boom
//  Lagen met hetzelfde begin van de naam (GEBPROFIEL_, HITTE_, ...) komen
//  in één groep. Grote groepen worden nog een niveau verder opgesplitst.
//  Zo krijg je in plaats van één lange lijst met honderden lagen een
//  nette indeling in mapjes, zoals in een verkenner op de computer.
// ---------------------------------------------------------------------

// Verdeelt een lijst lagen in groepen ("mapjes") en losse lagen
// diepte      = 0 voor het bovenste niveau, 1 voor een subgroep
// ouderBegin  = het stuk titel dat de bovenliggende groep al toont
function bouwBoom(lagen, diepte = 0, ouderBegin = '') {
  const bestaandeGroepen = [];
  const perSleutel = new Map();

  // Stap 1: elke laag in een stapel leggen op basis van het begin van de naam
  for (const laag of lagen) {
    if (laag.kinderen.length) {
      // Groepslaag uit de capabilities zelf (o.a. ArcGIS)
      bestaandeGroepen.push({ titel: laag.titel, kinderen: bouwBoom(laag.kinderen) });
      continue;
    }
    if (!laag.naam && !laag.typeName) continue;   // lagen zonder naam overslaan
    // Bijv. "HITTE_2050_hoog" -> sleutel "HITTE" (cijfers aan het eind worden weggelaten)
    const delen = laag.sleutel.split('_');
    const sleutel = (delen[diepte] || delen[0]).replace(/\d.*$/, '').toUpperCase() || laag.sleutel;
    if (diepte === 0 && PZH_WEG_GROEPEN.includes(sleutel)) continue;   // keuzetabel kaartlagen (10-12-2026)
    if (!perSleutel.has(sleutel)) perSleutel.set(sleutel, []);
    perSleutel.get(sleutel).push(laag);
  }

  // Stap 2: van elke stapel met minstens 2 lagen een groep maken
  const groepen = [];
  const los = [];
  for (const [sleutel, items] of perSleutel) {
    if (items.length < 2) { los.push(...items); continue; }   // één laag alleen = geen groep nodig

    // Groepstitel bepalen: vaste naam uit GROEPNAMEN, of het gedeelde begin van de titels
    const begin = gemeenschappelijkBegin(items.map(l => l.titel));
    const eigen = begin.startsWith(ouderBegin) ? begin.slice(ouderBegin.length) : begin;
    const titel = (diepte === 0 && GROEPNAMEN[sleutel]) || netjes(eigen) || sleutel;
    // Binnen de groep een kortere naam tonen (zonder het herhaalde begin)
    for (const l of items) l.kort = netjes(l.titel.slice(begin.length)) || l.titel;

    // Groepen met meer dan 15 lagen nog één keer verder opsplitsen
    const inhoud = diepte === 0 && items.length > 15 ? bouwBoom(items, 1, begin) : sorteer(items);
    groepen.push({ titel, kinderen: inhoud });
  }
  for (const l of los) l.kort = netjes(l.titel.slice(ouderBegin.length)) || l.titel;

  // Stap 3: alle groepen op alfabet zetten
  groepen.push(...bestaandeGroepen);
  groepen.sort((a, b) => a.titel.localeCompare(b.titel, 'nl'));

  // Losse lagen: bovenaan in een groep "Overige lagen", dieper gewoon tussen de groepen
  if (diepte === 0 && groepen.length && los.length) {
    groepen.push({ titel: 'Overige lagen', kinderen: sorteer(los) });
    return groepen;
  }
  return [...groepen, ...sorteer(los)];
}

// Zet lagen op alfabetische volgorde (en "laag 2" vóór "laag 10")
function sorteer(lagen) {
  return lagen.sort((a, b) => a.titel.localeCompare(b.titel, 'nl', { numeric: true }));
}

// Gemeenschappelijk begin van teksten, afgekapt op een woordgrens
// Voorbeeld: "Hitte 2030" en "Hitte 2050" hebben als gemeenschappelijk begin "Hitte "
function gemeenschappelijkBegin(teksten) {
  let begin = teksten[0];
  for (const t of teksten) {
    let i = 0;
    while (i < begin.length && i < t.length && begin[i] === t[i]) i++;
    begin = begin.slice(0, i);
  }
  // Niet midden in een woord afbreken
  if (teksten.some(t => t.length > begin.length && t[begin.length] !== ' ')) {
    begin = begin.slice(0, begin.lastIndexOf(' ') + 1);
  }
  return begin;
}

// Maakt een titel netjes: haalt overbodige streepjes, dubbele punten en
// spaties aan het begin/eind weg, en losse woordjes als "per", "van",
// "in" en "en" aan het eind
function netjes(t) {
  return t.replace(/^[\s\-–:,]+|[\s\-–(:,]+$/g, '').replace(/\s+(per|van|in|en)$/, '');
}

// Telt hoeveel echte lagen (geen groepen) er in een boom zitten;
// dit is het getal dat tussen haakjes achter een groepsnaam staat
function telBladeren(knopen) {
  return knopen.reduce((n, k) => n + (k.kinderen?.length && !k.typeName ? telBladeren(k.kinderen) : 1), 0);
}

// Zet de boom met groepen en lagen daadwerkelijk in het paneel:
// een groep wordt een uitklapbaar kopje, een laag een regel met vinkje
function tekenBoom(knopen, ouder, maakLaag) {
  for (const k of knopen) {
    if (k.kinderen?.length && !k.typeName) {
      const inhoud = groep(ouder, k.titel, { aantal: telBladeren(k.kinderen), nieuw: bevatNieuw(k.kinderen) });
      tekenBoom(k.kinderen, inhoud, maakLaag);
    } else {
      maakLaag(k, ouder);
    }
  }
}


// ---------------------------------------------------------------------
//  WMS-laag: wordt pas aangemaakt bij het aanzetten
//  (zo wordt er niets onnodig gedownload voor lagen die uit staan)
//  Opties: transparantie, stijl en legenda. Klikken op de kaart geeft
//  objectinformatie (GetFeatureInfo) in het infovenster.
// ---------------------------------------------------------------------

function maakWmsLaag(dienst, laag, ouder) {
  let kaartlaag = null;   // de laag op de kaart; bestaat pas na de eerste keer aanzetten
  let stijl = laag.stijlen[0] || { naam: '', legenda: null };   // standaard de eerste stijl

  // Regel met vinkje in het paneel
  const { opties } = laagRij(ouder, {
    tekst: laag.kort || laag.titel,
    tooltip: `${laag.titel}\n(${laag.naam})`,
    sleutel: `${dienst.naam}|${laag.naam}`,
    bbox: laag.bbox,
    nieuw: laag.nieuw,
    bijWijziging: v => {
      // Eerste keer aanzetten: de laag aanmaken en aan de kaart toevoegen
      if (v && !kaartlaag) {
        kaartlaag = new Cesium.ImageryLayer(maakProvider(), { alpha: schuif.value / 100 });
        viewer.imageryLayers.add(kaartlaag);
      }
      // Laag en optievak tonen of verbergen
      if (kaartlaag) kaartlaag.show = v;
      opties.hidden = !v;
      // Legenda pas ophalen als de laag voor het eerst aangaat
      if (v && !legenda.src && stijl.legenda) legenda.src = stijl.legenda;
    },
  });

  // Transparantie
  // Schuifbalk "Dekking": 0 = onzichtbaar, 100 = volledig dekkend (standaard 80)
  const rijT = element('div', 'rij');
  const schuif = element('input');
  schuif.type = 'range'; schuif.min = 0; schuif.max = 100; schuif.value = 80;
  schuif.oninput = () => { if (kaartlaag) kaartlaag.alpha = schuif.value / 100; };
  rijT.append(element('span', '', 'Dekking'), schuif);
  opties.appendChild(rijT);

  // Stijlkeuze (alleen als er meerdere stijlen zijn)
  // Bij een andere stijl wordt de laag opnieuw aangemaakt op dezelfde plek
  // in de stapel lagen, zodat de volgorde op de kaart gelijk blijft.
  if (laag.stijlen.length > 1) {
    const rijS = element('div', 'rij');
    const keuze = element('select');
    laag.stijlen.forEach((s, i) => keuze.add(new Option(s.titel, i)));
    keuze.onchange = () => {
      stijl = laag.stijlen[keuze.value];
      legenda.src = stijl.legenda || '';
      if (!kaartlaag) return;
      const index = viewer.imageryLayers.indexOf(kaartlaag);
      viewer.imageryLayers.remove(kaartlaag);
      kaartlaag = new Cesium.ImageryLayer(maakProvider(), { alpha: schuif.value / 100 });
      viewer.imageryLayers.add(kaartlaag, index);
    };
    rijS.append(element('span', '', 'Stijl'), keuze);
    opties.appendChild(rijS);
  }

  // Legenda
  // Plaatje dat uitlegt wat de kleuren op de kaart betekenen.
  // Lukt het laden niet, dan wordt het vak verborgen.
  const legendaDiv = element('div', 'legenda');
  const legenda = element('img');
  legenda.alt = 'Legenda';
  legenda.onerror = () => (legendaDiv.hidden = true);
  legenda.onload = () => (legendaDiv.hidden = false);
  legendaDiv.appendChild(legenda);
  opties.appendChild(legendaDiv);

  // Maakt de verbinding met de WMS-dienst voor deze laag in de gekozen stijl.
  // Hierin staat ook hoe informatie wordt opgevraagd als je op de kaart klikt.
  function maakProvider() {
    const provider = new Cesium.WebMapServiceImageryProvider({
      url: dienst.url,
      layers: laag.naam,
      parameters: { transparent: true, format: 'image/png', styles: stijl.naam },
      // Alleen plaatjes ophalen binnen het gebied van de laag
      rectangle: laag.bbox ? Cesium.Rectangle.fromDegrees(...laag.bbox) : undefined,
      // Formaten voor objectinformatie bij een klik (eerst JSON, anders HTML)
      getFeatureInfoFormats: [
        new Cesium.GetFeatureInfoFormat('json', dienst.infoFormaat),
        new Cesium.GetFeatureInfoFormat('text', 'text/html'),
      ],
    });
    // Objecten zonder naam krijgen de laagtitel als kop in het infovenster
    const pickFeatures = provider.pickFeatures.bind(provider);
    provider.pickFeatures = (...args) => pickFeatures(...args)?.then(objecten => {
      for (const o of objecten || []) o.name ||= laag.titel;
      return objecten;
    });
    return provider;
  }
}


// ---------------------------------------------------------------------
//  WFS-laag: objecten als GeoJSON, op het terrein gedrapeerd
//  laag.bbox = vaste bbox, of null om voor het huidige kaartbeeld te laden
//  (bij null worden alleen de objecten opgehaald die je op dat moment
//  in beeld hebt; met de knop "Herladen" haal je ze opnieuw op nadat
//  je naar een ander gebied bent gegaan)
// ---------------------------------------------------------------------

function maakWfsLaag(laag, ouder) {
  // Een "bak" waar de objecten van deze laag in komen
  const bron = new Cesium.GeoJsonDataSource(laag.naam);
  viewer.dataSources.add(bron);
  bron.show = !!laag.aan;
  let geladen = false;   // onthoudt of de objecten al een keer zijn opgehaald

  // Regel met vinkje in het paneel
  const { opties } = laagRij(ouder, {
    tekst: laag.kort || laag.naam,
    tooltip: laag.typeName,
    sleutel: laag.typeName ? `wfs|${laag.typeName}` : undefined,
    aan: laag.aan,
    bbox: laag.bereik || laag.bbox,
    nieuw: laag.nieuw,
    bijWijziging: v => {
      bron.show = v;
      opties.hidden = !v;
      if (v && !geladen) laadWfs();   // pas ophalen bij de eerste keer aanzetten
    },
  });

  // Optievak: gekleurd vierkantje, statustekst en eventueel een "Herladen"-knop
  const rij = element('div', 'rij');
  const vlak = element('span', 'kleur');
  vlak.style.background = laag.kleur;
  const status = element('span', 'status');
  status.style.flex = '1';
  rij.append(vlak, status);
  if (!laag.bbox) {
    const herlaad = element('button', '', 'Herladen');
    herlaad.title = 'Objecten opnieuw laden voor het huidige kaartbeeld';
    herlaad.onclick = laadWfs;
    rij.appendChild(herlaad);
  }
  opties.appendChild(rij);
  opties.hidden = !laag.aan;

  // Haalt de objecten op bij de WFS-dienst en zet ze op de kaart
  async function laadWfs() {
    geladen = true;
    // Welk gebied? De vaste bbox, anders het huidige beeld, anders het hele bereik van de laag
    const bbox = laag.bbox || huidigBeeld() || laag.bereik;
    const [minLon, minLat, maxLon, maxLat] = bbox;
    // Het webadres samenstellen waarmee we de objecten opvragen
    const url = laag.url + '?' + new URLSearchParams({
      service: 'WFS', version: '2.0.0', request: 'GetFeature',
      typeNames: laag.typeName,
      outputFormat: 'application/json',
      srsName: 'EPSG:4326',             // coördinaten in graden lengte/breedte
      count: laag.max,                  // niet meer dan het maximum aantal objecten
      bbox: `${minLat},${minLon},${maxLat},${maxLon},urn:ogc:def:crs:EPSG::4326`,
    });

    status.className = 'status';
    status.textContent = 'Laden…';
    try {
      // Gegevens ophalen (altijd de actuele versie bij de dienst controleren)
      const antwoord = await fetch(url, { cache: 'no-cache' });
      if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
      const geojson = await antwoord.json();
      zetLonLatGoed(geojson, bbox);
      delete geojson.crs;
      // Objecten op de kaart tekenen in de kleur van de laag,
      // vastgeplakt aan het terrein (clampToGround)
      const kleur = Cesium.Color.fromCssColorString(laag.kleur);
      await bron.load(geojson, {
        clampToGround: true,
        stroke: kleur,
        strokeWidth: 3,
        fill: kleur.withAlpha(0.35),    // vlakken half doorzichtig
      });
      stileer(bron, kleur, laag.naam);

      // Melden hoeveel objecten er zijn geladen
      const n = geojson.features.length;
      status.textContent = n >= laag.max
        ? `${n} objecten (maximum bereikt, zoom in en herlaad)`
        : `${n} objecten`;
    } catch (e) {
      console.error(e);
      status.className = 'fout';
      status.textContent = 'Laden mislukt';
    }
  }

  // Staat de laag bij het openen al aan? Dan meteen ophalen.
  if (laag.aan) laadWfs();
}

// Huidig kaartbeeld als [minLon, minLat, maxLon, maxLat]
// (geeft niets terug als je bijvoorbeeld naar de horizon kijkt)
function huidigBeeld() {
  const r = viewer.camera.computeViewRectangle();
  if (!r) return null;
  return [r.west, r.south, r.east, r.north].map(Cesium.Math.toDegrees);
}

// Maakt WFS-objecten goed zichtbaar op het terrein:
// randen om vlakken, punten als gekleurde stippen die niet in het terrein wegzakken
function stileer(bron, kleur, laagNaam) {
  const nu = Cesium.JulianDate.now();
  for (const entity of bron.entities.values) {
    // Objecten zonder naam krijgen de laagnaam (als kop in het infovenster)
    if (!entity.name) entity.name = laagNaam;

    // Vlakken: een duidelijke rand eromheen tekenen
    if (entity.polygon) {
      const hierarchie = entity.polygon.hierarchy.getValue(nu);
      if (hierarchie?.positions?.length) {
        entity.polyline = new Cesium.PolylineGraphics({
          positions: [...hierarchie.positions, hierarchie.positions[0]],
          clampToGround: true,
          width: 2,
          material: kleur,
        });
      }
    }

    // Punten: standaard speldje vervangen door een gekleurde stip met witte rand
    if (entity.billboard) {
      entity.billboard = undefined;
      entity.point = new Cesium.PointGraphics({
        pixelSize: 9,
        color: kleur,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 1.5,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,   // altijd zichtbaar, ook achter een heuvel
      });
    }
  }
}

// Sommige WFS-servers geven [lat, lon] terug i.p.v. [lon, lat]: draai dan om
// We controleren dit door te kijken of het eerste punt binnen het
// opgevraagde gebied valt. Zo niet, dan zijn de getallen verwisseld.
function zetLonLatGoed(geojson, [minLon, minLat, maxLon, maxLat]) {
  // Het allereerste coördinaatpunt opzoeken
  let c = geojson.features[0]?.geometry?.coordinates;
  while (Array.isArray(c?.[0])) c = c[0];
  if (!c) return;
  // Valt het punt (met wat speling) binnen het gebied? Dan is alles in orde.
  const klopt = c[0] >= minLon - 1 && c[0] <= maxLon + 1 && c[1] >= minLat - 1 && c[1] <= maxLat + 1;
  if (klopt) return;

  // Anders bij alle objecten de twee getallen van elk punt omwisselen
  const draai = p => (typeof p[0] === 'number' ? [p[1], p[0], ...p.slice(2)] : p.map(draai));
  for (const f of geojson.features) {
    if (f.geometry) f.geometry.coordinates = draai(f.geometry.coordinates);
  }
}
// #####################################################################
//
//   DEEL C: HET DASHBOARD (rechts naast de kaart)
//
//   Toont de kerncijfers, de status van de diensten, de versies van de
//   bronnen, de wijzigingen en de grootste WFS-lagen. Bij het openen staat
//   meteen de laatst bekende stand er (bewaard in de browser); die wordt
//   bijgewerkt zodra de diensten antwoorden.
//   Klik op een laag in het dashboard om hem op de kaart aan te zetten.
//   Aangepast door: deel U. Sinds 26-11-2026 (deel AB) staat het tabblad
//   Databronnen ook in de eenvoudige weergave, net als de andere tabbladen.
//
// #####################################################################

// Kleine hulpjes voor het dashboard
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NL_GETAL = new Intl.NumberFormat('nl-NL');
const getal = n => NL_GETAL.format(Number(n));
function datumTijd(d) { return new Date(d).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' }); }
function datumLang(d) { return new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }); }
// "20231221" -> datum
function datumUit8(s) { return s && s.length === 8 ? new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) : null; }
function dagenOud(d) { return Math.floor((Date.now() - new Date(d)) / 864e5); }

// Welke diensten en versies het dashboard toont, in de volgorde van de instellingen
const DASH_DIENSTEN = [
  ...PZH_WMS.map(d => [d.naam, 'WMS']),
  ...PZH_WFS.map(d => [d.naam, 'WFS']),
  ...RIVM_GROEN.map(b => [`${b.naam} (RIVM)`, 'WMS']),
];
const DASH_VERSIES = [...RIVM_GROEN.map(b => b.naam), ...TILES_3D.map(t => t.naam)];
const TILES_NAMEN = new Set(TILES_3D.map(t => t.naam));

// De laatst bekende stand (van het vorige bezoek) meteen overnemen,
// met de status "bijwerken" tot het nieuwe antwoord binnen is
const DASH_VORIG = leesOpslag('dashboard');
function dashBeginRij(vorige, naam, extra = {}) {
  const oud = vorige?.find(r => r.naam === naam);
  return oud ? { ...oud, ...extra, vorigeStatus: oud.status, status: 'bijwerken' }
             : { naam, ...extra, status: 'bezig' };
}
const DASH = {
  start: Date.now(),
  vorigeTijd: DASH_VORIG?.tijd || null,
  diensten: DASH_DIENSTEN.map(([naam, type]) => dashBeginRij(DASH_VORIG?.diensten, naam, { type })),
  versies: DASH_VERSIES.map(naam => dashBeginRij(DASH_VORIG?.versies, naam)),
  lagen: new Map(),                                   // sleutel -> laag (voor de categorieën)
  objecten: { ...(DASH_VORIG?.objecten || {}) },     // sleutel -> { aantal, titel, dienst }
  vorigeCategorieen: DASH_VORIG?.categorieen || null,
  tellen: null,                                       // voortgang van het tellen van objecten
};

// Logboek met wijzigingen (blijft NIEUW_DAGEN dagen bewaard, ook na opnieuw laden)
let LOG = (leesOpslag('wijzigingen') || []).filter(w => Date.now() - w.tijd < NIEUW_DAGEN * 864e5);
function dashLog(dienst, teken, naam, toelichting) {
  LOG.unshift({ tijd: Date.now(), dienst, teken, naam, toelichting });
  LOG = LOG.slice(0, 500);
  schrijfOpslag('wijzigingen', LOG);
  planDash();
}

// Een dienst is klaar (gelukt of mislukt): gegevens overnemen en lagen onthouden
function dashDienstKlaar(naam, gegevens, lagen = []) {
  const rij = DASH.diensten.find(r => r.naam === naam);
  if (rij) Object.assign(rij, { fout: '' }, gegevens);
  for (const l of lagen) DASH.lagen.set(l.sleutel, { ...l, categorie: l.categorie || dashCategorie(l) });
  dashControleerKlaar();
  planDash();
}

// Een versie (RIVM-kaart of 3D-tiles) is bekend
function dashVersie(naam, gegevens) {
  const v = DASH.versies.find(r => r.naam === naam);
  if (v) Object.assign(v, { toelichting: '', nieuw: false }, gegevens);
  dashControleerKlaar();
  planDash();
  // Nieuwe Bomenkaart-versie bekend: de actualiteit van de 3-30-300 bijwerken
  if (naam === 'Bomenkaart') setTimeout(renderActualiteit);
}

// 3D-tiles geladen: versie uit het adres halen (…/v20250903/…) en vergelijken met de vorige keer
function dashTiles(laag, url) {
  const v8 = (url.match(/\/v(\d{8})\//) || [])[1];
  const versie = v8 ? `v${v8}` : 'Geladen';
  const vorige = leesOpslag('tiles:' + laag.naam);
  if (vorige && vorige !== versie) dashLog(laag.naam, '~', versie, `nieuwe versie (was ${vorige})`);
  schrijfOpslag('tiles:' + laag.naam, versie);
  dashVersie(laag.naam, {
    status: 'ok', versie, datum: datumUit8(v8),
    nieuw: LOG.some(w => w.dienst === laag.naam && w.naam === versie),
    toelichting: '',
  });
}

// Categorie van een laag (zelfde indeling als de groepen in het lagenpaneel)
function dashCategorie(l) {
  const sleutel = (l.laagnaam || '').split('_')[0].replace(/\d.*$/, '').toUpperCase();
  if (GROEPNAMEN[sleutel]) return GROEPNAMEN[sleutel];
  if (l.ouder) return l.ouder;                       // groepslaag uit de dienst zelf (o.a. ArcGIS)
  if (sleutel.length > 1) return sleutel[0] + sleutel.slice(1).toLowerCase();
  return 'Overig';
}

// Alle "echte" lagen uit een WMS-boom, met de titel van de groep erboven
function bladerenMetOuder(lagen, ouder = '') {
  return lagen.flatMap(l => (l.kinderen.length
    ? bladerenMetOuder(l.kinderen, l.titel)
    : (l.naam ? [{ ...l, ouder }] : [])));
}

// Hoe ver het ophalen is: alle diensten + alle 3D-tiles
const isKlaar = r => r.status === 'ok' || r.status === 'fout';
function dashVoortgang() {
  const rijen = [...DASH.diensten, ...DASH.versies.filter(v => TILES_NAMEN.has(v.naam))];
  return { klaar: rijen.filter(isKlaar).length, totaal: rijen.length };
}
function dashControleerKlaar() {
  const { klaar, totaal } = dashVoortgang();
  if (klaar === totaal && !DASH.tellen) bewaarDash();
}

// De stand bewaren, zodat die bij het volgende bezoek meteen zichtbaar is
function bewaarDash() {
  const categorieen = {};
  for (const l of DASH.lagen.values()) categorieen[l.categorie] = (categorieen[l.categorie] || 0) + 1;
  schrijfOpslag('dashboard', {
    tijd: DASH.start,
    diensten: DASH.diensten.map(({ vorigeStatus, ...r }) => r),
    versies: DASH.versies.map(({ vorigeStatus, ...r }) => r),
    objecten: DASH.objecten,
    categorieen,
  });
}

// Telt per WFS-laag het aantal objecten (resultType=hits: alleen het aantal, geen objecten).
// Het laatst getelde aantal blijft staan tot het nieuwe binnen is.
async function telObjecten(lijst) {
  DASH.tellen ||= { klaar: 0, totaal: 0, lopend: 0 };
  DASH.tellen.totaal += lijst.length;
  DASH.tellen.lopend++;
  planDash();
  let volgende = 0;
  async function werker() {
    while (volgende < lijst.length) {
      const l = lijst[volgende++];
      try {
        const xml = await haalXml(l.url + '?' + new URLSearchParams({
          service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: l.typeName, resultType: 'hits',
        }));
        const n = xml.getAttribute('numberMatched') ?? xml.getAttribute('numberOfFeatures');
        if (n != null && n !== 'unknown') DASH.objecten[l.sleutel] = { aantal: Number(n), titel: l.titel, dienst: l.dienst };
      } catch (e) {
        console.warn('Objecten tellen mislukt:', l.typeName, e.message);
      }
      DASH.tellen.klaar++;
      planDash();
    }
  }
  await Promise.all(Array.from({ length: GELIJKTIJDIG }, werker));
  // Tellingen van lagen die niet meer bestaan weghalen
  const huidig = new Set(lijst.map(l => l.sleutel));
  const dienst = lijst[0]?.dienst;
  for (const [s, o] of Object.entries(DASH.objecten)) if (o.dienst === dienst && !huidig.has(s)) delete DASH.objecten[s];
  if (--DASH.tellen.lopend === 0) DASH.tellen = null;
  dashControleerKlaar();
  planDash();
}

// Zet een laag uit het lagenpaneel aan: groep openklappen, in beeld schuiven, vinkje aan
function activeerLaag(sleutel, { zoom = false } = {}) {
  const r = LAAG_RIJEN.get(sleutel);
  if (!r) return;
  const paneel = document.getElementById('paneel');
  if (paneel.classList.contains('dicht')) {
    paneel.classList.remove('dicht');
    document.getElementById('inklappen').textContent = '–';
  }
  for (let el = r.rij.parentElement; el && el !== lagenDiv; el = el.parentElement) {
    if (el.tagName === 'DETAILS') { el.open = true; el.hidden = false; }
  }
  r.rij.hidden = false;
  r.rij.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (!r.box.checked) {
    r.box.checked = true;
    r.box.dispatchEvent(new Event('change', { bubbles: true }));
  }
  if (zoom && r.bbox) zoomNaar(r.bbox);
  r.rij.classList.add('uitgelicht');
  setTimeout(() => r.rij.classList.remove('uitgelicht'), 1800);
}


// ---------------------------------------------------------------------
//  Het dashboard tekenen
//  renderDash() tekent alles opnieuw met de gegevens van dit moment;
//  planDash() zorgt dat dit hooguit één keer per beeldverversing gebeurt.
// ---------------------------------------------------------------------
let dashGepland = false;
function planDash() {
  if (dashGepland) return;
  dashGepland = true;
  requestAnimationFrame(() => { dashGepland = false; renderDash(); });
}

function renderDash() {
  const { klaar, totaal } = dashVoortgang();
  const allesBinnen = klaar === totaal;

  // Kopregel
  let status = allesBinnen
    ? `Bijgewerkt ${datumTijd(DASH.start)}`
    : (DASH.vorigeTijd ? `Stand van ${datumTijd(DASH.vorigeTijd)}. Bijwerken… ` : 'Gegevens ophalen… ') +
      `(${klaar} van ${totaal} bronnen binnen)`;
  if (DASH.tellen) status += `. Objecten tellen… (${DASH.tellen.klaar} van ${DASH.tellen.totaal})`;
  document.getElementById('dashStatus').textContent = status;

  // Kerncijfers
  const d = DASH.diensten;
  const isOk = x => x.status === 'ok' || (x.status === 'bijwerken' && x.vorigeStatus === 'ok');
  const ok = d.filter(isOk).length;
  const fout = d.filter(x => x.status === 'fout').length;
  const metData = d.filter(x => x.aantal != null);
  const som = lijst => lijst.reduce((s, x) => s + x.aantal, 0);
  const nieuw = d.reduce((s, x) => s + (x.nieuw || 0), 0);
  const eraf = LOG.filter(w => w.teken === '-').length;
  const tellingen = Object.values(DASH.objecten);
  const opKaart = lagenDiv.querySelectorAll('.laag input:checked').length;
  const tegel = (label, waarde, uitleg, klasse = '', titel = '') =>
    `<div class="kpi" title="${esc(titel)}"><div class="label">${label}</div><div class="waarde ${klasse}">${waarde}</div><div class="uitleg">${uitleg}</div></div>`;
  document.getElementById('kpis').innerHTML = [
    tegel('Diensten', !metData.length && !klaar ? '…' : `${ok}/${d.length}`,
          fout ? `${fout} met een fout` : allesBinnen ? 'Alles bereikbaar' : 'Bijwerken…', fout ? 'slecht' : ''),
    tegel('Kaartlagen', metData.length ? getal(som(metData)) : '…',
          metData.length ? `${getal(lagenDiv.querySelectorAll('.laag[data-relevant="1"]').length)} van ${getal(lagenDiv.querySelectorAll('.laag').length)} in paneel voor 3-30-300` : 'Ophalen…', '',
          metData.length ? `${getal(som(metData.filter(x => x.type === 'WMS')))} WMS en ${getal(som(metData.filter(x => x.type === 'WFS')))} WFS` : ''),
    tegel('Op de kaart', getal(opKaart), opKaart === 1 ? 'laag aan' : 'lagen aan'),
    tegel('Nieuwe lagen', getal(nieuw), `Afgelopen ${NIEUW_DAGEN} dagen`, nieuw ? 'goed' : ''),
    tegel('Verdwenen', getal(eraf), `Afgelopen ${NIEUW_DAGEN} dagen`, eraf ? 'slecht' : ''),
    tegel('WFS-objecten', tellingen.length ? getal(tellingen.reduce((s, o) => s + o.aantal, 0)) : '–',
          tellingen.length ? `${tellingen.length} lagen geteld` : 'Wordt geteld'),
  ].join('');

  // Diensten
  const stip = r => r.status === 'ok' ? 'ok' : r.status === 'fout' ? 'fout' : r.status === 'bijwerken' ? 'oud' : 'bezig';
  const statusTekst = r => ({ ok: 'Bereikbaar', fout: 'Fout', oud: 'Bijwerken…', bezig: 'Ophalen…' })[stip(r)];
  document.getElementById('dashDiensten').innerHTML = `<table class="dashTabel">
    <tr><th>Dienst</th><th class="getal">Lagen</th><th class="getal">Reactie</th></tr>
    ${d.map(r => {
      const v = r.verschil;
      const verschil = v && (v.erbij || v.eraf || v.hernoemd)
        ? ` <span class="klein">${v.erbij ? `<span class="plus">+${v.erbij}</span> ` : ''}${v.eraf ? `<span class="min">-${v.eraf}</span> ` : ''}${v.hernoemd ? `<span class="tilde">~${v.hernoemd}</span>` : ''}</span>` : '';
      return `<tr title="${statusTekst(r)}">
        <td><span class="stip ${stip(r)}"></span>${esc(r.naam)}${verschil}${r.status === 'fout' ? `<div class="fout">${esc(r.fout)}</div>` : ''}</td>
        <td class="getal">${r.aantal != null ? getal(r.aantal) : ''}</td>
        <td class="getal">${r.ms != null ? getal(r.ms) + ' ms' : ''}</td></tr>`;
    }).join('')}</table>`;

  // Versies van bronnen
  document.getElementById('dashVersies').innerHTML = DASH.versies.map(v => `<div class="versie">
      <span class="stip ${stip(v)}" title="${statusTekst(v)}"></span><strong>${esc(v.naam)}</strong>${v.nieuw ? '<span class="nieuw">nieuw</span>' : ''}
      <span class="klein breek">${esc(v.versie || (v.status === 'bezig' ? 'Ophalen…' : ''))}</span>
      ${v.datum ? `<div class="klein">${datumLang(v.datum)}, ${getal(dagenOud(v.datum))} dagen oud</div>` : ''}
      ${v.toelichting ? `<div class="${v.status === 'fout' ? 'fout' : 'klein'}">${esc(v.toelichting)}</div>` : ''}
    </div>`).join('');

  // Wijzigingen (nieuwste bovenaan); een laag die bestaat is aanklikbaar
  document.getElementById('dashPeriode').textContent = `(afgelopen ${NIEUW_DAGEN} dagen)`;
  const klasse = { '+': 'plus', '-': 'min', '~': 'tilde' };
  document.getElementById('dashWijzigingen').innerHTML = LOG.length
    ? `<ul class="wijzigingen">${LOG.map(w => {
        const sleutel = w.teken !== '-' && [`${w.dienst}|${w.naam}`, `wfs|${w.naam}`].find(s => LAAG_RIJEN.has(s));
        const naam = sleutel
          ? `<button class="linkknop" data-sleutel="${esc(sleutel)}" data-zoom="1" title="Op de kaart zetten">${esc(w.naam)}</button>`
          : `<strong>${esc(w.naam)}</strong>`;
        return `<li><span class="teken ${klasse[w.teken]}">${w.teken}</span>${naam}
          <div class="klein">${esc(w.dienst)}: ${esc(w.toelichting)}, ${datumTijd(w.tijd)}</div></li>`;
      }).join('')}</ul>`
    : `<p class="leeg">${allesBinnen ? `Geen wijzigingen in de afgelopen ${NIEUW_DAGEN} dagen.` : 'Bezig met vergelijken…'}</p>`;

  // Grootste WFS-lagen (aanklikbaar)
  const grootste = Object.entries(DASH.objecten).sort((a, b) => b[1].aantal - a[1].aantal).slice(0, 10);
  document.getElementById('dashGrootste').innerHTML = grootste.length
    ? balken(grootste.map(([sleutel, o]) => ({ naam: o.titel, waarde: o.aantal, sleutel })))
    : `<p class="leeg">${DASH.tellen ? 'Objecten worden geteld…' : 'Wordt geteld na het ophalen'}</p>`;

  // Lagen per categorie (live zodra alles binnen is, anders de vorige stand)
  let cats = DASH.vorigeCategorieen && !allesBinnen ? Object.entries(DASH.vorigeCategorieen) : null;
  if (!cats) {
    const tel = {};
    for (const l of DASH.lagen.values()) tel[l.categorie] = (tel[l.categorie] || 0) + 1;
    cats = Object.entries(tel);
  }
  cats.sort((a, b) => b[1] - a[1]);
  const top = cats.slice(0, 12).map(([naam, waarde]) => ({ naam, waarde }));
  const rest = cats.slice(12).reduce((s, [, n]) => s + n, 0);
  if (rest) top.push({ naam: `Overige categorieën (${cats.length - 12})`, waarde: rest });
  document.getElementById('dashCategorie').innerHTML = top.length ? balken(top) : '<p class="leeg">Ophalen…</p>';
}

// Staafdiagram van gewone vakjes; met een sleutel wordt een balk een knop
function balken(items) {
  const max = Math.max(1, ...items.map(i => i.waarde));
  return `<div class="balken">${items.map(i => {
    const tag = i.sleutel ? 'button' : 'div';
    const knop = i.sleutel ? ` data-sleutel="${esc(i.sleutel)}" title="${esc(i.naam)}: klik om op de kaart te zetten"` : ` title="${esc(i.naam)}"`;
    return `<${tag} class="balkrij"${knop}>
      <span class="naam">${esc(i.naam)}</span>
      <span class="spoor"><span class="vulling" style="width:${(i.waarde / max * 100).toFixed(1)}%${i.kleur ? `;background:${i.kleur}` : ''}"></span></span>
      <span class="getal">${getal(i.waarde)}</span></${tag}>`;
  }).join('')}</div>`;
}

// Klikken in het dashboard: laag aanzetten
document.getElementById('dashInhoud').addEventListener('click', e => {
  const el = e.target.closest('[data-sleutel]');
  if (el) activeerLaag(el.dataset.sleutel, { zoom: el.dataset.zoom === '1' });
});
// Lagen aan- of uitzetten in het lagenpaneel: teller "Op de kaart" bijwerken
lagenDiv.addEventListener('change', planDash);

// Dashboard tonen en verbergen. Bij het openen verborgen (de hele kaart in beeld), het verschijnt
// als je op een buurt of gemeente klikt, of met de knop Dashboard rechtsboven.
var toonDashboard = () => {};
{
  const dash = document.getElementById('dashboard');
  const knop = document.getElementById('dashInklappen');
  const zet = dicht => { dash.classList.toggle('dicht', dicht); document.body.classList.toggle('dash-dicht', dicht); knop.textContent = '–'; };
  zet(true);
  knop.title = 'Dashboard verbergen. Klik op een buurt of gemeente, of op Dashboard rechtsboven, om het weer te tonen.';
  knop.setAttribute('aria-label', 'Dashboard verbergen');
  knop.onclick = () => zet(!dash.classList.contains('dicht'));
  toonDashboard = () => zet(false);
  document.querySelector('a.overslaan')?.addEventListener('click', () => zet(false));
  document.getElementById('dashVernieuw').onclick = () => location.reload();
}

// Meteen tekenen met de laatst bekende stand
renderDash();


// #####################################################################
//
//   DEEL D: DE 3-30-300-REGEL
//
//   De 3-30-300-regel (Konijnendijk) zegt dat iedereen
//     3   bomen moet kunnen zien vanuit de woning,
//     30  procent boomkroonbedekking binnen 500 m van de woning moet hebben
//         (STRAAL_30_M, instelling 9), en
//     300 meter of minder van een park of plantsoen moet wonen.
//   Hier wordt per buurt berekend in hoeverre daaraan wordt voldaan. De
//   normen (bijv. 2-50-400) en de weegfactoren stel je in het dashboard in.
//   De ruwe gegevens komen uit:
//   - de RIVM Bomenkaart (bomen bij woningen en boomkroon binnen 500 m
//     van de woningen, live of uit het rekenscript bereken_3_30_300.py), en
//   - CBS Wijken en Buurten via PDOK (afstand tot park, inwoners,
//     woningen), live opgehaald voor elke gemeente in Zuid-Holland.
//   Alleen de gemeenten van de provincie uit instelling PROVINCIE zijn te
//   kiezen; hun gemeentegrenzen (CBS-gebiedsindeling) staan op de kaart.
//   Aangepast door latere delen:
//   - de indeling van het tabblad: deel S (blokken, buurtkaartje),
//     deel U (vier stappen, normtoets) en deel V (wijk zoeken);
//   - aan het eind van renderD3 volgen werkKaartLegendaBij (deel Q) en
//     naRenderD3 (deel S en U).
//
// #####################################################################

// De drie onderdelen van de regel
const D3_ONDERDELEN = [
  { sleutel: 'bomen', score: 's3',   kort: '3',   naam: 'Bomen in zicht' },
  { sleutel: 'kroon', score: 's30',  kort: '30',  naam: 'Boomkroon rond de woning' },
  { sleutel: 'park',  score: 's300', kort: '300', naam: 'Groen park dichtbij' },
];

// Instellingen van de vorige keer (gemeente, normen, weegfactoren) terughalen
const D3_OPGESLAGEN = leesOpslag('d3-instellingen') || {};
const D3 = {
  rekendata: null, rekendataUrl: '', rekenFout: '',
  jaren: [],                 // beschikbare CBS-jaren op PDOK (nieuwste eerst)
  gemeenten: [],             // gemeenten van de provincie: [{ code, naam, lon, lat }]
  zhJaar: null, zhFout: '',  // jaar van de gebiedsindeling, of de foutmelding
  grenzen: START_ZICHTBAAR.grenzen,           // gemeentegrenzen tonen (bij openen volgens instelling 11)
  grensDs: null, grensEnt: new Map(),          // laag met gemeentegrenzen, entiteiten per gemeentecode
  gemeente: D3_OPGESLAGEN.gemeente || null,
  buurten: [],               // buurten van de gekozen gemeente (GeoJSON-features)
  resultaten: new Map(),     // buurtcode -> uitkomst van de berekening
  stat: null,                // statistieken van de gemeente
  bron: '', cbsJaar: null, laden: false, laadFout: '',
  norm: { ...NORM_STANDAARD, ...(D3_OPGESLAGEN.norm || {}) },
  gewicht: { ...GEWICHT_STANDAARD, ...(D3_OPGESLAGEN.gewicht || {}) },
  kleurOp: KLEUR_OP_START,
  afstandVeld: PARK_VELD,                       // bij openen altijd de standaard (instelling 9)
  parkMinHa: PARK_MIN_KEUZES.includes(D3_OPGESLAGEN.parkMinHa) ? D3_OPGESLAGEN.parkMinHa : PARK_MIN_HA,
  boomMinH: BOOM_MIN_KEUZES.includes(D3_OPGESLAGEN.boomMinH) ? D3_OPGESLAGEN.boomMinH : BOOM_MIN_HOOGTE_M,   // deel W
  groenTypen: (Array.isArray(D3_OPGESLAGEN.groenTypen) ? D3_OPGESLAGEN.groenTypen.filter(t => t in GROEN_TYPEN) : []).length
    ? D3_OPGESLAGEN.groenTypen.filter(t => t in GROEN_TYPEN) : [...GROEN_TYPEN_START],
  parken: START_ZICHTBAAR.parken,
  parkMethode: PARK_AFSTAND_METHODE,
  configMelding: '',
  tonen: START_ZICHTBAAR.kleur,
  onderdelen: { bomen: START_ZICHTBAAR.bomen, kroon: START_ZICHTBAAR.kroon, park: START_ZICHTBAAR.park },
  boomkronen: START_ZICHTBAAR.boomkronen,
  labels: START_ZICHTBAAR.labels,
  ds: null, entiteiten: new Map(), volgnummer: 0,
};
function bewaarD3() {
  schrijfOpslag('d3-instellingen', { gemeente: D3.gemeente, norm: D3.norm, gewicht: D3.gewicht,
                                     kleurOp: D3.kleurOp, tonen: D3.tonen, grenzen: D3.grenzen, afstandVeld: D3.afstandVeld,
                                     parkMinHa: D3.parkMinHa, groenTypen: D3.groenTypen, parkMethode: D3.parkMethode, boomMinH: D3.boomMinH });
}


// =====================================================================
//  REKENREGELS
//  Deze functie is het "rekenscript" van het dashboard. Hij berekent voor
//  één buurt de drie deelscores (0 = voldoet helemaal niet, 1 = voldoet)
//  en de totaalscore (0-100) met de weegfactoren.
//  - norm.bomen : aantal bomen dat vanuit elke woning te zien moet zijn
//  - norm.kroon : minimale boomkroonbedekking binnen STRAAL_30_M van de woning (procent)
//  - norm.park  : maximale afstand tot groen (meter)
//  - veld       : welke afstand: 'afstand_park_km' of 'afstand_groen_km'
// =====================================================================
function bereken330300(b, norm, gewicht, veld = D3.afstandVeld) {
  const r = {};

  // 3: aandeel woningen met minstens norm.bomen bomen binnen de straal.
  //    bomen_hist[k] = aantal woningen met k bomen; de laatste klasse is "k of meer".
  const hist = Array.isArray(b.bomen_hist) ? b.bomen_hist : null;
  const totaal = hist ? hist.reduce((s, n) => s + n, 0) : 0;
  if (totaal > 0) {
    const vanaf = Math.min(Math.max(0, Math.round(norm.bomen)), hist.length - 1);
    r.woningen3 = totaal;
    r.voldoen3 = hist.slice(vanaf).reduce((s, n) => s + n, 0);
    r.pct3 = r.voldoen3 / totaal * 100;
    r.s3 = r.voldoen3 / totaal;
  }

  // 30: aandeel woningen met minstens norm.kroon procent boomkroon binnen STRAAL_30_M van de woning.
  //     kroon500_hist[k] = aantal woningen met k tot k+1 procent boomkroon in die cirkel (k = 0 ... 100).
  //     Zoals bij de 300: de buurt voldoet als minstens de helft van de woningen de norm haalt.
  const h30 = Array.isArray(b.kroon500_hist) ? b.kroon500_hist : null;
  const tot30 = h30 ? h30.reduce((s, n) => s + n, 0) : 0;
  if (tot30 > 0) {
    r.woningen30 = tot30;
    r.voldoen30 = h30.slice(Math.max(0, Math.round(norm.kroon))).reduce((s, n) => s + n, 0);
    r.pct30 = r.voldoen30 / tot30 * 100;
    r.s30 = r.voldoen30 / tot30;
    r.ok30 = r.s30 >= 0.5;
    r.kroon500 = b.kroon500_gem ?? null;       // gemiddeld percentage boomkroon binnen de straal van de woningen
  }

  // 300 met TOP10NL-parken: aandeel van de buurt binnen de norm van een park (deel G)
  if (veld === 'top10nl') {
    const pv = parkVerdeling(b);                // looproute als die er is, anders hemelsbreed (deel H)
    const deel = pv.hist ? aandeelBinnen(pv.hist, norm.park) : null;
    if (deel != null) {
      r.pct300 = deel * 100;
      r.s300 = deel;
      r.ok300 = deel >= 0.5;
      r.afstand300 = pv.gem;
      r.methode300 = pv.methode;
      r.woningen300 = pv.hist.reduce((s, v) => s + v, 0);     // nieuwe rekenregels: weging naar woningen (BAG-adressen)
    }
  }
  // 300 met CBS: afstand tot groen; binnen de norm = 1, verder weg = norm / afstand
  const km = veld === 'top10nl' ? null : b[veld];
  if (km != null) {
    r.afstand300 = km * 1000;
    r.s300 = r.afstand300 <= norm.park ? 1 : norm.park / r.afstand300;
    r.ok300 = r.afstand300 <= norm.park;
  }

  // Totaalscore: gewogen gemiddelde van de deelscores die beschikbaar zijn
  let som = 0, gewichten = 0;
  for (const o of D3_ONDERDELEN) {
    const g = Number(gewicht[o.sleutel]) || 0;
    if (r[o.score] != null && g > 0) { som += r[o.score] * g; gewichten += g; }
  }
  r.totaal = gewichten ? som / gewichten * 100 : null;
  return r;
}

// Statistieken van de hele gemeente (gewogen naar woningen, inwoners of oppervlakte)
function berekenStatistiek(buurten, resultaten) {
  const s = { buurten: buurten.length, inwoners: 0, woningen: 0,
              voldoen3: 0, woningen3: 0, voldoen30: 0, woningen30: 0, kroon500Som: 0, buurten30: 0, ok30: 0,
              inw300: 0, inwOk300: 0, afstandSom: 0, afstandGewicht: 0,
              totaalSom: 0, totaalGewicht: 0, klassen: KLEURKLASSEN.map(() => 0) };
  for (const f of buurten) {
    const b = f.properties, r = resultaten.get(b.buurtcode) || {};
    const inw = b.inwoners || 0;
    s.inwoners += inw;
    s.woningen += b.woningen || 0;
    if (r.woningen3) { s.voldoen3 += r.voldoen3; s.woningen3 += r.woningen3; }
    if (r.woningen30) {
      s.buurten30++;
      if (r.ok30) s.ok30++;
      s.voldoen30 += r.voldoen30; s.woningen30 += r.woningen30;
      if (r.kroon500 != null) s.kroon500Som += r.kroon500 * r.woningen30;
    }
    if (r.afstand300 != null) {
      const g = r.woningen300 || inw || 1;                      // nieuwe rekenregels: naar woningen
      s.inw300 += g;
      if (r.pct300 != null) s.inwOk300 += g * r.pct300 / 100;   // TOP10NL: deel van de buurt
      else if (r.ok300) s.inwOk300 += g;
      s.afstandSom += r.afstand300 * g;
      s.afstandGewicht += g;
    }
    if (r.totaal != null) {
      const g = inw || 1;
      s.totaalSom += r.totaal * g;
      s.totaalGewicht += g;
      s.klassen[klasseIndex(r.totaal / 100)]++;
    }
  }
  s.pct3 = s.woningen3 ? s.voldoen3 / s.woningen3 * 100 : null;
  s.pct30 = s.woningen30 ? s.voldoen30 / s.woningen30 * 100 : null;          // aandeel woningen dat de 30 haalt
  s.kroon500gem = s.woningen30 ? s.kroon500Som / s.woningen30 : null;      // gemiddelde boomkroon rond de woningen
  s.pct300 = s.inw300 ? s.inwOk300 / s.inw300 * 100 : null;
  s.afstandGem = s.afstandGewicht ? s.afstandSom / s.afstandGewicht : null;
  s.totaal = s.totaalGewicht ? s.totaalSom / s.totaalGewicht : null;
  return s;
}


// ---------------------------------------------------------------------
//  Gegevens ophalen
// ---------------------------------------------------------------------
// Bij een netwerkfout of een drukke server (429, 5xx) wordt het nog één keer geprobeerd
async function haalJson(url, pogingen = 2) {
  for (let poging = 1; ; poging++) {
    try {
      const antwoord = await fetch(url, { cache: 'no-cache' });
      if (!antwoord.ok) { const e = new Error(`HTTP ${antwoord.status}`); e.status = antwoord.status; throw e; }
      return await antwoord.json();
    } catch (e) {
      const opnieuw = poging < pogingen && (e.status == null || e.status === 429 || e.status >= 500);
      if (!opnieuw) throw e;
      await new Promise(klaar => setTimeout(klaar, 800 * poging));
    }
  }
}

// Alle objecten uit een OGC API (volgt de "next"-links).
// controle: als geen enkel object op de eerste pagina daaraan voldoet,
// negeert de server het filter en stoppen we (anders komt heel Nederland mee).
async function ogcAlle(url, controle) {
  const uit = [];
  let volgende = url, paginas = 0;
  while (volgende && paginas < 200) {
    const data = await haalJson(volgende);
    const fs = data.features || [];
    if (controle && paginas === 0 && fs.length && !fs.some(controle)) throw new Error('filter wordt niet ondersteund');
    uit.push(...fs);
    paginas++;
    volgende = fs.length ? (data.links || []).find(l => l.rel === 'next')?.href : null;
  }
  return uit;
}

// Bestand van het rekenscript (bomen en kroonbedekking per buurt)
async function laadRekendata() {
  for (const url of REKENDATA_URLS) {
    try {
      const data = await haalJson(url);
      if (!Array.isArray(data.features)) throw new Error('geen GeoJSON');
      D3.rekendata = data;
      D3.rekendataUrl = url;
      return;
    } catch { /* volgende adres proberen */ }
  }
  D3.rekenFout = LIVE_BEREKENEN
    ? 'Geen rekendata gevonden (static/data): de 3 en de 30 worden live benaderd uit de RIVM Bomenkaart. Voor de berekening per woning: draai bereken_3_30_300.py.'
    : 'Geen rekendata gevonden. Draai bereken_3_30_300.py en zet het resultaat in de map static/data.';
}

// Welke jaren van CBS Wijken en Buurten staan er op PDOK? (een dag onthouden)
async function cbsJaren() {
  const bewaard = leesOpslag('cbs-jaren');
  if (bewaard && Date.now() - bewaard.tijd < 864e5 && bewaard.jaren?.length) return bewaard.jaren;
  const nu = new Date().getFullYear();
  const kandidaten = [];
  for (let j = nu + 1; j >= nu - 4; j--) kandidaten.push(j);
  const bestaat = await Promise.all(kandidaten.map(j =>
    fetch(CBS_API.replace('{jaar}', j) + '/collections?f=json').then(a => a.ok).catch(() => false)));
  const jaren = kandidaten.filter((j, i) => bestaat[i]);
  if (jaren.length) schrijfOpslag('cbs-jaren', { tijd: Date.now(), jaren });
  return jaren;
}

// Gemeenten van de provincie (instelling PROVINCIE), 30 dagen onthouden.
// Werkwijze: de provinciegrens en de "labelpunten" van alle gemeenten (een punt
// midden in elke gemeente) uit de CBS-gebiedsindeling halen; een gemeente hoort
// bij de provincie als haar labelpunt binnen de provinciegrens ligt.
// Het nieuwste jaar van de gebiedsindeling wordt gebruikt.
async function laadProvincieGemeenten() {
  const bewaard = leesOpslag('gemeenten-provincie');
  if (bewaard && bewaard.provincie === PROVINCIE.code && Date.now() - bewaard.tijd < 30 * 864e5 && bewaard.lijst?.length) return bewaard;
  const nu = new Date().getFullYear();
  for (let jaar = nu + 1; jaar >= nu - 4; jaar--) {
    try {
      const provincies = await ogcAlle(`${GEBIED_API}/collections/provincie_gegeneraliseerd/items?f=json&limit=100&jaarcode=${jaar}`);
      const prov = provincies.find(f => f.properties.statcode === PROVINCIE.code || naam_gelijk(f.properties.statnaam, PROVINCIE.naam));
      if (!prov?.geometry) continue;
      const punten = await ogcAlle(`${GEBIED_API}/collections/gemeente_labelpoint/items?f=json&limit=1000&jaarcode=${jaar}&bbox=${PROVINCIE.bbox.join(',')}`);
      const lijst = punten
        .filter(f => f.geometry?.type === 'Point' && binnenVlak(f.geometry.coordinates, prov.geometry))
        .map(f => ({ code: f.properties.statcode, naam: f.properties.statnaam,
                     lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
      if (!lijst.length) continue;
      const uit = { tijd: Date.now(), provincie: PROVINCIE.code, jaar, lijst };
      schrijfOpslag('gemeenten-provincie', uit);
      return uit;
    } catch (e) {
      console.warn(`Gebiedsindeling ${jaar}:`, e.message);
    }
  }
  throw new Error('gemeenten van de provincie niet gevonden');
}

// Ligt een punt [lon, lat] binnen een (Multi)Polygon? ("straal"-methode, gaten tellen mee)
function binnenVlak([x, y], geom) {
  const vlakken = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  let binnen = false;
  for (const vlak of vlakken) {
    for (const ring of vlak) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) binnen = !binnen;
      }
    }
  }
  return binnen;
}

// Gemeentegrenzen van de provincie op de kaart: lijnen op het terrein + de gemeentenaam.
// Klik op een grens of naam om die gemeente in het dashboard te kiezen.
async function tekenGemeentegrenzen(jaar) {
  const grensSleutel = `grenzen:${PROVINCIE.code}:${jaar}`;
  let fs = VOORAF_DATA?.grenzen || await uitCache(grensSleutel, 30);   // deel AE
  if (!fs) {
    fs = await ogcAlle(`${GEBIED_API}/collections/gemeente_gegeneraliseerd/items?f=json&limit=1000&jaarcode=${jaar}&bbox=${PROVINCIE.bbox.join(',')}`);
    naarCache(grensSleutel, fs);
  }
  const codes = new Set(D3.gemeenten.map(g => g.code));
  const ds = new Cesium.CustomDataSource(`Gemeentegrenzen ${PROVINCIE.naam}`);
  const grensEnt = new Map();
  const bewaar = (code, e) => { if (!grensEnt.has(code)) grensEnt.set(code, []); grensEnt.get(code).push(e); };
  for (const f of fs) {
    const code = f.properties.statcode;
    if (!codes.has(code) || !f.geometry) continue;
    const naam = f.properties.statnaam;
    const beschrijving = `<p><strong>Gemeente ${esc(naam)}</strong> (${esc(code)})</p><p>Gemeentegrens volgens de CBS-gebiedsindeling ${jaar}. Deze gemeente staat nu in het dashboard.</p>`;
    const vlakken = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const vlak of vlakken) {
      for (const ring of vlak) {
        const e = ds.entities.add({
          name: `Gemeente ${naam}`, description: beschrijving,
          polyline: { positions: Cesium.Cartesian3.fromDegreesArray(ring.flatMap(p => [p[0], p[1]])), clampToGround: true,
                      width: 2, material: Cesium.Color.fromCssColorString(GRENS_KLEUR) },
        });
        e.gemeenteCode = code;
        bewaar(code, e);
      }
    }
  }
  // Gemeentenamen op het labelpunt (alleen zichtbaar als je wat verder weg bent)
  for (const g of D3.gemeenten) {
    if (g.lon == null || !grensEnt.has(g.code)) continue;   // alle gemeenten in dezelfde letter, ook als de naam op de achtergrondkaart staat (10-12-2026 d)
    const e = ds.entities.add({
      name: `Gemeente ${g.naam}`, position: Cesium.Cartesian3.fromDegrees(g.lon, g.lat),
      description: `<p><strong>Gemeente ${esc(g.naam)}</strong> (${esc(g.code)})</p>`,
      label: { text: g.naam.replace(/\s*\(ZH\.\)$/, ''), font: '600 13px system-ui, sans-serif', fillColor: Cesium.Color.WHITE,
               outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
               heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
               distanceDisplayCondition: new Cesium.DistanceDisplayCondition(GEMEENTENAAM_VANAF_M, GEMEENTENAAM_TOT_M),   // pas bij inzoomen (deel AE)
               disableDepthTestDistance: Number.POSITIVE_INFINITY },
    });
    e.gemeenteCode = g.code; e._gemeenteLabel = g.naam;
  }
  if (D3.grensDs) viewer.dataSources.remove(D3.grensDs, true);
  ds.show = D3.grenzen;
  await viewer.dataSources.add(ds);
  D3.grensDs = ds;
  D3.grensEnt = grensEnt;
  markeerGemeente();
  if (typeof ontwarGemeentenamen === 'function') ontwarGemeentenamen();
}

// De grens van de gekozen gemeente dikker en in een andere kleur
function markeerGemeente() {
  const gewoon = Cesium.Color.fromCssColorString(GRENS_KLEUR);
  const gekozen = Cesium.Color.fromCssColorString(GRENS_KLEUR_GEKOZEN);
  for (const [code, ents] of D3.grensEnt) {
    const aan = code === D3.gemeente;
    for (const e of ents) {
      e.polyline.width = aan ? 5 : 2;
      e.polyline.material = new Cesium.ColorMaterialProperty(aan ? gekozen : gewoon);
    }
  }
}

// Klik op een gemeentegrens of gemeentenaam op de kaart: die gemeente kiezen
viewer.selectedEntityChanged.addEventListener(e => {
  const code = e?.gemeenteCode;
  if (code && D3.gemeenten.some(g => g.code === code)) toonDashboard();
  if (code && code !== D3.gemeente && D3.gemeenten.some(g => g.code === code)) {
    document.getElementById('d3Gemeente').value = code;
    kiesGemeente(code);
  }
});

// Getal met een vast aantal decimalen, met komma (Nederlandse notatie)
const NL_DEC = [];
const dec = (v, d) => (NL_DEC[d] ||= new Intl.NumberFormat('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d })).format(Number(v));

// CBS gebruikt negatieve getallen voor "geheim" of "onbekend"
const cbsWaarde = v => (v == null || v === '' || isNaN(+v) || +v < 0 ? null : +v);

// Buurten van een gemeente live bij CBS/PDOK: het nieuwste jaar waarin de parkafstanden gevuld zijn
async function liveBuurten(code) {
  // 1. uit het geheugen van de browser (BUURTEN_BEWAAR_DAGEN)
  const sleutel = `buurten2:${code}:${PARKEN.data ? 'parken' : 'cbs'}`;
  const bewaard = await uitCache(sleutel, BUURTEN_BEWAAR_DAGEN);
  if (bewaard?.buurten?.length) return bewaard;
  // Buurten van één jaar ophalen (limiet = alleen een klein proefstuk)
  const haal = async (jaar, limiet) => {
    const url = `${CBS_API.replace('{jaar}', jaar)}/collections/buurten/items?f=json&limit=${limiet || 1000}&gemeentecode=${encodeURIComponent(code)}`;
    const fs = limiet ? ((await haalJson(url, 1)).features || []) : await ogcAlle(url, f => f.properties.gemeentecode === code);
    return fs.filter(f => f.properties.gemeentecode === code && f.geometry && String(f.properties.water || 'NEE').toUpperCase() !== 'JA')
      .map(f => ({ type: 'Feature', geometry: f.geometry, properties: liveProps(f.properties, jaar) }));
  };
  // gevuld = woningvoorraad bekend (en zonder parkenbestand ook de CBS-afstanden)
  const gevuld = bs => bs.length && bs.filter(f => f.properties.woningen != null &&
    (PARKEN.data || f.properties.afstand_park_km != null)).length >= bs.length / 2;
  let uit = null;
  // 2. het jaar dat de vorige keer goed was
  const keuzeSleutel = `cbs-jaar-keuze2:${PARKEN.data ? 'parken' : 'cbs'}`;
  const keuze = leesOpslag(keuzeSleutel);
  if (keuze?.jaar && Date.now() - keuze.tijd < 30 * 864e5) {
    try { const bs = await haal(keuze.jaar); if (gevuld(bs)) uit = { jaar: keuze.jaar, buurten: bs }; } catch { /* verder zoeken */ }
  }
  // 3. anders alle kandidaat-jaren tegelijk proberen met een klein proefstuk, en dan één jaar helemaal ophalen
  if (!uit) {
    const kandidaten = cbsKandidaatJaren();
    const proef = await Promise.all(kandidaten.map(j => haal(j, 30).catch(() => [])));
    // hoe goed gevuld is een jaar (woningvoorraad, en zonder parken ook de CBS-afstand)? -1 = bestaat niet
    const vulling = bs => (!bs.length ? -1 : bs.filter(f => f.properties.woningen != null).length / bs.length +
      (PARKEN.data ? 0 : bs.filter(f => f.properties.afstand_park_km != null).length / bs.length));
    // volgorde: jaren die in het proefstuk gevuld zijn (nieuwste eerst), daarna de best gevulde
    const volgorde = kandidaten.map((j, i) => ({ j, goed: gevuld(proef[i]), v: vulling(proef[i]) }))
      .filter(x => x.v >= 0).sort((a, b) => (b.goed - a.goed) || (b.v - a.v) || (b.j - a.j));
    if (!volgorde.length) throw new Error('Geen buurten gevonden bij CBS (PDOK)');
    let beste = null;
    for (const { j } of volgorde) {                         // volledig ophalen tot een jaar echt gevuld is
      const bs = await haal(j);
      if (gevuld(bs)) { uit = { jaar: j, buurten: bs }; break; }
      if (!beste || vulling(bs) > vulling(beste.buurten)) beste = { jaar: j, buurten: bs };
    }
    if (uit) schrijfOpslag(keuzeSleutel, { jaar: uit.jaar, tijd: Date.now() });
    else uit = beste;
  }
  if (!uit.buurten.length) throw new Error('Geen buurten gevonden bij CBS (PDOK)');
  naarCache(sleutel, uit);
  return uit;
}
// Jaren om te proberen, nieuwste eerst: de gevonden jaren plus de afgelopen jaren
// (in CBS 2025 en nieuwer ontbreken de afstanden en de woningvoorraad nog; dan wordt een
// ouder jaar gebruikt, ook als dat jaar bij het opstarten niet werd gevonden)
function cbsKandidaatJaren() {
  const nu = new Date().getFullYear(), reeks = [];
  for (let j = nu + 1; j >= nu - 5; j--) reeks.push(j);
  return [...new Set([...D3.jaren, ...reeks])].sort((a, b) => b - a);
}
function liveProps(p, jaar) {
  return {
    buurtcode: p.buurtcode, buurtnaam: p.buurtnaam, wijkcode: p.wijkcode,
    gemeentecode: p.gemeentecode, gemeentenaam: p.gemeentenaam, cbs_jaar: jaar,
    inwoners: cbsWaarde(p.aantal_inwoners), woningen: cbsWaarde(p.woningvoorraad),
    opp_land_ha: cbsWaarde(p.oppervlakte_land_in_ha),
    kroon_pct: null, bomen_hist: null,
    afstand_park_km: cbsWaarde(p.afstand_tot_park_of_plantsoen),
    afstand_groen_km: cbsWaarde(p.afstand_tot_openbaar_groen_totaal),
  };
}


// ---------------------------------------------------------------------
//  Gemeente kiezen, rekenen en op de kaart zetten
// ---------------------------------------------------------------------
async function kiesGemeente(code) {
  const nr = ++D3.volgnummer;
  D3.gemeente = code;
  bewaarD3();
  markeerGemeente();
  verwijderBuurtlaag();
  D3.wijk = '';
  if (typeof vulWijkKeuze === 'function') { WIJK.lijst = []; vulWijkKeuze(); document.getElementById('d3BuurtZoek').value = ''; }
  if (typeof sluitWijkLijst === 'function' && typeof WZ !== 'undefined' && WZ) sluitWijkLijst();
  Object.assign(D3, { laden: true, laadFout: '', buurten: [], resultaten: new Map(), stat: null, bron: '',
                      bomenBron: null, liveStatus: '', liveFout: '', netStatus: '', netFout: '' });
  renderD3();
  try {
    const reken = [];   // nieuwe rekenregels: altijd live rekenen (het rekenbestand gebruikt de oude regels)
    let jaar, buurten, bron;
    if (reken.length) {
      buurten = reken; bron = 'rekendata'; jaar = reken[0].properties.cbs_jaar;
    } else {
      ({ jaar, buurten } = await liveBuurten(code)); bron = 'live';
    }
    if (nr !== D3.volgnummer) return;            // intussen een andere gemeente gekozen
    Object.assign(D3, { buurten, bron, cbsJaar: jaar, bomenBron: bron === 'rekendata' ? 'rekendata' : null,
                        liveStatus: '', liveFout: '' });
    // waar wonen de mensen (CBS-vierkanten, deel O); de 3 en de 300 wachten daar even op
    WONINGEN = { code, kaart: null, status: '' };
    const vierkantTaak = WONINGEN_AAN ? haalVierkanten(code, buurten, nr).then(() => {
      if (nr !== D3.volgnummer || !WONINGEN.kaart) return;
      parkenBerekenen(buurten); ouderenPerBuurt(buurten); herbereken(); renderD3();
    }) : Promise.resolve();
    const wachtOpWoningen = () => Promise.race([vierkantTaak, new Promise(k => setTimeout(k, VIERKANT_WACHT_MS))]);
    // nieuwe rekenregels: openbaar groen vanaf 300 m² uit OpenStreetMap, voor de 300 (deel AC)
    const groenTaak = groenVoorGemeente(code, buurten, nr).catch(() => {});
    parkenBerekenen(buurten);                    // 300 met TOP10NL-parken (deel G)
    herbereken();
    await tekenBuurten(nr);
    if (HITTE_AAN) hitteVoorGemeente(code, buurten, nr);   // hitte van het RIVM (deel J), op de achtergrond
    if (PET_EXTERN_AAN) petVoorGemeente(code, buurten, nr); // gevoelstemperatuur van de provincie (deel K)
    laadWijken(code, buurten, nr);
    if (!(bron === 'live' && LIVE_BEREKENEN) && typeof boomhoogteVoorGemeente === 'function') boomhoogteVoorGemeente(code, buurten, nr);   // deel W                          // wijken voor de wijkkeuze (deel P)
    if (nr === D3.volgnummer) eersteKaartKlaar();          // minder dringende dingen mogen nu beginnen
    // De 3 en de 30 (live uit de RIVM Bomenkaart, deel F) en de looproutes voor de 300 (deel H)
    // worden TEGELIJK berekend; elk werkt het dashboard bij zodra het klaar is.
    const taken = [];
    if (bron === 'live' && LIVE_BEREKENEN && nr === D3.volgnummer) {
      D3.laden = false;
      D3.liveStatus = 'bezig';
      taken.push((async () => {
        try {
          await wachtOpWoningen();
          if (nr !== D3.volgnummer) return;
          const gelukt = await liveBomen(code, buurten, jaar, nr);
          if (nr !== D3.volgnummer) return;
          D3.liveStatus = gelukt ? 'ok' : '';
          if (gelukt) D3.bomenBron = 'live';
          herbereken();
          zichtVoorGemeente(code, buurten, nr);                    // de 3: zichtbare bomen per buurt, op de achtergrond (deel AC)
          if (typeof boomhoogteVoorGemeente === 'function') boomhoogteVoorGemeente(code, buurten, nr);   // deel W, op de achtergrond
        } catch (e) {
          if (nr !== D3.volgnummer) return;
          console.warn('Live Bomenkaart:', e);
          D3.liveStatus = 'fout';
          D3.liveFout = e.message;
        }
        renderD3();
      })());
    }
    if (NETWERK_PER_BUURT && PARKEN.data && nr === D3.volgnummer) {
      D3.laden = false;
      D3.netStatus = 'bezig';
      taken.push((async () => {
        try {
          await wachtOpWoningen();
          await groenTaak;                                         // eerst het openbare groen, dan de looproutes
          if (nr !== D3.volgnummer) return;
          const gelukt = await netwerkVoorGemeente(code, buurten, nr);
          if (nr !== D3.volgnummer) return;
          D3.netStatus = gelukt ? 'ok' : '';
          herbereken();
        } catch (e) {
          if (nr !== D3.volgnummer) return;
          console.warn('Looproutes:', e);
          D3.netStatus = 'fout';
          D3.netFout = e.message;
        }
        renderD3();
      })());
    }
    if (taken.length) { renderD3(); await Promise.all(taken); }
  } catch (e) {
    if (nr === D3.volgnummer) D3.laadFout = `Buurten laden mislukt: ${e.message}`;
  }
  if (nr === D3.volgnummer) { D3.laden = false; renderD3(); }
}

function herbereken() {
  D3.resultaten = new Map(D3.buurten.map(f => [f.properties.buurtcode,
    Object.assign(bereken330300(f.properties, D3.norm, D3.gewicht), { voorlopig3: voorlopig3(f.properties), voorlopig300b: voorlopig300b(f.properties) })]));
  D3.stat = berekenStatistiek(typeof gefilterdeBuurten === 'function' ? gefilterdeBuurten() : D3.buurten, D3.resultaten);   // gekozen wijk (deel P)
  kleurBuurten();
}

function verwijderBuurtlaag() {
  if (D3.ds) viewer.dataSources.remove(D3.ds, true);
  if (typeof d3LabelDs !== 'undefined' && d3LabelDs) d3LabelDs.entities.removeAll();
  D3.ds = null;
  D3.entiteiten = new Map();
}

async function tekenBuurten(nr) {
  verwijderBuurtlaag();
  const ds = await Cesium.GeoJsonDataSource.load({ type: 'FeatureCollection', features: D3.buurten }, { clampToGround: true });
  if (nr !== D3.volgnummer) return;
  ds.name = '3-30-300 buurten';
  const nu = Cesium.JulianDate.now();
  for (const e of [...ds.entities.values]) {
    const code = e.properties?.buurtcode?.getValue(nu);
    if (!D3.entiteiten.has(code)) D3.entiteiten.set(code, []);
    D3.entiteiten.get(code).push(e);
    e.name = e.properties?.buurtnaam?.getValue(nu) || code;
    if (e.polygon) {
      // dit vlak kleurt alleen de gebouwen (3DBAG) ...
      e.polygon.classificationType = Cesium.ClassificationType.CESIUM_3D_TILE;
      // ... en een tweede vlak de grond, lichter (instelling 11)
      const grond = ds.entities.add({ name: e.name, properties: e.properties,
        polygon: { hierarchy: e.polygon.hierarchy, classificationType: Cesium.ClassificationType.TERRAIN } });
      grond.isGrond = true;
      D3.entiteiten.get(code).push(grond);
    }
    // witte buurtgrens
    if (e.polygon) {
      const h = e.polygon.hierarchy.getValue(nu);
      if (h?.positions?.length) {
        e.polyline = new Cesium.PolylineGraphics({ positions: [...h.positions, h.positions[0]], clampToGround: true,
                                                   width: 1.5, material: Cesium.Color.WHITE.withAlpha(0.85) });
      }
    }
  }
  ds.show = D3.tonen;
  await viewer.dataSources.add(ds);
  D3.ds = ds;
  kleurBuurten();
  blijfTekenen(4000);
  if (D3.boomkronen) zetBoomkronen(true);                     // boomkronen naar de nieuwe gemeente
  viewer.flyTo(ds, { duration: 1.5 });
}

// Kleur bij een score van 0 (niet groen) tot 1 (zeer groen), in de klassen van
// instelling 11: donkerrood -> oranje -> geel -> donkergroen (kleurenblind modus: roestrood -> lichtgrijs -> blauwgroen)
function klasseIndex(t) {
  const v = Math.max(0, Math.min(1, t)) * 100;
  const i = KLEURKLASSEN.findIndex(k => v < k.tot);
  return i < 0 ? KLEURKLASSEN.length - 1 : i;
}
function schaalKleur(t) {
  if (t == null || isNaN(t)) return KLEUR_GEEN_DATA;
  return KLEURKLASSEN[klasseIndex(t)].kleur;
}
// Welke waarde (0-1) bepaalt de kleur?
// De aangevinkte onderdelen (lagenpaneel) bepalen de kleur: alle drie = groenscore,
// één onderdeel = alleen dat onderdeel, twee = hun gewogen gemiddelde
function kleurWaarde(r) {
  if (!r) return null;
  const keuze = D3_ONDERDELEN.filter(o => D3.onderdelen?.[o.sleutel] !== false);
  if (keuze.length === 1) return r[keuze[0].score] ?? null;
  let som = 0, gewichten = 0;
  for (const o of keuze) {
    const g = Number(D3.gewicht[o.sleutel]) || 0;
    if (r[o.score] != null && g > 0) { som += r[o.score] * g; gewichten += g; }
  }
  return gewichten ? som / gewichten : null;
}

function kleurBuurten() {
  if (!D3.ds) return;
  if (D3.kleurOp === 'prioriteit' && typeof berekenPrioriteit === 'function') berekenPrioriteit();
  for (const f of D3.buurten) {
    const b = f.properties, r = D3.resultaten.get(b.buurtcode);
    const t = D3.kleurOp === 'hoogte' ? hoogteWaarde(buurtHoogte(b)?.gem)
      : D3.kleurOp === 'uhi' ? uhiWaarde(b.uhi) : D3.kleurOp === 'petext' ? petWaarde(b.pet_ext)
      : D3.kleurOp === 'prioriteit' ? prioWaarde(b.prioriteit) : kleurWaarde(r);
    // gebouwen in de volle kleur (zoals Cobra Groeninzicht), de grond lichter
    const buiten = typeof inGekozenWijk === 'function' && !inGekozenWijk(b);   // buiten de gekozen wijk (deel P)
    const kleur = buiten ? KLEUR_GEEN_DATA : schaalKleur(t);
    for (const e of D3.entiteiten.get(b.buurtcode) || []) {
      if (e.polygon && e._kleur !== kleur + buiten) {   // alleen als de kleur echt verandert
        e._kleur = kleur + buiten;
        e.polygon.material = new Cesium.ColorMaterialProperty(
          Cesium.Color.fromCssColorString(kleur).withAlpha(buiten ? 0.12 : e.isGrond ? KLEUR_GROND_DEKKING : KLEUR_GEBOUWEN_DEKKING));
      }
      // de tekst van het infovenster pas maken als iemand de buurt aanklikt
      if (!e._beschrijvingLui) {
        e._beschrijvingLui = true;
        e.description = new Cesium.CallbackProperty(() => buurtBeschrijving(b, D3.resultaten.get(b.buurtcode)), false);
      }
    }
  }
  blijfTekenen();
  // labels met de 3, 30 en 300 per buurt (deel F)
  if (typeof tekenOnderdeelLabels === 'function') tekenOnderdeelLabels();
}

// Tekst in het infovenster als je op een buurt klikt
function buurtBeschrijving(b, r = {}) {
  const rij = (k, v) => `<tr><th style="text-align:left;padding-right:12px">${k}</th><td>${v}</td></tr>`;
  const n = D3.norm;
  return `<table>
    ${rij('Buurt', `${esc(b.buurtnaam)} (${esc(b.buurtcode)})`)}
    ${rij('Gemeente', esc(b.gemeentenaam))}
    ${rij('Inwoners', b.inwoners != null ? getal(b.inwoners) : '–')}
    ${rij('Woningen', b.woningen != null ? getal(b.woningen) : '–')}
    ${rij(`Bomen in zicht (minstens ${n.bomen})`, r.pct3 == null ? 'geen gegevens'
          : b.bomen_bron === 'live' ? `≈ ${dec(r.pct3, 0)}% van ${D3.liveInfo?.gewicht === 'woningen' ? 'de woningen' : 'het buurtoppervlak'} (voorlopig: schatting uit de boomkroon)`
          : `${dec(r.pct3, 0)}% van ${getal(r.woningen3)} woningen${b.bomen_bron === 'zicht' ? ' (BAG, zichtbare bomen vanaf de gevel)' : ''}`)}
    ${(hb => hb ? rij('Boomhoogte (AHN)', `gemiddeld ${dec(hb.gem, 1)} m, ${dec(hb.hoog, 0)}% van de kroon is ${BOOM_HOOG_M} m of hoger`) : '')(typeof buurtHoogte === 'function' ? buurtHoogte(b) : null)}
    ${rij(`Boomkroon binnen ${STRAAL_30_M} m (minstens ${n.kroon}%)`, r.pct30 != null
          ? `${dec(r.pct30, 0)}% van ${telt3PerWoning() ? 'de woningen' : 'het buurtoppervlak'}${r.kroon500 != null ? `, gemiddeld ${dec(r.kroon500, 1)}% boomkroon rond de woningen` : ''}` : 'geen gegevens')}
    ${b.kroon_pct != null ? rij('Kroonbedekking van de buurt zelf', `${dec(b.kroon_pct, 1)}% (ter informatie, telt niet voor de 30)`) : ''}
    ${D3.afstandVeld === 'top10nl'
      ? rij(`Binnen ${n.park} m van een ${groenWoord()} van minstens ${oppTekst(D3.parkMinHa)}`, r.pct300 != null
          ? `${dec(r.pct300, 0)}% van ${telt300PerWoning() ? 'de woningen' : 'het buurtoppervlak'} (${r.methode300 === 'route' ? 'looproute' : 'hemelsbreed'}, gem. ${getal(Math.round(r.afstand300))} m tot een ${groenWoord()})` : 'onbekend')
      : rij(`Afstand tot ${AFSTAND_VELDEN[D3.afstandVeld]} (norm ${n.park} m)`, r.afstand300 != null ? `${getal(Math.round(r.afstand300))} m` : 'onbekend')}
    ${rij('Groenscore (totaal)', r.totaal != null
          ? `<span style="display:inline-block;width:11px;height:11px;border-radius:2px;vertical-align:-1px;background:${schaalKleur(r.totaal / 100)}"></span> ${dec(r.totaal, 0)} van 100 (${dec(r.totaal / 10, 1)} op 10)` : '–')}
    ${b.uhi != null ? rij('Hitte-eilandeffect (RIVM)', `${dec(b.uhi, 1)} °C warmer dan het buitengebied (${uhiKlasse(b.uhi)})`) : ''}
    ${b.verkoeling != null ? rij('Verkoeling door groen (RIVM)', `${dec(Math.abs(b.verkoeling), 1)} °C`) : ''}
    ${b.pet_ext != null ? rij('Gevoelstemperatuur (externe bron: provincie)', `${dec(b.pet_ext, 1)} °C gemiddeld, ${dec(b.pet_ext_sterk, 0)}% van het oppervlak ≥ ${PET_GRENZEN.sterk} °C`) : ''}
    ${rij('Bron', `CBS ${b.cbs_jaar || ''}${b.bomen_bron === 'live' ? ' + RIVM Bomenkaart (live)' : b.bomen_hist ? ' + rekendata' : ''}`)}
  </table>`;
}


// ---------------------------------------------------------------------
//  Bediening in het dashboard (normen, weegfactoren, kaart)
// ---------------------------------------------------------------------
function bouwD3Bediening() {
  // Voorbeeldknoppen (3-30-300, 2-50-400, ...)
  document.getElementById('d3Voorbeelden').innerHTML = VOORBEELDEN.map((v, i) =>
    `<button class="knopje" data-voorbeeld="${i}">${esc(v.naam)}</button>`).join('');
  // Normen: schuifbalk + getal
  document.getElementById('d3Normen').innerHTML = D3_ONDERDELEN.map(o => {
    const b = NORM_BEREIK[o.sleutel];
    return `<div class="instelling">
      <div class="regel"><span class="nr">${o.kort}</span><span>${esc(b.label)}</span></div>
      <div class="regel">
        <input type="range" data-norm="${o.sleutel}" min="${b.min}" max="${b.max}" step="${b.stap}" aria-label="${esc(b.label)}">
        <input type="number" data-norm="${o.sleutel}" min="${b.min}" max="${b.max}" step="${b.stap}" aria-label="${esc(b.label)} (getal)">
        <span class="eenheid">${esc(b.eenheid)}</span>
      </div></div>`;
  }).join('');
  // Weegfactoren: schuifbalk per onderdeel
  document.getElementById('d3Gewichten').innerHTML = D3_ONDERDELEN.map(o => `<div class="instelling">
      <div class="regel"><span class="nr">${o.kort}</span><span>${esc(o.naam)}</span><span class="aandeel" id="d3Aandeel-${o.sleutel}"></span></div>
      <input type="range" data-gewicht="${o.sleutel}" min="0" max="100" step="1" aria-label="Weegfactor ${esc(o.naam)}">
    </div>`).join('');
  // "300 meten tot": park of openbaar groen
  document.getElementById('d3Afstand').innerHTML = Object.entries(AFSTAND_VELDEN)
    .map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('');
  zetBedieningWaarden();

  const paneel = document.getElementById('paneel-d3');
  paneel.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.norm) {
      const b = NORM_BEREIK[el.dataset.norm];
      const v = Math.min(b.max, Math.max(b.min, Number(el.value) || b.min));
      D3.norm[el.dataset.norm] = v;
      // het andere invoerveld (schuif of getal) gelijk zetten
      paneel.querySelectorAll(`[data-norm="${el.dataset.norm}"]`).forEach(x => { if (x !== el) x.value = v; });
    } else if (el.dataset.gewicht) {
      D3.gewicht[el.dataset.gewicht] = Number(el.value);
    } else if (el.id === 'd3KleurOp') {
      D3.kleurOp = el.value;
      if (typeof onderdelenVanKleurOp === 'function') onderdelenVanKleurOp();   // vinkjes in het lagenpaneel volgen
    } else if (el.id === 'd3Tonen') {
      D3.tonen = el.checked;
      if (D3.ds) D3.ds.show = D3.tonen;
      if (typeof werkKaartLegendaBij === 'function') werkKaartLegendaBij();
    } else if (el.id === 'd3Afstand') {
      D3.afstandVeld = el.value;
    } else if (el.id === 'd3Grenzen') {
      D3.grenzen = el.checked;
      if (D3.grensDs) D3.grensDs.show = D3.grenzen;
    } else return;
    bewaarD3();
    planD3();
  });
  paneel.addEventListener('click', e => {
    const voorbeeld = e.target.closest('[data-voorbeeld]');
    if (voorbeeld) {
      const v = VOORBEELDEN[voorbeeld.dataset.voorbeeld];
      D3.norm = { bomen: v.bomen, kroon: v.kroon, park: v.park };
      zetBedieningWaarden();
      bewaarD3();
      planD3();
    }
    const buurt = e.target.closest('[data-buurt]');
    if (buurt) toonBuurt(buurt.dataset.buurt);
    if (e.target.id === 'd3Csv') exporteerD3Csv();
    if (e.target.id === 'd3ConfigOpslaan') exporteerConfig();
    if (e.target.id === 'd3Deellink') kopieerDeellink();
  });
  document.getElementById('d3ConfigLaden').addEventListener('change', e => {
    if (e.target.files[0]) laadConfigBestand(e.target.files[0]);
    e.target.value = '';
  });
  // Tabblad Hittestress: klikken op een buurt in een lijst of grafiek
  document.getElementById('paneel-hitte').addEventListener('click', e => {
    const buurt = e.target.closest('[data-buurt]');
    if (buurt) toonBuurt(buurt.dataset.buurt);
  });
  document.getElementById('d3Gemeente').addEventListener('change', e => kiesGemeente(e.target.value));
}

function zetBedieningWaarden() {
  const paneel = document.getElementById('paneel-d3');
  paneel.querySelectorAll('[data-norm]').forEach(x => (x.value = D3.norm[x.dataset.norm]));
  paneel.querySelectorAll('[data-gewicht]').forEach(x => (x.value = D3.gewicht[x.dataset.gewicht]));
  document.getElementById('d3KleurOp').value = D3.kleurOp;
  document.getElementById('d3Tonen').checked = D3.tonen;
  document.getElementById('d3Grenzen').checked = D3.grenzen;
  document.getElementById('d3Afstand').value = D3.afstandVeld;
}

let d3Gepland = false;
function planD3() {
  if (d3Gepland) return;
  d3Gepland = true;
  requestAnimationFrame(() => { d3Gepland = false; herbereken(); renderD3(); });
}

// Vliegt naar een buurt en opent het infovenster
function toonBuurt(code) {
  const ents = D3.entiteiten.get(code);
  if (!ents?.length) return;
  viewer.flyTo(ents, { duration: 1.2 });
  viewer.selectedEntity = ents[0];
}

function vulGemeenteKeuze() {
  const keuze = document.getElementById('d3Gemeente');
  const metData = new Set((D3.rekendata?.metadata?.gemeenten || []).map(g => g.code));
  const opt = g => `<option value="${esc(g.code)}">${esc(g.naam)}</option>`;
  const met = D3.gemeenten.filter(g => metData.has(g.code));
  const zonder = D3.gemeenten.filter(g => !metData.has(g.code));
  keuze.innerHTML = D3.gemeenten.length
    ? (met.length ? `<optgroup label="Met rekendata (3, 30 en 300)">${met.map(opt).join('')}</optgroup>` : '') +
      (zonder.length ? `<optgroup label="${met.length ? 'Overige gemeenten' : `Gemeenten ${PROVINCIE.naam}`} (${LIVE_BEREKENEN ? '3 en 30 live benaderd' : 'alleen 300, live'})">${zonder.map(opt).join('')}</optgroup>` : '')
    : '<option value="">Geen gemeenten gevonden</option>';
  if (D3.gemeente) keuze.value = D3.gemeente;
}


// ---------------------------------------------------------------------
//  Het 3-30-300-tabblad tekenen
// ---------------------------------------------------------------------
function renderD3() {
  const n = D3.norm, s = D3.stat;
  document.getElementById('d3NormTekst').textContent = `${n.bomen}-${n.kroon}-${n.park}`;

  // Weegfactoren als percentage van het totaal
  const somG = D3_ONDERDELEN.reduce((t, o) => t + (Number(D3.gewicht[o.sleutel]) || 0), 0);
  for (const o of D3_ONDERDELEN) {
    document.getElementById(`d3Aandeel-${o.sleutel}`).textContent =
      somG ? `${Math.round((Number(D3.gewicht[o.sleutel]) || 0) / somG * 100)}%` : '0%';
  }

  // Bronregel onder de gemeentekeuze
  const bronEl = document.getElementById('d3Bron');
  if (D3.laden) bronEl.innerHTML = '';
  else if (D3.laadFout) bronEl.innerHTML = `<span class="fout">${esc(D3.laadFout)}</span>`;
  else if (D3.bron === 'voorberekend') bronEl.innerHTML = voorafBronTekst(s);   // deel AE
  else if (D3.bron === 'rekendata') bronEl.textContent = `${s?.buurten || 0} ${(s?.buurten || 0) === 1 ? 'buurt' : 'buurten'}. Volledige berekening (3, 30 en 300) met rekendata en CBS ${D3.cbsJaar}.`;
  else if (D3.bron === 'live' && D3.liveStatus === 'bezig') bronEl.innerHTML = `${s?.buurten || 0} ${(s?.buurten || 0) === 1 ? 'buurt' : 'buurten'}. 300: CBS ${D3.cbsJaar} (live). <span class="bezig">De 3 en de 30 worden berekend uit de RIVM Bomenkaart…</span>`;
  else if (D3.bron === 'live' && D3.bomenBron === 'live') bronEl.innerHTML = `${s?.buurten || 0} ${(s?.buurten || 0) === 1 ? 'buurt' : 'buurten'}. 300: CBS ${D3.cbsJaar} (live). 30: <strong>live</strong> uit de RIVM Bomenkaart (cellen van ${dec(D3.liveInfo?.cel || LIVE_CEL_M, 0)} m), boomkroon op het land, ${D3.liveInfo?.gewicht === 'woningen' ? `per woning (CBS-vierkanten ${WONINGEN.jaar || ''})` : 'per buurtoppervlak'}. 3 en 300: per woning uit de BAG (rekenregels van Roberto), ${ZICHT.klaar} van ${ZICHT.totaal || (s?.buurten || 0)} buurten doorgerekend.`;
  else if (D3.bron === 'live') bronEl.innerHTML = `${s?.buurten || 0} ${(s?.buurten || 0) === 1 ? 'buurt' : 'buurten'}. <strong>Alleen de 300</strong> (CBS ${D3.cbsJaar}, live)${D3.liveFout ? `: ${esc(D3.liveFout)}` : ': de 3 en de 30 zijn nog niet beschikbaar'}.`;
  else bronEl.textContent = '';
  if (D3.wijk && !D3.laden && !D3.laadFout) bronEl.innerHTML = `<strong>${esc(wijkMetWoord(wijkNaam(D3.wijk), true))}</strong>: de cijfers hieronder gaan over deze wijk. ` + bronEl.innerHTML;

  // Kerncijfers
  const pct = (v, d = 0) => (v == null ? '–' : `${dec(v, d)}%`);
  const tegel = (label, waarde, uitleg, t) =>
    `<div class="kpi"><div class="label">${label}</div><div class="waarde" style="color:${t == null ? 'inherit' : donker(schaalKleur(t))}">${waarde}</div><div class="uitleg">${uitleg}</div></div>`;
  document.getElementById('d3Kpis').innerHTML = s ? [
    tegel('Totaalscore', s.totaal == null ? '–' : dec(s.totaal, 0), 'van 100, per inwoner', s.totaal == null ? null : s.totaal / 100),
    tegel(`${n.bomen} bomen`, pct(s.pct3), telt3PerWoning() ? 'van de woningen' : 'van het oppervlak', s.pct3 == null ? null : s.pct3 / 100),
    tegel(`${n.kroon}% kroon`, pct(s.pct30), `${telt3PerWoning() ? 'van de woningen' : 'van het oppervlak'}, binnen ${STRAAL_30_M} m`, s.pct30 == null ? null : s.pct30 / 100),
    tegel(`${n.park} m ${AFSTAND_KORT[D3.afstandVeld]}`, (typeof voorlopig300 === 'function' && voorlopig300() && s.pct300 != null ? '<span title="Voorlopig: hemelsbreed, de looproutes worden nog berekend">≈ </span>' : '') + pct(s.pct300), s.afstandGem != null ? `${D3.afstandVeld === 'top10nl' ? (telt300PerWoning() ? 'van de woningen' : 'van het oppervlak') : 'van de inwoners'}, gem. ${getal(Math.round(s.afstandGem))} m` : 'van de inwoners',
          s.pct300 == null ? null : s.pct300 / 100),
    tegel('Inwoners', getal(s.inwoners), `${s.buurten} ${s.buurten === 1 ? 'buurt' : 'buurten'}`),
    tegel('Woningen', !D3.buurten.some(f => f.properties.woningen != null) && !s.woningen3 ? '–'
          : getal(D3.bomenBron === 'live' ? s.woningen : (s.woningen3 || s.woningen)),
          D3.bomenBron !== 'live' && s.woningen3 ? 'met berekende bomen' : 'volgens CBS'),
  ].join('') : '';

  // Legenda bij de kaartkleuring staat onderaan op de kaart (deel Q); in het paneel alleen nog de herkomst
  document.getElementById('d3Legenda').innerHTML = '<div class="klein">Legenda onderaan op de kaart. Kleuren en klassen als Cobra Groeninzicht (3-30-300-regel), gebouwen in de volle kleur, de grond lichter.</div>';
  if (typeof werkKaartLegendaBij === 'function') werkKaartLegendaBij();
  if (typeof naRenderD3 === 'function') naRenderD3();          // samenvatting instellingen, buurtkaartje (deel S)

  // Verdeling van de totaalscore over de buurten, in dezelfde klassen en kleuren
  const scoreLabels = klasseLabels('totaal', n);
  document.getElementById('d3Verdeling').innerHTML = s && s.totaalGewicht
    ? balken(s.klassen.map((aantal, i) => ({ naam: `Score ${scoreLabels[i]}`, waarde: aantal, kleur: KLEURKLASSEN[i].kleur })))
    : '<p class="leeg">Nog geen scores</p>';

  // Buurten met de laagste totaalscore (klik = naar de buurt)
  const laagste = gefilterdeBuurten().map(f => ({ b: f.properties, r: D3.resultaten.get(f.properties.buurtcode) }))
    .filter(x => x.r?.totaal != null && (x.b.inwoners || 0) > 0)
    .sort((a, b) => a.r.totaal - b.r.totaal).slice(0, 8);
  document.getElementById('d3Laagste').innerHTML = laagste.length
    ? `<table class="dashTabel"><tr><th>Buurt</th><th class="getal">Inwoners</th><th class="getal">Score</th></tr>${laagste.map(x =>
        `<tr><td><button class="linkknop" data-buurt="${esc(x.b.buurtcode)}">${esc(x.b.buurtnaam)}</button></td>
         <td class="getal">${x.b.inwoners != null ? getal(x.b.inwoners) : ''}</td>
         <td class="getal"><span class="stip" style="background:${schaalKleur(x.r.totaal / 100)}"></span>${dec(x.r.totaal, 0)}</td></tr>`).join('')}</table>`
    : '<p class="leeg">Nog geen buurten</p>';

  renderActualiteit();
  renderGrafieken();
  if (typeof renderHitteDirect === 'function') renderHitteDirect();
  if (typeof renderPetExtern === 'function') renderPetExtern();
  if (typeof renderVergroening === 'function') renderVergroening();
  if (typeof renderPrioriteit === 'function') renderPrioriteit();
  blijfTekenen();
  if (typeof syncD3Lagen === 'function') syncD3Lagen();
  if (typeof syncParken === 'function') syncParken();
  const melding = document.getElementById('d3ConfigMelding');
  melding.textContent = D3.configMelding;
  if (D3.configMelding) document.getElementById('d3ConfigSectie').open = true;
}

// Tekst per kleurklasse (instelling 11) voor de gekozen kaartkleuring.
// De klassen gaan over de score (0-1); per onderdeel omgerekend naar de eigen eenheid.
function klasseLabels(kleurOp, n) {
  const laatste = KLEURKLASSEN.length - 1;
  const onder = i => (i === 0 ? 0 : KLEURKLASSEN[i - 1].tot / 100);
  const boven = i => Math.min(1, KLEURKLASSEN[i].tot / 100);
  // oplopend: hogere score = hogere waarde (totaal, 3, 30)
  const op = (f, e = '') => KLEURKLASSEN.map((k, i) =>
    i === 0 ? `< ${f(boven(i))}${e}` : i === laatste ? `≥ ${f(onder(i))}${e}` : `${f(onder(i))}–${f(boven(i))}${e}`);
  // aflopend: hogere score = lagere waarde (afstand, gevoelstemperatuur)
  const af = (f, e = '') => KLEURKLASSEN.map((k, i) =>
    i === 0 ? `> ${f(boven(i))}${e}` : i === laatste ? `≤ ${f(onder(i))}${e}` : `${f(boven(i))}–${f(onder(i))}${e}`);
  const rond = v => getal(Math.round(v * 100));
  if (kleurOp === 'bomen') return op(rond, '%');
  if (kleurOp === 'kroon') return op(g => dec(g * n.kroon, g * n.kroon < 10 ? 1 : 0), '%');
  if (kleurOp === 'park' && D3.afstandVeld === 'top10nl') return op(rond, '%');
  if (kleurOp === 'park') return af(g => getal(Math.round(n.park / g / 10) * 10), ' m');
  if (kleurOp === 'petext') return af(g => dec(PET_GRENZEN.extreem - g * (PET_GRENZEN.extreem - PET_GRENZEN.matig), 1), '°');
  if (kleurOp === 'hoogte') return op(g => getal(Math.round(g * 20)), ' m');
  if (kleurOp === 'uhi') return af(g => dec((1 - g) * HITTE_UHI_SCHAAL, 1), ' °C');
  if (kleurOp === 'prioriteit') return af(g => getal(Math.round((1 - g) * 100)));
  return op(rond);
}
function legendaUitleg(kleurOp, n) {
  return {
    totaal: 'Groenscore van 0 tot 100',
    selectie: `Score van ${D3_ONDERDELEN.filter(o => D3.onderdelen[o.sleutel]).map(o => o.kort).join(' + ')} (0 tot 100)`,
    bomen: `Aandeel ${telt3PerWoning() ? 'woningen' : 'buurtoppervlak'} met minstens ${n.bomen} bomen`,
    kroon: `Aandeel ${telt3PerWoning() ? 'woningen' : 'buurtoppervlak'} met minstens ${n.kroon}% boomkroon binnen ${STRAAL_30_M} m`,
    park: D3.afstandVeld === 'top10nl' ? `300: aandeel ${telt300PerWoning() ? 'woningen' : 'buurt'} binnen ${n.park} m ${D3.parkMethode === 'route' && D3.netStatus === 'ok' ? 'lopen' : 'hemelsbreed'} van een ${groenWoord()} ≥ ${oppTekst(D3.parkMinHa)}${alleenPark() ? '' : ` (${groenTypenTekst()})`}`
                                       : `Afstand tot ${AFSTAND_VELDEN[D3.afstandVeld]} (norm ${n.park} m)`,
    hoogte: `Gemiddelde boomhoogte, bomen vanaf ${dec(D3.boomMinH ?? BOOM_MIN_HOOGTE_M, 1)} m (AHN)`,
    uhi: 'Hitte-eilandeffect, °C warmer dan het buitengebied (RIVM)',
    petext: 'Gevoelstemperatuur (PET), buurtgemiddelde, externe bron: Provincie Zuid-Holland',
    prioriteit: 'Prioriteit vergroening (0 tot 100): weinig groen, veel hitte, veel inwoners en 65-plussers',
  }[kleurOp] || '';
}


// Kleur donkerder maken voor tekst, tot hij goed leesbaar is op de lichte achtergrond
// (contrast minstens 4,5 : 1, de WCAG-eis voor gewone tekst)
function donker(hex) {
  let rgb = hex.match(/\w\w/g).map(h => parseInt(h, 16) * 0.7);
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ACHTERGROND = lum([245, 247, 250]);
  for (let i = 0; i < 20 && (ACHTERGROND + 0.05) / (lum(rgb) + 0.05) < 4.5; i++) rgb = rgb.map(v => v * 0.9);
  return '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

// Zijn de gegevens actueel? Leeftijd van de rekendata en nieuwere bronversies
function renderActualiteit() {
  const regels = [];
  const meta = D3.rekendata?.metadata;
  if (D3.rekenFout) regels.push(`<div class="${LIVE_BEREKENEN ? 'klein' : 'fout'}">${esc(D3.rekenFout)}</div>`);
  if (D3.bomenBron === 'live' && D3.liveInfo) {
    regels.push(`<div class="klein">3 en 30 live: RIVM Bomenkaart ${esc(D3.liveInfo.laag)}, cellen van ${dec(D3.liveInfo.cel, 0)} m, berekend ${datumTijd(D3.liveInfo.tijd)}.</div>`);
  } else if (D3.liveStatus === 'fout') {
    regels.push(`<div class="waarschuwing" title="Technisch: ${esc(D3.liveFout)}">De 3 en de 30 konden niet worden berekend: de Bomenkaart van het RIVM reageert nu niet. Probeer het later opnieuw met ↻.</div>`);
  }
  if (meta) {
    const dagen = dagenOud(meta.gegenereerd);
    const oud = dagen > REKENDATA_MAX_DAGEN;
    regels.push(`<div class="${oud ? 'waarschuwing' : ''}">Rekendata: ${datumTijd(meta.gegenereerd)} (${getal(dagen)} dagen geleden)${
      oud ? `. Ouder dan ${REKENDATA_MAX_DAGEN} dagen: draai bereken_3_30_300.py opnieuw.` : ''}</div>`);
    regels.push(`<div class="klein">${(meta.gemeenten || []).length} gemeente(n) berekend. Bomen binnen ${meta.instellingen?.straal_3_m} m van de woning,
      ${meta.instellingen?.kroon_per_boom_m2} m² kroon per boom.</div>`);
    // Is er bij het RIVM een nieuwere Bomenkaart dan waarmee is gerekend?
    const bk8 = (String(meta.bronnen?.bomenkaart || '').match(/(\d{8})/) || [])[1];
    const live = DASH.versies.find(v => v.naam === 'Bomenkaart');
    const live8 = (String(live?.versie || '').match(/(\d{8})/) || [])[1];
    regels.push(`<div class="klein">Bomenkaart: ${esc(meta.bronnen?.bomenkaart || 'onbekend')}</div>`);
    if (bk8 && live8 && live8 > bk8) {
      regels.push(`<div class="waarschuwing">Het RIVM heeft een nieuwere Bomenkaart (${esc(live.versie)}): draai bereken_3_30_300.py opnieuw.</div>`);
    }
  }
  if (D3.cbsJaar) {
    const nieuwer = D3.jaren.filter(j => j > D3.cbsJaar);
    regels.push(`<div class="klein">CBS Wijken en Buurten ${D3.cbsJaar}${nieuwer.length
      ? ` (op PDOK staat ook ${nieuwer.join(', ')}${D3.bron === 'live' ? ', maar daarin zijn de afstanden nog niet gevuld' : ''})` : ', het nieuwste jaar'}.</div>`);
  }
  if (PARKEN.data) {
    const m = PARKEN.data.metadata || {};
    const tellend = PARKEN.data.features.filter(f => parkTelt(f.properties)).length;
    regels.push(`<div class="klein">300: ${getal(tellend)} ${alleenPark() ? 'parken' : `groengebieden (${esc(groenTypenTekst())})`} vanaf ${oppTekst(D3.parkMinHa)} uit TOP10NL (stand ${esc(m.top10nl_stand || '?')}, zonder sportterreinen${alleenPark() ? '' : ' en stranden'}), bestand gemaakt ${m.gemaakt ? datumTijd(m.gemaakt) : '?'}.</div>`);
  } else if (PARKEN.fout) {
    regels.push(`<div class="waarschuwing">${esc(PARKEN.fout)}</div>`);
  }
  // nieuwe rekenregels (deel AC)
  if (ZICHT.status === 'bezig') regels.push(`<div class="bezig">Zichtbare bomen worden geteld vanaf de gevels: ${ZICHT.klaar} van ${ZICHT.totaal} buurten. Tot een buurt klaar is, is de 3 daar een schatting uit de boomkroon (≈).</div>`);
  else if (ZICHT.status === 'ok') regels.push(`<div class="klein">3: per woning het grootste aantal bomen te zien vanaf één plek in de ring van ${dec(REGELS.ringM, 1)} m buiten de gevel (bomen tot ${LIVE_STRAAL_3_M} m, zichtlijnen over het hoogtebestand AHN), van ${getal([...ZICHT.buurten.values()].reduce((s, u) => s + (u.woningen || 0), 0))} woningen (BAG).</div>`);
  if (D3.netStatus === 'ok' && BAG300.klaar) regels.push(`<div class="klein">300: looproute per BAG-adres in ${BAG300.klaar} van ${D3.buurten.length} buurten${NET.graaf?.ingangSoorten ? `, ${getal(NET.graaf.ingangen.length)} ingangen (${getal(NET.graaf.ingangSoorten.pad)} paden over de rand, ${getal(NET.graaf.ingangSoorten.poort)} poorten, ${getal(NET.graaf.ingangSoorten.rand)} open randen)` : ''}.${BAG300.klaar < D3.buurten.length ? ' In de andere buurten nog voorlopig uit de CBS-vierkanten (≈).' : ''}</div>`);
  else if (ZICHT.status === 'fout') regels.push(`<div class="waarschuwing" title="Technisch: ${esc(ZICHT.fout)}">De zichtbare bomen konden niet voor alle buurten worden geteld. Daar is de 3 een schatting uit de boomkroon (≈).</div>`);
  if (WATER.fout) regels.push(`<div class="waarschuwing" title="Technisch: ${esc(WATER.fout)}">De waterkaart (TOP10NL) is niet bereikbaar: de 30 telt nu alleen het onbebouwde land, zoals in de huidige dashboards.</div>`);
  if (GROEN.status === 'bezig') regels.push('<div class="bezig">Parken worden opgehaald uit OpenStreetMap.</div>');
  else if (GROEN.status === 'ok') regels.push(`<div class="klein">300: ook ${getal(GROEN.aantal)} parken vanaf ${getal(REGELS.groenMinM2)} m² uit OpenStreetMap (© OpenStreetMap-bijdragers, ODbL)${GROEN.water ? ', water uit het groen geknipt (TOP10NL)' : ''}.</div>`);
  else if (GROEN.status === 'fout') regels.push(`<div class="waarschuwing" title="Technisch: ${esc(GROEN.fout)}">Parken uit OpenStreetMap zijn niet op te halen: de 300 telt nu alleen het groen uit TOP10NL.</div>`);
  if (GROEN.status === 'ok' && !GROEN.water) regels.push('<div class="waarschuwing">De waterkaart is niet bereikbaar: het water is niet uit het groen geknipt. Langs grote natuurgebieden met veel water kan de 300 te gunstig uitvallen.</div>');
  if (D3.netStatus === 'bezig') regels.push(`<div class="bezig">Looproutes naar groen worden berekend${D3.netVoortgang ? ` (${esc(D3.netVoortgang)})` : ''}. Tot die tijd telt de 300 hemelsbreed.</div>`);
  else if (D3.netStatus === 'ok') regels.push(`<div class="klein">Afstand tot parken${D3.parkMethode === 'route' ? '' : ' (nu hemelsbreed gekozen)'}: looproute over het wegennet,
      ${D3.netInfo?.ingangen != null ? `${getal(D3.netInfo.ingangen)} parkingangen, ` : ''}berekend ${D3.netInfo?.tijd ? datumTijd(D3.netInfo.tijd) : ''}. Wegennet © OpenStreetMap-bijdragers (ODbL).</div>`);
  else if (D3.netStatus === 'fout') regels.push(`<div class="waarschuwing" title="Technisch: ${esc(D3.netFout)}">De looproutes konden niet worden berekend: de wegenkaart (OpenStreetMap) is nu niet bereikbaar. De 300 telt daarom hemelsbreed.</div>`);
  if (D3.zhFout) regels.push(`<div class="waarschuwing">${esc(D3.zhFout)}</div>`);
  else if (D3.zhJaar) regels.push(`<div class="klein">Gemeentegrenzen: CBS-gebiedsindeling ${D3.zhJaar}, ${D3.gemeenten.length} gemeenten in ${esc(PROVINCIE.naam)}.</div>`);
  if (typeof PETX !== 'undefined' && PETX?.status === 'ok' && PETX.info) regels.push(`<div class="klein">Gevoelstemperatuur: externe bron, ${esc(PET_EXTERN.organisatie)} (${esc(PET_EXTERN.titel)}), ingelezen ${datumTijd(PETX.info.tijd)}.</div>`);
  // Alleen wat de gebruiker moet weten: lopende berekeningen en problemen die de uitkomst raken
  // (verdwijnt vanzelf als alles goed is). Beheertaken, zoals een script opnieuw draaien, horen hier niet.
  const el = document.getElementById('d3Melding');
  if (el) el.innerHTML = regels.filter(r => /^<div class="(waarschuwing|fout|bezig)"/.test(r) && !/\.py\b/.test(r)).join('');
  // de overige regels (welke bron, welke versie, hoe berekend) onder "Bronnen en rekenwijze" (deel S)
  const rw = document.getElementById('d3Rekenwijze');
  if (rw) rw.innerHTML = regels.filter(r => !/^<div class="(waarschuwing|fout|bezig)"/.test(r) && !/\.py\b/.test(r)).join('');
}

// Resultaten van alle buurten opslaan als CSV (te openen in Excel)
function exporteerD3Csv() {
  if (!D3.buurten.length) return;
  const n = D3.norm, g = D3.gewicht;
  const cel = v => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const getalCel = (v, d) => (v == null ? '' : v.toFixed(d).replace('.', ','));
  const kop = ['buurtcode', 'buurtnaam', 'gemeente', 'cbs_jaar', 'inwoners', 'woningen',
               `pct_woningen_min_${n.bomen}_bomen`, `pct_woningen_min_${n.kroon}pct_kroon_${STRAAL_30_M}m`, `kroon_${STRAAL_30_M}m_gem_pct`, 'kroonbedekking_buurt_pct',
               `afstand_${AFSTAND_KORT[D3.afstandVeld]}_m`, `pct_binnen_${n.park}_m`, `pct_binnen_${n.park}_m_groen_vanaf_300m2`, `pct_binnen_${n.park}_m_park_vanaf_1ha`,
               'score_3', 'score_30', 'score_300', 'totaalscore', 'boomhoogte_gem_m', `pct_kroon_vanaf_${BOOM_HOOG_M}_m`];
  const regels = D3.buurten.map(f => {
    const b = f.properties, r = D3.resultaten.get(b.buurtcode) || {};
    return [b.buurtcode, b.buurtnaam, b.gemeentenaam, b.cbs_jaar, b.inwoners, b.woningen,
            getalCel(r.pct3, 1), getalCel(r.pct30, 1), getalCel(r.kroon500 ?? null, 1), getalCel(b.kroon_pct ?? null, 1),
            r.afstand300 == null ? '' : Math.round(r.afstand300), getalCel(r.pct300, 1), getalCel(pct300Drempel(b, '03'), 1), getalCel(pct300Drempel(b, '1'), 1),
            getalCel(r.s3, 3), getalCel(r.s30, 3), getalCel(r.s300, 3), getalCel(r.totaal, 1),
            getalCel(buurtHoogte(b)?.gem ?? null, 1), getalCel(buurtHoogte(b)?.hoog ?? null, 0)].map(cel).join(';');
  });
  const inhoud = '\ufeff' + `# ${DISCLAIMER_KORT}\r\n` + `# Norm ${n.bomen}-${n.kroon}-${n.park}; weegfactoren 3=${g.bomen} 30=${g.kroon} 300=${g.park}; afstand tot ${AFSTAND_VELDEN[D3.afstandVeld]}${D3.afstandVeld === 'top10nl' ? ` vanaf ${D3.parkMinHa} ha (${groenTypenTekst()})` : ''}; vooraf berekend (${VOORAF_DATA?.metadata?.gemaakt || ''}): 3 = bomen in zicht vanaf de gevel (viewshed per boom, repository 3-30-300-regel), 30 = boomkroon op het land binnen ${STRAAL_30_M} m van de gevel, 300 = looproute naar de ingang van groen (isochronenmethode van de repository), per woning (BAG)\r\n` +
                 [kop.join(';'), ...regels].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhoud], { type: 'text/csv;charset=utf-8' }));
  a.download = `3_30_300_${(D3.buurten[0].properties.gemeentenaam || 'gemeente').replace(/\W+/g, '_')}_${n.bomen}-${n.kroon}-${n.park}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}


// ---------------------------------------------------------------------
//  Tabbladen, uitleg (?) en starten
// ---------------------------------------------------------------------
{
  const knoppen = [...document.querySelectorAll('#dashTabs [role=tab]')];
  const kies = tab => {
    for (const k of knoppen) {
      const aan = k.dataset.tab === tab;
      k.setAttribute('aria-selected', String(aan));
      document.getElementById('paneel-' + k.dataset.tab).hidden = !aan;
    }
    schrijfOpslag('dash-tab', tab);
  };
  knoppen.forEach(k => k.addEventListener('click', () => kies(k.dataset.tab)));
  kies(leesOpslag('dash-tab') || 'd3');

  const venster = document.getElementById('uitlegVenster');
  document.getElementById('dashUitleg').onclick = () => venster.showModal();
  document.getElementById('uitlegSluit').onclick = () => venster.close();
  venster.addEventListener('click', e => { if (e.target === venster) venster.close(); });
}

async function startD3() {
  bouwD3Bediening();
  renderD3();
  // De lijsten (CBS-jaren, gemeenten) komen binnen terwijl de gemeente al laadt
  const lijsten = Promise.all([
    cbsJaren().catch(() => []),
    laadProvincieGemeenten().catch(e => { console.warn(e); return null; }),
  ]);
  await Promise.all([laadRekendata(), laadParken()]);
  // Instellingen uit een deellink gaan voor op de bewaarde instellingen
  const link = leesDeellink();
  if (link) {
    pasInstellingenToe(link);
    D3.configMelding = new URLSearchParams(location.hash.slice(1)).get('wissel') ? 'Rekenregels gewisseld. Normen, weegfactoren en gemeente zijn overgenomen.' : 'Instellingen overgenomen uit de deellink.';
  }
  parkenNaLaden();
  // Snel starten: de gemeente uit de deellink of van het vorige bezoek meteen laden
  const vroeg = link?.gemeente?.code || D3.gemeente || '';
  const vroegGestart = /^GM\d{4}$/.test(vroeg);
  if (vroegGestart) { document.getElementById('d3Gemeente').value = vroeg; kiesGemeente(vroeg); }
  const [jaren, prov] = await lijsten;
  D3.jaren = jaren;
  if (prov) {
    D3.gemeenten = prov.lijst.map(g => ({ ...g }));
    D3.zhJaar = prov.jaar;
  } else {
    D3.zhFout = `De gemeenten van ${PROVINCIE.naam} konden niet bij PDOK worden opgehaald; alleen gemeenten met rekendata zijn te kiezen.`;
  }
  // Gemeenten uit de rekendata die (nog) niet in de lijst staan, bijv. na een gemeentelijke
  // herindeling: alleen toevoegen als hun buurten binnen de provincie liggen
  const [w, z, o, n] = PROVINCIE.bbox;
  for (const g of D3.rekendata?.metadata?.gemeenten || []) {
    if (D3.gemeenten.some(x => x.code === g.code)) continue;
    const f = D3.rekendata.features.find(x => x.properties.gemeentecode === g.code);
    let c = f?.geometry?.coordinates;
    while (Array.isArray(c?.[0])) c = c[0];
    if (c && c[0] >= w && c[0] <= o && c[1] >= z && c[1] <= n) D3.gemeenten.push({ code: g.code, naam: g.naam });
  }
  D3.gemeenten.sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
  vulGemeenteKeuze();
  if (D3.zhJaar) tekenGemeentegrenzen(D3.zhJaar).catch(e => console.warn('Gemeentegrenzen niet geladen:', e));
  const start = (link?.gemeente?.code && D3.gemeenten.some(g => g.code === link.gemeente.code) && link.gemeente.code)
    || (D3.gemeente && D3.gemeenten.some(g => g.code === D3.gemeente) && D3.gemeente)
    || D3.gemeenten.find(g => naam_gelijk(g.naam, START_GEMEENTE))?.code
    || D3.gemeenten[0]?.code;
  if (start) {
    document.getElementById('d3Gemeente').value = start;
    if (vroegGestart && start === vroeg) { markeerGemeente(); renderD3(); }   // al aan het laden
    else kiesGemeente(start);
  } else {
    D3.laadFout = 'Geen gemeenten gevonden: controleer de internetverbinding (PDOK).';
    renderD3();
  }
}
function naam_gelijk(a, b) {
  const schoon = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return schoon(a) === schoon(b);
}


// #####################################################################
//
//   DEEL E: CONFIGURATIE EN GRAFIEKEN
//
//   - Configuratie: de instellingen (normen, weegfactoren, afstand tot
//     groen, gemeente) opslaan als bestand, weer inladen en delen via een
//     link. In het bestand staan ook de gebruikte dataversies, zodat een
//     uitkomst later precies te reproduceren is.
//   - Grafieken: hoe verandert de uitkomst als je een norm strenger of
//     soepeler maakt (gevoeligheid), en hoe verhoudt jouw configuratie zich
//     tot de standaard 3-30-300.
//
// #####################################################################

// ---------------------------------------------------------------------
//  Configuratie opslaan, laden en delen
// ---------------------------------------------------------------------
function gemeenteNaam(code) {
  return D3.gemeenten.find(g => g.code === code)?.naam || D3.buurten[0]?.properties.gemeentenaam || code || '';
}

// Alles wat nodig is om een uitkomst te reproduceren
function maakConfig() {
  const meta = D3.rekendata?.metadata, s = D3.stat;
  return {
    type: '3-30-300-configuratie', versie: 1,
    disclaimer: DISCLAIMER_KORT,
    gemaakt: new Date().toISOString(),
    provincie: PROVINCIE.naam,
    gemeente: { code: D3.gemeente, naam: gemeenteNaam(D3.gemeente) },
    wijk: D3.wijk ? { code: D3.wijk, naam: wijkNaam(D3.wijk) } : null,
    normen: { ...D3.norm },
    afstand_tot: D3.afstandVeld,
    park_min_ha: D3.parkMinHa,
    boom_min_hoogte_m: D3.boomMinH,
    groen_typen: GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)),
    weegfactoren: { ...D3.gewicht },
    data: {
      bron: D3.bron,
      cbs_jaar: D3.cbsJaar,
      gebiedsindeling_jaar: D3.zhJaar,
      rekendata_gegenereerd: meta?.gegenereerd || null,
      parken_top10nl: PARKEN.data?.metadata?.top10nl_stand || null,
      boomhoogte: BOOMHOOGTE_AAN ? `AHN (${AHN.dsm} min ${AHN.dtm}), PDOK` : null,
      bomenkaart: meta?.bronnen?.bomenkaart || (D3.bomenBron === 'live' ? D3.liveInfo?.laag : null) || null,
      rekenscript_instellingen: meta?.instellingen || null,
      rekenwijze_3: `zichtbare bomen vanaf de gevel, per woning (BAG), rekenregels van Roberto, ${ZICHT.klaar} van ${ZICHT.totaal || D3.buurten.length} buurten doorgerekend`,
      rekenwijze_30: `boomkroon op het land binnen ${STRAAL_30_M} m van de woning, ${perWoning() ? 'per woning (CBS-vierkanten)' : 'per oppervlak'}`,
      rekenwijze_300: D3.afstandVeld === 'top10nl' ? `${D3.parkMethode === 'route' && D3.netStatus === 'ok' ? 'looproute' : 'hemelsbreed'}, per woning (BAG-adressen) in ${BAG300.klaar} van ${D3.buurten.length} buurten, groen: ${groenTypenTekst()}` : `CBS-afstand (${D3.afstandVeld})`,
      cbs_vierkanten_jaar: WONINGEN.kaart ? WONINGEN.jaar : null,
      osm_stand_wegennet: D3.netInfo?.osm || null,
      gevoelstemperatuur: PETX?.info ? { bron: `${PET_EXTERN.organisatie}, ${PET_EXTERN.titel}`, ingelezen: new Date(PETX.info.tijd).toISOString(), methode: PETX.info.methode } : null,
    },
    resultaat: s ? {
      buurten: s.buurten, inwoners: s.inwoners,
      totaalscore: s.totaal == null ? null : +s.totaal.toFixed(1),
      pct_woningen_genoeg_bomen: s.pct3 == null ? null : +s.pct3.toFixed(1),
      pct_woningen_genoeg_kroon: s.pct30 == null ? null : +s.pct30.toFixed(1),
      kroon_rond_woningen_gem_pct: s.kroon500gem == null ? null : +s.kroon500gem.toFixed(1),
      straal_30_m: STRAAL_30_M,
      buurten_kroon_norm: s.buurten30 ? `${s.ok30} van ${s.buurten30}` : null,
      pct_inwoners_binnen_afstand: s.pct300 == null ? null : +s.pct300.toFixed(1),
    } : null,
  };
}

function bewaarBestand(naam, inhoud, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhoud], { type }));
  a.download = naam;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const bestandsdeel = t => String(t || '').replace(/\W+/g, '_').replace(/^_|_$/g, '');

function exporteerConfig() {
  const c = maakConfig();
  bewaarBestand(`configuratie_3_30_300_${bestandsdeel(c.gemeente.naam)}_${c.normen.bomen}-${c.normen.kroon}-${c.normen.park}.json`,
                JSON.stringify(c, null, 2), 'application/json');
}

// Normen, weegfactoren en afstandsmaat uit een configuratie overnemen
function pasInstellingenToe(c) {
  const geldig = (v, b) => (v == null || isNaN(+v) ? null : Math.min(b.max, Math.max(b.min, +v)));
  for (const o of D3_ONDERDELEN) {
    const v = geldig(c.normen?.[o.sleutel], NORM_BEREIK[o.sleutel]);
    if (v != null) D3.norm[o.sleutel] = v;
    const g = c.weegfactoren?.[o.sleutel];
    if (g != null && !isNaN(+g)) D3.gewicht[o.sleutel] = Math.min(100, Math.max(0, +g));
  }
  if (AFSTAND_VELDEN[c.afstand_tot]) D3.afstandVeld = c.afstand_tot;
  const typen = Array.isArray(c.groen_typen) ? GROEN_TYPEN_VOLGORDE.filter(t => c.groen_typen.includes(t)) : null;
  const andereTypen = typen?.length && typen.join() !== GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)).join();
  if (andereTypen) D3.groenTypen = typen;
  if ((PARK_MIN_KEUZES.includes(+c.park_min_ha) && +c.park_min_ha !== D3.parkMinHa) || andereTypen) {
    if (PARK_MIN_KEUZES.includes(+c.park_min_ha)) D3.parkMinHa = +c.park_min_ha;
    if (PARKEN.data) {
      bouwGroenKeuze();
      parkenBerekenen(D3.buurten);
      tekenParken();
      if (D3.buurten.length && typeof netwerkNaParkMin === 'function') netwerkNaParkMin();
    }
  }
  zetBedieningWaarden();
  bewaarD3();
}

// Een volledige configuratie toepassen (uit een bestand), inclusief de gemeente
function pasConfigToe(c, bron) {
  pasInstellingenToe(c);
  // Afwijkende dataversie melden: de uitkomst kan dan anders zijn dan toen
  const verschillen = [];
  const meta = D3.rekendata?.metadata;
  if (c.data?.rekendata_gegenereerd && meta?.gegenereerd && c.data.rekendata_gegenereerd !== meta.gegenereerd) verschillen.push('rekendata');
  if (c.data?.cbs_jaar && D3.cbsJaar && c.data.cbs_jaar !== D3.cbsJaar && c.gemeente?.code === D3.gemeente) verschillen.push('CBS-jaar');
  D3.configMelding = `Configuratie geladen uit ${bron}` + (verschillen.length
    ? `. Let op: andere ${verschillen.join(' en ')} dan in de configuratie; de uitkomst kan afwijken.` : '.');
  const code = c.gemeente?.code;
  if (code && code !== D3.gemeente && D3.gemeenten.some(g => g.code === code)) {
    document.getElementById('d3Gemeente').value = code;
    kiesGemeente(code);
  } else {
    planD3();
  }
}

function laadConfigBestand(bestand) {
  const lezer = new FileReader();
  lezer.onload = () => {
    try {
      const c = JSON.parse(lezer.result);
      if (c.type !== '3-30-300-configuratie') throw new Error('geen 3-30-300-configuratie');
      pasConfigToe(c, bestand.name);
    } catch (e) {
      D3.configMelding = `Inladen mislukt: ${e.message}`;
      renderD3();
    }
  };
  lezer.readAsText(bestand);
}

// Deellink: de instellingen in het adres (#n=3-30-300&w=50-50-50&a=park&g=GM0518)
function deellinkVariant() {
  const n = D3.norm, w = D3.gewicht;
  const a = { afstand_groen_km: 'groen', afstand_park_km: 'park', top10nl: 'top10nl' }[D3.afstandVeld];
  return `${location.origin}${location.pathname}#n=${n.bomen}-${n.kroon}-${n.park}&w=${w.bomen}-${w.kroon}-${w.park}&a=${a}&p=${D3.parkMinHa}${alleenPark() ? '' : `&t=${GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)).join('+')}`}&g=${D3.gemeente || ''}`;
}
function deellink() { return deellinkVariant() + '&r=' + KEUZE_REGELS; }
async function kopieerDeellink() {
  const link = deellink();
  try { await navigator.clipboard.writeText(link); D3.configMelding = 'Deellink gekopieerd. Wie de link opent, ziet dezelfde instellingen.'; }
  catch { window.prompt('Kopieer deze link:', link); }
  renderD3();
}
function leesDeellink() {
  if (!location.hash.includes('n=')) return null;
  const p = new URLSearchParams(location.hash.slice(1));
  const drie = t => (t || '').split('-').map(Number);
  const [nb, nk, np] = drie(p.get('n')), [wb, wk, wp] = drie(p.get('w'));
  return {
    normen: { bomen: nb, kroon: nk, park: np },
    weegfactoren: p.get('w') ? { bomen: wb, kroon: wk, park: wp } : undefined,
    afstand_tot: { groen: 'afstand_groen_km', park: 'afstand_park_km', top10nl: 'top10nl' }[p.get('a')],
    park_min_ha: p.get('p') ? Number(p.get('p')) : undefined,
    groen_typen: p.get('wissel') && !p.get('t') ? undefined : (p.get('t') || 'park').split(/[+ ]/).filter(Boolean),
    gemeente: p.get('g') ? { code: p.get('g') } : undefined,
  };
}


// ---------------------------------------------------------------------
//  Grafieken (eenvoudige SVG, zonder externe bibliotheek)
// ---------------------------------------------------------------------
const GRAF = { b: 360, h: 170, l: 40, r: 12, t: 12, o: 30, lijn: '#1a56c4', raster: '#e3e7ee', as: '#888', norm: '#ff6d00' };

// Lijngrafiek met een stip per waarde en een stippellijn bij de huidige norm
function lijnGrafiek({ xs, ys, norm, xEenheid, yLabel, tip }) {
  const { b, h, l, r, t, o } = GRAF;
  const minX = xs[0], maxX = xs[xs.length - 1];
  const X = x => l + (x - minX) / (maxX - minX || 1) * (b - l - r);
  const Y = y => t + (1 - y / 100) * (h - t - o);
  const punten = xs.map((x, i) => [x, ys[i]]).filter(p => p[1] != null);
  if (!punten.length) return '<p class="leeg">Geen gegevens voor deze grafiek</p>';
  const pad = punten.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  const xTicks = xs.filter((x, i) => xs.length <= 6 || i % Math.ceil(xs.length / 6) === 0 || i === xs.length - 1);
  const huidig = punten.find(p => p[0] === norm) || null;
  return `<svg viewBox="0 0 ${b} ${h}" class="grafiek" role="img" aria-label="${esc(yLabel)}">
    ${[0, 25, 50, 75, 100].map(v => `<line x1="${l}" x2="${b - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${GRAF.raster}"/>
      <text x="${l - 6}" y="${Y(v) + 3.5}" text-anchor="end" class="as">${v}%</text>`).join('')}
    ${xTicks.map(x => `<text x="${X(x)}" y="${h - o + 15}" text-anchor="middle" class="as">${getal(x)}</text>`).join('')}
    <text x="${b - r}" y="${h - 3}" text-anchor="end" class="as">${esc(xEenheid)}</text>
    ${norm >= minX && norm <= maxX ? `<line x1="${X(norm)}" x2="${X(norm)}" y1="${t}" y2="${h - o}" stroke="${GRAF.norm}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="${X(norm) + (X(norm) > b - 90 ? -4 : 4)}" y="${t + 9}" text-anchor="${X(norm) > b - 90 ? 'end' : 'start'}" class="normtekst">norm ${getal(norm)}${huidig ? `: ${dec(huidig[1], 0)}%` : ''}</text>` : ''}
    <path d="${pad}" fill="none" stroke="${GRAF.lijn}" stroke-width="2" stroke-linejoin="round"/>
    ${punten.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${p[0] === norm ? 4.5 : 2.5}" fill="${p[0] === norm ? GRAF.norm : GRAF.lijn}" stroke="white" stroke-width="1"/>`).join('')}
    ${punten.map((p, i) => {
      const x0 = i ? (X(punten[i - 1][0]) + X(p[0])) / 2 : l, x1 = i < punten.length - 1 ? (X(p[0]) + X(punten[i + 1][0])) / 2 : b - r;
      return `<rect x="${x0}" y="${t}" width="${Math.max(1, x1 - x0)}" height="${h - t - o}" fill="transparent"><title>${esc(tip(p[0], p[1]))}</title></rect>`;
    }).join('')}
  </svg>`;
}

// Twee staven per rij: standaard 3-30-300 tegenover de huidige configuratie
function vergelijkGrafiek(rijen, namen) {
  const b = GRAF.b, rijH = 34, l = 118, r = 44, t = 26;
  const h = t + rijen.length * rijH + 4;
  const W = v => (v == null ? 0 : v / 100 * (b - l - r));
  const kleuren = ['#9aa5b4', GRAF.lijn];
  return `<svg viewBox="0 0 ${b} ${h}" class="grafiek" role="img" aria-label="Vergelijking met de standaard 3-30-300">
    ${namen.map((n, i) => `<rect x="${l + i * 120}" y="4" width="10" height="10" rx="2" fill="${kleuren[i]}"/><text x="${l + i * 120 + 14}" y="13" class="as">${esc(n)}</text>`).join('')}
    ${rijen.map((rij, i) => {
      const y = t + i * rijH;
      return `<text x="${l - 8}" y="${y + 16}" text-anchor="end" class="label">${esc(rij.naam)}</text>
        ${rij.waarden.map((v, j) => `<rect x="${l}" y="${y + j * 13}" width="${Math.max(v == null ? 0 : 2, W(v))}" height="11" rx="3" fill="${kleuren[j]}"><title>${esc(namen[j])}: ${v == null ? 'geen gegevens' : dec(v, 0) + (rij.eenheid ?? '%')}</title></rect>
          <text x="${l + W(v) + 4}" y="${y + j * 13 + 9.5}" class="as">${v == null ? '–' : dec(v, 0) + (rij.eenheid ?? '%')}</text>`).join('')}`;
    }).join('')}
  </svg>`;
}

// Gevoeligheid: hoe verandert de uitkomst als de norm verandert?
function gevoeligheid() {
  const bs = gefilterdeBuurten().map(f => f.properties);
  // 3: aandeel woningen met minstens k bomen (alle buurten samen)
  const som = [];
  for (const b of bs) (b.bomen_hist || []).forEach((n, k) => (som[k] = (som[k] || 0) + n));
  const totW = som.reduce((s, n) => s + (n || 0), 0);
  const ks = []; for (let k = NORM_BEREIK.bomen.min; k <= NORM_BEREIK.bomen.max; k++) ks.push(k);
  const y3 = ks.map(k => totW ? som.slice(Math.min(k, som.length - 1)).reduce((s, n) => s + (n || 0), 0) / totW * 100 : null);
  // 30: aandeel woningen met minstens x% boomkroon binnen STRAAL_30_M (alle buurten samen)
  const som30 = [];
  for (const b of bs) (b.kroon500_hist || []).forEach((n, k) => (som30[k] = (som30[k] || 0) + n));
  const tot30 = som30.reduce((s, n) => s + (n || 0), 0);
  const xs30 = []; for (let x = NORM_BEREIK.kroon.min; x <= NORM_BEREIK.kroon.max; x += 5) xs30.push(x);
  if (!xs30.includes(D3.norm.kroon)) { xs30.push(D3.norm.kroon); xs30.sort((a, b) => a - b); }
  const y30 = xs30.map(x => tot30 ? som30.slice(x).reduce((s, n) => s + (n || 0), 0) / tot30 * 100 : null);
  // 300: aandeel inwoners binnen d meter (gewogen naar inwoners)
  const xs300 = []; for (let d = NORM_BEREIK.park.min; d <= NORM_BEREIK.park.max; d += NORM_BEREIK.park.stap) xs300.push(d);
  let y300;
  if (D3.afstandVeld === 'top10nl') {        // TOP10NL: per buurt het deel binnen d, gewogen naar inwoners
    const met = bs.filter(b => parkVerdeling(b).hist);
    const totI = met.reduce((s, b) => s + (b.inwoners || 1), 0);
    y300 = xs300.map(d => totI ? met.reduce((s, b) => s + (b.inwoners || 1) * aandeelBinnen(parkVerdeling(b).hist, d), 0) / totI * 100 : null);
  } else {
    const afst = bs.filter(b => b[D3.afstandVeld] != null).map(b => [b[D3.afstandVeld] * 1000, b.inwoners || 1]);
    const totI = afst.reduce((s, a) => s + a[1], 0);
    y300 = xs300.map(d => totI ? afst.filter(a => a[0] <= d).reduce((s, a) => s + a[1], 0) / totI * 100 : null);
  }
  return { ks, y3, xs30, y30, xs300, y300 };
}

function renderGrafieken() {
  const doel = id => document.getElementById(id);
  if (!D3.buurten.length) {
    for (const id of ['d3GrafBomen', 'd3GrafKroon', 'd3GrafAfstand', 'd3GrafScenario']) doel(id).innerHTML = '<p class="leeg">Nog geen buurten</p>';
    return;
  }
  const g = gevoeligheid(), n = D3.norm, kort = AFSTAND_KORT[D3.afstandVeld];
  doel('d3GrafBomen').previousElementSibling.textContent = D3.bomenBron === 'live'
    ? 'Buurtoppervlak met minstens … bomen binnen 30 m (live)' : 'Woningen met minstens … bomen in de buurt';
  doel('d3GrafBomen').innerHTML = g.y3.some(v => v != null)
    ? lijnGrafiek({ xs: g.ks, ys: g.y3, norm: n.bomen, xEenheid: 'aantal bomen',
                    yLabel: D3.bomenBron === 'live' ? 'Buurtoppervlak met minstens dit aantal bomen' : 'Woningen met minstens dit aantal bomen',
                    tip: (x, y) => `Minstens ${x} bomen: ${dec(y, 1)}% van ${telt3PerWoning() ? 'de woningen' : 'het buurtoppervlak'}` })
    : '<p class="leeg">Alleen beschikbaar met rekendata</p>';
  doel('d3GrafKroon').innerHTML = g.y30.some(v => v != null)
    ? lijnGrafiek({ xs: g.xs30, ys: g.y30, norm: n.kroon, xEenheid: `boomkroon binnen ${STRAAL_30_M} m (%)`, yLabel: `${telt3PerWoning() ? 'Woningen' : 'Buurtoppervlak'} met minstens zoveel boomkroon binnen ${STRAAL_30_M} m`,
                    tip: (x, y) => `Minstens ${x}% boomkroon binnen ${STRAAL_30_M} m: ${dec(y, 0)}% van ${telt3PerWoning() ? 'de woningen' : 'het buurtoppervlak'}` })
    : '<p class="leeg">De 30 wordt nog berekend</p>';
  doel('d3GrafAfstand').innerHTML = lijnGrafiek({ xs: g.xs300, ys: g.y300, norm: n.park, xEenheid: `afstand tot ${kort} (m)`,
    yLabel: `Inwoners binnen deze afstand tot ${kort}`, tip: (x, y) => `Binnen ${getal(x)} m: ${dec(y, 0)}% van de inwoners` });
  // Vergelijking met de standaard 3-30-300 (zelfde weegfactoren en afstandsmaat)
  const std = berekenStatistiek(gefilterdeBuurten(), new Map(gefilterdeBuurten().map(f => [f.properties.buurtcode,
    bereken330300(f.properties, NORM_STANDAARD, D3.gewicht)])));
  const s = D3.stat;

  doel('d3GrafScenario').innerHTML = vergelijkGrafiek([
    { naam: 'Totaalscore', waarden: [std.totaal, s.totaal], eenheid: '' },
    { naam: `Woningen: bomen`, waarden: [std.pct3, s.pct3] },
    { naam: `Woningen: kroon`, waarden: [std.pct30, s.pct30] },
    { naam: `Inwoners: ${kort}`, waarden: [std.pct300, s.pct300] },
  ], [`Standaard ${NORM_STANDAARD.bomen}-${NORM_STANDAARD.kroon}-${NORM_STANDAARD.park}`, `Jouw norm ${n.bomen}-${n.kroon}-${n.park}`]);
}


// ---------------------------------------------------------------------
//  Gevoelstemperatuur (PET): klasse en kleur (gebruikt door deel K en N)
// ---------------------------------------------------------------------
const petKlasse = p => (p == null ? 'onbekend' : p >= PET_GRENZEN.extreem ? 'extreme hittestress' : p >= PET_GRENZEN.sterk ? 'sterke hittestress'
  : p >= PET_GRENZEN.matig ? 'matige hittestress' : 'weinig hittestress');
// Kleur: lage PET = groen, hoge PET = rood (0 = heet, 1 = koel, zoals de andere scores)
const petWaarde = p => (p == null ? null : 1 - (p - PET_GRENZEN.matig) / (PET_GRENZEN.extreem - PET_GRENZEN.matig));

// #####################################################################
//
//   DEEL F: DE ONDERDELEN VAN DE 3-30-300 DIRECT OP DE KAART
//
//   Bovenaan het lagenpaneel staat de groep "3-30-300 (per buurt)". Bij
//   het openen staat alles daarin aangevinkt en meteen zichtbaar:
//   - Groenscore per buurt: de gebouwen (3DBAG) krijgen de kleur van hun
//     buurt, met de klassen van Cobra Groeninzicht: donkerrood = niet groen,
//     donkergroen = zeer groen (kleurenblind modus: roestrood en blauwgroen,
//     deel Z). De grond eromheen kleurt lichter mee.
//   - 3, 30 en 300: per buurt een label met de waarde van elk onderdeel,
//     elk vakje in de kleur van zijn eigen score. Zo zie je de drie
//     onderdelen tegelijk, naast de groenscore.
//   - Boomkronen van de RIVM Bomenkaart (de bron van de 3 en de 30).
//   - Gemeentegrenzen.
//   Gemeenten zonder rekendata van bereken_3_30_300.py: het dashboard leest
//   zelf de RIVM Bomenkaart in (WCS, cellen van 10 m) en benadert daarmee
//   per buurt de 30 en de 3, zodat elke gemeente direct kleurt.
//   Aangepast door: deel Q (labels pas bij inzoomen en zonder overlap,
//   boomkronen standaard uit en alleen binnen de gemeente).
//
// #####################################################################

// ---------------------------------------------------------------------
//  1. Lagen "3-30-300 (per buurt)" in het lagenpaneel
// ---------------------------------------------------------------------
const D3_LABEL_ONDERDELEN = [
  { sleutel: 'bomen', kort: '3', tekst: '3: bomen in zicht vanaf de gevel',
    tip: 'Telt mee in de kleur en het label van de buurten: aandeel woningen (BAG) dat vanaf één plek net buiten de gevel minstens het normaantal bomen ziet, tot 30 m ver (zichtlijnen over het hoogtebestand AHN).' },
  { sleutel: 'kroon', kort: '30', tekst: '30: boomkroon op het land binnen 500 m',
    tip: 'Telt mee in de kleur en het label van de buurten: het aandeel woningen met minstens de norm (standaard 30%) boomkroon binnen 500 m. Vink alleen dit onderdeel aan om de buurten op de 30 te kleuren.' },
  { sleutel: 'park', kort: '300', tekst: '300: park binnen loopafstand',
    tip: 'Telt mee in de kleur en het label van de buurten: aandeel woningen (BAG-adressen) binnen de norm (looproute) van de ingang van een park of ander openbaar groen van minstens 300 m², zonder sportvelden.' },
];
var D3_LAAG_VINKJES = new Map();   // 'kleur', 'bomen', 'kroon', 'park', 'boomkronen', 'grenzen' -> vinkje
var D3_KLEUR_LABEL = null;         // tekst van de bovenste regel (wisselt met "Kleur op")
var boomkroonLaag = null;          // WMS-laag met de boomkronen
var d3LabelDs = null;              // laag met de labels per buurt

// Naam van de Bomenkaart-laag: de nieuwste uit het lagenpaneel, anders de ingestelde
function bomenkaartLaag() {
  const gevonden = DASH.versies.find(v => v.naam === 'Bomenkaart' && v.status === 'ok')?.versie;
  return String(gevonden || BOMENKAART.laag).split(':').pop();
}

function bouwD3Lagen() {
  const inhoud = groep(lagenDiv, '3-30-300 (per buurt)', { klasse: 'sectie', open: true });
  lagenDiv.prepend(inhoud.parentElement);   // bovenaan het paneel

  // Groenscore: gebouwen en buurten kleuren
  const kleur = laagRij(inhoud, {
    tekst: 'Groenscore per buurt', altijd: true, sleutel: 'd3|kleur', aan: D3.tonen,
    tooltip: 'Kleurt de gebouwen (volle kleur) en de grond (lichter) per buurt. Wat de kleur bepaalt, kies je in het dashboard bij "Kleur op".',
    bijWijziging: v => { zetDashVinkje('d3Tonen', v); syncD3Lagen(); },
  });
  D3_LAAG_VINKJES.set('kleur', kleur.box);
  D3_KLEUR_LABEL = kleur.label;
  const balk = element('div', 'klein');
  balk.classList.add('kleurbalk');
  balk.style.margin = '0 0 4px 20px';
  balk.innerHTML = `<span style="display:inline-flex;vertical-align:middle;border-radius:2px;overflow:hidden">${
    KLEURKLASSEN.map(k => `<span style="width:14px;height:9px;background:${k.kleur}"></span>`).join('')}</span> niet groen → zeer groen`;
  inhoud.appendChild(balk);

  // De drie onderdelen: bepalen samen de kleur van de buurten en wat er in het label staat.
  // Alle drie aan = groenscore; alleen de 300 aan = de buurten kleuren op de 300; enzovoort.
  for (const o of D3_LABEL_ONDERDELEN) {
    const { box } = laagRij(inhoud, {
      tekst: o.tekst, tooltip: o.tip, altijd: true, sleutel: `d3|${o.sleutel}`, aan: D3.onderdelen[o.sleutel],
      bijWijziging: v => onderdeelGekozen(o.sleutel, v),
    });
    D3_LAAG_VINKJES.set(o.sleutel, box);
  }
  // Labels per buurt met de waarden
  const labels = laagRij(inhoud, {
    tekst: 'Waarden per buurt (labels)', altijd: true, sleutel: 'd3|labels', aan: D3.labels,
    tooltip: 'Per buurt een label met de waarde van elk aangevinkt onderdeel, in de kleur van zijn eigen score.',
    bijWijziging: v => { D3.labels = v; tekenOnderdeelLabels(); },
  });
  D3_LAAG_VINKJES.set('labels', labels.box);

  // Boomkronen van de RIVM Bomenkaart (de bron van de 3 en de 30)
  const kronen = laagRij(inhoud, {
    tekst: 'Boomkronen (RIVM Bomenkaart, 10 m)', altijd: true, sleutel: 'd3|boomkronen', aan: D3.boomkronen,
    tooltip: 'Per vak van 10 bij 10 meter het percentage boomkroon (bomen hoger dan 2,5 m). Bron van de 3 en de 30.',
    bijWijziging: v => zetBoomkronen(v),
  });
  D3_LAAG_VINKJES.set('boomkronen', kronen.box);
  const schuifRij = element('div', 'rij');
  const schuif = element('input');
  schuif.type = 'range'; schuif.min = 0; schuif.max = 100; schuif.value = 85;
  schuif.oninput = () => { D3.boomkroonDekking = schuif.value / 100; if (boomkroonLaag) boomkroonLaag.alpha = D3.boomkroonDekking; };
  schuifRij.append(element('span', '', 'Dekking'), schuif);
  kronen.opties.appendChild(schuifRij);
  D3.boomkroonOpties = kronen.opties;
  if (D3.boomkronen) zetBoomkronen(true);

  // Gemeentegrenzen (zelfde vinkje als in het dashboard)
  const grens = laagRij(inhoud, {
    tekst: `Gemeentegrenzen ${PROVINCIE.naam}`, altijd: true, sleutel: 'd3|grenzen', aan: D3.grenzen,
    bijWijziging: v => zetDashVinkje('d3Grenzen', v),
  });
  D3_LAAG_VINKJES.set('grenzen', grens.box);
}

// Welke kleuring hoort bij de aangevinkte onderdelen
function kleurOpVanOnderdelen() {
  const aan = D3_LABEL_ONDERDELEN.filter(o => D3.onderdelen[o.sleutel]);
  if (aan.length === 3) return 'totaal';
  if (aan.length === 1) return aan[0].sleutel;
  return aan.length ? 'selectie' : null;
}
// Onderdeel aan- of uitgevinkt in het lagenpaneel: kleur en labels aanpassen
function onderdeelGekozen(sleutel, aan) {
  D3.onderdelen[sleutel] = aan;
  const kleurOp = kleurOpVanOnderdelen();
  if (!kleurOp) {                                   // niets meer aangevinkt: buurten niet kleuren
    if (D3.tonen) zetDashVinkje('d3Tonen', false);
  } else {
    D3.kleurOp = kleurOp;
    document.getElementById('d3KleurOp').value = kleurOp;
    if (!D3.tonen) zetDashVinkje('d3Tonen', true);
  }
  bewaarD3();
  planD3();
  syncD3Lagen();
}
// "Kleur op" gekozen in het dashboard: de vinkjes van de onderdelen volgen
function onderdelenVanKleurOp() {
  if (D3.kleurOp === 'totaal') for (const o of D3_LABEL_ONDERDELEN) D3.onderdelen[o.sleutel] = true;
  else if (D3.onderdelen[D3.kleurOp] !== undefined) for (const o of D3_LABEL_ONDERDELEN) D3.onderdelen[o.sleutel] = o.sleutel === D3.kleurOp;
  syncD3Lagen();
}

function zetBoomkronen(aan) {
  D3.boomkronen = aan;
  // alleen binnen de gekozen gemeente (rechthoek om de buurten): rustiger beeld en minder kaarttegels
  const gebied = typeof boomkroonGebied === 'function' ? boomkroonGebied() : null;
  const sleutel = gebied ? [gebied.west, gebied.south, gebied.east, gebied.north].map(v => v.toFixed(5)).join() : 'overal';
  if (aan && boomkroonLaag && boomkroonLaag._gebied !== sleutel) {
    viewer.imageryLayers.remove(boomkroonLaag, true);
    boomkroonLaag = null;
  }
  if (aan && !boomkroonLaag) {
    boomkroonLaag = viewer.imageryLayers.addImageryProvider(new Cesium.WebMapServiceImageryProvider({
      url: BOMENKAART.wms, layers: bomenkaartLaag(), parameters: { transparent: true, format: 'image/png' },
      ...(gebied ? { rectangle: gebied } : {}) }));
    boomkroonLaag._gebied = sleutel;
    boomkroonLaag.alpha = D3.boomkroonDekking ?? 0.85;
  }
  if (boomkroonLaag) boomkroonLaag.show = aan;
  if (D3.boomkroonOpties) D3.boomkroonOpties.hidden = !aan;
}

// Een vinkje of keuzelijst in het dashboard veranderen alsof de gebruiker dat deed
function zetDashVinkje(id, waarde) {
  const el = document.getElementById(id);
  if (el.type === 'checkbox') el.checked = waarde; else el.value = waarde;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

// Vinkjes in het lagenpaneel gelijk zetten met het dashboard (aangeroepen vanuit renderD3)
function syncD3Lagen() {
  const stand = { kleur: D3.tonen, grenzen: D3.grenzen, boomkronen: D3.boomkronen, parken: D3.parken, ...D3.onderdelen };
  stand.labels = D3.labels;
  for (const [k, box] of D3_LAAG_VINKJES) box.checked = !!stand[k];
  if (D3_KLEUR_LABEL) {
    const selectie = D3_LABEL_ONDERDELEN.filter(o => D3.onderdelen[o.sleutel]).map(o => o.kort).join(' + ');
    const naam = { totaal: 'Groenscore per buurt (3 + 30 + 300)', bomen: 'Buurten gekleurd op de 3', kroon: 'Buurten gekleurd op de 30',
                   park: 'Buurten gekleurd op de 300', selectie: `Buurten gekleurd op ${selectie}`, pet: 'Buurten gekleurd op hittestress (PET)',
                   uhi: 'Buurten gekleurd op hitte-eiland (RIVM)', petext: 'Buurten gekleurd op gevoelstemperatuur (provincie)',
                   prioriteit: 'Buurten gekleurd op prioriteit vergroening' }[D3.kleurOp];
    D3_KLEUR_LABEL.childNodes[1].textContent = ' ' + naam;   // [0] = vinkje, [1] = tekst
  }
}


// ---------------------------------------------------------------------
//  2. Labels per buurt met de drie onderdelen
// ---------------------------------------------------------------------

// Een punt dat zeker binnen de buurt ligt (voor het label)
function binnenpunt(geom) {
  const vlakken = geom?.type === 'Polygon' ? [geom.coordinates] : geom?.type === 'MultiPolygon' ? geom.coordinates : [];
  let beste = null, besteOpp = -1;
  for (const vlak of vlakken) {
    const ring = vlak[0];
    let opp = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) opp += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
    if (Math.abs(opp) > besteOpp) { besteOpp = Math.abs(opp); beste = vlak; }
  }
  if (!beste) return null;
  // middelste horizontale lijn door het vlak: midden van het breedste stuk
  let laag = Infinity, hoog = -Infinity;
  for (const p of beste[0]) { laag = Math.min(laag, p[1]); hoog = Math.max(hoog, p[1]); }
  const lat = (laag + hoog) / 2, xs = [];
  for (const ring of beste) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > lat) !== (yj > lat)) xs.push(xi + (lat - yi) * (xj - xi) / (yj - yi));
    }
  }
  xs.sort((a, b) => a - b);
  let lon = beste[0][0][0], breed = -1;
  for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > breed) { breed = xs[k + 1] - xs[k]; lon = (xs[k] + xs[k + 1]) / 2; }
  return [lon, lat];
}

// Zwarte of witte tekst, afhankelijk van hoe licht de achtergrondkleur is
function tekstKleur(hex) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1a1a1a' : '#ffffff';
}

function labelVakken(r) {
  return D3_LABEL_ONDERDELEN.filter(o => D3.onderdelen[o.sleutel]).map(o => {
    const score = r[{ bomen: 's3', kroon: 's30', park: 's300' }[o.sleutel]];
    const waarde = o.sleutel === 'bomen' ? (r.pct3 == null ? '–' : `${Math.round(r.pct3)}%`)
      : o.sleutel === 'kroon' ? (r.pct30 == null ? '–' : `${Math.round(r.pct30)}%`)
      : D3.afstandVeld === 'top10nl' ? (r.pct300 == null ? '–' : `${Math.round(r.pct300)}%`)
      : (r.afstand300 == null ? '–' : `${getal(Math.round(r.afstand300 / 10) * 10)} m`);
    const voorlopig = (o.sleutel === 'park' && waarde !== '–' && typeof voorlopig300 === 'function' && voorlopig300())
      || (o.sleutel === 'bomen' && waarde !== '–' && !!r.voorlopig3)
      || (o.sleutel === 'park' && waarde !== '–' && !!r.voorlopig300b);
    return { kop: o.kort, waarde: voorlopig ? '≈' + waarde : waarde, kleur: schaalKleur(score), voorlopig };
  });
}
function labelTekenen(vakken) {
  const s = 2, bv = 46, hk = 12, hw = 20, pad = 2;                 // schaal (scherp beeld), maten in pixels
  const c = document.createElement('canvas');
  c.width = (vakken.length * bv + 2 * pad) * s; c.height = (hk + hw + 2 * pad) * s;
  const g = c.getContext('2d');
  g.scale(s, s);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath(); g.roundRect ? g.roundRect(0, 0, vakken.length * bv + 2 * pad, hk + hw + 2 * pad, 4) : g.rect(0, 0, vakken.length * bv + 2 * pad, hk + hw + 2 * pad); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
  vakken.forEach((v, i) => {
    const x = pad + i * bv;
    g.fillStyle = '#333'; g.font = '600 9px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(v.kop, x + bv / 2, pad + hk / 2 + 0.5);
    g.fillStyle = v.kleur; g.fillRect(x + 1, pad + hk, bv - 2, hw);
    if (v.voorlopig) {                                        // voorlopige waarde: lichte schuine strepen
      g.save(); g.beginPath(); g.rect(x + 1, pad + hk, bv - 2, hw); g.clip();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.5;
      for (let d = -hw; d < bv; d += 7) { g.beginPath(); g.moveTo(x + d, pad + hk + hw); g.lineTo(x + d + hw, pad + hk); g.stroke(); }
      g.restore();
    }
    g.fillStyle = tekstKleur(v.kleur); g.font = '700 11px system-ui, sans-serif';
    g.fillText(v.waarde, x + bv / 2, pad + hk + hw / 2 + 0.5);
  });
  return c;
}

function tekenOnderdeelLabels() {
  if (!d3LabelDs) {
    d3LabelDs = new Cesium.CustomDataSource('3-30-300 onderdelen');
    viewer.dataSources.add(d3LabelDs);
  }
  const iets = D3.labels && D3_LABEL_ONDERDELEN.some(o => D3.onderdelen[o.sleutel]);
  d3LabelDs.show = iets;
  if (!iets || !D3.ds) { d3LabelDs.entities.removeAll(); return; }
  const n = D3.norm;
  const nodig = new Set();
  for (const f of D3.buurten) {
    const b = f.properties, r = D3.resultaten.get(b.buurtcode);
    if (!r || (typeof inGekozenWijk === 'function' && !inGekozenWijk(b))) continue;
    const vakken = labelVakken(r);
    if (!vakken.length) continue;
    const id = 'label-' + b.buurtcode, sig = vakken.map(v => v.kop + v.waarde + v.kleur).join('|');
    const oud = d3LabelDs.entities.getById(id);
    if (oud?._sig === sig) { nodig.add(id); continue; }        // ongewijzigd: niets opnieuw tekenen
    const punt = f._labelPunt ||= binnenpunt(f.geometry);
    if (!punt) continue;
    nodig.add(id);
    if (oud) { oud._sig = sig; oud._breedte = vakken.length * 46 + 4; oud.billboard.image = labelTekenen(vakken); continue; }
    const ent = d3LabelDs.entities.add({
      id, name: b.buurtnaam, description: new Cesium.CallbackProperty(() => buurtBeschrijving(b, D3.resultaten.get(b.buurtcode)), false),
      position: Cesium.Cartesian3.fromDegrees(punt[0], punt[1]),
      billboard: {
        image: labelTekenen(vakken), scale: 0.5, verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(1000, 1.2, 20000, 0.7),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, LABEL_ZICHTBAAR_TOT),   // alleen ingezoomd
      },
    });
    ent._sig = sig;
    ent._pos = ent.position.getValue(Cesium.JulianDate.now());   // voor het ontwarren (deel Q)
    ent._breedte = vakken.length * 46 + 4; ent._hoogte = 36; ent._prio = b.inwoners || 0;
  }
  for (const e of [...d3LabelDs.entities.values]) if (!nodig.has(e.id)) d3LabelDs.entities.remove(e);
  if (typeof ontwarLabels === 'function') ontwarLabels();      // overlappende labels weg, alleen ingezoomd
  blijfTekenen();
}


// ---------------------------------------------------------------------
//  3. Live berekening van de 3 en de 30 uit de RIVM Bomenkaart
// ---------------------------------------------------------------------

// geotiff.js (open source, MIT) leest het rasterbestand; pas laden als het nodig is
let geotiffLaden = null;
function laadGeoTiff() {
  if (window.GeoTIFF) return Promise.resolve();
  geotiffLaden ||= new Promise((ok, fout) => {
    const s = document.createElement('script');
    s.src = GEOTIFF_JS;
    s.onload = () => (window.GeoTIFF ? ok() : fout(new Error('geotiff.js niet geladen')));
    s.onerror = () => { geotiffLaden = null; fout(new Error('geotiff.js kon niet worden geladen')); };
    document.head.appendChild(s);
  });
  return geotiffLaden;
}

// Graden (WGS84) naar Rijksdriehoeksmeter (RD, EPSG:28992), benaderingsformules
// van Schreutelkamp en Strang van Hees (nauwkeurig tot ongeveer een meter)
function naarRD(lon, lat) {
  const p = 0.36 * (lat - 52.15517440), l = 0.36 * (lon - 5.38720621);
  const x = 155000 + 190094.945 * l - 11832.228 * p * l - 114.221 * p * p * l - 32.391 * l ** 3 - 0.705 * p
    - 2.340 * p ** 3 * l - 0.608 * p * l ** 3 - 0.008 * l * l + 0.148 * p * p * l ** 3;
  const y = 463000 + 309056.544 * p + 3638.893 * l * l + 73.077 * p * p - 157.984 * p * l * l + 59.788 * p ** 3
    + 0.433 * l - 6.439 * p * p * l * l - 0.032 * p * l + 0.092 * l ** 4 - 0.054 * p * l ** 4;
  return [x, y];
}

// Voor één gemeente: uitkomst uit het geheugen van de browser, of opnieuw berekenen.
// Geeft true als de buurten een live 3 en 30 hebben gekregen.
async function liveBomen(code, buurten, jaar, nr) {
  const laag = bomenkaartLaag();
  const sleutel = `live-bomen-r1:${laag}:${code}:${jaar}:${perWoning() ? WONINGEN.jaar : 'opp'}:${STRAAL_30_M}`;   // nieuwe rekenregels
  const bewaard = leesOpslag(sleutel);
  if (bewaard?.buurten && Date.now() - bewaard.tijd < LIVE_BEWAAR_DAGEN * 864e5) {
    zetLiveUitkomst(buurten, bewaard);
    return true;
  }
  const uit = await berekenLiveBomen(buurten, laag);
  if (nr !== D3.volgnummer) return false;
  zetLiveUitkomst(buurten, uit);
  schrijfOpslag(sleutel, uit);
  return true;
}

function zetLiveUitkomst(buurten, uit) {
  D3.liveInfo = { laag: uit.laag, cel: uit.cel, tijd: uit.tijd, gewicht: uit.gewicht || 'oppervlak' };
  for (const f of buurten) {
    const u = uit.buurten[f.properties.buurtcode];
    if (!u) continue;
    f.properties.kroon_pct = u[0];
    f.properties.bomen_hist = u[1];
    f.properties.kroon500_hist = u[2] || null;
    f.properties.kroon500_gem = u[3] ?? null;
    f.properties.bomen_bron = 'live';
  }
  zichtToepassen(buurten);                                        // al getelde zichtbare bomen gaan voor (deel AC)
}

// Dezelfde rekenregels als bereken_3_30_300.py, maar dan in de browser:
// - 3 : per rastercel het kroonoppervlak binnen LIVE_STRAAL_3_M, gedeeld door
//       LIVE_KROON_PER_BOOM_M2 = geschat aantal bomen.
// - 30: per rastercel het gemiddelde percentage boomkroon binnen STRAAL_30_M
//       (een cirkel van 500 m), dus ook met bomen buiten de buurt of gemeente.
//       Per buurt een verdeling: hoeveel woningen 0, 1, 2 ... 100% boomkroon
//       rond de woning hebben. Daarmee is elke norm (25%, 30%, 40% ...)
//       direct door te rekenen.
//   Beide tellen per woning: elke cel krijgt het aantal woningen van haar
//   CBS-vierkant van 100 m (deel O). Zonder vierkanten telt elke cel zonder
//   boomkroon mee: een benadering per buurtoppervlak.
// - Kroonbedekking van de buurt zelf (kroon_pct): kroonoppervlak / landoppervlak
//   (CBS). Telt niet voor de 30, wel voor de hitte (deel J en Y).
// De Bomenkaart ligt in RD (EPSG:28992); de buurtgrenzen worden daarheen omgerekend.
async function berekenLiveBomen(buurten, laag) {
  await laadGeoTiff();
  const vlakkenVan = g => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
  const rdVlakken = buurten.map(f => vlakkenVan(f.geometry).map(vlak => vlak.map(ring => ring.map(([x, y]) => naarRD(x, y)))));

  // 1. Gebied om alle buurten, met een rand voor de straal, afgerond op de 10 m-cellen van de Bomenkaart
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const vlakken of rdVlakken) for (const vlak of vlakken) for (const [x, y] of vlak[0]) {
    if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y;
  }
  if (!isFinite(w)) throw new Error('geen buurtgrenzen');
  const rand = Math.max(LIVE_STRAAL_3_M, STRAAL_30_M) + 20;         // ook bomen tot 500 m buiten de buurten tellen mee
  w = Math.floor((w - rand) / 10) * 10; z = Math.floor((z - rand) / 10) * 10;
  o = Math.ceil((o + rand) / 10) * 10;  n = Math.ceil((n + rand) / 10) * 10;

  // 2. Rastergrootte: cellen van LIVE_CEL_M, groter bij een heel grote gemeente
  let cel = LIVE_CEL_M;
  if ((o - w) * (n - z) / cel ** 2 > LIVE_MAX_CELLEN) cel = Math.ceil(Math.sqrt((o - w) * (n - z) / LIVE_MAX_CELLEN));

  // 3. Bomenkaart ophalen: per cel het percentage boomkroon (-1 = geen gegevens).
  //    Weigert de dienst het verzoek (bijv. te groot), dan nog eens met grotere cellen.
  let pct = null, W = 0, H = 0;
  for (let poging = 1; !pct; poging++) {
    W = Math.ceil((o - w) / cel); H = Math.ceil((n - z) / cel);
    try {
      pct = await haalBomenkaart(laag, [w, n - H * cel, w + W * cel, n], W, H);
    } catch (e) {
      if (poging >= 3 || e.geenHerkansing) throw e;
      cel *= 2;
    }
  }
  const celM2 = cel * cel;
  // 3b. Nieuwe rekenregels (deel AC): de waterkaart. Land = alles behalve water, dus ook gebouwen
  //     (die hebben in de Bomenkaart geen waarde en tellen als land zonder boomkroon).
  let water = null;
  try { water = await waterVoor([w, n - H * cel, w + W * cel, n], W, H, cel); WATER.fout = ''; }
  catch (e) { WATER.fout = e.message; console.warn('Waterkaart:', e); }

  // 4. Welke cel hoort bij welke buurt (1, 2, ...; 0 = geen buurt)
  const ids = new Int32Array(W * H);
  rdVlakken.forEach((vlakken, i) => { for (const vlak of vlakken) vulVlak(ids, i + 1, vlak, w, n, cel, cel, W, H); });

  // 5. Cirkel met straal LIVE_STRAAL_3_M als lijst verschuivingen
  const r = Math.floor(LIVE_STRAAL_3_M / cel);
  const kx = [], ky = [];
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if ((i * cel) ** 2 + (j * cel) ** 2 <= LIVE_STRAAL_3_M ** 2 + 1e-6) { kx.push(i); ky.push(j); }
  }

  // 5b. De 30: per cel het gemiddelde percentage boomkroon in een cirkel van STRAAL_30_M.
  //     Snel met rijsommen: per rij van het raster de opgetelde waarden, dan per rij van
  //     de cirkel alleen het verschil tussen eind en begin (in plaats van elke cel apart).
  const r30 = Math.floor(STRAAL_30_M / cel);
  const halfBreed = [];
  for (let j = -r30; j <= r30; j++) halfBreed.push(Math.floor(Math.sqrt(Math.max(0, STRAAL_30_M ** 2 - (j * cel) ** 2)) / cel + 1e-9));
  const W1 = W + 1, somRij = new Float64Array(W1 * H), telRij = new Float64Array(W1 * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = pct[y * W + x], k = y * W1 + x;
    somRij[k + 1] = somRij[k] + (v > 0 ? v : 0);
    // landoppervlak: alles behalve water (zonder waterkaart: de oude regel, alleen cellen met een waarde)
    telRij[k + 1] = telRij[k] + (water ? 1 - Math.min(1, water[y * W + x]) : (v >= 0 ? 1 : 0));
  }
  const kroonRond = (x, y) => {
    let s = 0, t = 0;
    for (let j = -r30; j <= r30; j++) {
      const yy = y + j;
      if (yy < 0 || yy >= H) continue;
      const hb = halfBreed[j + r30], a = Math.max(0, x - hb), e = Math.min(W - 1, x + hb), k = yy * W1;
      s += somRij[k + e + 1] - somRij[k + a];
      t += telRij[k + e + 1] - telRij[k + a];
    }
    return t ? s / t : null;
  };

  // 6. Optellen per buurt
  const nb = buurten.length;
  const kroonSom = new Float64Array(nb + 1), cellen = new Float64Array(nb + 1);
  const hist = Array.from({ length: nb + 1 }, () => new Array(LIVE_MAX_BOMEN + 1).fill(0));
  const histW = Array.from({ length: nb + 1 }, () => new Array(LIVE_MAX_BOMEN + 1).fill(0));   // per woning
  const hist30 = Array.from({ length: nb + 1 }, () => new Array(101).fill(0));                // 30: 0 ... 100% boomkroon
  const som30 = new Float64Array(nb + 1);
  const metWoningen = perWoning();
  const naarBomen = celM2 / 100 / LIVE_KROON_PER_BOOM_M2;   // som van percentages -> aantal bomen
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x, id = ids[k];
      if (!id) continue;
      const v = pct[k];
      if (v < 0) continue;
      kroonSom[id] += v;
      cellen[id]++;
      if (v >= LIVE_BOOMCEL_PCT) continue;                 // hier staat een boom, geen woning
      let s = 0;
      for (let q = 0; q < kx.length; q++) {
        const xx = x + kx[q], yy = y + ky[q];
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const p = pct[yy * W + xx];
        if (p > 0) s += p;
      }
      const bak = Math.min(LIVE_MAX_BOMEN, Math.floor(s * naarBomen + 1e-6));
      hist[id][bak]++;
      const gw = metWoningen ? celGewicht(w + (x + 0.5) * cel, n - (y + 0.5) * cel, cel) : null;
      if (gw) histW[id][bak] += gw;
      // de 30: alleen waar woningen staan (zonder CBS-vierkanten: elke cel)
      if (metWoningen ? gw : true) {
        const k30 = kroonRond(x, y);
        if (k30 != null) {
          const g30 = metWoningen ? gw : 1;
          hist30[id][Math.min(100, Math.floor(k30 + 1e-9))] += g30;
          som30[id] += k30 * g30;
        }
      }
    }
  }

  let gewogen = 0;
  const uit = { tijd: Date.now(), laag, cel, water: !!water, buurten: {} };
  buurten.forEach((f, i) => {
    const id = i + 1;
    if (!cellen[id]) return;
    const kroonM2 = kroonSom[id] / 100 * celM2;
    const land = f.properties.opp_land_ha ? f.properties.opp_land_ha * 1e4 : cellen[id] * celM2;
    const totW = histW[id].reduce((s, v) => s + v, 0);
    if (totW) gewogen++;
    // de 30: verdeling (achteraan de nullen weg, dat scheelt opslag) en het gemiddelde
    const h30 = hist30[id].map(v => Math.round(v * 100) / 100), tot30 = h30.reduce((s, v) => s + v, 0);
    while (h30.length && !h30[h30.length - 1]) h30.pop();
    uit.buurten[f.properties.buurtcode] = [Math.round(Math.min(100, kroonM2 / land * 100) * 100) / 100,
                                           totW ? histW[id].map(v => Math.round(v * 100) / 100) : hist[id],
                                           tot30 ? h30 : null, tot30 ? Math.round(som30[id] / tot30 * 10) / 10 : null];
  });
  uit.gewicht = gewogen ? 'woningen' : 'oppervlak';
  return uit;
}

// Vult de cellen binnen één vlak (buitenrand + gaten) met het buurtnummer ("scanline").
// Een cel hoort bij het vlak als haar middelpunt erin ligt. w/n = linksboven, dx/dy = celmaat.
function vulVlak(ids, id, ringen, w, n, dx, dy, W, H) {
  let laag = Infinity, hoog = -Infinity;
  for (const p of ringen[0]) { if (p[1] < laag) laag = p[1]; if (p[1] > hoog) hoog = p[1]; }
  const y0 = Math.max(0, Math.floor((n - hoog) / dy - 0.5)), y1 = Math.min(H - 1, Math.ceil((n - laag) / dy - 0.5));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const yc = n - (y + 0.5) * dy;
    xs.length = 0;
    for (const ring of ringen) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > yc) !== (yj > yc)) xs.push(xi + (yc - yi) * (xj - xi) / (yj - yi));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil((xs[k] - w) / dx - 0.5));
      const b = Math.min(W - 1, Math.floor((xs[k + 1] - w) / dx - 0.5));
      for (let x = a; x <= b; x++) ids[y * W + x] = id;
    }
  }
}

// Haalt de Bomenkaart op als GeoTIFF via de WCS-dienst van het RIVM
// (WCS 1.0.0, in RD: het enige coördinatenstelsel dat de dienst aanbiedt)
async function haalBomenkaart(laag, [w, z, o, n], W, H) {
  await laadGeoTiff();                                            // eerst de GeoTIFF-lezer (deel AB, 27-11-2026)
  let laatsteFout = null;
  for (const naam of [`${BOMENKAART.werkruimte}:${laag}`, laag]) {
    const url = BOMENKAART.wcs + '?' + new URLSearchParams({
      service: 'WCS', version: '1.0.0', request: 'GetCoverage', coverage: naam,
      crs: 'EPSG:28992', bbox: [w, z, o, n].map(v => Math.round(v)).join(','),
      width: W, height: H, format: 'GeoTIFF',
    });
    try {
      const antwoord = await fetch(url);
      if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
      const buf = await antwoord.arrayBuffer();
      const kop = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
      const isTiff = (kop[0] === 0x49 && kop[1] === 0x49) || (kop[0] === 0x4d && kop[1] === 0x4d);
      if (!isTiff) {   // de dienst stuurt bij een fout een XML-melding
        const tekst = new TextDecoder().decode(buf.slice(0, 600)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const e = new Error(tekst.slice(0, 160) || 'geen GeoTIFF');
        if (/coverage|not found|niet gevonden/i.test(tekst)) e.geenHerkansing = true;
        throw e;
      }
      const tiff = await GeoTIFF.fromArrayBuffer(buf);
      const img = await tiff.getImage();
      const [band] = await img.readRasters();
      const iw = img.getWidth(), ih = img.getHeight(), nodata = img.getGDALNoData();
      const uit = new Int16Array(W * H).fill(-1);
      for (let y = 0; y < H; y++) {
        const sy = Math.min(ih - 1, Math.floor(y * ih / H));
        for (let x = 0; x < W; x++) {
          const v = band[sy * iw + Math.min(iw - 1, Math.floor(x * iw / W))];
          uit[y * W + x] = v == null || isNaN(v) || v === nodata || v < 0 || v > 100 ? -1 : Math.round(v);
        }
      }
      return uit;
    } catch (e) {
      laatsteFout = e;
    }
  }
  const fout = new Error(`RIVM Bomenkaart niet live in te lezen (${laatsteFout?.message || 'onbekende fout'})`);
  fout.geenHerkansing = !!laatsteFout?.geenHerkansing;
  throw fout;
}

bouwD3Lagen();

// #####################################################################
//
//   DEEL G: DE 300 MET PARKEN UIT TOP10NL
//
//   maak_parken_top10nl.py haalt uit de TOP10NL-download van het Kadaster
//   alle functionele gebieden van het type "park" (sportterreinen,
//   tennisparken, golfterreinen, volkstuinen en begraafplaatsen hebben een
//   eigen type en tellen dus niet mee) en zet ze in static/data.
//   Het dashboard bepaalt per gemeente op een raster van 10 m de afstand
//   (hemelsbreed) van elk stukje buurt tot het dichtstbijzijnde park van
//   minstens PARK_MIN_HA hectare. Per buurt wordt die afstand als verdeling
//   bewaard, zodat elke norm (300, 400, 500 m ...) direct door te rekenen is:
//   de 300-score is het aandeel van de buurt dat binnen de norm ligt.
//
// #####################################################################

const PARKEN = { data: null, url: '', fout: '', ds: null };
var parkVinkje = null;

// Het parkenbestand inlezen en de randen alvast omrekenen naar RD
async function laadParken() {
  // het parkenbestand in de map data/ (17-12-2026)
  const ingebouwd = () => null;   // 17-12-2026: niet meer in de pagina ingebouwd, zie PARKEN_URLS
  const bronnen = [...PARKEN_URLS.map(url => ({ url, lees: () => haalJson(url, 1) })), { url: 'ingebouwd', lees: async () => ingebouwd() }];
  // is het ingebouwde bestand nieuwer dan dat op de server (bijvoorbeeld een oud bestand met alleen parken)? dan dat
  let eigen = null;
  try { eigen = ingebouwd(); } catch { /* niet ingebouwd */ }
  const nieuwer = (a, b) => (a?.metadata?.gemaakt || '') > (b?.metadata?.gemaakt || '');
  for (let { url, lees } of bronnen) {
    try {
      let data = await lees();
      if (!Array.isArray(data?.features)) throw new Error('geen GeoJSON');
      if (url !== 'ingebouwd' && Array.isArray(eigen?.features) && nieuwer(eigen, data)) { data = eigen; url = 'ingebouwd'; }
      for (const f of data.features) {
        const vlakken = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
        f._rd = vlakken.map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y))));
        let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
        for (const v of f._rd) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
        f._bb = [w, z, o, n];
      }
      PARKEN.data = data; PARKEN.url = url; PARKEN.fout = '';
      return;
    } catch { /* volgende adres */ }
  }
  PARKEN.fout = 'Geen parken gevonden: de 300 komt nu van CBS (afstand per buurt).';
}

// Aandeel (0-1) van een afstandsverdeling dat dichter dan d meter bij een park ligt
function aandeelBinnen(hist, d) {
  const tot = hist.reduce((s, n) => s + n, 0);
  if (!tot) return null;
  const k = Math.min(hist.length - 1, Math.round(d / PARK_HIST_STAP_M));
  let binnen = 0;
  for (let i = 0; i < k; i++) binnen += hist[i];
  return binnen / tot;
}

// Afstandstransformatie (Felzenszwalb en Huttenlocher): per cel het kwadraat van
// de afstand (in cellen) tot de dichtstbijzijnde parkcel
function afstandKwadraat(masker, W, H) {
  const ONEINDIG = 1e12, g = new Float32Array(W * H), m = Math.max(W, H);
  const f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), zz = new Float64Array(m + 1);
  function lijn(n) {
    let k = 0; v[0] = 0; zz[0] = -Infinity; zz[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= zz[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; zz[k] = s; zz[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
  }
  for (let x = 0; x < W; x++) {                       // eerst per kolom
    for (let y = 0; y < H; y++) f[y] = masker[y * W + x] ? 0 : ONEINDIG;
    lijn(H);
    for (let y = 0; y < H; y++) g[y * W + x] = d[y];
  }
  for (let y = 0; y < H; y++) {                       // dan per rij
    for (let x = 0; x < W; x++) f[x] = g[y * W + x];
    lijn(W);
    for (let x = 0; x < W; x++) g[y * W + x] = d[x];
  }
  return g;
}

// Per buurt de afstandsverdeling tot parken van minstens D3.parkMinHa bepalen
function parkenBerekenen(buurten) {
  if (!PARKEN.data || !buurten.length) return;
  const vlakkenVan = g => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
  const rd = buurten.map(f => vlakkenVan(f.geometry).map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y)))));
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const vlakken of rd) for (const v of vlakken) for (const [x, y] of v[0]) {
    if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y;
  }
  if (!isFinite(w)) return;
  // rand: parken tot PARK_HIST_MAX_M buiten de gemeente tellen ook mee
  w -= PARK_HIST_MAX_M; z -= PARK_HIST_MAX_M; o += PARK_HIST_MAX_M; n += PARK_HIST_MAX_M;
  let cel = PARK_CEL_M;
  if ((o - w) * (n - z) / cel ** 2 > PARK_MAX_CELLEN) cel = Math.ceil(Math.sqrt((o - w) * (n - z) / PARK_MAX_CELLEN));
  const W = Math.ceil((o - w) / cel), H = Math.ceil((n - z) / cel);

  // 1. parkcellen
  const masker = new Int32Array(W * H);
  let aantal = 0;
  for (const f of PARKEN.data.features) {
    if (!parkTelt(f.properties)) continue;                  // type aangevinkt en groot genoeg (deel R)
    const [pw, pz, po, pn] = f._bb;
    if (po < w || pw > o || pn < z || pz > n) continue;
    for (const v of f._rd) vulVlak(masker, 1, v, w, n, cel, cel, W, H);
    aantal++;
  }
  // 2. afstand tot het dichtstbijzijnde park
  const d2 = afstandKwadraat(masker, W, H);
  // 3. buurtnummer per cel
  const ids = new Int32Array(W * H);
  rd.forEach((vlakken, i) => { for (const v of vlakken) vulVlak(ids, i + 1, v, w, n, cel, cel, W, H); });
  // 4. verdeling per buurt (cellen in een park zelf tellen niet mee: daar woont niemand)
  const bakken = Math.round(PARK_HIST_MAX_M / PARK_HIST_STAP_M) + 1;
  // per oppervlak (histO) en, als de CBS-vierkanten er zijn, per woning (histW)
  const hist = Array.from({ length: buurten.length + 1 }, () => new Array(bakken).fill(0));
  const histW = Array.from({ length: buurten.length + 1 }, () => new Array(bakken).fill(0));
  const som = new Float64Array(buurten.length + 1), somW = new Float64Array(buurten.length + 1);
  const metWoningen = perWoning();
  for (let k = 0; k < W * H; k++) {
    const id = ids[k];
    if (!id || masker[k]) continue;
    const afstand = Math.sqrt(d2[k]) * cel, bak = Math.min(bakken - 1, Math.floor(afstand / PARK_HIST_STAP_M));
    hist[id][bak]++;
    som[id] += Math.min(afstand, 5000);
    if (metWoningen) {
      const gw = celGewicht(w + (k % W + 0.5) * cel, n - (Math.floor(k / W) + 0.5) * cel, cel);
      if (gw) { histW[id][bak] += gw; somW[id] += Math.min(afstand, 5000) * gw; }
    }
  }
  let gewogen = 0;
  buurten.forEach((f, i) => {
    const hw = histW[i + 1], totW = hw.reduce((s, x) => s + x, 0);
    const h = totW ? hw.map(v => Math.round(v * 100) / 100) : hist[i + 1], tot = h.reduce((s, x) => s + x, 0);
    if (totW) gewogen++;
    f.properties.park_hist = tot ? h : null;
    f.properties.park_gem_m = tot ? (totW ? somW[i + 1] / totW : som[i + 1] / tot) : null;
  });
  PARKEN.laatste = { parken: aantal, cel, minHa: D3.parkMinHa, keuze: parkKeuze(), gewicht: gewogen ? 'woningen' : 'oppervlak' };
}

// Oppervlakte in hectare als tekst: hele getallen zonder decimaal (1 ha), anders met één (0,5 ha)
function haTekst(ha) { return Number.isInteger(+ha) ? String(+ha) : dec(+ha, 1); }

// Ondergrens veranderd (alleen als PARK_MIN_KEUZES meer dan één keuze heeft): opnieuw rekenen en tekenen
function zetParkMin(ha) {
  if (!PARK_MIN_KEUZES.includes(ha)) return;
  D3.parkMinHa = ha;
  bewaarD3();
  parkenBerekenen(D3.buurten);
  tekenParken();
  herbereken();
  renderD3();
  if (typeof netwerkNaParkMin === 'function') netwerkNaParkMin();   // looproutes (deel H)
  if (typeof bouwGroenKeuze === 'function') bouwGroenKeuze();         // aantallen bij de vinkjes (deel R)
}

// Parken op de kaart (alleen die meetellen: type park en groot genoeg)
function tekenParken() {
  if (!PARKEN.data) return;
  if (!PARKEN.ds) {
    PARKEN.ds = new Cesium.CustomDataSource('Parken TOP10NL');
    viewer.dataSources.add(PARKEN.ds);
  }
  const ds = PARKEN.ds;
  ds.entities.removeAll();
  const vul = Cesium.Color.fromCssColorString(PARK_KLEUR).withAlpha(0.55);
  for (const f of PARKEN.data.features) {
    const p = f.properties;
    if (!parkTelt(p)) continue;
    const vlakken = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const beschrijving = `<table>
      <tr><th style="text-align:left;padding-right:12px">${esc((GROEN_TYPEN[p.type || 'park']?.naam || 'park').replace(/^./, c => c.toUpperCase()))}</th><td>${esc(p.naam || '(zonder naam)')}</td></tr>
      <tr><th style="text-align:left;padding-right:12px">Oppervlakte</th><td>${oppTekst(p.opp_ha)}</td></tr>
      <tr><th style="text-align:left;padding-right:12px">Telt mee voor de 300</th><td>ja (type ${esc(GROEN_TYPEN[p.type || 'park']?.naam || 'park')}, minstens ${oppTekst(D3.parkMinHa)})</td></tr>
      <tr><th style="text-align:left;padding-right:12px">Bron</th><td>${p.bron === 'OSM' ? `OpenStreetMap (${esc(p.id)}), © OpenStreetMap-bijdragers` : `BRT TOP10NL (Kadaster), object ${esc(p.id)}, bronactualiteit ${esc(p.bronactualiteit || '?')}`}</td></tr></table>`;
    for (const v of vlakken) {
      ds.entities.add({
        name: p.naam || GROEN_TYPEN[p.type || 'park']?.naam || 'Park', description: beschrijving,
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(v[0].flat()),
            v.slice(1).map(gat => new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(gat.flat())))),
          material: vul, classificationType: Cesium.ClassificationType.TERRAIN, zIndex: 2,
        },
      });
    }
  }
  ds.show = D3.parken;
}

// Bediening: "Park vanaf" in het dashboard en de laag in het lagenpaneel
function bouwParkBediening() {
  const keuze = document.getElementById('d3ParkMin');
  // keuzes leesbaar: "groen park vanaf 1 ha" (reguliere rekenregels) en "groen park vanaf 300 m²" (rekenregels van de repository, 08-12-2026 b)
  keuze.innerHTML = PARK_MIN_KEUZES.map(h => `<option value="${h}">groen park vanaf ${oppTekst(h)}</option>`).join('');
  keuze.value = D3.parkMinHa;
  keuze.addEventListener('change', () => zetParkMin(Number(keuze.value)));
  // Eén keuze (standaard 1 ha, zoals de 3-30-300-regel): geen keuzelijst, alleen de waarde
  if (PARK_MIN_KEUZES.length < 2) {
    keuze.hidden = true;
    const vast = document.getElementById('d3ParkMinVast');
    vast.hidden = false;
    vast.textContent = `${oppTekst(PARK_MIN_KEUZES[0] ?? PARK_MIN_HA)}`;
    vast.title = 'Nieuwe rekenregels: elk park of ander openbaar groen van minstens 300 m² telt mee (repository: MIN_PARK_AREA_M2)';
  }

  const grensRij = D3_LAAG_VINKJES.get('grenzen')?.closest('.laag');
  const rij = laagRij(grensRij.parentElement, {
    tekst: 'Parken (TOP10NL)', altijd: true, sleutel: 'd3|parken', aan: D3.parken,
    tooltip: 'Groen dat meetelt voor de 300: de aangevinkte typen bij "Telt als groen" (standaard al het openbare groen, geen sportterreinen) vanaf 300 m².',
    bijWijziging: v => { D3.parken = v; if (PARKEN.ds) PARKEN.ds.show = v; syncD3Lagen(); },
  });
  grensRij.parentElement.insertBefore(rij.rij, grensRij);
  parkVinkje = rij;
  D3_LAAG_VINKJES.set('parken', rij.box);
}

// Na het laden: zonder parkenbestand terug naar de CBS-afstand
function parkenNaLaden() {
  if (!PARKEN.data) {
    delete AFSTAND_VELDEN.top10nl;
    document.querySelector('#d3Afstand option[value=top10nl]')?.remove();
    if (D3.afstandVeld === 'top10nl') D3.afstandVeld = 'afstand_park_km';
    if (parkVinkje) parkVinkje.rij.hidden = true;
    zetBedieningWaarden();
    return;
  }
  bouwGroenKeuze();                                           // vinkjes "Telt als groen" (deel R)
  tekenParken();
}

// Elke keer na het tekenen van het dashboard: zichtbaarheid en teksten bijwerken
function syncParken() {
  const veld = document.getElementById('d3ParkMinVeld');
  if (veld) veld.hidden = D3.afstandVeld !== 'top10nl' || !PARKEN.data;
  const methode = document.getElementById('d3ParkMethodeVeld');
  if (methode) methode.hidden = D3.afstandVeld !== 'top10nl' || !PARKEN.data;
  if (parkVinkje) {
    parkVinkje.box.checked = !!D3.parken;
    parkVinkje.label.childNodes[1].textContent = alleenPark() ? ` Parken vanaf ${oppTekst(D3.parkMinHa)} (TOP10NL)` : ` Groen voor de 300 vanaf ${oppTekst(D3.parkMinHa)} (TOP10NL)`;
  }
  const groenVeld = document.getElementById('d3GroenVeld');
  if (groenVeld) groenVeld.hidden = D3.afstandVeld !== 'top10nl' || !PARKEN.data || beschikbareGroenTypen().length < 2;
  werkGroenTekstenBij();
}

bouwParkBediening();

// #####################################################################
//
//   DEEL H: LOOPROUTES NAAR PARKEN EN WONINGEN AANKLIKKEN
//
//   1. Looproutes. De 300 telt de echte loopafstand: over straten, stoepen
//      en paden uit OpenStreetMap (via de Overpass API). Snelwegen,
//      autowegen zonder voetpad, water en spoor zonder oversteek zijn dus
//      obstakels; je kunt alleen via een brug, tunnel of overpad. Een park
//      bereik je via een ingang: een plek waar een weg of pad het park
//      binnengaat. Hekken en poorten die op slot of privé zijn, blokkeren.
//      Per gemeente wordt het wegennet één keer opgehaald; de uitkomst per
//      buurt wordt LIVE_BEWAAR_DAGEN dagen onthouden.
//   2. Woning aanklikken. Klik op een gebouw: het dashboard zoekt de woning
//      in de BAG, en toont per onderdeel of die woning voldoet:
//      3   = bomen binnen 30 m van de woning (RIVM Bomenkaart),
//      30  = boomkroon binnen 500 m van de woning (RIVM Bomenkaart),
//      300 = looproute naar de ingang van het dichtstbijzijnde park.
//      Op de kaart verschijnen de cirkels van 30 m en 500 m, de looproute
//      en het pand in de kleur van de uitslag.
//   Aangepast door: deel T (het ophalen van het wegennet: tijdslimiet,
//   vaste tegels met cache, uitslag stap voor stap) en deel R (welke
//   soorten groen meetellen).
//
// #####################################################################

const NET = { graaf: null, gemeente: null, sleutel: '' };
// Ligt een punt (RD) ruim binnen een wegennet?
const dektGraaf = (g, x, y) => !!(g && x > g.x0 + 300 && x < g.x0 + g.BW * g.RC - 300 && y > g.y0 + 300 && y < g.y0 + g.BH * g.RC - 300);

// ---------------------------------------------------------------------
//  1a. Wegennet ophalen (OpenStreetMap, Overpass API)
// ---------------------------------------------------------------------
function overpassVraag([w, z, o, n]) {
  const bb = [z, w, n, o].map(v => v.toFixed(6)).join(',');
  // nieuwe rekenregels: dezelfde wegen als de repository 3-30-300-regel (indicator_300_park/etl/config.py)
  const wel = '^(footway|path|pedestrian|living_street|steps|track|residential|service|unclassified|road|cycleway|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link)$';
  return `[out:json][timeout:180][maxsize:536870912];
(
  way["highway"~"${wel}"]["area"!="yes"]["foot"~"^(yes|designated|permissive|official)$"](${bb});
  way["highway"~"${wel}"]["area"!="yes"]["foot"!="no"]["access"!~"^(no|private)$"](${bb});
)->.w;
.w out skel qt;
.w >->.n;
.n out skel qt;
node.n["barrier"];
out body qt;
node.n["entrance"];
out body qt;`;
}

// haalOverpass en haalNetwerk staan in deel T (tijdslimiet, gespreide diensten, vaste tegels met cache)

// Van OSM-wegen naar een graaf: knopen (in RD) en kanten met hun lengte
function bouwGraaf(elementen, bb) {
  const idx = new Map(), lon = [], lat = [], geblokt = new Set();
  for (const el of elementen) {
    if (el.type !== 'node') continue;
    const t = el.tags;
    // nieuwe rekenregels: geen knopen blokkeren (de repository doet dat ook niet); poorten en ingangen onthouden
    if (t && (/^(gate|entrance|kissing_gate|swing_gate|lift_gate|stile|turnstile|bollard|cycle_barrier)$/.test(t.barrier || '') || t.entrance)
        && !/^(no|private)$/.test(t.access || '') && t.foot !== 'no') geblokt.add(el.id);
    idx.set(el.id, lon.length);
    lon.push(el.lon); lat.push(el.lat);
  }
  const n = lon.length, X = new Float64Array(n), Y = new Float64Array(n);
  for (let i = 0; i < n; i++) [X[i], Y[i]] = naarRD(lon[i], lat[i]);
  const paren = [];
  for (const el of elementen) {
    if (el.type !== 'way' || !el.nodes) continue;
    for (let i = 1; i < el.nodes.length; i++) {
      const a = el.nodes[i - 1], b = el.nodes[i];
      const ia = idx.get(a), ib = idx.get(b);
      if (ia == null || ib == null || ia === ib) continue;
      paren.push(ia, ib);
    }
  }
  // buren per knoop (compact: start[i]..start[i+1])
  const start = new Int32Array(n + 1);
  for (let k = 0; k < paren.length; k++) start[paren[k] + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const vul = start.slice(0, n), naar = new Int32Array(paren.length), lengte = new Float32Array(paren.length);
  for (let k = 0; k < paren.length; k += 2) {
    const a = paren[k], b = paren[k + 1], d = Math.hypot(X[a] - X[b], Y[a] - Y[b]);
    naar[vul[a]] = b; lengte[vul[a]++] = d;
    naar[vul[b]] = a; lengte[vul[b]++] = d;
  }
  // rooster van 50 m om snel de dichtstbijzijnde knoop te vinden
  const RC = 50;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) if (start[i + 1] > start[i]) {
    if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Y[i] < y0) y0 = Y[i]; if (Y[i] > y1) y1 = Y[i];
  }
  if (!isFinite(x0)) throw new Error('geen wegen in dit gebied');
  const BW = Math.floor((x1 - x0) / RC) + 1, BH = Math.floor((y1 - y0) / RC) + 1;
  const bak = i => Math.floor((Y[i] - y0) / RC) * BW + Math.floor((X[i] - x0) / RC);
  const bStart = new Int32Array(BW * BH + 1);
  for (let i = 0; i < n; i++) if (start[i + 1] > start[i]) bStart[bak(i) + 1]++;
  for (let i = 0; i < BW * BH; i++) bStart[i + 1] += bStart[i];
  const bVul = bStart.slice(0, BW * BH), bKnoop = new Int32Array(bStart[BW * BH]);
  for (let i = 0; i < n; i++) if (start[i + 1] > start[i]) bKnoop[bVul[bak(i)]++] = i;
  const poorten = [...geblokt].map(id => idx.get(id)).filter(i => i != null && start[i + 1] > start[i]);
  return { n, lon: Float64Array.from(lon), lat: Float64Array.from(lat), X, Y, start, naar, lengte, bb,
           RC, x0, y0, BW, BH, bStart, bKnoop, kanten: paren.length / 2, poorten };
}

function dichtsteKnoop(g, x, y, max) {
  const r = Math.ceil(max / g.RC), cx = Math.floor((x - g.x0) / g.RC), cy = Math.floor((y - g.y0) / g.RC);
  let beste = -1, bd = max * max;
  for (let by = Math.max(0, cy - r); by <= Math.min(g.BH - 1, cy + r); by++) {
    for (let bx = Math.max(0, cx - r); bx <= Math.min(g.BW - 1, cx + r); bx++) {
      const b = by * g.BW + bx;
      for (let k = g.bStart[b]; k < g.bStart[b + 1]; k++) {
        const i = g.bKnoop[k], d = (g.X[i] - x) ** 2 + (g.Y[i] - y) ** 2;
        if (d < bd) { bd = d; beste = i; }
      }
    }
  }
  return beste < 0 ? null : { knoop: beste, afstand: Math.sqrt(bd) };
}

// Eenvoudige prioriteitsrij (binaire hoop) voor Dijkstra
class Hoop {
  constructor() { this.d = []; this.i = []; }
  get leeg() { return !this.d.length; }
  push(d, i) {
    const D = this.d, I = this.i; let k = D.length; D.push(d); I.push(i);
    while (k > 0) { const p = (k - 1) >> 1; if (D[p] <= d) break; D[k] = D[p]; I[k] = I[p]; k = p; }
    D[k] = d; I[k] = i;
  }
  pop() {
    const D = this.d, I = this.i, d0 = D[0], i0 = I[0], d = D.pop(), i = I.pop();
    if (D.length) {
      let k = 0;
      for (;;) {
        let c = 2 * k + 1; if (c >= D.length) break;
        if (c + 1 < D.length && D[c + 1] < D[c]) c++;
        if (D[c] >= d) break;
        D[k] = D[c]; I[k] = I[c]; k = c;
      }
      D[k] = d; I[k] = i;
    }
    return [d0, i0];
  }
}

// ---------------------------------------------------------------------
//  1b. Parkingangen en afstand over het wegennet
// ---------------------------------------------------------------------
function binnenRD(x, y, vlakken) {
  for (const vlak of vlakken) {
    let binnen = false;
    for (const ring of vlak) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) binnen = !binnen;
      }
    }
    if (binnen) return true;
  }
  return false;
}

// Welke knopen liggen in een park, en waar gaat een weg of pad een park binnen (de ingangen)
function parkIngangen(g, minHa) {
  const [w, z, o, n] = [g.x0 - 50, g.y0 - 50, g.x0 + g.BW * g.RC + 50, g.y0 + g.BH * g.RC + 50];
  const parken = PARKEN.data.features.filter(f => parkTelt(f.properties) &&
    !(f._bb[2] < w || f._bb[0] > o || f._bb[3] < z || f._bb[1] > n));
  const inPark = (x, y) => {
    for (let p = 0; p < parken.length; p++) {
      const b = parken[p]._bb;
      if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && binnenRD(x, y, parken[p]._rd)) return p;
    }
    return -1;
  };
  const binnen = new Int32Array(g.n);
  for (let i = 0; i < g.n; i++) binnen[i] = inPark(g.X[i], g.Y[i]);
  const ingangen = [];
  for (let a = 0; a < g.n; a++) {
    for (let k = g.start[a]; k < g.start[a + 1]; k++) {
      const b = g.naar[k];
      if (b < a || (binnen[a] >= 0) === (binnen[b] >= 0)) continue;
      const [u, v] = binnen[a] >= 0 ? [b, a] : [a, b];          // u buiten, v binnen
      let lo = 0, hi = 1;                                         // parkrand zoeken langs u -> v
      for (let s = 0; s < 14; s++) {
        const t = (lo + hi) / 2;
        if (inPark(g.X[u] + (g.X[v] - g.X[u]) * t, g.Y[u] + (g.Y[v] - g.Y[u]) * t) >= 0) hi = t; else lo = t;
      }
      ingangen.push({ u, v, t: hi, d: g.lengte[k] * hi, park: binnen[v] });
    }
  }
  Object.assign(g, { binnen, ingangen, parkLijst: parken, minHa, keuze: parkKeuze(), dist: null });
}

// Per knoop de loopafstand tot de dichtstbijzijnde parkingang (Dijkstra vanuit alle ingangen tegelijk)
function afstandTotPark(g) {
  const dist = new Float64Array(g.n).fill(Infinity), hoop = new Hoop();
  for (let i = 0; i < g.n; i++) if (g.binnen[i] >= 0) { dist[i] = 0; hoop.push(0, i); }
  for (const e of g.ingangen) if (e.d < dist[e.u]) { dist[e.u] = e.d; hoop.push(e.d, e.u); }
  while (!hoop.leeg) {
    const [d, u] = hoop.pop();
    if (d > dist[u]) continue;
    for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const v = g.naar[k], nd = d + g.lengte[k];
      if (nd < dist[v]) { dist[v] = nd; hoop.push(nd, v); }
    }
  }
  g.dist = dist;
}

// Looproute van een punt naar de dichtstbijzijnde parkingang (met het pad, voor op de kaart)
function routeNaarPark(g, x, y) {
  const s = dichtsteKnoop(g, x, y, NETWERK_SNAP_M);
  if (!s) return null;
  const perKnoop = new Map();
  for (const e of g.ingangen) (perKnoop.get(e.u) || perKnoop.set(e.u, []).get(e.u)).push(e);
  const dist = new Float64Array(g.n).fill(Infinity), vorige = new Int32Array(g.n).fill(-1), hoop = new Hoop();
  dist[s.knoop] = 0; hoop.push(0, s.knoop);
  let beste = { totaal: Infinity };
  while (!hoop.leeg) {
    const [d, u] = hoop.pop();
    if (d > dist[u]) continue;
    if (d >= beste.totaal) break;
    if (g.binnen[u] >= 0) { beste = { totaal: d, knoop: u, ingang: null, park: g.binnen[u] }; break; }
    for (const e of perKnoop.get(u) || []) if (d + e.d < beste.totaal) beste = { totaal: d + e.d, knoop: u, ingang: e, park: e.park };
    for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const v = g.naar[k], nd = d + g.lengte[k];
      if (nd < dist[v]) { dist[v] = nd; vorige[v] = u; hoop.push(nd, v); }
    }
  }
  if (!isFinite(beste.totaal)) return { afstand: Infinity, toegang: s.afstand, pad: [] };
  const pad = [];
  for (let k = beste.knoop; k >= 0; k = vorige[k]) pad.push([g.lon[k], g.lat[k]]);
  pad.reverse();
  let ingang = pad[pad.length - 1];
  if (beste.ingang) {
    const e = beste.ingang;
    ingang = [g.lon[e.u] + (g.lon[e.v] - g.lon[e.u]) * e.t, g.lat[e.u] + (g.lat[e.v] - g.lat[e.u]) * e.t];
    pad.push(ingang);
  }
  return { afstand: beste.totaal + s.afstand, toegang: s.afstand, pad, ingang, park: g.parkLijst[beste.park] };
}

// Hemelsbrede afstand van een punt (RD) tot het dichtstbijzijnde park van minstens minHa
function hemelsbredeAfstand(x, y, minHa) {
  let beste = Infinity, park = null;
  for (const f of PARKEN.data.features) {
    if (!parkTelt(f.properties)) continue;
    const b = f._bb;
    if (x < b[0] - beste || x > b[2] + beste || y < b[1] - beste || y > b[3] + beste) continue;
    if (binnenRD(x, y, f._rd)) return { afstand: 0, park: f };
    for (const vlak of f._rd) for (const ring of vlak) for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], [bx, by] = ring[i], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
      if (d < beste) { beste = d; park = f; }
    }
  }
  return { afstand: beste, park };
}

// ---------------------------------------------------------------------
//  1c. Per buurt: verdeling van de loopafstand
// ---------------------------------------------------------------------
// De afstandsverdeling die nu telt voor de 300 (looproute als die er is, anders hemelsbreed)
function parkVerdeling(b) {
  if (D3.parkMethode === 'route' && b.park_net_hist) return { hist: b.park_net_hist, gem: b.park_net_gem_m, methode: 'route' };
  return { hist: b.park_hist || null, gem: b.park_gem_m ?? null, methode: 'lucht' };
}

// Cellen van NETWERK_CEL_M in elke buurt: loopafstand = afstand tot de dichtstbijzijnde
// knoop van het wegennet + loopafstand van die knoop tot een parkingang
function netwerkHist(buurten, g) {
  const vlakkenVan = geo => (geo?.type === 'Polygon' ? [geo.coordinates] : geo?.type === 'MultiPolygon' ? geo.coordinates : []);
  const cel = NETWERK_CEL_M, bakken = Math.round(PARK_HIST_MAX_M / PARK_HIST_STAP_M) + 1;
  const uit = {};
  buurten.forEach(f => {
    const rd = vlakkenVan(f.geometry).map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y))));
    let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
    for (const v of rd) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
    if (!isFinite(w)) return;
    const W = Math.max(1, Math.ceil((o - w) / cel)), H = Math.max(1, Math.ceil((n - z) / cel));
    const ids = new Int32Array(W * H);
    for (const v of rd) vulVlak(ids, 1, v, w, n, cel, cel, W, H);
    const hist = new Array(bakken).fill(0);
    let som = 0, tel = 0;
    // per woning (CBS-vierkanten) als die buurt woningen heeft, anders per oppervlak
    let gewogen = false;
    if (perWoning()) for (let y = 0; y < H && !gewogen; y++) for (let x = 0; x < W; x++) {
      if (ids[y * W + x] && celGewicht(w + (x + 0.5) * cel, n - (y + 0.5) * cel, cel) > 0) { gewogen = true; break; }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!ids[y * W + x]) continue;
      const cx = w + (x + 0.5) * cel, cy = n - (y + 0.5) * cel;
      const gw = gewogen ? celGewicht(cx, cy, cel) : 1;
      if (!gw) continue;                                             // hier wonen geen mensen
      const s = dichtsteKnoop(g, cx, cy, NETWERK_SNAP_M);
      if (!s || !isFinite(g.dist[s.knoop])) continue;              // geen weg in de buurt: telt niet mee
      if (g.dist[s.knoop] === 0 && g.binnen[s.knoop] >= 0 && s.afstand < cel) continue;   // in een park zelf
      const d = g.dist[s.knoop] + s.afstand;
      hist[Math.min(bakken - 1, Math.floor(d / PARK_HIST_STAP_M))] += gw;
      som += Math.min(d, 5000) * gw; tel += gw;
    }
    if (tel) uit[f.properties.buurtcode] = [hist.map(v => Math.round(v * 100) / 100), Math.round(som / tel)];
  });
  return uit;
}

function zetNetwerkUitkomst(buurten, uit) {
  for (const f of buurten) {
    const u = uit[f.properties.buurtcode];
    f.properties.park_net_hist = u ? u[0] : null;
    f.properties.park_net_gem_m = u ? u[1] : null;
    f.properties.park_bron = u ? 'cbs' : null;
  }
  bag300Toepassen(buurten);                                       // de 300 per BAG-adres waar die er al zijn (deel AC)
}

function netwerkSleutel(code) {
  return `net300-r3:${code}:${parkKeuze()}:${PARKEN.data?.metadata?.top10nl_stand || ''}:${D3.cbsJaar || ''}:${perWoning() ? WONINGEN.jaar : 'opp'}`;
}

// Voor de gekozen gemeente: uit het geheugen, of wegennet ophalen en rekenen
async function netwerkVoorGemeente(code, buurten, nr) {
  const sleutel = netwerkSleutel(code);
  const bewaard = null;   // nieuwe rekenregels: altijd opbouwen, de 300 per BAG-adres heeft het wegennet nodig
  if (bewaard?.buurten && Date.now() - bewaard.tijd < LIVE_BEWAAR_DAGEN * 864e5) {
    zetNetwerkUitkomst(buurten, bewaard.buurten);
    D3.netInfo = bewaard.info;
    return true;
  }
  let g = NET.gemeente === code ? NET.graaf : null;
  if (!g) {
    let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
    for (const f of buurten) {
      const vlakken = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
      for (const v of vlakken) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
    }
    const mLat = 111320, mLon = 111320 * Math.cos((z + n) / 2 * Math.PI / 180), rand = NETWERK_RAND_M;
    g = await haalNetwerk([w - rand / mLon, z - rand / mLat, o + rand / mLon, n + rand / mLat], (k, van) => {
      if (nr !== D3.volgnummer) return;
      D3.netVoortgang = van > 1 ? `${k} van ${van} delen` : '';
      renderActualiteit();
    });
    if (nr !== D3.volgnummer) return false;
    NET.graaf = g; NET.gemeente = code;
  }
  if (g.keuze !== parkKeuze() || !g.dist) { parkIngangen(g, D3.parkMinHa); afstandTotPark(g); }
  const uit = netwerkHist(buurten, g);
  zetNetwerkUitkomst(buurten, uit);
  D3.netInfo = { tijd: Date.now(), kanten: g.kanten, ingangen: g.ingangen.length, osm: NET.osmStand || null,
                 gewicht: 'BAG-adressen', soorten: g.ingangSoorten, zonderIngang: g.zonderIngang };
  schrijfOpslag(sleutel, { tijd: Date.now(), info: D3.netInfo, buurten: uit });
  return true;
}

// Na het wisselen van "Park vanaf": looproutes opnieuw (zonder opnieuw te downloaden als het kan)
async function netwerkNaParkMin() {
  if (!NETWERK_PER_BUURT || !PARKEN.data || !D3.buurten.length) return;
  const nr = D3.volgnummer;
  D3.netStatus = 'bezig'; renderD3();
  try {
    const ok = await netwerkVoorGemeente(D3.gemeente, D3.buurten, nr);
    if (nr !== D3.volgnummer) return;
    D3.netStatus = ok ? 'ok' : '';
  } catch (e) {
    D3.netStatus = 'fout'; D3.netFout = e.message;
  }
  herbereken(); renderD3();
}


// ---------------------------------------------------------------------
//  2. Woning aanklikken
// ---------------------------------------------------------------------
const WONING = { ds: null, bezig: 0, uitslag: null };
var woningModus = false;

function woningLaag() {
  if (!WONING.ds) { WONING.ds = new Cesium.CustomDataSource('Woning 3-30-300'); viewer.dataSources.add(WONING.ds); }
  return WONING.ds;
}

// Pand en woning(en) op een plek, uit de BAG (PDOK)
async function zoekWoning(lon, lat, vboId = null) {
  const d = 0.00025;
  const panden = (await haalJson(`${BAG_OGC}/pand/items?f=json&limit=50&bbox=${lon - d},${lat - d},${lon + d},${lat + d}`)).features || [];
  const geschikt = panden.filter(p => p.geometry && !/gesloopt|niet gerealiseerd|ingetrokken/i.test(p.properties.status || ''));
  let pand = geschikt.find(p => binnenVlak([lon, lat], p.geometry));
  if (!pand && geschikt.length) {             // anders het dichtstbijzijnde pand
    const afst = p => { const c = binnenpunt(p.geometry) || [0, 0]; return (c[0] - lon) ** 2 + (c[1] - lat) ** 2; };
    pand = geschikt.sort((a, b) => afst(a) - afst(b))[0];
  }
  if (!pand) return { pand: null, woningen: [], woning: null };
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  const vlakken = pand.geometry.type === 'Polygon' ? [pand.geometry.coordinates] : pand.geometry.coordinates;
  for (const v of vlakken) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
  const vbos = (await haalJson(`${BAG_OGC}/verblijfsobject/items?f=json&limit=1000&bbox=${w},${z},${o},${n}`)).features || [];
  const vanPand = vbos.filter(v => (v.properties['pand.href'] || []).some(h => String(h).endsWith('/' + pand.id)));
  const woningen = vanPand.filter(v => /woonfunctie/i.test(v.properties.gebruiksdoel || '') && /in gebruik/i.test(v.properties.status || ''));
  const afst = v => (v.geometry.coordinates[0] - lon) ** 2 + (v.geometry.coordinates[1] - lat) ** 2;
  // gezocht adres: precies dat verblijfsobject; anders de woning die het dichtst bij de klik ligt
  const woning = (vboId && vanPand.find(v => v.properties.identificatie === vboId))
    || [...(woningen.length ? woningen : vanPand)].sort((a, b) => afst(a) - afst(b))[0] || null;
  return { pand, woningen, woning, gebruiksdoelen: [...new Set(vanPand.map(v => v.properties.gebruiksdoel))] };
}

// Bomen binnen 30 m van een punt, uit de RIVM Bomenkaart
async function bomenRondPunt(x, y) {
  await laadGeoTiff();
  const r = LIVE_STRAAL_3_M + 10;
  const w = Math.floor((x - r) / 10) * 10, z = Math.floor((y - r) / 10) * 10;
  const o = Math.ceil((x + r) / 10) * 10, n = Math.ceil((y + r) / 10) * 10;
  const W = (o - w) / 10, H = (n - z) / 10;
  const pct = await haalBomenkaart(bomenkaartLaag(), [w, z, o, n], W, H);
  let kroon = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const cx = w + (i + 0.5) * 10, cy = n - (j + 0.5) * 10, v = pct[j * W + i];
    if (v > 0 && Math.hypot(cx - x, cy - y) <= LIVE_STRAAL_3_M) kroon += v / 100 * 100;
  }
  return { bomen: kroon / LIVE_KROON_PER_BOOM_M2, kroon };
}

// De 30 bij één woning: het gemiddelde percentage boomkroon in de cirkel van STRAAL_30_M
// rond de woning (RIVM Bomenkaart, cellen van 10 m; een cel telt als haar middelpunt in de cirkel ligt)
async function kroonRondPunt(x, y) {
  await laadGeoTiff();
  const r = STRAAL_30_M + 10;
  const w = Math.floor((x - r) / 10) * 10, z = Math.floor((y - r) / 10) * 10;
  const o = Math.ceil((x + r) / 10) * 10, n = Math.ceil((y + r) / 10) * 10;
  const W = (o - w) / 10, H = (n - z) / 10;
  const pct = await haalBomenkaart(bomenkaartLaag(), [w, z, o, n], W, H);
  let som = 0, tel = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = pct[j * W + i];
    if (v < 0 || Math.hypot(w + (i + 0.5) * 10 - x, n - (j + 0.5) * 10 - y) > STRAAL_30_M) continue;
    som += v; tel++;
  }
  return tel ? som / tel : null;
}

// De hele analyse voor één aangeklikte plek
async function woningAnalyse(lon, lat, vboId = null) {
  const nr = ++WONING.bezig;
  const n = { ...D3.norm };
  if (!WONINGNIVEAU_AAN) return;
  const uit = { lon, lat, norm: n, minHa: D3.parkMinHa, status: 'bezig' };
  WONING.uitslag = uit;
  // wegennet rond de plek alvast ophalen terwijl de BAG de woning zoekt (deel T)
  const [kx, ky] = naarRD(lon, lat);
  const netAlvast = PARKEN.data && !dektGraaf(NET.graaf, kx, ky) ? woningNetwerk(lon, lat, n) : null;
  netAlvast?.catch(() => {});
  tekenWoning(); renderWoning();
  document.getElementById('d3WoningSectie').open = true;

  // 1. Welke woning? (BAG)
  try {
    const bag = await zoekWoning(lon, lat, vboId);
    Object.assign(uit, bag);
    if (bag.woning) [uit.lon, uit.lat] = bag.woning.geometry.coordinates;
  } catch (e) { uit.bagFout = e.message; }
  if (nr !== WONING.bezig) return;
  const [x, y] = naarRD(uit.lon, uit.lat);

  // 2. De 30: boomkroon binnen STRAAL_30_M van de woning (tegelijk met de 3 en de 300)
  uit.buurt = D3.buurten.find(f => binnenVlak([uit.lon, uit.lat], f.geometry)) || null;
  tekenWoning(); renderWoning();
  const dertig = kroonRondGevel(uit).then(k => { uit.kroon = k; uit.ok30 = k == null ? null : k >= n.kroon; })   // deel AC
    .catch(e => { uit.kroonFout = e.message; uit.ok30 = null; })
    .then(() => { if (nr === WONING.bezig && uit.status !== 'klaar') { tekenWoning(); renderWoning(); } });

  // 3. De 3 en de 300 tegelijk
  const drie = bomenRondPunt(x, y).then(b => { uit.bomen = b.bomen; uit.ok3 = uit.bomenAhn ? uit.bomenAhn.length >= n.bomen : b.bomen >= n.bomen; })
    .catch(e => { uit.bomenFout = e.message; uit.ok3 = null; })
    .then(() => { if (nr === WONING.bezig && uit.status !== 'klaar') renderWoning(); });
  // de 3: het grootste aantal bomen te zien vanaf één plek net buiten de gevel (deel AC, zichtlijnen over het AHN)
  const hoogteTaak = BOOMHOOGTE_AAN && typeof bomenMetHoogte === 'function'
    ? bomenZichtbaarWoning(uit)                                // deel AC: bomen te zien vanaf de gevel
        .then(t => { uit.boomtoppen = t; telBomenWoning(uit); uit.ok3 = uit.bomenAhn.length >= n.bomen; })
        .catch(e => { uit.hoogteFout = e.message; })
        .then(() => { if (nr === WONING.bezig && uit.status !== 'klaar') renderWoning(); })
    : Promise.resolve();
  const driehonderd = (async () => {
    if (!PARKEN.data) { uit.routeFout = 'geen parkenbestand'; return; }
    const lucht = hemelsbredeAfstand(x, y, D3.parkMinHa);
    uit.groen = groenWoord();
    uit.lucht = lucht.afstand;
    if (nr === WONING.bezig) renderWoning();                     // hemelsbreed alvast tonen (deel T)
    try {
      let g = NET.graaf;
      // wegennet van de gemeente, of het (al opgehaalde) stuk rond de woning (deel T)
      if (!dektGraaf(g, x, y)) g = await (netAlvast || woningNetwerk(uit.lon, uit.lat, n));
      if (g.keuze !== parkKeuze() || !g.ingangen) parkIngangen(g, D3.parkMinHa);
      const route = routeNaarPark(g, x, y);
      if (!route) { uit.routeFout = 'geen weg of pad binnen ' + REGELS.woningSnapM + ' m van de woning, telt als verder dan de norm'; uit.ok300 = false; return; }
      uit.route = route;
      uit.ok300 = route.afstand <= n.park;
    } catch (e) {
      uit.routeFout = e.message;
      uit.ok300 = uit.lucht == null ? null : uit.lucht <= n.park;     // terugval: hemelsbreed
    }
  })();
  // op de boomhoogte hoogstens 8 s extra wachten; komt die later, dan wordt de uitslag bijgewerkt
  await Promise.all([drie, dertig, driehonderd, Promise.race([hoogteTaak, new Promise(k => setTimeout(k, 8000))])]);
  hoogteTaak.then(() => { if (nr === WONING.bezig && uit.status === 'klaar') { tekenWoning(); renderWoning(); } });
  if (nr !== WONING.bezig) return;
  uit.status = 'klaar';
  tekenWoning(); renderWoning();
}

// Kleur bij het aantal onderdelen waaraan de woning voldoet (kleuren uit de legenda)
function uitslagKleur(aantal) {
  return [KLEURKLASSEN[0].kleur, KLEURKLASSEN[2].kleur, KLEURKLASSEN[4].kleur, KLEURKLASSEN[6].kleur][aantal] || KLEUR_GEEN_DATA;
}
// Voldoet = groen, voldoet niet = rood (kleurenblind modus: blauwgroen en roestrood, deel Z)
var OK_KLEUR = '#005c2b', NIET_KLEUR = '#b03719';
const okKleur = ok => (ok == null ? KLEUR_GEEN_DATA : ok ? OK_KLEUR : NIET_KLEUR);

function woningTelling(u) {
  const oks = [u.ok3, u.ok30, u.ok300];
  return { voldoet: oks.filter(v => v === true).length, bekend: oks.filter(v => v != null).length };
}

// Op de kaart: pand, punt, cirkel van 30 m (3), cirkel van 500 m (30) en looproute (300)
function tekenWoning() {
  const ds = woningLaag(), u = WONING.uitslag;
  ds.entities.removeAll();
  if (!u) return;
  const C = c => Cesium.Color.fromCssColorString(c);
  const t = woningTelling(u);
  const beschrijving = woningHtml(u, true);
  // pand: gebouw (3DBAG) en grond in de kleur van de uitslag
  if (u.pand?.geometry) {
    const vlakken = u.pand.geometry.type === 'Polygon' ? [u.pand.geometry.coordinates] : u.pand.geometry.coordinates;
    const kleur = u.status === 'klaar' ? uitslagKleur(t.voldoet) : '#1a56c4';
    for (const v of vlakken) {
      const h = new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(v[0].flat()));
      ds.entities.add({ name: 'Pand', description: beschrijving, polygon: { hierarchy: h, material: C(kleur).withAlpha(0.95),
        classificationType: Cesium.ClassificationType.CESIUM_3D_TILE } });
      ds.entities.add({ name: 'Pand', description: beschrijving, polygon: { hierarchy: h, material: C(kleur).withAlpha(0.85),
        classificationType: Cesium.ClassificationType.TERRAIN, zIndex: 5 } });
    }
  }
  // de 3: zone tot 30 m van de gevel (deel AC)
  const zone3 = gevelRing(u, LIVE_STRAAL_3_M);
  ds.entities.add({ polygon: { hierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(zone3.slice(0, -1).flat())),
    material: C(okKleur(u.ok3)).withAlpha(0.18), classificationType: Cesium.ClassificationType.TERRAIN, zIndex: 4 } });
  ds.entities.add({ polyline: { positions: Cesium.Cartesian3.fromDegreesArray(zone3.flat()),
    clampToGround: true, width: 3, material: C(okKleur(u.ok3)) } });
  // de 30: zone tot STRAAL_30_M van de gevel (stippellijn)
  ds.entities.add({ polyline: { positions: Cesium.Cartesian3.fromDegreesArray(gevelRing(u, STRAAL_30_M).flat()),
    clampToGround: true, width: 4, material: new Cesium.PolylineDashMaterialProperty({ color: C(okKleur(u.ok30)), dashLength: 16 }) } });
  // de 300: looproute naar de parkingang
  if (u.route?.pad?.length) {
    const pad = [[u.lon, u.lat], ...u.route.pad];
    ds.entities.add({ name: 'Looproute', description: beschrijving, polyline: { positions: Cesium.Cartesian3.fromDegreesArray(pad.flat()),
      clampToGround: true, width: 5, material: new Cesium.PolylineOutlineMaterialProperty({ color: C(okKleur(u.ok300)), outlineColor: Cesium.Color.WHITE, outlineWidth: 1.5 }) } });
    ds.entities.add({ name: 'Parkingang', description: beschrijving, position: Cesium.Cartesian3.fromDegrees(...u.route.ingang),
      point: { pixelSize: 11, color: C(OK_KLEUR), outlineColor: Cesium.Color.WHITE, outlineWidth: 2,
               heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: `ingang ${esc(u.route.park?.properties?.naam || 'park')}`, font: '600 12px system-ui, sans-serif', pixelOffset: new Cesium.Cartesian2(0, -16),
               fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
               heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  }
  // de getelde bomen met hun hoogte (deel W)
  if (typeof tekenBoomtoppen === 'function') tekenBoomtoppen(ds, u);
  tekenZichtlijnen(ds, u);                                         // deel AC
  // de woning zelf, met de uitslag: vinkje = voldoet, kruisje = voldoet niet, vraagteken = onbekend
  const klaar = u.status === 'klaar';
  WONING.punt = ds.entities.add({ name: woningTitel(u), description: beschrijving, position: Cesium.Cartesian3.fromDegrees(u.lon, u.lat),
    point: { pixelSize: 13, color: C(klaar ? uitslagKleur(t.voldoet) : '#1a56c4'), outlineColor: Cesium.Color.WHITE, outlineWidth: 2.5,
             heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY },
    ...(klaar
      ? { billboard: { image: woningUitslagBeeld([['3', u.ok3], ['30', u.ok30], ['300', u.ok300]]), scale: 0.5,
                       verticalOrigin: Cesium.VerticalOrigin.BOTTOM, pixelOffset: new Cesium.Cartesian2(0, -12),
                       heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } }
      : { label: { text: '…', font: '700 13px system-ui, sans-serif', pixelOffset: new Cesium.Cartesian2(0, -20), showBackground: true,
                   backgroundColor: Cesium.Color.fromCssColorString('#ffffff').withAlpha(0.92), fillColor: Cesium.Color.fromCssColorString('#222'),
                   heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } }) });
}

// Kleuren van de symbolen bij een woning op de kaart
// (kleurenblind modus: blauwgroen en oranjerood, deel Z; het symbool ✓ ✗ ? zegt het ook)
const WONING_SYMBOOL = { ja: '#1e8e3e', nee: '#d93025', onbekend: '#9e9e9e' };

// Label bij de woning: per onderdeel de naam en een rond symbool (✓ groen, ✗ rood, ? grijs)
function woningUitslagBeeld(onderdelen) {
  const s = 2, pad = 5, r = 8, gat = 10, hoogte = 26;               // s = scherpte (dubbele resolutie)
  const meet = document.createElement('canvas').getContext('2d');
  meet.font = '700 13px system-ui, sans-serif';
  const breedtes = onderdelen.map(([naam]) => meet.measureText(naam).width + 4 + 2 * r);
  const breedte = pad * 2 + breedtes.reduce((a, b) => a + b, 0) + gat * (onderdelen.length - 1);
  const c = document.createElement('canvas');
  c.width = Math.ceil(breedte * s); c.height = hoogte * s;
  const g = c.getContext('2d');
  g.scale(s, s);
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  g.beginPath(); g.roundRect ? g.roundRect(0.5, 0.5, breedte - 1, hoogte - 1, 5) : g.rect(0.5, 0.5, breedte - 1, hoogte - 1); g.fill(); g.stroke();
  let x = pad;
  onderdelen.forEach(([naam, ok], i) => {
    g.font = '700 13px system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#222';
    g.fillText(naam, x, hoogte / 2 + 0.5);
    const cx = x + meet.measureText(naam).width + 4 + r, cy = hoogte / 2;
    g.fillStyle = ok == null ? WONING_SYMBOOL.onbekend : ok ? WONING_SYMBOOL.ja : WONING_SYMBOOL.nee;
    g.beginPath(); g.arc(cx, cy, r, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (ok == null) {                                                // vraagteken
      g.fillStyle = '#fff'; g.font = '700 11px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('?', cx, cy + 0.5);
    } else if (ok) {                                                 // vinkje
      g.moveTo(cx - 3.8, cy + 0.2); g.lineTo(cx - 1.2, cy + 2.8); g.lineTo(cx + 3.8, cy - 2.6); g.stroke();
    } else {                                                         // kruisje
      g.moveTo(cx - 3, cy - 3); g.lineTo(cx + 3, cy + 3); g.moveTo(cx + 3, cy - 3); g.lineTo(cx - 3, cy + 3); g.stroke();
    }
    x += breedtes[i] + gat;
  });
  return c;
}

function cirkel(lon, lat, m) {
  const mLat = 111320, mLon = 111320 * Math.cos(lat * Math.PI / 180), uit = [];
  for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * Math.PI; uit.push([lon + Math.cos(a) * m / mLon, lat + Math.sin(a) * m / mLat]); }
  return uit;
}

function woningTitel(u) {
  const p = u.woning?.properties;
  if (!p) return 'Aangeklikte plek';
  return `${p.openbare_ruimte_naam || ''} ${p.huisnummer ?? ''}${p.huisletter || ''}${p.toevoeging ? '-' + p.toevoeging : ''}`.trim();
}

// Uitslag als HTML (voor het dashboard en het infovenster)
function woningHtml(u, kort = false) {
  const n = u.norm, t = woningTelling(u), p = u.woning?.properties;
  const regel = (ok, kop, tekst) => `<div style="display:flex;gap:8px;align-items:flex-start;margin:4px 0">
      <span style="flex:none;min-width:34px;text-align:center;border-radius:4px;padding:1px 4px;font-weight:700;color:#fff;background:${okKleur(ok)}">${kop}</span>
      <span>${ok == null ? '' : ok ? '<strong>Voldoet.</strong> ' : '<strong>Voldoet niet.</strong> '}${tekst}</span></div>`;
  let html = `<div style="font-weight:700">${esc(woningTitel(u))}${p?.postcode ? ` <span class="klein" style="font-weight:400">${esc(p.postcode)} ${esc(p.woonplaats_naam || '')}</span>` : ''}</div>`;
  if (u.status !== 'klaar' && u.pand === undefined && !u.bagFout) return html + '<div class="bezig">Woning zoeken in de BAG…</div>';
  if (u.bagFout) html += `<div class="waarschuwing">BAG niet bereikbaar: ${esc(u.bagFout)}</div>`;
  else if (!u.pand) html += '<div class="waarschuwing">Hier staat geen pand in de BAG; de uitslag geldt voor de aangeklikte plek.</div>';
  else if (!u.woningen?.length) html += `<div class="waarschuwing">Dit pand heeft geen woning (gebruiksdoel: ${esc((u.gebruiksdoelen || []).join(', ') || 'onbekend')}). De uitslag geldt voor het pand.</div>`;
  else if (u.woningen.length > 1) html += `<div class="klein">Een van ${getal(u.woningen.length)} woningen in dit pand${u.pand.properties.bouwjaar ? `, bouwjaar ${u.pand.properties.bouwjaar}` : ''}.</div>`;
  html += u.status !== 'klaar'
    ? `<div class="bezig" style="margin:6px 0">Bezig: ${[u.ok3 === undefined && 'bomen tellen', u.ok30 === undefined && `boomkroon binnen ${STRAAL_30_M} m meten`, u.ok300 === undefined && 'looproute berekenen'].filter(Boolean).join(', ') || 'afronden'}…</div>`
    : `<div style="margin:6px 0;padding:6px 8px;border-radius:6px;color:#fff;font-weight:700;background:${uitslagKleur(t.voldoet)}">
      Voldoet aan ${t.voldoet} van de 3 onderdelen${t.bekend < 3 ? ` (${3 - t.bekend} onbekend)` : ''} van ${n.bomen}-${n.kroon}-${n.park}</div>`;
  html += regel(u.ok3, '3', u.bomenAhn ? `${boomtoppenTekst(u)} Nodig: minstens ${n.bomen}.`
    : u.bomen == null && u.ok3 === undefined ? `Bomen binnen ${LIVE_STRAAL_3_M} m van de gevel worden geteld…` : u.bomen != null ? `Schatting: ongeveer ${dec(u.bomen, 0)} bomen binnen ${LIVE_STRAAL_3_M} m van de woning, uit de boomkroon. Of ze te zien zijn, kon niet worden bepaald (hoogtebestand niet bereikbaar). Nodig: minstens ${n.bomen}.`
    : `Bomen onbekend${u.bomenFout ? ` (${esc(u.bomenFout)})` : ''}.`);
  html += regel(u.ok30, '30', u.kroon != null ? `Binnen ${STRAAL_30_M} m van de gevel ligt ${dec(u.kroon, 1)}% van het land onder boomkronen (nodig: minstens ${n.kroon}%). ${u.kroonWater === false ? 'Waterkaart niet bereikbaar: alleen het onbebouwde land geteld.' : 'Water telt niet mee, gebouwen wel.'}`
    : u.ok30 === undefined ? `Boomkroon binnen ${STRAAL_30_M} m wordt gemeten…` : `Boomkroon binnen ${STRAAL_30_M} m onbekend${u.kroonFout ? ` (${esc(u.kroonFout)})` : ''}.`);
  const parknaam = u.route?.park?.properties?.naam;
  html += regel(u.ok300, '300', u.route && isFinite(u.route.afstand)
    ? `${getal(Math.round(u.route.afstand))} m lopen naar de ingang van ${esc(parknaam || 'een ' + (u.groen || 'park'))} (${u.route?.park?.properties?.type && u.route.park.properties.type !== 'park' ? esc(GROEN_TYPEN[u.route.park.properties.type]?.naam || '') + ', ' : ''}minstens ${oppTekst(u.minHa)}, nodig: binnen ${n.park} m).`
      + (u.lucht != null ? ` In een rechte lijn: ${getal(Math.round(u.lucht))} m.` : '')
    : u.ok300 === undefined ? (u.lucht != null ? `In een rechte lijn ${getal(Math.round(u.lucht))} m (voorlopig). De looproute wordt berekend…` : 'Wordt berekend…')
    : u.route ? `Geen ${esc(u.groen || 'park')} te bereiken over de opgehaalde straten en paden (in een rechte lijn ${u.lucht != null ? getal(Math.round(u.lucht)) + ' m' : 'onbekend'}).`
    : `Looproute onbekend${u.routeFout ? ` (${esc(u.routeFout)})` : ''}.${u.lucht != null ? ` De uitslag gaat uit van de afstand in een rechte lijn: ${getal(Math.round(u.lucht))} m.` : ''}`);
  if (!kort && u.status === 'klaar') html += `<div class="disclaimer">Indicatie op basis van landelijke open data. Lokale gegevens, zoals een bomenregister van de gemeente, kunnen afwijken. Niet bedoeld als oordeel over deze woning.</div>`;
  if (!kort) html += `<div class="klein" style="margin-top:4px">Op de kaart: het pand in de kleur van de uitslag, de zone tot ${LIVE_STRAAL_3_M} m van de gevel met zichtlijnen vanaf de plek voor de gevel met het meeste zicht (3, grijze bolletjes: bomen die je daar niet ziet), de zone tot ${STRAAL_30_M} m van de gevel (30, stippellijn) en de looproute naar de ingang van het groen (300).
      Wegennet: © OpenStreetMap-bijdragers.</div>
      <div class="knoppen"><button class="knopje" id="d3WoningWis" title="Ook met de rechtermuisknop op de kaart of de Esc-toets">Woning wissen</button><button class="knopje" id="d3WoningVlieg">Naar de woning</button></div>
      <p class="klein">Deselecteren: rechtermuisknop op de kaart of Esc.</p>`;
  return html;
}

function renderWoning() {
  const el = document.getElementById('d3Woning');
  if (!el) return;
  const u = WONING.uitslag;
  el.innerHTML = u ? woningHtml(u) : `<p class="klein">Zoek bovenin bij de loep een adres, of zoom in en klik op de kaart op een gebouw, om te zien of die woning voldoet aan de 3, de 30 en de 300.
      ${woningModus ? '<strong>Klik nu op een plek op de kaart.</strong>' : ''}</p>
      <div class="knoppen"><button class="knopje" id="d3WoningModus">${woningModus ? 'Annuleren' : 'Plek kiezen (ook zonder 3D-gebouwen)'}</button></div>`;
  if (u && WONING.punt && u.status === 'klaar') WONING.punt.description = woningHtml(u, true);
}

function wisWoning() {
  WONING.bezig++; WONING.uitslag = null; WONING.punt = null;
  if (WONING.ds) WONING.ds.entities.removeAll();
  renderWoning();
}

// Klikken op de kaart: een 3D-gebouw (of, in de modus "Plek kiezen", elke plek) analyseren
function bouwWoningKlik() {
  const sectie = document.getElementById('d3WoningSectie');
  sectie.addEventListener('click', e => {
    if (e.target.id === 'd3WoningWis') wisWoning();
    if (e.target.id === 'd3WoningVlieg' && WONING.uitslag) viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(WONING.uitslag.lon, WONING.uitslag.lat - 0.004, 450),
      orientation: { pitch: Cesium.Math.toRadians(-40) } });
    if (e.target.id === 'd3WoningModus') { woningModus = !woningModus; renderWoning(); }
  });
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction(klik => {
    const gekozen = viewer.scene.drillPick(klik.position, 6);
    const gebouw = gekozen.some(p => p instanceof Cesium.Cesium3DTileFeature);
    if (!gebouw && !woningModus) return;
    let plek = viewer.scene.pickPositionSupported ? viewer.scene.pickPosition(klik.position) : null;
    if (!plek) plek = viewer.camera.pickEllipsoid(klik.position, viewer.scene.globe.ellipsoid);
    if (!plek) return;
    const c = Cesium.Cartographic.fromCartesian(plek);
    woningModus = false;
    woningAnalyse(Cesium.Math.toDegrees(c.longitude), Cesium.Math.toDegrees(c.latitude))
      .then(() => { if (WONING.punt) viewer.selectedEntity = WONING.punt; });
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  renderWoning();
}

// Keuze "Afstand": over looproutes of hemelsbreed
function bouwMethodeKeuze() {
  const keuze = document.getElementById('d3ParkMethode');
  keuze.value = D3.parkMethode;
  keuze.addEventListener('change', () => { D3.parkMethode = keuze.value; bewaarD3(); herbereken(); renderD3(); });
}

bouwMethodeKeuze();
bouwWoningKlik();

// #####################################################################
//
//   DEEL I: WONING ZOEKEN OP ADRES
//
//   Zoekbalk in het blok "Woning": typ een adres of postcode met
//   huisnummer. De PDOK Locatieserver geeft suggesties (alleen adressen in
//   de provincie). Kies je een adres, dan kiest het dashboard zo nodig de
//   gemeente, vliegt naar de woning en rekent, net als bij een klik op de
//   kaart, uit of die woning voldoet aan de 3, de 30 en de 300.
//
// #####################################################################

const ZOEK = { timer: null, volgnummer: 0, items: [], actief: -1 };

async function adresSuggesties(tekst) {
  const p = new URLSearchParams({ q: tekst, rows: String(ZOEK_AANTAL) });
  p.append('fq', 'type:adres');
  p.append('fq', `provincienaam:"${PROVINCIE.naam}"`);
  const j = await haalJson(`${LOCATIESERVER}/suggest?${p}`);
  return (j.response?.docs || []).map(d => ({ id: d.id, naam: d.weergavenaam }));
}

async function adresOpzoeken(id) {
  const j = await haalJson(`${LOCATIESERVER}/lookup?${new URLSearchParams({ id, fl: '*' })}`);
  const d = j.response?.docs?.[0];
  if (!d) throw new Error('adres niet gevonden');
  const m = /POINT\(([-\d.]+) ([-\d.]+)\)/.exec(d.centroide_ll || '');
  if (!m) throw new Error('adres zonder coördinaten');
  return { lon: +m[1], lat: +m[2], vboId: d.adresseerbaarobject_id || null, naam: d.weergavenaam,
           gemeente: d.gemeentecode ? 'GM' + String(d.gemeentecode).padStart(4, '0') : null, gemeentenaam: d.gemeentenaam };
}

function toonSuggesties() {
  const lijst = document.getElementById('d3ZoekLijst'), veld = document.getElementById('d3Zoek');
  lijst.innerHTML = ZOEK.items.map((it, i) =>
    `<li role="option" id="d3Zoek-${i}" data-i="${i}" aria-selected="${i === ZOEK.actief}">${esc(it.naam)}</li>`).join('');
  lijst.hidden = !ZOEK.items.length;
  veld.setAttribute('aria-expanded', String(!lijst.hidden));
  veld.setAttribute('aria-activedescendant', ZOEK.actief >= 0 ? `d3Zoek-${ZOEK.actief}` : '');
}

function zoekMelding(tekst, fout = false) {
  const el = document.getElementById('d3ZoekMelding');
  el.textContent = tekst;
  el.className = fout ? 'fout' : 'klein';
}

// Wacht tot de buurten van de gekozen gemeente op de kaart staan (nodig voor de 30)
async function wachtOpGemeente(code) {
  for (let i = 0; i < 240; i++) {
    if (D3.gemeente === code && !D3.laden && D3.buurten.length) return true;
    if (D3.laadFout && D3.gemeente === code) return false;
    await new Promise(klaar => setTimeout(klaar, 250));
  }
  return false;
}

async function kiesAdres(item) {
  const nr = ++ZOEK.volgnummer;
  ZOEK.items = []; ZOEK.actief = -1; toonSuggesties();
  document.getElementById('d3Zoek').value = item.naam;
  zoekMelding('Adres opzoeken…');
  try {
    const a = await adresOpzoeken(item.id);
    if (nr !== ZOEK.volgnummer) return;
    viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(a.lon, a.lat - 0.0045, 520),
                          orientation: { pitch: Cesium.Math.toRadians(-42) }, duration: 1.6 });
    // ligt het adres in een andere gemeente: die eerst kiezen (voor de buurt en de 30)
    if (a.gemeente && a.gemeente !== D3.gemeente && D3.gemeenten.some(g => g.code === a.gemeente)) {
      zoekMelding(`Gemeente ${a.gemeentenaam || ''} laden…`);
      document.getElementById('d3Gemeente').value = a.gemeente;
      kiesGemeente(a.gemeente);
      await wachtOpGemeente(a.gemeente);
      if (nr !== ZOEK.volgnummer) return;
      viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(a.lon, a.lat - 0.0045, 520),
                            orientation: { pitch: Cesium.Math.toRadians(-42) }, duration: 1.2 });
    }
    zoekMelding('');
    await woningAnalyse(a.lon, a.lat, a.vboId);
    if (WONING.punt) viewer.selectedEntity = WONING.punt;
  } catch (e) {
    if (nr === ZOEK.volgnummer) zoekMelding(`Zoeken mislukt: ${e.message}`, true);
  }
}

function bouwZoekbalk() {
  const veld = document.getElementById('d3Zoek'), lijst = document.getElementById('d3ZoekLijst');
  veld.addEventListener('input', () => {
    clearTimeout(ZOEK.timer);
    const tekst = veld.value.trim();
    if (tekst.length < 3) { ZOEK.items = []; toonSuggesties(); zoekMelding(''); return; }
    ZOEK.timer = setTimeout(async () => {
      const nr = ++ZOEK.volgnummer;
      try {
        const items = await adresSuggesties(tekst);
        if (nr !== ZOEK.volgnummer) return;
        ZOEK.items = items; ZOEK.actief = items.length ? 0 : -1;
        toonSuggesties();
        zoekMelding(items.length ? '' : `Geen adres gevonden in ${PROVINCIE.naam}.`);
      } catch (e) {
        if (nr === ZOEK.volgnummer) zoekMelding(`Zoeken mislukt: ${e.message}`, true);
      }
    }, 250);
  });
  veld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!ZOEK.items.length) return;
      e.preventDefault();
      ZOEK.actief = (ZOEK.actief + (e.key === 'ArrowDown' ? 1 : -1) + ZOEK.items.length) % ZOEK.items.length;
      toonSuggesties();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (ZOEK.items[ZOEK.actief]) kiesAdres(ZOEK.items[ZOEK.actief]);
    } else if (e.key === 'Escape') {
      ZOEK.items = []; toonSuggesties();
    }
  });
  lijst.addEventListener('mousedown', e => {          // mousedown: vóór het veld zijn focus verliest
    const li = e.target.closest('[data-i]');
    if (li) { e.preventDefault(); kiesAdres(ZOEK.items[+li.dataset.i]); }
  });
  veld.addEventListener('blur', () => setTimeout(() => { ZOEK.items = []; toonSuggesties(); }, 150));
}

bouwZoekbalk();

// #####################################################################
//
//   DEEL J: HITTE DIRECT IN BEELD (RIVM)
//
//   Het tabblad Hittestress toont meteen kerncijfers per
//   gemeente en buurt, uit twee open kaarten van het RIVM (Atlas
//   Natuurlijk Kapitaal, cellen van 10 m):
//   - Stedelijk hitte-eilandeffect (UHI): hoeveel graden het in de buurt
//     gemiddeld warmer is dan in het omringende buitengebied;
//   - Verkoelend effect van groen: hoeveel graden het groen in de buurt
//     de temperatuur verlaagt.
//   Per buurt wordt het gemiddelde berekend. De kaart kan op het
//   hitte-eilandeffect kleuren (Kleur op: Hitte-eiland).
//
// #####################################################################

const HITTE = { status: '', fout: '', info: null };

// Een rasterkaart van het RIVM ophalen als getallen (NaN = geen gegevens), in RD
async function haalRaster(laag, [w, z, o, n], W, H) {
  await laadGeoTiff();
  let laatsteFout = null;
  for (const naam of [`${BOMENKAART.werkruimte}:${laag}`, laag]) {
    const url = BOMENKAART.wcs + '?' + new URLSearchParams({
      service: 'WCS', version: '1.0.0', request: 'GetCoverage', coverage: naam,
      crs: 'EPSG:28992', bbox: [w, z, o, n].map(v => Math.round(v)).join(','), width: W, height: H, format: 'GeoTIFF',
    });
    try {
      const antwoord = await fetch(url, { priority: 'low' });   // hitte: na de 3-30-300
      if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
      const buf = await antwoord.arrayBuffer();
      const kop = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
      if (!((kop[0] === 0x49 && kop[1] === 0x49) || (kop[0] === 0x4d && kop[1] === 0x4d))) {
        throw new Error(new TextDecoder().decode(buf.slice(0, 400)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) || 'geen GeoTIFF');
      }
      const img = await (await GeoTIFF.fromArrayBuffer(buf)).getImage();
      const [band] = await img.readRasters();
      const iw = img.getWidth(), ih = img.getHeight(), nodata = img.getGDALNoData();
      const uit = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        const sy = Math.min(ih - 1, Math.floor(y * ih / H));
        for (let x = 0; x < W; x++) {
          const v = band[sy * iw + Math.min(iw - 1, Math.floor(x * iw / W))];
          uit[y * W + x] = v == null || !isFinite(v) || v === nodata || v < HITTE_MIN || v > HITTE_MAX ? NaN : v;
        }
      }
      return uit;
    } catch (e) { laatsteFout = e; }
  }
  throw new Error(`${laag} niet in te lezen (${laatsteFout?.message || 'onbekende fout'})`);
}

// Per buurt het gemiddelde van de rasterkaarten van instelling 16
async function berekenHitte(buurten) {
  const vlakkenVan = g => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
  const rd = buurten.map(f => vlakkenVan(f.geometry).map(v => v.map(r => r.map(([x, y]) => naarRD(x, y)))));
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const vl of rd) for (const v of vl) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
  if (!isFinite(w)) throw new Error('geen buurtgrenzen');
  let cel = HITTE_CEL_M;
  w = Math.floor(w / cel) * cel; z = Math.floor(z / cel) * cel; o = Math.ceil(o / cel) * cel; n = Math.ceil(n / cel) * cel;
  if ((o - w) * (n - z) / cel ** 2 > LIVE_MAX_CELLEN) cel = Math.ceil(Math.sqrt((o - w) * (n - z) / LIVE_MAX_CELLEN) / 10) * 10;
  const W = Math.ceil((o - w) / cel), H = Math.ceil((n - z) / cel);
  const ids = new Int32Array(W * H);
  rd.forEach((vl, i) => { for (const v of vl) vulVlak(ids, i + 1, v, w, n, cel, cel, W, H); });
  const uit = { tijd: Date.now(), cel, buurten: {} };
  for (const [sleutel, laag] of Object.entries(HITTE_KAARTEN)) {
    const r = await haalRaster(laag, [w, n - H * cel, w + W * cel, n], W, H);
    const som = new Float64Array(buurten.length + 1), tel = new Float64Array(buurten.length + 1);
    for (let k = 0; k < W * H; k++) { const id = ids[k]; if (id && !isNaN(r[k])) { som[id] += r[k]; tel[id]++; } }
    buurten.forEach((f, i) => {
      const b = (uit.buurten[f.properties.buurtcode] ||= {});
      b[sleutel] = tel[i + 1] ? Math.round(som[i + 1] / tel[i + 1] * 100) / 100 : null;
    });
  }
  return uit;
}

function zetHitte(buurten, uit) {
  for (const f of buurten) {
    const u = uit.buurten[f.properties.buurtcode] || {};
    f.properties.uhi = u.uhi ?? null;
    f.properties.verkoeling = u.verkoeling ?? null;
  }
  HITTE.info = { tijd: uit.tijd, cel: uit.cel };
}

// Voor de gekozen gemeente: uit het geheugen van de browser of opnieuw berekenen (loopt op de achtergrond)
async function hitteVoorGemeente(code, buurten, nr) {
  const sleutel = `hitte:${Object.values(HITTE_KAARTEN).join(',')}:${code}:${D3.cbsJaar || ''}`;
  const bewaard = leesOpslag(sleutel);
  if (bewaard?.buurten && Date.now() - bewaard.tijd < LIVE_BEWAAR_DAGEN * 864e5) {
    zetHitte(buurten, bewaard); HITTE.status = 'ok'; return;
  }
  HITTE.status = 'bezig'; HITTE.fout = '';
  if (nr === D3.volgnummer) renderHitteDirect();
  try {
    const uit = await berekenHitte(buurten);
    if (nr !== D3.volgnummer) return;
    zetHitte(buurten, uit);
    schrijfOpslag(sleutel, uit);
    HITTE.status = 'ok';
  } catch (e) {
    if (nr !== D3.volgnummer) return;
    console.warn('Hitte (RIVM):', e);
    HITTE.status = 'fout'; HITTE.fout = e.message;
  }
  if (D3.kleurOp === 'uhi') kleurBuurten();
  renderD3();
}

// Kleur voor het hitte-eilandeffect: koel = groen, heet = rood (zelfde kleurklassen als de rest)
const uhiWaarde = v => (v == null ? null : 1 - v / HITTE_UHI_SCHAAL);
const uhiKlasse = v => (v == null ? 'onbekend' : v >= HITTE_UHI_GRENZEN.zeer ? 'zeer sterk hitte-eiland' : v >= HITTE_UHI_GRENZEN.sterk ? 'sterk hitte-eiland'
  : v >= HITTE_UHI_GRENZEN.matig ? 'matig hitte-eiland' : 'weinig hitte-eiland');

// Spreidingsdiagram groenscore (x) tegenover het hitte-eilandeffect (y)
function hitteSpreiding(pts) {
  if (pts.length < 2) return '<p class="leeg">Te weinig buurten met zowel een groenscore als een hitte-eilandeffect</p>';
  const { b: B, h: H, l: L, r: R, t: T, o: O } = GRAF;
  const ys = pts.map(p => p.y), minY = Math.floor(Math.min(0, ...ys) * 2) / 2, maxY = Math.ceil(Math.max(...ys) * 2) / 2 || 1;
  const X = x => L + x / 100 * (B - L - R), Y = y => T + (1 - (y - minY) / (maxY - minY || 1)) * (H - T - O);
  const yt = []; for (let y = minY; y <= maxY + 1e-9; y += (maxY - minY) / 4) yt.push(Math.round(y * 10) / 10);
  const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0), helling = sxx ? sxy / sxx : 0;
  const rc = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x));
  return `<svg viewBox="0 0 ${B} ${H}" class="grafiek" role="img" aria-label="Groenscore tegenover hitte-eilandeffect">
    ${yt.map(y => `<line x1="${L}" x2="${B - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="${GRAF.raster}"/><text x="${L - 6}" y="${Y(y) + 3.5}" text-anchor="end" class="as">${dec(y, 1)}°</text>`).join('')}
    ${[0, 25, 50, 75, 100].map(x => `<text x="${X(x)}" y="${H - O + 15}" text-anchor="middle" class="as">${x}</text>`).join('')}
    <text x="${B - R}" y="${H - 3}" text-anchor="end" class="as">groenscore 3-30-300</text>
    <line x1="${X(x0)}" x2="${X(x1)}" y1="${Y(my + helling * (x0 - mx))}" y2="${Y(my + helling * (x1 - mx))}" stroke="${GRAF.as}" stroke-dasharray="3 3"/>
    ${pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="${schaalKleur(uhiWaarde(p.y))}" stroke="white" stroke-width="1.5" data-buurt="${esc(p.b.buurtcode)}" style="cursor:pointer"><title>${esc(p.b.buurtnaam)}: groenscore ${dec(p.x, 0)}, ${dec(p.y, 1)} °C warmer (${uhiKlasse(p.y)})</title></circle>`).join('')}
  </svg><div class="klein">Elke stip is een buurt (klik om erheen te gaan). Correlatie r = ${dec(rc, 2)}${Math.abs(rc) < 0.3 ? ' (zwak verband)' : rc < 0 ? ' (groenere buurten zijn koeler)' : ' (groenere buurten zijn warmer)'}.</div>`;
}

// Gemiddeld hitte-eilandeffect van de hele gemeente, gewogen naar inwoners (zoals de tegel Hitte-eiland op het niveau Gemeente)
function hitteGemeenteGem() {
  const bs = D3.buurten.map(f => f.properties).filter(b => b.uhi != null);
  const w = b => b.inwoners || 1, s = bs.reduce((a, b) => a + w(b), 0);
  return s ? bs.reduce((a, b) => a + b.uhi * w(b), 0) / s : null;
}
// Het bovenste deel van het tabblad Hittestress: kerncijfers, warmste buurten en de vergelijking met de groenscore
function renderHitteDirect() {
  const bron = document.getElementById('hitteBron');
  if (!bron) return;
  const bs = D3.buurten.map(f => f.properties).filter(hitteInScope);
  const met = bs.filter(b => b.uhi != null);
  const naam = hitteScopeNaam();
  if (HITTE.status === 'bezig' || HITTE.status === 'fout') bron.innerHTML = '';   // geen meldingen (deel AE)
  else if (met.length) bron.innerHTML = `${esc(naam)}${hitteEen() ? '' : `: ${met.length} ${met.length === 1 ? 'buurt' : 'buurten'}`}. Bron: RIVM Atlas Natuurlijk Kapitaal, stedelijk hitte-eilandeffect en verkoelend effect van groen (2022), gemiddelde per buurt.`;
  else bron.textContent = D3.laden ? 'Buurten laden…' : 'Nog geen hittegegevens.';

  // kerncijfers, gewogen naar inwoners
  const gew = b => b.inwoners || 1;
  const somI = met.reduce((s, b) => s + gew(b), 0);
  const gem = somI ? met.reduce((s, b) => s + b.uhi * gew(b), 0) / somI : null;
  const sterk = somI ? met.filter(b => b.uhi >= HITTE_UHI_GRENZEN.sterk).reduce((s, b) => s + gew(b), 0) / somI * 100 : null;
  const metV = bs.filter(b => b.verkoeling != null), somV = metV.reduce((s, b) => s + gew(b), 0);
  const verk = somV ? metV.reduce((s, b) => s + b.verkoeling * gew(b), 0) / somV : null;
  const warmst = [...met].sort((a, c) => c.uhi - a.uhi)[0];
  const tegel = (label, waarde, uitleg, t) =>
    `<div class="kpi"><div class="label">${label}</div><div class="waarde" style="color:${t == null ? 'inherit' : donker(schaalKleur(t))}">${waarde}</div><div class="uitleg" title="${esc(uitleg)}">${uitleg}</div></div>`;
  document.getElementById('hitteKpis').innerHTML = met.length ? [
    tegel('Hitte-eiland', `${dec(gem, 1)} °C`, hitteEen() ? `${uhiKlasse(gem).replace(' hitte-eiland', '')}: warmer dan buitengebied` : 'warmer dan buitengebied', uhiWaarde(gem)),
    tegel(`Inwoners ≥ ${dec(HITTE_UHI_GRENZEN.sterk, 1)} °C`, `${dec(sterk, 0)}%`, 'sterk hitte-eiland', sterk == null ? null : 1 - sterk / 100),
    tegel('Verkoeling groen', verk == null ? '–' : `${dec(Math.abs(verk), 1)} °C`, 'koeler door groen', null),
    // 16-12-2026: in plaats van de klasse (die al bij Hitte-eiland staat) de vergelijking met de gemeente
    hitteEen() ? (() => {
      const g = hitteGemeenteGem(), d = g == null ? null : warmst.uhi - g, gemeente = kortGemeente(gemeenteNaam(D3.gemeente));
      // korte tekst in de tegel, de hele zin bij het aanwijzen
      const metTitel = (html, lang) => html.replace(/title="[^"]*"/, `title="${esc(lang)}"`);
      if (d == null) return tegel('Verschil', '–', 'geen gemiddelde bekend', null);
      if (Math.abs(d) < 0.05) return metTitel(tegel('Verschil', '0,0 °C', 'gelijk aan de gemeente', null), `Even warm als gemiddeld in ${gemeente}`);
      const wat = d > 0 ? 'warmer' : 'koeler';
      return metTitel(tegel('Verschil', `${dec(Math.abs(d), 1)} °C`, `${wat} dan de gemeente`, null), `${dec(Math.abs(d), 1)} °C ${wat} dan gemiddeld in ${gemeente}`);
    })()
               : tegel('Warmste buurt', `${dec(warmst.uhi, 1)} °C`, warmst.buurtnaam, uhiWaarde(warmst.uhi)),
    hitteEen() ? tegel('Plek', hittePlek(warmst, 'uhi'), 'warmste van de gemeente (hitte-eiland)')
               : tegel('Buurten', getal(met.length), `${getal(met.filter(b => b.uhi >= HITTE_UHI_GRENZEN.sterk).length)} sterk hitte-eiland`),
    (() => { const mp = bs.filter(b => b.pet_ext != null), si = mp.reduce((s, b) => s + gew(b), 0);
             const pg = si ? mp.reduce((s, b) => s + b.pet_ext * gew(b), 0) / si : null;
             return tegel('Gevoelstemperatuur', pg == null ? '–' : `${dec(pg, 1)} °C`, pg == null ? 'wordt ingelezen' : 'PET per inwoner (provincie)', pg == null ? null : petWaarde(pg)); })(),
  ].join('') : '';

  // warmste buurten (klik = naar de buurt), in de kleur van hun klasse
  const top = [...met].sort((a, c) => c.uhi - a.uhi).slice(0, 8);
  const max = Math.max(0.1, ...top.map(b => b.uhi));
  document.getElementById('hitteWarmst').innerHTML = top.length ? `<div class="balken">${top.map(b => `<button class="balkrij" data-buurt="${esc(b.buurtcode)}" title="${esc(b.buurtnaam)}: ${dec(b.uhi, 2)} °C (${uhiKlasse(b.uhi)})">
      <span class="naam">${esc(b.buurtnaam)}</span>
      <span class="spoor"><span class="vulling" style="width:${(Math.max(0, b.uhi) / max * 100).toFixed(1)}%;background:${schaalKleur(uhiWaarde(b.uhi))}"></span></span>
      <span class="getal">${dec(b.uhi, 1)} °C</span></button>`).join('')}</div>` : '<p class="leeg">Nog geen hittegegevens</p>';

  // groenscore tegenover hitte
  const pts = met.map(b => ({ b, x: D3.resultaten.get(b.buurtcode)?.totaal, y: b.uhi })).filter(p => p.x != null);
  document.getElementById('hitteSpreiding').innerHTML = met.length ? hitteSpreiding(pts) : '<p class="leeg">Nog geen hittegegevens</p>';
  const knop = document.getElementById('hitteKaart');
  if (knop) { knop.hidden = !met.length; knop.textContent = D3.kleurOp === 'uhi' ? 'Kaart terug naar groenscore' : 'Buurten kleuren op hitte-eiland'; }
}

// Knop: de kaart kleuren op het hitte-eilandeffect (of terug naar de groenscore)
function bouwHitteDirect() {
  document.getElementById('paneel-hitte').addEventListener('click', e => {
    if (e.target.id !== 'hitteKaart') return;
    zetDashVinkje('d3KleurOp', D3.kleurOp === 'uhi' ? 'totaal' : 'uhi');
    if (!D3.tonen) zetDashVinkje('d3Tonen', true);
  });
}

bouwHitteDirect();

// #####################################################################
//
//   DEEL K: RESULTATEN HITTESTRESS UIT EEN EXTERNE HITTEKAART
//
//   Het dashboard vult het blok "Resultaten hittestress" met de gevoelstemperatuur (PET) uit een
//   externe kaart: de laag "Hittestress - Gevoelstemperatuur" van de
//   Provincie Zuid-Holland (geodata.zuid-holland.nl, instelling 17).
//   Per buurt rekent het dashboard de gemiddelde PET uit en welk deel van
//   het oppervlak sterke (≥ 35 °C) of extreme (≥ 41 °C) hittestress heeft.
//
//   Inlezen gaat op twee manieren:
//   1. WCS: de echte getallen (als de provincie de laag als WCS aanbiedt);
//   2. WMS: het kaartbeeld, waarbij elke kleur via de legenda van de dienst
//      wordt teruggerekend naar graden (klassen van 1 °C, dus ± 0,5 °C).
//   De uitkomsten zijn altijd als EXTERNE BRON gemarkeerd.
//
// #####################################################################

var PETX = { status: '', fout: '', info: null, wcsWerkt: null, kleuren: null, voortgang: '' };

// Legenda van de dienst (intervals: kleur i geldt tot de grens i). Reserve als de dienst geen legenda geeft.
const PETX_RESERVE_LEGENDA = [
  ['#954A86', 26.1], ['#9A76B0', 27.1], ['#98A0DC', 28.1], ['#90C3FC', 29.1], ['#8DD3F6', 30.1], ['#87E3F0', 31.1],
  ['#80F2E9', 32.1], ['#88FCDD', 33.1], ['#ACFDC8', 34.1], ['#C9FEB4', 35.1], ['#E1FD9F', 36.1], ['#FFFE72', 37.1],
  ['#FFED62', 38.1], ['#FFD952', 39.1], ['#FFC242', 40.1], ['#FFA833', 41.1], ['#FF8A23', 42.1], ['#FF6913', 43.1],
  ['#FF4404', 44.1], ['#E82E00', 45.1], ['#CB1E00', 46.1], ['#AE1100', 47.1], ['#900700', 48.1], ['#730000', 49.1],
];

const petxUrl = url => (PET_EXTERN.proxy ? PET_EXTERN.proxy + encodeURIComponent(url) : url);

// Kleur → graden: het midden van elk interval (de onderste klasse = "26 °C of lager")
async function petxLegenda() {
  if (PETX.kleuren) return PETX.kleuren;
  let paren = PETX_RESERVE_LEGENDA;
  try {
    const url = PET_EXTERN.wms + '?' + new URLSearchParams({ service: 'WMS', request: 'GetLegendGraphic', format: 'application/json', layer: PET_EXTERN.laag });
    const j = await haalJson(petxUrl(url));
    const e = j?.Legend?.[0]?.rules?.[0]?.symbolizers?.[0]?.Raster?.colormap?.entries;
    if (Array.isArray(e) && e.length > 3) paren = e.map(x => [x.color, parseFloat(x.quantity)]).filter(x => /^#[0-9a-f]{6}$/i.test(x[0]) && isFinite(x[1]));
  } catch { /* reserve gebruiken */ }
  PETX.kleuren = paren.map(([hex, q], i) => ({
    r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16),
    waarde: i === 0 ? Math.round(q - 0.1) : Math.round((q + paren[i - 1][1]) / 2 * 10) / 10,
  }));
  return PETX.kleuren;
}

// 1. WCS: echte getallen (null als de dienst de laag niet als WCS aanbiedt)
async function petxViaWcs([w, z, o, n], W, H) {
  if (PETX.wcsWerkt === false) return null;
  try {
    await laadGeoTiff();
    const url = PET_EXTERN.wcs + '?' + new URLSearchParams({
      service: 'WCS', version: '1.0.0', request: 'GetCoverage', coverage: `${PET_EXTERN.werkruimte}:${PET_EXTERN.laag}`,
      crs: 'EPSG:28992', bbox: [w, z, o, n].map(v => Math.round(v)).join(','), width: W, height: H, format: 'GeoTIFF',
    });
    const antwoord = await fetch(petxUrl(url), { priority: 'low' });
    if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
    const buf = await antwoord.arrayBuffer();
    const kop = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
    if (!((kop[0] === 0x49 && kop[1] === 0x49) || (kop[0] === 0x4d && kop[1] === 0x4d))) throw new Error('geen GeoTIFF');
    const img = await (await GeoTIFF.fromArrayBuffer(buf)).getImage();
    const [band] = await img.readRasters();
    const iw = img.getWidth(), ih = img.getHeight(), nodata = img.getGDALNoData();
    const uit = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const sy = Math.min(ih - 1, Math.floor(y * ih / H));
      for (let x = 0; x < W; x++) {
        const v = band[sy * iw + Math.min(iw - 1, Math.floor(x * iw / W))];
        uit[y * W + x] = v == null || !isFinite(v) || v === nodata || v < PET_EXTERN.min || v > PET_EXTERN.max ? NaN : v;
      }
    }
    PETX.wcsWerkt = true;
    return uit;
  } catch (e) {
    console.info('PET via WCS niet beschikbaar, verder via WMS:', e.message);
    PETX.wcsWerkt = false;
    return null;
  }
}

// 2. WMS: kaartbeeld in tegels ophalen en elke kleur terugrekenen naar graden
async function petxViaWms([w, z, o, n], W, H, cel, voortgang) {
  const kleuren = await petxLegenda();
  const cache = new Map();
  const naarWaarde = (r, g, b) => {
    const k = (r << 16) | (g << 8) | b;
    if (cache.has(k)) return cache.get(k);
    let best = NaN, afst = Infinity;
    for (const c of kleuren) {
      const d = (c.r - r) ** 2 + (c.g - g) ** 2 + (c.b - b) ** 2;
      if (d < afst) { afst = d; best = c.waarde; }
    }
    const v = afst <= PET_EXTERN.kleurMarge ** 2 ? best : NaN;   // te ver van de legenda (labels, randen): geen gegevens
    cache.set(k, v);
    return v;
  };
  const uit = new Float32Array(W * H).fill(NaN);
  const T = PET_EXTERN.tegelPx, nx = Math.ceil(W / T), ny = Math.ceil(H / T);
  for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
    voortgang?.(`tegel ${ty * nx + tx + 1} van ${nx * ny}`);
    const x0 = tx * T, y0 = ty * T, tw = Math.min(T, W - x0), th = Math.min(T, H - y0);
    const bbox = [w + x0 * cel, n - (y0 + th) * cel, w + (x0 + tw) * cel, n - y0 * cel];
    const url = PET_EXTERN.wms + '?' + new URLSearchParams({
      service: 'WMS', version: '1.1.1', request: 'GetMap', layers: PET_EXTERN.laag, styles: '', srs: 'EPSG:28992',
      bbox: bbox.join(','), width: tw, height: th, format: 'image/png', transparent: 'true', interpolations: 'nearest neighbor',
    });
    let antwoord;
    try { antwoord = await fetch(petxUrl(url), { priority: 'low' }); }
    catch { throw new Error('de kaartdienst van de provincie is niet bereikbaar vanuit deze pagina (netwerk of CORS, zie instelling 17: proxy)'); }
    if (!antwoord.ok) throw new Error(`kaartdienst gaf HTTP ${antwoord.status}`);
    const blob = await antwoord.blob();
    if (!/^image\/png/.test(blob.type)) throw new Error((await blob.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) || 'geen afbeelding');
    const bmp = await createImageBitmap(blob);
    const doek = document.createElement('canvas'); doek.width = tw; doek.height = th;
    const ctx = doek.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0, tw, th);
    const px = ctx.getImageData(0, 0, tw, th).data;
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const i = (y * tw + x) * 4;
      if (px[i + 3] < 128) continue;                                  // doorzichtig = geen gegevens
      uit[(y0 + y) * W + x0 + x] = naarWaarde(px[i], px[i + 1], px[i + 2]);
    }
  }
  return uit;
}

// Per buurt: gemiddelde PET, aandeel ≥ sterk en ≥ extreem, en de verdeling per graad (voor de hele gemeente)
async function berekenPetExtern(buurten, voortgang) {
  const vlakkenVan = g => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
  const rd = buurten.map(f => vlakkenVan(f.geometry).map(v => v.map(r => r.map(([x, y]) => naarRD(x, y)))));
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const vl of rd) for (const v of vl) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
  if (!isFinite(w)) throw new Error('geen buurtgrenzen');
  let cel = PET_EXTERN.celM;
  w = Math.floor(w / cel) * cel; z = Math.floor(z / cel) * cel; o = Math.ceil(o / cel) * cel; n = Math.ceil(n / cel) * cel;
  if ((o - w) * (n - z) / cel ** 2 > LIVE_MAX_CELLEN) cel = Math.ceil(Math.sqrt((o - w) * (n - z) / LIVE_MAX_CELLEN) / 5) * 5;
  const W = Math.ceil((o - w) / cel), H = Math.ceil((n - z) / cel);
  const ids = new Int32Array(W * H);
  rd.forEach((vl, i) => { for (const v of vl) vulVlak(ids, i + 1, v, w, n, cel, cel, W, H); });
  const bbox = [w, n - H * cel, w + W * cel, n];
  let r = await petxViaWcs(bbox, W, H), methode = 'wcs';
  if (!r) { r = await petxViaWms(bbox, W, H, cel, voortgang); methode = 'wms'; }
  // Bomenkaart op hetzelfde raster: PET onder boomkroon en in de zon (voor de doorrekening van vergroening)
  let kroon = null;
  try { kroon = await haalBomenkaart(bomenkaartLaag(), bbox, W, H); } catch (e) { console.info('Bomenkaart bij PET niet ingelezen:', e.message); }

  const nb = buurten.length + 1, { sterk, extreem } = PET_GRENZEN;
  const som = new Float64Array(nb), tel = new Float64Array(nb), telS = new Float64Array(nb), telE = new Float64Array(nb);
  const somK = new Float64Array(nb), telK = new Float64Array(nb), somO = new Float64Array(nb), telO = new Float64Array(nb);
  const graden = {};                                                 // hele gemeente: aantal cellen per graad
  for (let k = 0; k < W * H; k++) {
    const id = ids[k], v = r[k];
    if (!id || isNaN(v)) continue;
    som[id] += v; tel[id]++;
    if (v >= sterk) telS[id]++;
    if (v >= extreem) telE[id]++;
    const g = Math.round(v); graden[g] = (graden[g] || 0) + 1;
    if (kroon && kroon[k] >= 0) {
      if (kroon[k] >= LIVE_BOOMCEL_PCT) { somK[id] += v; telK[id]++; } else { somO[id] += v; telO[id]++; }
    }
  }
  const uit = { tijd: Date.now(), cel, methode, laag: PET_EXTERN.laag, graden, buurten: {} };
  buurten.forEach((f, i) => {
    const t = tel[i + 1];
    uit.buurten[f.properties.buurtcode] = t ? {
      gem: Math.round(som[i + 1] / t * 10) / 10,
      sterk: Math.round(telS[i + 1] / t * 1000) / 10,
      extreem: Math.round(telE[i + 1] / t * 1000) / 10,
      dekking: Math.round(t * cel * cel / 1e4 * 10) / 10,           // ha met een PET-waarde
      kroon: telK[i + 1] ? Math.round(somK[i + 1] / telK[i + 1] * 10) / 10 : null,   // gemiddeld onder boomkroon
      open: telO[i + 1] ? Math.round(somO[i + 1] / telO[i + 1] * 10) / 10 : null,    // gemiddeld in de zon
      nKroon: telK[i + 1], aandeelKroon: telK[i + 1] + telO[i + 1] ? Math.round(telK[i + 1] / (telK[i + 1] + telO[i + 1]) * 1000) / 1000 : null,
    } : null;
  });
  return uit;
}

function zetPetExtern(buurten, uit) {
  for (const f of buurten) {
    const u = uit.buurten[f.properties.buurtcode];
    f.properties.pet_ext = u?.gem ?? null;
    f.properties.pet_ext_sterk = u?.sterk ?? null;
    f.properties.pet_ext_extreem = u?.extreem ?? null;
    f.properties.pet_kroon = u?.kroon ?? null;
    f.properties.pet_open = u?.open ?? null;
    f.properties.pet_n_kroon = u?.nKroon ?? 0;
    f.properties.pet_aandeel_kroon = u?.aandeelKroon ?? null;
    f.properties.pet_dekking_ha = u?.dekking ?? null;
  }
  PETX.info = { tijd: uit.tijd, cel: uit.cel, methode: uit.methode, graden: uit.graden };
}

// Voor de gekozen gemeente: uit het geheugen van de browser of opnieuw berekenen (op de achtergrond)
async function petVoorGemeente(code, buurten, nr) {
  const sleutel = `petx2:${PET_EXTERN.laag}:${PET_EXTERN.celM}:${code}:${D3.cbsJaar || ''}`;
  const bewaard = leesOpslag(sleutel);
  if (bewaard?.buurten && Date.now() - bewaard.tijd < LIVE_BEWAAR_DAGEN * 864e5) {
    zetPetExtern(buurten, bewaard); PETX.status = 'ok'; renderPetExtern(); return;
  }
  PETX.status = 'bezig'; PETX.fout = ''; PETX.voortgang = ''; PETX.info = null;
  if (nr === D3.volgnummer) renderPetExtern();
  try {
    const uit = await berekenPetExtern(buurten, t => { if (nr === D3.volgnummer) { PETX.voortgang = t; renderPetExtern(); } });
    if (nr !== D3.volgnummer) return;
    if (!Object.values(uit.buurten).some(Boolean)) throw new Error('de kaart heeft geen waarden voor deze gemeente');
    zetPetExtern(buurten, uit);
    schrijfOpslag(sleutel, uit);
    PETX.status = 'ok';
  } catch (e) {
    if (nr !== D3.volgnummer) return;
    console.warn('Hittestress (externe kaart):', e);
    PETX.status = 'fout'; PETX.fout = e.message;
  }
  kleurBuurten();                                                   // kleuren en infovensters bijwerken
  renderD3();
}

// ---------------------------------------------------------------------
//  Weergave
// ---------------------------------------------------------------------
const PETX_KLASSEN = () => [
  { naam: 'weinig of lichte hittestress', kort: `< ${PET_GRENZEN.matig} °C`, van: -Infinity, tot: PET_GRENZEN.matig },
  { naam: 'matige hittestress', kort: `${PET_GRENZEN.matig}–${PET_GRENZEN.sterk} °C`, van: PET_GRENZEN.matig, tot: PET_GRENZEN.sterk },
  { naam: 'sterke hittestress', kort: `${PET_GRENZEN.sterk}–${PET_GRENZEN.extreem} °C`, van: PET_GRENZEN.sterk, tot: PET_GRENZEN.extreem },
  { naam: 'extreme hittestress', kort: `≥ ${PET_GRENZEN.extreem} °C`, van: PET_GRENZEN.extreem, tot: Infinity },
];
const petxKleur = v => schaalKleur(petWaarde(v));                      // doorlopend, zoals de kaart
// Vaste kleur per klasse (groen, oker, rood, donkerrood), voor de verdeling. De naam van de
// klasse staat er altijd bij. Kleurenblind modus: blauwgroen, oker, oranje, roestrood (deel Z).
const PETX_KLASSE_KLEUREN = ['#558c22', '#db9a02', '#b03719', '#6b1d0e'];
const petxKlasseKleur = v => PETX_KLASSE_KLEUREN[v >= PET_GRENZEN.extreem ? 3 : v >= PET_GRENZEN.sterk ? 2 : v >= PET_GRENZEN.matig ? 1 : 0];

// Hoeveel van het oppervlak per graad (kolommen), met de klassegrenzen
function petxVerdeling(graden) {
  const rij = Object.entries(graden || {}).map(([g, n]) => [+g, n]).sort((a, c) => a[0] - c[0]);
  const totaal = rij.reduce((s, x) => s + x[1], 0);
  if (!totaal) return '<p class="leeg">Geen waarden</p>';
  const g0 = Math.min(rij[0][0], PET_GRENZEN.matig - 2), g1 = Math.max(rij[rij.length - 1][0], PET_GRENZEN.extreem + 2);
  const { b: B, h: H, l: L, r: R, t: T, o: O } = GRAF;
  const n = g1 - g0 + 1, bw = (B - L - R) / n;
  const pct = Object.fromEntries(rij.map(([g, c]) => [g, c / totaal * 100]));
  const maxP = Math.max(...Object.values(pct)), boven = Math.ceil(maxP / 5) * 5 || 5;
  const Y = p => T + (1 - p / boven) * (H - T - O), X = g => L + (g - g0) * bw;
  const yt = [0, boven / 2, boven];
  const grens = (g, tekst) => `<line x1="${X(g)}" x2="${X(g)}" y1="${T}" y2="${H - O}" stroke="${GRAF.as}" stroke-dasharray="3 3"/><text x="${X(g) + 3}" y="${T + 9}" class="as">${tekst}</text>`;
  const kolommen = [];
  for (let g = g0; g <= g1; g++) {
    const p = pct[g] || 0;
    if (!p) continue;
    const y = Y(p), hgt = Math.max(1, H - O - y);
    kolommen.push(`<rect x="${(X(g - 0.5) + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${hgt.toFixed(1)}" rx="2" fill="${petxKlasseKleur(g)}"><title>${g} °C: ${dec(p, 1)}% van het oppervlak (${petKlasse(g)})</title></rect>`,
                   `<rect x="${X(g - 0.5)}" y="${T}" width="${bw}" height="${H - O - T}" fill="transparent"><title>${g} °C: ${dec(p, 1)}% van het oppervlak (${petKlasse(g)})</title></rect>`);
  }
  const xt = []; for (let g = Math.ceil(g0 / 5) * 5; g <= g1; g += 5) xt.push(g);
  return `<svg viewBox="0 0 ${B} ${H}" class="grafiek" role="img" aria-label="Verdeling van de gevoelstemperatuur over het oppervlak">
    ${yt.map(p => `<line x1="${L}" x2="${B - R}" y1="${Y(p)}" y2="${Y(p)}" stroke="${GRAF.raster}"/><text x="${L - 6}" y="${Y(p) + 3.5}" text-anchor="end" class="as">${dec(p, 0)}%</text>`).join('')}
    ${kolommen.join('')}
    ${grens(PET_GRENZEN.sterk - 0.5, 'sterk')}${grens(PET_GRENZEN.extreem - 0.5, 'extreem')}
    ${xt.map(g => `<text x="${X(g)}" y="${H - O + 15}" text-anchor="middle" class="as">${g}°</text>`).join('')}
    <text x="${B - R}" y="${H - 3}" text-anchor="end" class="as">gevoelstemperatuur (PET)</text>
  </svg>`;
}

// Klassen als één balk van 100 % met een legenda eronder
function petxKlassenBalk(graden) {
  const rij = Object.entries(graden || {}).map(([g, n]) => [+g, n]);
  const totaal = rij.reduce((s, x) => s + x[1], 0);
  if (!totaal) return '';
  const klassen = PETX_KLASSEN().map(k => ({ ...k, p: rij.filter(([g]) => g >= k.van && g < k.tot).reduce((s, x) => s + x[1], 0) / totaal * 100 }));
  return `<div class="petx-balk" role="img" aria-label="Aandeel van het oppervlak per klasse">${klassen.map((k, i) => k.p <= 0 ? '' :
      `<span style="width:${k.p.toFixed(2)}%;background:${PETX_KLASSE_KLEUREN[i]}" title="${esc(k.naam)} (${k.kort}): ${dec(k.p, 1)}%"></span>`).join('')}</div>
    <div class="petx-legenda">${klassen.map((k, i) => `<span><span class="vak" style="background:${PETX_KLASSE_KLEUREN[i]}"></span>${esc(k.kort)} <strong>${dec(k.p, 0)}%</strong> <span class="klein">${esc(k.naam)}</span></span>`).join('')}</div>`;
}

// Groenscore (x) tegenover gemiddelde PET (y)
function petxSpreiding(pts) {
  if (pts.length < 2) return '<p class="leeg">Te weinig buurten met zowel een groenscore als een gevoelstemperatuur</p>';
  const { b: B, h: H, l: L, r: R, t: T, o: O } = GRAF;
  const ys = pts.map(p => p.y), minY = Math.floor(Math.min(...ys) - 0.5), maxY = Math.ceil(Math.max(...ys) + 0.5);
  const X = x => L + x / 100 * (B - L - R), Y = y => T + (1 - (y - minY) / (maxY - minY || 1)) * (H - T - O);
  const stap = Math.max(1, Math.ceil((maxY - minY) / 4));
  const yt = []; for (let y = minY; y <= maxY; y += stap) yt.push(y);
  const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0), helling = sxx ? sxy / sxx : 0;
  const rc = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x));
  return `<svg viewBox="0 0 ${B} ${H}" class="grafiek" role="img" aria-label="Groenscore tegenover gevoelstemperatuur">
    ${yt.map(y => `<line x1="${L}" x2="${B - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="${GRAF.raster}"/><text x="${L - 6}" y="${Y(y) + 3.5}" text-anchor="end" class="as">${y}°</text>`).join('')}
    ${[0, 25, 50, 75, 100].map(x => `<text x="${X(x)}" y="${H - O + 15}" text-anchor="middle" class="as">${x}</text>`).join('')}
    <text x="${B - R}" y="${H - 3}" text-anchor="end" class="as">groenscore 3-30-300</text>
    <line x1="${X(x0)}" x2="${X(x1)}" y1="${Y(my + helling * (x0 - mx))}" y2="${Y(my + helling * (x1 - mx))}" stroke="${GRAF.as}" stroke-dasharray="3 3"/>
    ${pts.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="${petxKleur(p.y)}" stroke="white" stroke-width="1.5" data-buurt="${esc(p.b.buurtcode)}" style="cursor:pointer"><title>${esc(p.b.buurtnaam)}: groenscore ${dec(p.x, 0)}, PET ${dec(p.y, 1)} °C (${petKlasse(p.y)})</title></circle>`).join('')}
  </svg><div class="klein">Elke stip is een buurt (klik om erheen te gaan). Correlatie r = ${dec(rc, 2)}${Math.abs(rc) < 0.3 ? ' (zwak verband)' : rc < 0 ? ' (groenere buurten hebben minder hittestress)' : ' (groenere buurten hebben meer hittestress)'}.</div>`;
}

function petxBronHtml() {
  const m = PETX.info?.methode;
  return `<div class="extern-bron"><strong>Externe bron</strong> · ${esc(PET_EXTERN.organisatie)}, kaartlaag
    “${esc(PET_EXTERN.titel)}” (<a href="${esc(PET_EXTERN.info)}" target="_blank" rel="noopener">${esc(new URL(PET_EXTERN.wms).host)}</a>).
    Niet berekend door dit dashboard.${m ? ` Ingelezen via ${m === 'wcs' ? 'WCS (rasterwaarden)' : 'WMS (kleuren van de legenda teruggerekend naar graden, ± 0,5 °C)'}, cellen van ${PETX.info.cel} m, ${datumTijd(new Date(PETX.info.tijd).toISOString())}.` : ''}</div>`;
}

// Het blok "Resultaten hittestress" (bovenste deel): uitkomsten uit de externe hittekaart
function renderPetExtern() {
  const el = document.getElementById('hitteExtern');
  if (!el || !PETX) return;
  const optie = document.querySelector('#d3KleurOp option[value=petext]');
  const bs = D3.buurten.map(f => f.properties), met = bs.filter(b => b.pet_ext != null && hitteInScope(b));
  if (optie) optie.hidden = !bs.some(b => b.pet_ext != null);
  if (!PET_EXTERN_AAN) { el.innerHTML = ''; return; }
  if (PETX.status === 'bezig') { el.innerHTML = ''; return; }
  if (PETX.status === 'fout') { el.innerHTML = ''; return; }
  if (!met.length) { el.innerHTML = ''; return; }

  const gew = b => b.inwoners || 1, somI = met.reduce((s, b) => s + gew(b), 0);
  const gem = met.reduce((s, b) => s + b.pet_ext * gew(b), 0) / somI;
  const graden = PETX.info?.graden || {}, totaal = Object.values(graden).reduce((s, x) => s + x, 0) || 1;
  const aandeel = grens => Object.entries(graden).filter(([g]) => +g >= grens).reduce((s, x) => s + x[1], 0) / totaal * 100;
  let pSterk = aandeel(PET_GRENZEN.sterk), pExtreem = aandeel(PET_GRENZEN.extreem);
  if (hitteDeel()) {                                   // deel van de gemeente: uit de aandelen per buurt, gewogen naar het oppervlak met een waarde
    const opp = b => b.pet_dekking_ha || b.opp_land_ha || 1, so = met.reduce((s, b) => s + opp(b), 0) || 1;
    pSterk = met.reduce((s, b) => s + (b.pet_ext_sterk || 0) * opp(b), 0) / so;
    pExtreem = met.reduce((s, b) => s + (b.pet_ext_extreem || 0) * opp(b), 0) / so;
  }
  const inwSterk = met.filter(b => b.pet_ext >= PET_GRENZEN.sterk).reduce((s, b) => s + gew(b), 0) / somI * 100;
  const gesorteerd = [...met].sort((a, c) => c.pet_ext_sterk - a.pet_ext_sterk || c.pet_ext - a.pet_ext);
  const heetst = [...met].sort((a, c) => c.pet_ext - a.pet_ext)[0], koelst = [...met].sort((a, c) => a.pet_ext - c.pet_ext)[0];
  const tegel = (label, waarde, uitleg, kleur) =>
    `<div class="kpi"><div class="label">${label}</div><div class="waarde" style="color:${kleur ? donker(kleur) : 'inherit'}">${waarde}</div><div class="uitleg" title="${esc(uitleg)}">${esc(uitleg)}</div></div>`;

  let html = petxBronHtml();
  html += `<section class="kpis" aria-label="Kerncijfers gevoelstemperatuur">
    ${tegel('Gevoelstemperatuur', `${dec(gem, 1)} °C`, 'gemiddeld per inwoner', petxKleur(gem))}
    ${tegel(`Oppervlak ≥ ${PET_GRENZEN.sterk} °C`, `${dec(pSterk, 0)}%`, 'sterke of extreme hittestress', null)}
    ${tegel(`Oppervlak ≥ ${PET_GRENZEN.extreem} °C`, `${dec(pExtreem, 0)}%`, 'extreme hittestress', null)}
    ${tegel(`Inwoners, buurt ≥ ${PET_GRENZEN.sterk} °C`, `${dec(inwSterk, 0)}%`, 'buurtgemiddelde sterke hittestress', null)}
    ${hitteEen() ? tegel('Plek', hittePlek(heetst, 'pet_ext'), 'heetste van de gemeente (gevoelstemperatuur)', null)
                 : tegel('Heetste buurt', `${dec(heetst.pet_ext, 1)} °C`, heetst.buurtnaam, petxKleur(heetst.pet_ext))}
    ${hitteEen() ? '' : tegel('Koelste buurt', `${dec(koelst.pet_ext, 1)} °C`, koelst.buurtnaam, petxKleur(koelst.pet_ext))}
  </section>`;
  html += `<div class="knoppen"><button class="knopje" id="petxKaart">${D3.kleurOp === 'petext' ? 'Kaart terug naar groenscore' : 'Buurten kleuren op gevoelstemperatuur'}</button></div>`;
  if (!hitteDeel()) html += `<details class="sectie" open><summary>Hittestress over het oppervlak</summary>${petxKlassenBalk(graden)}${petxVerdeling(graden)}
    <div class="klein">Aandeel van het buurtoppervlak (waar de kaart een waarde heeft) per graad gevoelstemperatuur, voor alle ${met.length} buurten samen.</div></details>`;
  const top = gesorteerd.slice(0, 8);
  if (!hitteEen()) html += `<details class="sectie" open><summary>Buurten met de meeste hittestress <span class="aantal">(aandeel oppervlak ≥ ${PET_GRENZEN.sterk} °C)</span></summary>
    <div class="balken">${top.map(b => `<button class="balkrij" data-buurt="${esc(b.buurtcode)}" title="${esc(b.buurtnaam)}: ${dec(b.pet_ext_sterk, 0)}% ≥ ${PET_GRENZEN.sterk} °C, ${dec(b.pet_ext_extreem, 0)}% ≥ ${PET_GRENZEN.extreem} °C, gemiddeld ${dec(b.pet_ext, 1)} °C">
      <span class="naam">${esc(b.buurtnaam)}</span>
      <span class="spoor"><span class="vulling" style="width:${Math.min(100, b.pet_ext_sterk).toFixed(1)}%;background:${petxKleur(b.pet_ext)}"></span></span>
      <span class="getal">${dec(b.pet_ext_sterk, 0)}%</span></button>`).join('')}</div>
    <div class="klein">Balkkleur = gemiddelde gevoelstemperatuur van de buurt.</div></details>`;
  const pts = met.map(b => ({ b, x: D3.resultaten.get(b.buurtcode)?.totaal, y: b.pet_ext })).filter(p => p.x != null);
  if (!hitteEen()) html += `<details class="sectie" open><summary>Groenscore tegenover gevoelstemperatuur</summary>${petxSpreiding(pts)}</details>`;
  html += `<p class="klein">PET = <em>physiological equivalent temperature</em>: hoe warm het buiten aanvoelt op een warme zomerdag, door zon, schaduw, wind en luchttemperatuur.
    Klassen: matig vanaf ${PET_GRENZEN.matig} °C, sterk vanaf ${PET_GRENZEN.sterk} °C, extreem vanaf ${PET_GRENZEN.extreem} °C.
    De dienst geeft geen metadata (datum en weerscenario van de kaart): controleer die bij de provincie voordat je de cijfers in beleid gebruikt.</p>`;
  el.innerHTML = html;
}

function bouwPetExtern() {
  document.getElementById('paneel-hitte').addEventListener('click', e => {
    if (e.target.id !== 'petxKaart') return;
    zetDashVinkje('d3KleurOp', D3.kleurOp === 'petext' ? 'totaal' : 'petext');
    if (!D3.tonen) zetDashVinkje('d3Tonen', true);
  });
}

bouwPetExtern();

// #####################################################################
//
//   DEEL L: SNELHEID
//
//   Grotere gegevens (buurtgrenzen van het CBS, gemeentegrenzen) worden in
//   de browser bewaard met de Cache API. Die heeft veel meer ruimte dan
//   het gewone geheugen van de browser (localStorage, ± 5 MB). Lukt
//   bewaren niet (bijv. in een privévenster of op een adres zonder
//   https/localhost), dan haalt het dashboard alles gewoon opnieuw op.
//   De overige versnellingen staan op hun eigen plek (zoek op
//   "Snelheid" of "instelling 18").
//
// #####################################################################

const CACHE_ADRES = 'https://pzh-dashboard.bewaard/';

// Iets uit de Cache API lezen; null als het er niet is of ouder is dan "dagen"
async function uitCache(sleutel, dagen) {
  try {
    if (!('caches' in window)) return null;
    const c = await caches.open('pzh-dashboard');
    const r = await c.match(CACHE_ADRES + encodeURIComponent(sleutel));
    if (!r) return null;
    const tijd = Number(r.headers.get('x-bewaard'));
    if (!(Date.now() - tijd < dagen * 864e5)) return null;
    return await r.json();
  } catch { return null; }
}

// Iets in de Cache API bewaren (loopt op de achtergrond, fouten worden genegeerd)
async function naarCache(sleutel, waarde) {
  try {
    if (!('caches' in window)) return;
    const c = await caches.open('pzh-dashboard');
    await c.put(CACHE_ADRES + encodeURIComponent(sleutel), new Response(JSON.stringify(waarde),
      { headers: { 'Content-Type': 'application/json', 'x-bewaard': String(Date.now()) } }));
  } catch { /* niet bewaard: volgende keer opnieuw ophalen */ }
}

// #####################################################################
//
//   DEEL M: WONING DESELECTEREN
//
//   Een gekozen woning (cirkel van 30 m, looproute, pand en infovenster)
//   is op meerdere manieren weer weg te halen:
//   - rechtermuisknop op de kaart (een klik, zonder te slepen; rechts
//     slepen blijft in- en uitzoomen);
//   - de Esc-toets (niet tijdens typen in een invoerveld, behalve de zoekbalk);
//   - de knop "Woning wissen" in het blok Woning;
//   - het kruisje in de zoekbalk (zoekveld leegmaken);
//   - NIET de knop "×" in het tekstwolkje van de woning: die sluit alleen het wolkje,
//     de woning met de bomen blijft op de kaart (versie 03-12-2026 e).
//   Rechtsklik of Esc breekt ook de modus "Plek kiezen" af en sluit ook het
//   infovenster van een aangeklikt pand of een buurt. Op de kaart verschijnt
//   kort "Woning gedeselecteerd".
//
// #####################################################################

// Is er iets om te deselecteren? (een woning, de modus "Plek kiezen", of een geselecteerd pand of buurt)
function woningGekozen() {
  return !!(WONING.uitslag || WONING.punt || (WONING.ds && WONING.ds.entities.values.length) || woningModus || viewer.selectedEntity);
}

// Korte melding midden onder op de kaart
function kaartMelding(tekst) {
  let el = document.getElementById('kaartMelding');
  if (!el) {
    el = document.createElement('div');
    el.id = 'kaartMelding';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:absolute;left:50%;bottom:34px;transform:translateX(-50%);z-index:20;background:rgba(30,30,30,.85);color:#fff;' +
                       'padding:6px 12px;border-radius:14px;font:13px system-ui,sans-serif;pointer-events:none;transition:opacity .3s;opacity:0';
    viewer.container.appendChild(el);
  }
  el.textContent = tekst;
  el.style.opacity = '1';
  clearTimeout(kaartMelding.t);
  kaartMelding.t = setTimeout(() => { el.style.opacity = '0'; }, 1800);
}

// Woning (en de modus "Plek kiezen") wissen, het infovenster sluiten en de zoekbalk leegmaken
function deselecteerWoning(melding = true) {
  if (!woningGekozen()) return false;
  const wasWoning = !!(WONING.uitslag || WONING.punt || woningModus);
  woningModus = false;
  wisWoning();
  viewer.selectedEntity = undefined;              // ook het infovenster en de selectie van een pand of buurt
  const zoek = document.getElementById('d3Zoek');
  if (zoek) zoek.value = '';
  if (typeof zoekMelding === 'function') zoekMelding(melding && wasWoning ? 'Woning gedeselecteerd.' : '');
  if (melding) setTimeout(() => { const el = document.getElementById('d3ZoekMelding'); if (el?.textContent === 'Woning gedeselecteerd.') el.textContent = ''; }, 2500);
  if (melding) kaartMelding(wasWoning ? 'Woning gedeselecteerd' : 'Selectie opgeheven');
  if (typeof blijfTekenen === 'function') blijfTekenen();
  return true;
}

function bouwWoningDeselecteren() {
  // 1. rechtermuisknop op de kaart: indrukken en loslaten zonder te slepen (rechts slepen = zoomen).
  //    Ook Ctrl + klik (Mac) en een tik met twee vingers op een touchpad tellen als rechtsklik.
  //    Gevangen op de kaart zelf (capture), zodat Cesium er niet tussen kan zitten.
  const kaart = viewer.container;
  let rechtsStart = null;
  const isRechts = e => e.button === 2 || (e.button === 0 && e.ctrlKey);
  kaart.addEventListener('pointerdown', e => { rechtsStart = isRechts(e) ? { x: e.clientX, y: e.clientY } : null; }, true);
  kaart.addEventListener('pointerup', e => {
    if (!rechtsStart || !isRechts(e)) return;
    const gesleept = Math.hypot(e.clientX - rechtsStart.x, e.clientY - rechtsStart.y) > 6;
    rechtsStart = null;
    if (!gesleept && e.target.closest('canvas')) deselecteerWoning();
  }, true);
  // geen browsermenu op de kaart
  kaart.addEventListener('contextmenu', e => { if (e.target.closest('canvas')) e.preventDefault(); }, true);

  // 2. Esc-toets (ook als het infovenster de focus heeft: dat is een apart document)
  const escHandler = e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const t = e.target, typen = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (typen && t.id !== 'd3Zoek') return;
    // in de zoekbalk: eerst de suggestielijst sluiten (deel I), bij een tweede Esc de woning wissen
    if (t?.id === 'd3Zoek' && !document.getElementById('d3ZoekLijst').hidden) return;
    if (deselecteerWoning()) e.preventDefault();
  };
  document.addEventListener('keydown', escHandler);
  const iframe = viewer.infoBox?.frame;
  const koppelFrame = () => { try { iframe.contentDocument?.addEventListener('keydown', escHandler); } catch { /* ander domein */ } };
  if (iframe) { koppelFrame(); iframe.addEventListener('load', koppelFrame); }

  // 3. zoekbalk leegmaken met het kruisje (type="search" geeft dan een 'search'-gebeurtenis)
  const zoek = document.getElementById('d3Zoek');
  zoek?.addEventListener('search', () => { if (!zoek.value.trim()) deselecteerWoning(false); });

  // 4. het infovenster van de woning sluiten (×) = woning wissen
  let gewistUitWoning = false, vorige = null;
  viewer.selectedEntityChanged.addEventListener(nieuw => {
    gewistUitWoning = !!(vorige && nieuw === undefined && WONING.ds?.entities.contains(vorige));
    vorige = nieuw;
  });
  viewer.infoBox?.viewModel.closeClicked.addEventListener(() => {
    if (gewistUitWoning || (viewer.selectedEntity && WONING.ds?.entities.contains(viewer.selectedEntity))) deselecteerWoning(false);
  });
}

bouwWoningDeselecteren();

// #####################################################################
//
//   DEEL N: DOORREKENING EFFECT VAN VERGROENING
//
//   Het dashboard rekent zelf door wat extra boomkroon doet met de
//   gevoelstemperatuur (PET), per buurt. Er hoeft niets te worden
//   geïnstalleerd, gedraaid of geüpload.
//
//   Rekenmodel (transparant, per buurt):
//   1. Op elke cel van 10 m ligt de PET-kaart van de provincie over de
//      RIVM Bomenkaart. Per buurt is zo bekend hoe warm het gemiddeld is
//      onder boomkroon (P_kroon) en daarbuiten (P_open).
//   2. De gemiddelde PET van een buurt is dan
//         PET = f · P_kroon + (1 − f) · P_open,   f = deel onder kroon.
//   3. Extra kroon (m²) maakt een deel van de open ruimte schaduwrijk:
//         Δf   = extra kroon / oppervlak met een PET-waarde
//         ΔPET = −Δf · (P_open − P_kroon)
//      Δf kan niet groter worden dan de open ruimte die er is.
//   4. Heeft een buurt te weinig cellen onder kroon (VERGROEN_MIN_CELLEN),
//      dan geldt het verschil P_open − P_kroon van de hele gemeente.
//   Het model rekent alleen met de schaduw van bomen; verkoeling door
//   verdamping en het effect op de omgeving tellen niet mee. De uitkomst
//   is daardoor eerder te laag dan te hoog.
//   Zonder PET-kaart valt het dashboard terug op het verband tussen
//   kroonbedekking en het hitte-eilandeffect (RIVM) over de buurten.
//
// #####################################################################

var VERGROEN = { doel: 'norm' };

// Lineaire regressie y = a + b·x, met correlatie r (alleen voor de terugvaloptie)
function rechteLijn(pts) {
  const n = pts.length;
  if (n < 3) return null;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0);
  const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  if (!sxx || !syy) return null;
  return { n, b: sxy / sxx, a: my - sxy / sxx * mx, r: sxy / Math.sqrt(sxx * syy) };
}

// Extra kroon (procentpunt van het landoppervlak) per buurt voor het gekozen doel.
// "Kroonnorm halen": zoveel kroon erbij dat de boomkroon rond de woningen gemiddeld
// de norm haalt (de 30: binnen STRAAL_30_M; zonder die gegevens de buurt zelf).
function extraKroon(b) {
  if (b.kroon_pct == null) return null;
  if (VERGROEN.doel === 'norm') return Math.max(0, D3.norm.kroon - (b.kroon500_gem ?? b.kroon_pct));
  return Math.min(Number(VERGROEN.doel), Math.max(0, 100 - b.kroon_pct));
}

function berekenVergroening() {
  const bs = D3.buurten.map(f => f.properties).filter(b => b.kroon_pct != null && b.opp_land_ha > 1);
  const perBoom = D3.rekendata?.metadata?.instellingen?.kroon_per_boom_m2 || LIVE_KROON_PER_BOOM_M2;
  // verschil schaduw/zon voor de hele gemeente (gewogen naar het aantal cellen onder kroon)
  const metSchaduw = bs.filter(b => b.pet_kroon != null && b.pet_open != null && b.pet_n_kroon > 0);
  const nK = metSchaduw.reduce((s, b) => s + b.pet_n_kroon, 0);
  const verschilGem = nK ? metSchaduw.reduce((s, b) => s + (b.pet_open - b.pet_kroon) * b.pet_n_kroon, 0) / nK : null;
  const model = verschilGem != null && verschilGem > 0 ? 'schaduw' : 'verband';
  let lijn = null;
  if (model === 'verband') {
    lijn = rechteLijn(bs.filter(b => b.uhi != null).map(b => ({ x: b.kroon_pct, y: b.uhi })));
  }
  const rijen = bs.map(b => {
    const extra = extraKroon(b);
    const m2 = extra * b.opp_land_ha * 100;                         // procentpunt van ha naar m²
    let daling = null, eigen = false;
    if (model === 'schaduw' && b.pet_ext != null && b.pet_dekking_ha) {
      eigen = b.pet_n_kroon >= VERGROEN_MIN_CELLEN && b.pet_open > b.pet_kroon;
      const verschil = eigen ? b.pet_open - b.pet_kroon : verschilGem;
      const df = Math.min(m2 / (b.pet_dekking_ha * 1e4), 1 - (b.pet_aandeel_kroon ?? 0));
      daling = -Math.max(0, df) * verschil;
    } else if (model === 'verband' && lijn && lijn.b < 0 && Math.abs(lijn.r) >= VERGROEN_MIN_R && lijn.n >= VERGROEN_MIN_BUURTEN) {
      daling = lijn.b * extra;
    }
    return { b, extra, m2, bomen: Math.ceil(m2 / perBoom), daling, eigen };
  });
  return { model, verschilGem, lijn, rijen, perBoom };
}

function renderVergroening() {
  const el = document.getElementById('hitteEffect');
  if (!el) return;
  if (!D3.buurten.length) { el.innerHTML = '<p class="leeg">Buurten laden…</p>'; return; }
  const v = berekenVergroening();
  v.rijen = v.rijen.filter(r => hitteInScope(r.b));
  const sectie = document.getElementById('hitteEffectSectie');
  if (sectie) sectie.hidden = !v.rijen.length;          // zonder kroonbedekking per buurt geen blok (11-12-2026 b)
  if (!v.rijen.length) { el.innerHTML = ''; return; }
  const gew = r => r.b.inwoners || 1;
  const metDaling = v.rijen.filter(r => r.daling != null), somI = metDaling.reduce((s, r) => s + gew(r), 0);
  const daling = somI ? metDaling.reduce((s, r) => s + r.daling * gew(r), 0) / somI : null;
  const bomen = v.rijen.reduce((s, r) => s + r.bomen, 0), ha = v.rijen.reduce((s, r) => s + r.m2, 0) / 1e4;
  const maat = v.model === 'schaduw' ? 'PET' : 'hitte-eiland';
  const opties = [['norm', `Kroonnorm halen (gemiddeld ${D3.norm.kroon}% binnen ${STRAAL_30_M} m van de woningen)`], ['5', 'Overal +5 procentpunt kroon'], ['10', 'Overal +10 procentpunt kroon']];
  const tegel = (label, waarde, uitleg) => `<div class="kpi"><div class="label">${label}</div><div class="waarde">${waarde}</div><div class="uitleg" title="${esc(uitleg)}">${esc(uitleg)}</div></div>`;
  let html = `<label class="klein" for="vergroenDoel">Doel</label>
    <select id="vergroenDoel" style="margin:2px 0 8px;width:100%">${opties.map(([w, t]) => `<option value="${w}"${VERGROEN.doel === w ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  html += `<section class="kpis" aria-label="Effect van vergroening">
    ${tegel('Extra bomen', getal(bomen), `± ${v.perBoom} m² kroon per boom`)}
    ${tegel('Extra kroon', `${dec(ha, ha < 10 ? 1 : 0)} ha`, 'boomkroon erbij')}
    ${tegel(`Daling ${maat}`, daling == null ? '–' : `${dec(daling, 1)} °C`, daling == null ? 'niet te berekenen' : `gemiddeld per inwoner, ${hitteDeel() ? hitteScopeNaam() : 'hele gemeente'}`)}
    ${v.model === 'schaduw' ? tegel('Onder bomen', `${dec(v.verschilGem, 1)} °C koeler`, 'dan in de zon (PET, hele gemeente)')
                            : tegel('Buurten', `${getal(v.rijen.filter(r => r.extra > 0).length)} van ${getal(v.rijen.length)}`, 'krijgen extra kroon')}
  </section>`;
  const top = metDaling.filter(r => r.daling < 0).sort((a, c) => a.daling - c.daling).slice(0, 8);
  if (top.length) {
    const max = Math.max(0.1, ...top.map(r => -r.daling));
    html += `<div class="subkop" style="border:0;padding-top:4px;margin-top:6px">Grootste daling</div>
      <div class="balken">${top.map(r => `<button class="balkrij" data-buurt="${esc(r.b.buurtcode)}" title="${esc(r.b.buurtnaam)}: +${dec(r.extra, 1)} procentpunt kroon (± ${getal(r.bomen)} bomen), ${dec(r.daling, 1)} °C${v.model === 'schaduw' ? (r.eigen ? ' (eigen schaduwverschil)' : ' (schaduwverschil van de gemeente)') : ''}">
        <span class="naam">${esc(r.b.buurtnaam)}</span>
        <span class="spoor"><span class="vulling" style="width:${(-r.daling / max * 100).toFixed(1)}%;background:#1a9641"></span></span>
        <span class="getal">${dec(r.daling, 1)} °C</span></button>`).join('')}</div>`;
  } else if (v.rijen.every(r => !r.extra)) {
    html += '<p class="leeg">Alle buurten halen dit doel al.</p>';
  }
  html += v.model === 'schaduw'
    ? `<p class="klein">Doorgerekend per buurt: de gevoelstemperatuur onder boomkroon en in de zon (PET-kaart van de provincie over de RIVM Bomenkaart, cellen van 10 m).
       Extra kroon maakt een deel van de zonnige ruimte schaduwrijk. Alleen de schaduw telt mee, niet de verkoeling door verdamping: de echte daling is eerder groter.
       Bomen: ± ${v.perBoom} m² kroon per boom. De normen pas je aan op het tabblad 3-30-300.</p>`
    : `<p class="klein">Geen PET-kaart beschikbaar: indicatie uit het verband tussen kroonbedekking en het hitte-eilandeffect (RIVM) over de buurten
       ${v.lijn ? `(${dec(v.lijn.b, 3)} °C per procentpunt, r = ${dec(v.lijn.r, 2)})` : ''}. Bij een zwak verband geeft het dashboard geen daling.</p>`;
  el.innerHTML = html;
}

function bouwVergroening() {
  document.getElementById('paneel-hitte').addEventListener('change', e => {
    if (e.target.id !== 'vergroenDoel') return;
    VERGROEN.doel = e.target.value;
    renderVergroening();
  });
}

bouwVergroening();

// #####################################################################
//
//   DEEL O: PER WONING REKENEN EN PRIORITEIT
//
//   1. Waar wonen de mensen? Uit de CBS Vierkantstatistieken (vierkanten
//      van 100 bij 100 m, PDOK) haalt het dashboard per vierkant het aantal
//      woningen en 65-plussers. Daarmee tellen de 3 en de 300 per woning:
//      elke rastercel telt mee naar het aantal woningen in zijn vierkant.
//      Een park of bedrijventerrein zonder woningen telt dus niet meer mee.
//      Lukt het ophalen niet, dan telt het dashboard per buurtoppervlak,
//      zoals voorheen (dat staat er dan bij).
//   2. Prioriteit: in welke buurten levert vergroening het meest op?
//      Score 0 tot 100, het gemiddelde van vier onderdelen, elk geschaald
//      van de laagste (0) tot de hoogste (100) buurt in de gemeente:
//      - groentekort  : 100 min de groenscore;
//      - hitte        : gevoelstemperatuur (provincie), anders het
//                       hitte-eilandeffect (RIVM);
//      - drukte       : inwoners per hectare land;
//      - kwetsbaar    : aandeel 65-plussers (CBS-vierkanten).
//      Ontbreekt een onderdeel, dan telt het gemiddelde van de andere.
//
// #####################################################################

var WONINGEN = { code: null, jaar: null, kaart: null, ouderen: null, inwoners: null, status: '', fout: '' };

const vierkantSleutel = (x, y) => `${Math.floor(x / 100)},${Math.floor(y / 100)}`;

// Vierkanten van 100 m voor een gemeente ophalen (met geheugen in de browser)
async function haalVierkanten(code, buurten, nr) {
  WONINGEN = { code, jaar: null, kaart: null, ouderen: null, inwoners: null, status: 'bezig', fout: '' };
  try {
    let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
    for (const f of buurten) {
      const vlakken = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
      for (const v of vlakken) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
    }
    if (!isFinite(w)) throw new Error('geen buurtgrenzen');
    const sleutel = `vierkanten:${code}`;
    let data = await uitCache(sleutel, VIERKANT_BEWAAR_DAGEN);
    if (!data) {
      const nu = new Date().getFullYear();
      for (let jaar = nu - 1; jaar >= nu - 4 && !data; jaar--) {
        const basis = `${VIERKANT_API}/collections/vierkant100/items?f=json&limit=1000&jaarcode=${jaar}&bbox=${[w, z, o, n].map(v => v.toFixed(5)).join(',')}`;
        const proef = await haalJson(basis.replace('limit=1000', 'limit=1'), 1).catch(() => null);
        if (!proef?.features?.length) continue;
        const fs = await ogcAlle(basis);
        const num = v => (v == null || v === "" || isNaN(+v) ? null : +v);
        const rijen = [];
        for (const f of fs) {
          const p = f.properties, m = /^E(\d+)N(\d+)$/.exec(p.crs28992res100m || '');
          if (!m) continue;
          // CBS: -99997 = geheim (weinig woningen), andere negatieve waarden = onbekend
          const won = num(p.aantal_woningen), inw = num(p.aantal_inwoners), oud = num(p.aantal_inwoners_65_jaar_en_ouder);
          rijen.push([+m[1], +m[2], won === -99997 ? 2 : Math.max(0, won ?? 0), inw === -99997 ? 3 : Math.max(0, inw ?? 0), oud == null || oud < 0 ? null : oud]);
        }
        if (rijen.length) data = { jaar, rijen };
      }
      if (!data) throw new Error('geen CBS-vierkanten gevonden');
      naarCache(sleutel, data);
    }
    if (nr !== D3.volgnummer) return;
    const kaart = new Map(), ouderen = new Map(), inwoners = new Map();
    for (const [e, nn, won, inw, oud] of data.rijen) {
      const k = `${e},${nn}`;
      if (won > 0) kaart.set(k, won);
      if (inw > 0) inwoners.set(k, inw);
      if (oud != null) ouderen.set(k, oud);
    }
    Object.assign(WONINGEN, { jaar: data.jaar, kaart, ouderen, inwoners, status: 'ok' });
  } catch (e) {
    if (nr !== D3.volgnummer) return;
    console.warn('CBS-vierkanten:', e);
    Object.assign(WONINGEN, { status: 'fout', fout: e.message, kaart: null });
  }
}

// Gewicht van een rastercel (RD-middelpunt x, y; celmaat in m): het deel van de woningen van zijn
// vierkant. null = geen vierkanten geladen (dan telt het oppervlak).
function celGewicht(x, y, cel) {
  if (!WONINGEN.kaart) return null;
  const won = WONINGEN.kaart.get(vierkantSleutel(x, y));
  return won ? won * cel * cel / 1e4 : 0;
}
const perWoning = () => !!WONINGEN.kaart;

// 65-plussers en inwoners per buurt (vierkant telt mee bij de buurt waarin zijn middelpunt ligt)
function ouderenPerBuurt(buurten) {
  if (!WONINGEN.ouderen || !WONINGEN.inwoners) return;
  const rd = buurten.map(f => {
    const vlakken = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
    const r = vlakken.map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y))));
    let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
    for (const v of r) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
    return { r, bb: [w, z, o, n], oud: 0, inw: 0 };
  });
  for (const [k, inw] of WONINGEN.inwoners) {
    const [e, nn] = k.split(',').map(Number), x = e * 100 + 50, y = nn * 100 + 50;
    const b = rd.find(b => x >= b.bb[0] && x <= b.bb[2] && y >= b.bb[1] && y <= b.bb[3] && binnenRD(x, y, b.r));
    if (!b) continue;
    b.inw += inw; b.oud += WONINGEN.ouderen.get(k) || 0;
  }
  buurten.forEach((f, i) => { f.properties.pct_65plus = rd[i].inw >= 50 ? Math.round(rd[i].oud / rd[i].inw * 1000) / 10 : null; });
}

// ---------------------------------------------------------------------
//  Prioriteit
// ---------------------------------------------------------------------
function berekenPrioriteit() {
  const bs = D3.buurten.map(f => f.properties);
  const hitteVeld = bs.filter(b => b.pet_ext != null).length >= 3 ? 'pet_ext' : 'uhi';
  const delen = [
    { sleutel: 'groen', naam: 'groentekort', waarde: b => { const t = D3.resultaten.get(b.buurtcode)?.totaal; return t == null ? null : 100 - t; } },
    { sleutel: 'hitte', naam: hitteVeld === 'pet_ext' ? 'gevoelstemperatuur' : 'hitte-eiland', waarde: b => b[hitteVeld] ?? null },
    { sleutel: 'drukte', naam: 'inwoners per ha', waarde: b => (b.inwoners && b.opp_land_ha ? b.inwoners / b.opp_land_ha : null) },
    { sleutel: 'kwetsbaar', naam: '65-plussers', waarde: b => b.pct_65plus ?? null },
  ];
  for (const d of delen) {
    const v = bs.map(d.waarde).filter(x => x != null);
    d.min = Math.min(...v); d.max = Math.max(...v); d.aantal = v.length;
  }
  const actief = delen.filter(d => d.aantal >= 3 && d.max > d.min && (D3.prioDelen?.[d.sleutel] ?? true));
  for (const b of bs) {
    const scores = {};
    let som = 0, tel = 0;
    for (const d of actief) {
      const v = d.waarde(b);
      if (v == null) continue;
      scores[d.sleutel] = (v - d.min) / (d.max - d.min) * 100;
      som += scores[d.sleutel]; tel++;
    }
    b.prioriteit = tel >= Math.min(2, actief.length) && tel ? Math.round(som / tel) : null;
    b.prio_delen = scores;
  }
  return { delen, actief };
}

const prioWaarde = p => (p == null ? null : 1 - p / 100);         // hoge prioriteit = rood

function renderPrioriteit() {
  const el = document.getElementById('hittePrio');
  if (!el) return;
  if (!D3.buurten.length) { el.innerHTML = '<p class="leeg">Buurten laden…</p>'; return; }
  const { delen, actief } = berekenPrioriteit();
  const optie = document.querySelector('#d3KleurOp option[value=prioriteit]');
  if (optie) optie.hidden = false;
  const bs = D3.buurten.map(f => f.properties).filter(b => b.prioriteit != null && hitteInScope(b)).sort((a, c) => c.prioriteit - a.prioriteit);
  const vinkjes = delen.map(d => `<label class="klein" style="white-space:nowrap" title="${d.aantal < 3 ? 'Nog geen gegevens' : ''}">
      <input type="checkbox" data-prio="${d.sleutel}" ${(D3.prioDelen?.[d.sleutel] ?? true) ? 'checked' : ''} ${d.aantal < 3 ? 'disabled' : ''}> ${esc(d.naam)}</label>`).join('');
  const kleur = p => schaalKleur(prioWaarde(p));
  const top = bs.slice(0, 10);
  el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:2px 12px;margin-bottom:6px">${vinkjes}</div>
    <div class="knoppen"><button class="knopje" id="prioKaart">${D3.kleurOp === 'prioriteit' ? 'Kaart terug naar groenscore' : 'Buurten kleuren op prioriteit'}</button></div>
    ${top.length ? `<div class="balken">${top.map(b => `<button class="balkrij" data-buurt="${esc(b.buurtcode)}"
        title="${esc(b.buurtnaam)}: prioriteit ${b.prioriteit} (${actief.map(d => `${d.naam} ${b.prio_delen[d.sleutel] == null ? '–' : Math.round(b.prio_delen[d.sleutel])}`).join(', ')})">
        <span class="naam">${esc(b.buurtnaam)}</span>
        <span class="spoor"><span class="vulling" style="width:${b.prioriteit}%;background:${kleur(b.prioriteit)}"></span></span>
        <span class="getal">${b.prioriteit}</span></button>`).join('')}</div>` : '<p class="leeg">Nog te weinig gegevens.</p>'}
    <p class="klein">Prioriteit van 0 tot 100: het gemiddelde van ${actief.map(d => d.naam).join(', ') || 'de aangevinkte onderdelen'},
      elk geschaald van de laagste (0) tot de hoogste (100) buurt in deze gemeente. Beweeg over een buurt voor de onderdelen.
      ${delen.find(d => d.sleutel === 'kwetsbaar').aantal < 3 ? '65-plussers: CBS-vierkanten nog niet geladen.' : `65-plussers: CBS-vierkanten ${WONINGEN.jaar}.`}</p>`;
}

function bouwPrioriteit() {
  const paneel = document.getElementById('paneel-hitte');
  paneel.addEventListener('change', e => {
    const s = e.target.dataset?.prio;
    if (!s) return;
    D3.prioDelen = { ...(D3.prioDelen || {}), [s]: e.target.checked };
    renderPrioriteit();
    if (D3.kleurOp === 'prioriteit') kleurBuurten();
  });
  paneel.addEventListener('click', e => {
    if (e.target.id !== 'prioKaart') return;
    zetDashVinkje('d3KleurOp', D3.kleurOp === 'prioriteit' ? 'totaal' : 'prioriteit');
    if (!D3.tonen) zetDashVinkje('d3Tonen', true);
  });
}

bouwPrioriteit();

// #####################################################################
//
//   DEEL P: WIJK KIEZEN EN BUURT ZOEKEN
//
//   Onder de gemeente staan twee velden:
//   - Wijk: alle wijken van de gemeente (CBS). Kies je een wijk, dan gaan
//     de kerncijfers, de verdeling, de buurten met de laagste score en de
//     grafieken alleen over de buurten in die wijk. Op de kaart vallen de
//     andere buurten weg (grijs) en de kaart zoomt naar de wijk.
//   - Buurt: zoek op naam. De lijst toont alleen de buurten van de gekozen
//     wijk (of alle buurten als er geen wijk is gekozen). Kies je een
//     buurt, dan vliegt de kaart erheen en de buurt verschijnt bovenin het
//     dashboard (deel S).
//   Aangepast door: deel V (het wijkveld is een zoekveld; de verborgen
//   keuzelijst #d3Wijk houdt de gekozen wijk bij).
//
// #####################################################################

var WIJK = { lijst: [], gemeente: null, items: [], actief: -1 };

// Buurten waar de cijfers over gaan: de gekozen wijk, of de hele gemeente
function gefilterdeBuurten() {
  return D3.wijk ? D3.buurten.filter(f => f.properties.wijkcode === D3.wijk) : D3.buurten;
}
const inGekozenWijk = b => !D3.wijk || b.wijkcode === D3.wijk;
const wijkNaam = code => WIJK.lijst.find(w => w.code === code)?.naam || code;

// Wijknamen van CBS (de buurten hebben alleen een wijkcode); bewaard in de browser
async function laadWijken(code, buurten, nr) {
  WIJK.gemeente = code;
  const telling = new Map();
  for (const f of buurten) { const c = f.properties.wijkcode; if (c) telling.set(c, (telling.get(c) || 0) + 1); }
  // eerst de codes (meteen bruikbaar), daarna de namen
  WIJK.lijst = [...telling].map(([c, n]) => ({ code: c, naam: `Wijk ${c.slice(-2)}`, n }));
  vulWijkKeuze();
  try {
    const jaar = buurten[0]?.properties.cbs_jaar || D3.cbsJaar;
    const sleutel = `wijken:${code}:${jaar}`;
    let namen = await uitCache(sleutel, 30);
    if (!namen) {
      const fs = await ogcAlle(`${CBS_API.replace('{jaar}', jaar)}/collections/wijken/items?f=json&limit=1000&gemeentecode=${encodeURIComponent(code)}`,
                               f => f.properties.gemeentecode === code);
      namen = fs.filter(f => f.properties.gemeentecode === code).map(f => [f.properties.wijkcode, f.properties.wijknaam]);
      if (namen.length) naarCache(sleutel, namen);
    }
    if (nr !== D3.volgnummer) return;
    const naamVan = new Map(namen);
    for (const w of WIJK.lijst) if (naamVan.get(w.code)) w.naam = naamVan.get(w.code);
  } catch (e) {
    console.info('Wijknamen niet opgehaald:', e.message);
  }
  if (nr !== D3.volgnummer) return;
  vulWijkKeuze();
  renderD3();
}

function vulWijkKeuze() {
  const keuze = document.getElementById('d3Wijk');
  if (!keuze) return;
  const lijst = [...WIJK.lijst].sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
  keuze.innerHTML = `<option value="">Alle wijken (${lijst.length})</option>` +
    lijst.map(w => `<option value="${esc(w.code)}">${esc(w.naam)} (${w.n} ${w.n === 1 ? 'buurt' : 'buurten'})</option>`).join('');
  keuze.value = D3.wijk || '';
  keuze.disabled = !lijst.length;
  if (typeof werkWijkVeldBij === 'function') werkWijkVeldBij();   // zoekveld bijwerken (deel V)
}

// Wijk kiezen: cijfers en kaart over die wijk, kaart erheen
function kiesWijk(code) {
  D3.wijk = code || '';
  if (typeof werkWijkVeldBij === 'function') werkWijkVeldBij();
  const zoek = document.getElementById('d3BuurtZoek');
  if (zoek) { zoek.value = ''; zoek.placeholder = D3.wijk ? `Zoek een buurt in ${wijkNaam(D3.wijk)}` : 'Zoek een buurt in de gemeente'; }
  herbereken();
  renderD3();
  const ents = gefilterdeBuurten().flatMap(f => D3.entiteiten.get(f.properties.buurtcode) || []);
  if (ents.length) viewer.flyTo(D3.wijk ? ents : D3.ds, { duration: 1.2 });
}

// ---------------------------------------------------------------------
//  Buurt zoeken (keuzelijst met typen, zoals de zoekbalk voor woningen)
// ---------------------------------------------------------------------
function buurtSuggesties(tekst) {
  const t = tekst.trim().toLowerCase();
  return gefilterdeBuurten().map(f => f.properties)
    .filter(b => !t || (b.buurtnaam || '').toLowerCase().includes(t) || (!D3.wijk && wijkNaam(b.wijkcode).toLowerCase().includes(t)))
    .sort((a, b) => {
      const pa = (a.buurtnaam || '').toLowerCase().startsWith(t) ? 0 : 1, pb = (b.buurtnaam || '').toLowerCase().startsWith(t) ? 0 : 1;
      return pa - pb || (a.buurtnaam || '').localeCompare(b.buurtnaam || '', 'nl');
    })
    .slice(0, 50);
}

function toonBuurtSuggesties() {
  const lijst = document.getElementById('d3BuurtLijst'), veld = document.getElementById('d3BuurtZoek');
  lijst.innerHTML = WIJK.items.map((b, i) => {
    const r = D3.resultaten.get(b.buurtcode);
    return `<li role="option" id="d3Buurt-${i}" data-i="${i}" aria-selected="${i === WIJK.actief}">
      <span class="stip" style="background:${schaalKleur(r?.totaal == null ? null : r.totaal / 100)}"></span>${esc(b.buurtnaam)}
      ${D3.wijk ? '' : `<span class="klein"> · ${esc(wijkNaam(b.wijkcode))}</span>`}</li>`;
  }).join('');
  lijst.hidden = !WIJK.items.length;
  veld.setAttribute('aria-expanded', String(!lijst.hidden));
  veld.setAttribute('aria-activedescendant', WIJK.actief >= 0 ? `d3Buurt-${WIJK.actief}` : '');
}

function kiesBuurtUitLijst(b) {
  WIJK.items = []; WIJK.actief = -1; toonBuurtSuggesties();
  document.getElementById('d3BuurtZoek').value = b.buurtnaam;
  toonBuurt(b.buurtcode);
}

function bouwWijkKeuze() {
  document.getElementById('d3Wijk').addEventListener('change', e => kiesWijk(e.target.value));
  const veld = document.getElementById('d3BuurtZoek'), lijst = document.getElementById('d3BuurtLijst');
  const toon = () => { WIJK.items = buurtSuggesties(veld.value); WIJK.actief = WIJK.items.length ? 0 : -1; toonBuurtSuggesties(); };
  veld.addEventListener('input', toon);
  veld.addEventListener('focus', toon);
  veld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!WIJK.items.length) return;
      e.preventDefault();
      WIJK.actief = (WIJK.actief + (e.key === 'ArrowDown' ? 1 : -1) + WIJK.items.length) % WIJK.items.length;
      toonBuurtSuggesties();
      document.getElementById(`d3Buurt-${WIJK.actief}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (WIJK.items[WIJK.actief]) kiesBuurtUitLijst(WIJK.items[WIJK.actief]);
    } else if (e.key === 'Escape') {
      e.preventDefault();                                   // niet ook de woning wissen
      WIJK.items = []; toonBuurtSuggesties();
    }
  });
  lijst.addEventListener('mousedown', e => {
    const li = e.target.closest('[data-i]');
    if (li) { e.preventDefault(); kiesBuurtUitLijst(WIJK.items[+li.dataset.i]); }
  });
  veld.addEventListener('blur', () => setTimeout(() => { WIJK.items = []; toonBuurtSuggesties(); }, 150));
}

bouwWijkKeuze();

// Tellen de 3 en de 300 per woning (CBS-vierkanten) of per oppervlak?
function telt3PerWoning() { return D3.bomenBron !== 'live' || D3.liveInfo?.gewicht === 'woningen'; }
function telt300PerWoning() {
  return D3.parkMethode === 'route' && D3.netStatus === 'ok' ? D3.netInfo?.gewicht === 'woningen' : PARKEN.laatste?.gewicht === 'woningen';
}

// #####################################################################
//
//   DEEL Q: RUSTIGER KAARTBEELD
//
//   - Labels per buurt verschijnen pas als je inzoomt (instelling
//     LABEL_ZICHTBAAR_TOT). Overlappen twee labels, dan blijft het label
//     van de buurt met de meeste inwoners staan en valt het andere weg.
//     Na elke camerabeweging wordt dat opnieuw bepaald.
//   - De boomkronen staan bij het openen uit en worden alleen getekend
//     binnen de gekozen gemeente (rechthoek om de buurten).
//   - Legenda onderaan op de kaart, die meeverandert met "Kleur op".
//   - Knop Bovenaanzicht in de knoppenbalk rechtsboven: recht van boven op
//     de gemeente of de gekozen wijk kijken, nog een keer: terug naar schuin.
//   - Zolang de looproutes worden berekend is de 300 voorlopig (hemelsbreed):
//     in de labels met ≈ en schuine strepen, in de kerncijfers met ≈.
//   - Knop A+ in de kop van het dashboard: grotere letters (3 standen).
//
// #####################################################################

// Is de 300 nog voorlopig? (looproutes worden berekend, tot die tijd hemelsbreed)
function voorlopig300() {
  return D3.afstandVeld === 'top10nl' && D3.parkMethode === 'route' && D3.netStatus === 'bezig';
}

// Rechthoek (graden) om een reeks buurten; null als er geen geometrie is
function buurtRechthoek(features) {
  let w = 180, s = 90, o = -180, n = -90;
  const loop = c => {
    if (typeof c[0] === 'number') { if (c[0] < w) w = c[0]; if (c[0] > o) o = c[0]; if (c[1] < s) s = c[1]; if (c[1] > n) n = c[1]; }
    else for (const d of c) loop(d);
  };
  for (const f of features || []) if (f.geometry?.coordinates) loop(f.geometry.coordinates);
  return w <= o ? Cesium.Rectangle.fromDegrees(w, s, o, n) : null;
}
// Rechthoek iets groter maken (fractie van de breedte en hoogte aan elke kant)
function rechthoekRuimer(r, fx, fy) {
  const dx = (r.east - r.west) * fx, dy = (r.north - r.south) * fy;
  return new Cesium.Rectangle(r.west - dx, r.south - dy, r.east + dx, r.north + dy);
}

// ---------------------------------------------------------------------
//  1. Labels: alleen ingezoomd, en overlappende labels vallen weg
// ---------------------------------------------------------------------
var LABEL_MARGE = 3;                                    // pixels lucht tussen twee labels
function labelSchaal(afstand) {                           // zelfde verloop als scaleByDistance van de labels
  const t = Cesium.Math.clamp((afstand - 1000) / (20000 - 1000), 0, 1);
  return 1.2 + t * (0.7 - 1.2);
}
var Q = { labelsTeVer: false, ontwarGepland: false };   // var: functies kunnen al eerder worden aangeroepen
function ontwarLabels() {
  if (!Q || !d3LabelDs) return;
  Q.ontwarGepland = false;
  const scene = viewer.scene, cam = scene.camera, oog = cam.positionWC;
  const breed = scene.canvas.clientWidth, hoog = scene.canvas.clientHeight;
  const occluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84, oog);
  const naar = new Cesium.Cartesian3();
  const kandidaten = [];
  let aantal = 0, teVer = 0;
  for (const e of d3LabelDs.entities.values) {
    if (!e._pos) continue;
    aantal++;
    const afstand = Cesium.Cartesian3.distance(oog, e._pos);
    let zicht = afstand <= LABEL_ZICHTBAAR_TOT;
    if (!zicht) teVer++;
    let vak = null;
    if (zicht) {
      Cesium.Cartesian3.subtract(e._pos, oog, naar);
      const xy = Cesium.Cartesian3.dot(naar, cam.directionWC) > 0 && occluder.isPointVisible(e._pos)
        ? Cesium.SceneTransforms.worldToWindowCoordinates(scene, e._pos) : null;
      if (!xy) zicht = false;
      else {
        const k = labelSchaal(afstand), w = e._breedte * k, h = e._hoogte * k;
        vak = { x1: xy.x - w / 2 - LABEL_MARGE, x2: xy.x + w / 2 + LABEL_MARGE, y1: xy.y - h - LABEL_MARGE, y2: xy.y + LABEL_MARGE };
        if (vak.x2 < 0 || vak.x1 > breed || vak.y2 < 0 || vak.y1 > hoog) zicht = false;   // buiten beeld
      }
    }
    if (zicht) kandidaten.push({ e, vak, prio: (viewer.selectedEntity?.name === e.name ? 1e9 : 0) + (e._prio || 0) });
    else if (e.show) e.show = false;
  }
  // de buurt met de meeste inwoners (of de geselecteerde buurt) gaat voor
  kandidaten.sort((a, b) => b.prio - a.prio);
  const geplaatst = [];
  for (const k of kandidaten) {
    const v = k.vak;
    const vrij = !geplaatst.some(g => v.x1 < g.x2 && v.x2 > g.x1 && v.y1 < g.y2 && v.y2 > g.y1);
    if (vrij) geplaatst.push(v);
    if (k.e.show !== vrij) k.e.show = vrij;
  }
  const teVerNu = D3.labels && aantal > 0 && teVer === aantal;
  if (teVerNu !== Q.labelsTeVer) { Q.labelsTeVer = teVerNu; werkKaartLegendaBij(); }
  scene.requestRender();
}
function planOntwarLabels() {
  if (!Q || Q.ontwarGepland) return;
  Q.ontwarGepland = true;
  requestAnimationFrame(ontwarLabels);
}
viewer.camera.percentageChanged = 0.05;
viewer.camera.changed.addEventListener(planOntwarLabels);
viewer.camera.moveEnd.addEventListener(planOntwarLabels);
window.addEventListener('resize', planOntwarLabels);

// ---------------------------------------------------------------------
//  2. Boomkronen alleen binnen de gekozen gemeente
// ---------------------------------------------------------------------
function boomkroonGebied() {
  const r = D3.ds && D3.buurten?.length ? buurtRechthoek(D3.buurten) : null;
  return r ? rechthoekRuimer(r, 0.01, 0.01) : null;
}

// ---------------------------------------------------------------------
//  3. Legenda onderaan op de kaart
// ---------------------------------------------------------------------
var KAART_LEGENDA_DICHT = 'kaart-legenda-dicht';
function werkKaartLegendaBij() {
  const doos = document.getElementById('kaartLegenda');
  if (!doos || !Q) return;
  const zichtbaar = !!(D3.ds && D3.tonen && D3.resultaten?.size);
  doos.hidden = !zichtbaar;
  if (!zichtbaar) return;
  const dicht = !!leesOpslag(KAART_LEGENDA_DICHT);
  doos.classList.toggle('dicht', dicht);
  const n = D3.norm, kleurOp = D3.kleurOp;
  const heet = ['uhi', 'petext'].includes(kleurOp);
  const [laag, hoog] = kleurOp === 'prioriteit' ? ['hoge prioriteit', 'lage prioriteit'] : heet ? ['heet', 'koel']
    : kleurOp === 'hoogte' ? ['lage bomen', 'hoge bomen'] : ['niet groen', 'zeer groen'];
  const labels = klasseLabels(kleurOp, n);
  document.getElementById('kaartLegendaTitel').textContent = legendaUitleg(kleurOp, n) + (D3.wijk ? ` · ${wijkMetWoord(wijkNaam(D3.wijk))}` : '');
  document.getElementById('kaartLegendaInhoud').innerHTML =
    `<div class="schaal">${KLEURKLASSEN.map((k, i) =>
      `<div class="stap" title="${esc(labels[i])}"><span class="vak" style="background:${k.kleur}"></span><span class="tekst">${esc(labels[i])}</span></div>`).join('')}
      <div class="stap geen" title="geen gegevens"><span class="vak" style="background:${KLEUR_GEEN_DATA}"></span><span class="tekst">geen</span></div></div>
     <div class="uiteinden"><span>← ${laag}</span><span>${hoog} →</span></div>`;
  const hints = [];
  if (voorlopig300() && ['totaal', 'selectie', 'park'].includes(kleurOp))
    hints.push('<span class="streep"></span> 300 nog voorlopig (hemelsbreed): looproutes worden berekend');
  else if (voorlopig300() && D3.labels && D3.onderdelen.park)
    hints.push('<span class="streep"></span> 300 in de labels nog voorlopig (hemelsbreed)');
  if (ZICHT.status === 'bezig' && (D3.onderdelen.bomen || D3.onderdelen.park)) hints.push('<span class="streep"></span> 3 en 300 nog voorlopig waar ≈ staat: de woningen uit de BAG worden doorgerekend');
  if (Q.labelsTeVer) hints.push('Zoom in om de waarden per buurt (labels) te zien');
  const hint = document.getElementById('kaartLegendaHint');
  hint.innerHTML = hints.join('<br>');
  hint.hidden = !hints.length;
}
document.getElementById('kaartLegendaDicht').addEventListener('click', () => {
  schrijfOpslag(KAART_LEGENDA_DICHT, !leesOpslag(KAART_LEGENDA_DICHT));
  werkKaartLegendaBij();
});
document.getElementById('kaartLegendaKop').addEventListener('click', e => {
  if (e.target.id !== 'kaartLegendaDicht' && leesOpslag(KAART_LEGENDA_DICHT)) {
    schrijfOpslag(KAART_LEGENDA_DICHT, false);
    werkKaartLegendaBij();
  }
});

// ---------------------------------------------------------------------
//  4. Knop Bovenaanzicht (in de knoppenbalk rechtsboven)
// ---------------------------------------------------------------------
const isBovenaanzicht = () => viewer.camera.pitch < Cesium.Math.toRadians(-84);
function bovenaanzichtGebied() {
  return (D3.ds && buurtRechthoek(gefilterdeBuurten())) || viewer.camera.computeViewRectangle() || null;
}
function wisselBovenaanzicht() {
  const gebied = bovenaanzichtGebied();
  if (!gebied) return;
  if (!isBovenaanzicht()) {
    // links en rechts extra ruimte: daar liggen het lagenpaneel en het dashboard over de kaart
    viewer.camera.flyTo({ destination: rechthoekRuimer(gebied, 0.45, 0.08),
                          orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 }, duration: 1.2 });
  } else {
    const bol = Cesium.BoundingSphere.fromRectangle3D(gebied, Cesium.Ellipsoid.WGS84, 0);
    viewer.camera.flyToBoundingSphere(bol, { offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-40), bol.radius * 2.2), duration: 1.2 });
  }
  blijfTekenen(2000);
}
(function maakBovenaanzichtKnop() {
  const balk = viewer.container.querySelector('.cesium-viewer-toolbar');
  if (!balk) return;
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.id = 'bovenaanzichtKnop';
  knop.className = 'cesium-button cesium-toolbar-button';
  knop.title = 'Bovenaanzicht: recht van boven op de gemeente of de gekozen wijk kijken. Nog een keer klikken: terug naar schuin.';
  knop.setAttribute('aria-label', 'Bovenaanzicht');
  knop.innerHTML = `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
    <rect x="8" y="14" width="16" height="12" rx="1"/><path d="M16 4v7M12.5 8 16 11.5 19.5 8"/><path d="M8 20h16M16 14v12" stroke-width="1.2"/></g></svg>`;
  knop.addEventListener('click', wisselBovenaanzicht);
  balk.insertBefore(knop, balk.firstChild);
  const bij = () => knop.classList.toggle('aan', isBovenaanzicht());
  viewer.camera.moveEnd.addEventListener(bij);
  viewer.camera.changed.addEventListener(bij);
  bij();
})();

// Knop Dashboard (knoppenbalk rechtsboven): alleen te zien als het dashboard verborgen is
(function maakDashboardKnop() {
  const balk = viewer.container.querySelector('.cesium-viewer-toolbar');
  if (!balk) return;
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.id = 'dashboardKnop';
  knop.className = 'cesium-button cesium-toolbar-button';
  knop.title = 'Dashboard tonen. Je kunt ook op een buurt of gemeente op de kaart klikken.';
  knop.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg> Dashboard`;
  knop.addEventListener('click', () => toonDashboard());
  balk.insertBefore(knop, balk.firstChild);
})();
// Eenmalige hint bij het openen
// (de starthint staat in deel AA)

// ---------------------------------------------------------------------
//  6. Grotere letters in het dashboard (knop A+, 3 standen, onthouden)
// ---------------------------------------------------------------------
const TEKST_STANDEN = [1, 1.15, 1.3];
function zetTekstgrootte(stand) {
  const i = TEKST_STANDEN.includes(stand) ? stand : 1;
  const dash = document.getElementById('dashboard');
  dash.style.setProperty('--dashZoom', i);
  dash.classList.toggle('vergroot', i !== 1);
  const knop = document.getElementById('dashTekst');
  knop.textContent = i === 1 ? 'A+' : i === TEKST_STANDEN[TEKST_STANDEN.length - 1] ? 'A−' : 'A++';
  knop.title = i === TEKST_STANDEN[TEKST_STANDEN.length - 1] ? 'Letters weer normaal' : 'Grotere letters in het dashboard';
  schrijfOpslag('dash-tekstgrootte', i);
}
document.getElementById('dashTekst').addEventListener('click', () => {
  const nu = Number(document.getElementById('dashboard').style.getPropertyValue('--dashZoom')) || 1;
  zetTekstgrootte(TEKST_STANDEN[(TEKST_STANDEN.indexOf(nu) + 1) % TEKST_STANDEN.length]);
});
zetTekstgrootte(leesOpslag('dash-tekstgrootte') || 1);
werkKaartLegendaBij();


// #####################################################################
//
//   DEEL R: KIEZEN WAT ALS GROEN TELT VOOR DE 300
//
//   Gemeenten verschillen in wat zij als groen voor de 300 rekenen. Onder
//   "Park vanaf" staan vinkjes per type groen uit TOP10NL (instelling 13,
//   GROEN_TYPEN): park, heemtuin, landgoed, recreatiegebied en natuurgebied.
//   Standaard telt alleen park mee. Zet je een vinkje aan of uit, dan worden
//   de 300 per buurt (hemelsbreed en looproute), de parken op de kaart, de
//   woninganalyse, de configuratie en de deellink bijgewerkt.
//   Stranden en natuurgebieden die vooral water zijn, zitten niet in het
//   bestand (zie maak_parken_top10nl.py).
//
// #####################################################################

// Telt dit groengebied mee voor de 300? (type aangevinkt en groot genoeg)
function parkTelt(p) {
  return p.opp_ha >= D3.parkMinHa && D3.groenTypen.includes(p.type || 'park');
}
// Korte sleutel van de keuze, voor het bewaren van uitkomsten in de browser
function parkKeuze() {
  return `${D3.parkMinHa}|${GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)).join('+')}`;
}
const GROEN_TYPEN_VOLGORDE = Object.keys(GROEN_TYPEN);
var alleenPark = () => D3.groenTypen.length === 1 && D3.groenTypen[0] === 'park';
// Woord voor in de teksten: "park" of "park of groengebied"
var groenWoord = () => (alleenPark() ? 'park' : 'park of openbaar groen');
const groenTypenTekst = () => GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)).map(t => GROEN_TYPEN[t].naam).join(', ');

// Welke typen staan er in het geladen bestand? (een oud bestand op de server heeft alleen park)
function beschikbareGroenTypen() {
  const typen = new Set([...(PARKEN.data?.features || []).map(f => f.properties.type || 'park'), 'openbaar']);
  return GROEN_TYPEN_VOLGORDE.filter(t => typen.has(t));
}

// Teksten die van de keuze afhangen (afstandskeuze, kerncijfer, laag)
function werkGroenTekstenBij() {
  if (!AFSTAND_VELDEN.top10nl) return;                      // geen parkenbestand: CBS-afstand
  AFSTAND_VELDEN.top10nl = 'groen park (vooraf berekend)';      // zeven typen groen en parken uit OpenStreetMap (10-12-2026)
  AFSTAND_KORT.top10nl = alleenPark() ? 'park' : 'groen';
  const optie = document.querySelector('#d3Afstand option[value=top10nl]');
  if (optie) optie.textContent = AFSTAND_VELDEN.top10nl;
}

// Vinkjes in het dashboard, onder "Park vanaf"
function bouwGroenKeuze() {
  const veld = document.getElementById('d3GroenVeld');
  if (!veld) return;
  const typen = beschikbareGroenTypen();
  D3.groenTypen = D3.groenTypen.filter(t => typen.includes(t));
  if (!D3.groenTypen.length) D3.groenTypen = ['park'];
  const tel = Object.fromEntries(typen.map(t => [t, 0]));
  for (const f of PARKEN.data?.features || []) {
    const p = f.properties, b = PROVINCIE.bbox, [lon, lat] = f.geometry?.coordinates?.[0]?.[0]?.[0] || [];
    if (p.opp_ha >= D3.parkMinHa && lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3]) tel[p.type || 'park']++;
  }
  document.getElementById('d3GroenLijst').innerHTML = typen.map(t => `
    <label class="groentype" title="${esc(GROEN_TYPEN[t].uitleg)}">
      <input type="checkbox" data-groentype="${t}" ${D3.groenTypen.includes(t) ? 'checked' : ''}> ${esc(GROEN_TYPEN[t].naam)}
      <span class="klein">${getal(tel[t])}</span></label>`).join('');
  veld.hidden = D3.afstandVeld !== 'top10nl' || !PARKEN.data || typen.length < 2;
  werkGroenTekstenBij();
}

// Keuze veranderd: alles wat van de parken afhangt opnieuw rekenen
function zetGroenTypen(typen) {
  const geldig = beschikbareGroenTypen();
  typen = GROEN_TYPEN_VOLGORDE.filter(t => typen.includes(t) && geldig.includes(t));
  if (!typen.length) typen = ['park'];
  if (typen.join() === GROEN_TYPEN_VOLGORDE.filter(t => D3.groenTypen.includes(t)).join()) return;
  D3.groenTypen = typen;
  bewaarD3();
  bouwGroenKeuze();
  if (!PARKEN.data) return;
  parkenBerekenen(D3.buurten);
  tekenParken();
  herbereken();
  renderD3();
  if (typeof netwerkNaParkMin === 'function') netwerkNaParkMin();   // looproutes opnieuw (deel H)
}

document.getElementById('d3GroenLijst').addEventListener('change', e => {
  if (!e.target.dataset.groentype) return;
  e.stopPropagation();
  const gekozen = [...document.querySelectorAll('#d3GroenLijst [data-groentype]')].filter(b => b.checked).map(b => b.dataset.groentype);
  if (!gekozen.length) { e.target.checked = true; return; }   // minstens één type
  zetGroenTypen(gekozen);
});


// #####################################################################
//
//   DEEL S: BEDIENING EN OVERZICHT (UI EN UX)
//
//   1. Meer kaart in beeld: het lagenpaneel staat bij het openen ingeklapt
//      (het dashboard onthoudt of je het openklapt). Op een smal scherm
//      staat het dashboard onderaan (zie de CSS).
//   2. Overzicht: resultaten bovenaan, de instellingen in één inklapbaar
//      blok, de technische bronregels onder "Bronnen en rekenwijze".
//      Het dashboard onthoudt welke blokken open staan. Een balk met de
//      kerncijfers blijft bovenaan staan als je naar beneden schuift.
//      Een dunne balk onder de tabbladen laat zien dat er nog wordt gerekend.
//      Bij het eerste bezoek staat er een korte "Zo begin je".
//   3. Buurt in het dashboard: een aangeklikte buurt verschijnt als kaartje
//      bovenin het dashboard, met de 3, de 30 en de 300 tegenover het
//      gemiddelde van de gemeente (of wijk), de plek in de ranglijst en de
//      hitte. Het zwarte infovenster van Cesium blijft dan dicht.
//   4. Toegankelijkheid: tabbladen met de pijltjestoetsen, Esc sluit het
//      buurtkaartje, knoppen hebben een naam voor schermlezers.
//
// #####################################################################

var UI = { buurt: null };                                   // var: kan al eerder worden aangeroepen

// ---------------------------------------------------------------------
//  1. Lagenpaneel standaard ingeklapt
// ---------------------------------------------------------------------
{
  const paneel = document.getElementById('paneel'), knop = document.getElementById('inklappen');
  const zet = open => {
    paneel.classList.toggle('dicht', !open);
    knop.textContent = open ? '–' : '+';
    knop.setAttribute('aria-expanded', String(open));
    knop.title = open ? 'Lagenpaneel inklappen' : 'Lagenpaneel openklappen';
  };
  zet(!!leesOpslag('lagen-open'));
  knop.onclick = () => {
    const open = paneel.classList.contains('dicht');
    zet(open);
    schrijfOpslag('lagen-open', open);
  };
  // klik op de kop van het ingeklapte paneel klapt het ook open
  document.getElementById('kop').addEventListener('click', e => {
    if (e.target === knop || !paneel.classList.contains('dicht')) return;
    zet(true); schrijfOpslag('lagen-open', true);
  });
}

// ---------------------------------------------------------------------
//  2. Overzicht
// ---------------------------------------------------------------------

// Welke blokken open staan, onthouden
for (const d of document.querySelectorAll('#dashInhoud details.sectie[id]')) {
  const bewaard = leesOpslag('sectie:' + d.id);
  if (typeof bewaard === 'boolean') d.open = bewaard;
  d.addEventListener('toggle', () => schrijfOpslag('sectie:' + d.id, d.open));
}

// "Zo begin je" bij het eerste bezoek
{
  const start = document.getElementById('d3Start');
  if (start && !leesOpslag('start-gezien')) start.hidden = false;
  document.getElementById('d3StartWeg')?.addEventListener('click', () => { start.hidden = true; schrijfOpslag('start-gezien', true); });
  document.getElementById('d3StartInst')?.addEventListener('click', e => {
    e.preventDefault();
    const inst = document.getElementById('d3InstellingenSectie');
    inst.open = true; inst.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// Balk met de kerncijfers die bovenaan blijft staan als de tegels uit beeld zijn
{
  const mini = document.getElementById('d3Mini'), kpis = document.getElementById('d3Kpis');
  const vul = () => {
    const tegels = [...kpis.querySelectorAll('.kpi')].slice(0, 4);
    mini.innerHTML = (typeof miniScopeTekst === 'function' ? miniScopeTekst() : '') + tegels.map(t => {   // gebied erbij (10-12-2026)
      const w = t.querySelector('.waarde');
      return `<span class="mini-kpi"><span class="mini-label">${esc(t.querySelector('.label')?.textContent || '')}</span>
        <span class="mini-waarde" style="${w?.getAttribute('style') || ''}">${w?.innerHTML || '–'}</span></span>`;
    }).join('');
  };
  new MutationObserver(vul).observe(kpis, { childList: true, subtree: true, characterData: true });
  // zichtbaar zodra minder dan een derde van de tegels nog in beeld is (bij schuiven en bij nieuwe cijfers)
  const inhoud = document.getElementById('dashInhoud');
  let gepland = false;
  const bij = () => {
    gepland = false;
    const k = (document.getElementById('d3Normtoets') || kpis).getBoundingClientRect(), i = inhoud.getBoundingClientRect();
    const zichtbaar = Math.min(k.bottom, i.bottom) - Math.max(k.top, i.top);
    mini.hidden = !kpis.children.length || document.getElementById('paneel-d3').hidden || !k.height || zichtbaar > k.height * 0.33;
  };
  const plan = () => { if (!gepland) { gepland = true; requestAnimationFrame(bij); } };
  inhoud.addEventListener('scroll', plan, { passive: true });
  window.addEventListener('resize', plan);
  new MutationObserver(plan).observe(kpis, { childList: true });
  document.getElementById('dashTabs').addEventListener('click', () => setTimeout(plan));
  mini.addEventListener('click', () => document.getElementById('dashInhoud').scrollTo({ top: 0, behavior: 'smooth' }));
}

// Samenvatting van de instellingen in de kop van het blok
function instellingenSamenvatting() {
  const el = document.getElementById('d3InstSamenvatting');
  if (!el) return;
  const g = D3.gewicht, gelijk = g.bomen === g.kroon && g.kroon === g.park;
  const delen = [`norm <b>${D3.norm.bomen}-${D3.norm.kroon}-${D3.norm.park}</b>`];
  if (D3.afstandVeld === 'top10nl') delen.push(`${typeof alleenPark === 'function' && !alleenPark() ? 'groen' : 'park'} ≥ ${oppTekst(D3.parkMinHa)}`);
  else delen.push(AFSTAND_VELDEN[D3.afstandVeld] || '');
  delen.push(gelijk ? 'gelijke weging' : `weging ${g.bomen}/${g.kroon}/${g.park}`);
  el.innerHTML = `(${delen.join(' · ')})`;
}

// Loopt er nog een berekening? Dunne balk onder de tabbladen
function lopendeTaken() {
  const t = [];
  if (D3.laden) t.push('buurten laden');
  if (D3.liveStatus === 'bezig') t.push('de 3 en de 30 berekenen');
  if (D3.netStatus === 'bezig') t.push('looproutes naar groen berekenen' + (D3.netVoortgang ? ` (${D3.netVoortgang})` : ''));
  if (typeof WONINGEN !== 'undefined' && WONINGEN.status === 'bezig') t.push('woningen per vierkant ophalen');
  if (typeof HITTE !== 'undefined' && HITTE.status === 'bezig') t.push('hitte berekenen');
  if (typeof PETX !== 'undefined' && PETX.status === 'bezig') t.push('gevoelstemperatuur inlezen');
  if (typeof BH !== 'undefined' && BH && BH.status === 'bezig') t.push('boomhoogte berekenen');
  if (typeof B3D !== 'undefined' && B3D && B3D.status === 'bezig') t.push('bomen in 3D laden');
  if (typeof WONING !== 'undefined' && WONING.uitslag?.status === 'bezig') t.push('woning analyseren');
  return t;
}
{
  const balk = document.getElementById('dashVoortgang');
  let vorige = '';
  setInterval(() => {
    const t = lopendeTaken(), tekst = t.length ? 'Bezig: ' + t.join(', ') : '';
    if (tekst === vorige) return;
    vorige = tekst;
    balk.hidden = !t.length;
    balk.title = tekst;
    balk.setAttribute('aria-label', tekst || 'Klaar');
  }, 400);
}

// Na elke keer tekenen van het dashboard (aangeroepen vanuit renderD3)
function naRenderD3() {
  instellingenSamenvatting();
  if (UI.buurt) toonBuurtKaart(UI.buurt, false);
}

// ---------------------------------------------------------------------
//  3. Aangeklikte buurt in het dashboard
// ---------------------------------------------------------------------
function buurtcodeVan(ent) {
  if (!ent) return null;
  if (d3LabelDs?.entities.contains(ent)) return String(ent.id).replace(/^label-/, '');
  if (!D3.ds?.entities.contains(ent)) return null;
  for (const [code, lijst] of D3.entiteiten) if (lijst.includes(ent)) return code;
  return null;
}

function balkRij(nr, titel, waarde, tekst, score, gem, gemTekst, norm) {
  const pct = v => Math.max(0, Math.min(100, v));
  return `<div class="bk-rij">
    <span class="nr">${nr}</span>
    <div class="bk-midden">
      <div class="bk-titel"><span>${esc(titel)}</span><strong>${tekst}</strong></div>
      <div class="bk-spoor" role="img" aria-label="${esc(titel)}: ${esc(tekst.replace(/<[^>]+>/g, ''))}, ${esc(gemTekst)}">
        ${waarde == null ? '' : `<span class="bk-vulling" style="width:${pct(waarde)}%;background:${schaalKleur(score)}"></span>`}
        ${gem == null ? '' : `<span class="bk-gem" style="left:${pct(gem)}%" title="${esc(gemTekst)}"></span>`}
        ${norm == null ? '' : `<span class="bk-norm" style="left:${pct(norm)}%" title="norm ${norm}%"></span>`}
      </div>
      <div class="bk-onder">${esc(gemTekst)}</div>
    </div></div>`;
}

function toonBuurtKaart(code, scrollen = true) {
  const kaart = document.getElementById('buurtKaart');
  const f = D3.buurten.find(x => x.properties.buurtcode === code);
  if (!f) { verbergBuurtKaart(); return; }
  UI.buurt = code;
  const b = f.properties, r = D3.resultaten.get(code) || {}, s = D3.stat || {}, n = D3.norm;
  const waar = D3.wijk ? 'wijk' : 'gemeente';
  // plek in de ranglijst (hoogste score = plek 1)
  const lijst = gefilterdeBuurten().map(x => D3.resultaten.get(x.properties.buurtcode)?.totaal).filter(v => v != null).sort((p, q) => q - p);
  const plek = r.totaal == null ? null : lijst.findIndex(v => v <= r.totaal) + 1;
  const gw = typeof groenWoord === 'function' ? groenWoord() : 'park';
  const rijen = [];
  rijen.push(balkRij('3', `Woningen die vanaf de gevel minstens ${n.bomen} bomen zien`, r.pct3, r.pct3 == null ? '–' : `${dec(r.pct3, 0)}%`, r.s3,
                     s.pct3, s.pct3 == null ? '' : `hele ${waar}: ${dec(s.pct3, 0)}% van de woningen`));
  rijen.push(balkRij('30', `${telt3PerWoning() ? 'Woningen' : 'Buurtoppervlak'} met minstens ${n.kroon}% boomkroon op het land binnen ${STRAAL_30_M} m`, r.pct30, r.pct30 == null ? '–' : `${dec(r.pct30, 0)}%`, r.s30,
                     s.pct30, `${r.kroon500 != null ? `rond de woningen gemiddeld ${dec(r.kroon500, 1)}% boomkroon` : ''}${s.pct30 != null ? `${r.kroon500 != null ? ' · ' : ''}hele ${waar}: ${dec(s.pct30, 0)}% van de woningen` : ''}`));
  if (D3.afstandVeld === 'top10nl')
    rijen.push(balkRij('300', `Binnen ${n.park} m van een ${gw}`, r.pct300,
                       r.pct300 == null ? '–' : `${typeof voorlopig300 === 'function' && voorlopig300() ? '≈ ' : ''}${dec(r.pct300, 0)}%`, r.s300,
                       s.pct300, `${r.afstand300 != null ? `gemiddeld ${getal(Math.round(r.afstand300))} m lopen` : ''}${s.pct300 != null ? `${r.afstand300 != null ? ' · ' : ''}hele ${waar}: ${dec(s.pct300, 0)}% van de woningen` : ''}`));
  else
    rijen.push(balkRij('300', `Afstand tot ${AFSTAND_VELDEN[D3.afstandVeld]}`, r.s300 == null ? null : r.s300 * 100,
                       r.afstand300 == null ? '–' : `${getal(Math.round(r.afstand300))} m`, r.s300, null, `norm ${n.park} m`));
  const hitte = [];
  if (b.uhi != null) hitte.push(`hitte-eiland <strong>+${dec(b.uhi, 1)} °C</strong>`);
  if (b.pet_ext != null) hitte.push(`gevoelstemperatuur <strong>${dec(b.pet_ext, 1)} °C</strong>`);
  const wijk = b.wijkcode && typeof wijkNaam === 'function' ? wijkNaam(b.wijkcode) : '';
  kaart.innerHTML = `
    <div class="bk-kop">
      <div><div class="bk-soort">Buurt</div><h3 id="buurtKaartTitel">${esc(b.buurtnaam || code)}</h3>
        <div class="bk-sub">${[wijk && esc(wijkMetWoord(wijk)), D3.gemeente && esc(gemeenteNaam(D3.gemeente)), b.inwoners != null && `${getal(b.inwoners)} inwoners`, b.woningen != null && `${getal(b.woningen)} woningen`].filter(Boolean).join(' · ')}</div></div>
      <button type="button" class="ikoonknop" id="buurtKaartZoom" title="Inzoomen op deze buurt" aria-label="Inzoomen op deze buurt">⌖</button>
      <button type="button" class="ikoonknop" id="buurtKaartSluit" title="Sluiten (Esc)" aria-label="Buurtkaartje sluiten">✕</button>
    </div>
    <div class="bk-score">
      <span class="bk-chip" style="background:${r.totaal == null ? KLEUR_GEEN_DATA : schaalKleur(r.totaal / 100)}"></span>
      <span>Groenscore <strong>${r.totaal == null ? '–' : dec(r.totaal, 0)}</strong> van 100</span>
      ${plek ? `<span class="bk-plek">plek ${plek} van ${lijst.length} in de ${waar}</span>` : ''}
    </div>
    ${rijen.join('')}
    ${(hb => hb ? `<div class="bk-hitte">Bomen: gemiddeld <strong>${dec(hb.gem, 1)} m</strong> hoog, ${dec(hb.hoog, 0)}% van de kroon is ${BOOM_HOOG_M} m of hoger</div>` : '')(typeof buurtHoogte === 'function' ? buurtHoogte(b) : null)}
    ${hitte.length ? `<div class="bk-hitte">Hitte: ${hitte.join(' · ')}</div>` : ''}
    <div class="bk-legenda">Het balkje toont welk deel van de woningen voldoet. Vol = alle woningen. <span class="bk-gem-voorbeeld"></span> gemiddelde ${waar}</div>
    <details class="bk-meer"><summary>Alle cijfers van deze buurt</summary><div class="bk-tabel">${buurtBeschrijving(b, r)}</div></details>`;
  kaart.hidden = false;
  document.body.classList.add('buurt-in-dashboard');
  document.getElementById('buurtKaartSluit').onclick = () => { viewer.selectedEntity = undefined; verbergBuurtKaart(); };
  document.getElementById('buurtKaartZoom').onclick = () => { const e = D3.entiteiten.get(code); if (e?.length) viewer.flyTo(e, { duration: 1.2 }); };
  if (scrollen) {
    const dash = document.getElementById('dashboard');
    if (dash.classList.contains('dicht')) document.getElementById('dashInklappen').click();
    document.getElementById('dashInhoud').scrollTo({ top: 0, behavior: 'smooth' });
  }
}
function verbergBuurtKaart() {
  UI.buurt = null;
  const kaart = document.getElementById('buurtKaart');
  if (kaart) { kaart.hidden = true; kaart.innerHTML = ''; }
  document.body.classList.remove('buurt-in-dashboard');
}
viewer.selectedEntityChanged.addEventListener(ent => {
  const code = buurtcodeVan(ent);
  if (code) toonBuurtKaart(code);
  else verbergBuurtKaart();
});

// ---------------------------------------------------------------------
//  4. Toegankelijkheid
// ---------------------------------------------------------------------
// Tabbladen met de pijltjestoetsen (zoals in de WAI-ARIA-richtlijnen)
{
  const lijst = document.getElementById('dashTabs');
  const knoppen = [...lijst.querySelectorAll('[role=tab]')];
  const roving = () => knoppen.forEach(k => k.tabIndex = k.getAttribute('aria-selected') === 'true' ? 0 : -1);
  roving();
  lijst.addEventListener('click', () => setTimeout(roving));
  lijst.addEventListener('keydown', e => {
    const i = knoppen.indexOf(document.activeElement);
    if (i < 0) return;
    const naar = e.key === 'ArrowRight' ? (i + 1) % knoppen.length : e.key === 'ArrowLeft' ? (i - 1 + knoppen.length) % knoppen.length
      : e.key === 'Home' ? 0 : e.key === 'End' ? knoppen.length - 1 : -1;
    if (naar < 0) return;
    e.preventDefault();
    knoppen[naar].click(); knoppen[naar].focus(); roving();
  });
}
// Esc sluit het buurtkaartje (als er geen woning is gekozen, die gaat voor)
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented || !UI.buurt) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
  viewer.selectedEntity = undefined; verbergBuurtKaart();
});
// Namen voor schermlezers bij knoppen met alleen een teken
for (const [id, naam] of [['dashUitleg', 'Uitleg en rondleiding'], ['dashVernieuw', 'Opnieuw laden'],
                          ['dashInklappen', 'Dashboard in- of uitklappen'], ['dashTekst', 'Grotere letters']]) {
  document.getElementById(id)?.setAttribute('aria-label', naam);
}
{
  const dash = document.getElementById('dashboard'), knop = document.getElementById('dashInklappen');
  const bij = () => knop.setAttribute('aria-expanded', String(!dash.classList.contains('dicht')));
  new MutationObserver(bij).observe(dash, { attributes: true, attributeFilter: ['class'] });
  bij();
}


// #####################################################################
//
//   DEEL T: SNELHEID VAN HET WEGENNET EN DE WONINGANALYSE
//
//   De looproute (de 300) heeft het wegennet van OpenStreetMap nodig. Dat
//   komt van openbare Overpass-diensten, die soms traag zijn of niet
//   antwoorden. Een woning kon daardoor 45 seconden tot een minuut duren.
//   Wat dit deel doet:
//   1. Elk verzoek heeft een tijdslimiet. Antwoordt een dienst bij een
//      woning niet binnen OVERPASS_WACHT_MS, dan gaat hetzelfde verzoek
//      ook naar de volgende dienst; het eerste antwoord telt, de rest wordt
//      afgebroken.
//   2. Het wegennet wordt opgehaald in vaste tegels (OSM_TEGEL_GRAD) en
//      per tegel in de browser bewaard (OSM_TEGEL_BEWAAR_DAGEN). Een woning
//      in een gebied dat al eens is opgehaald (ook door de gemeente) heeft
//      daardoor geen nieuw verzoek nodig.
//   3. Gemeente en woning delen lopende verzoeken: een tegel wordt nooit
//      twee keer tegelijk opgehaald.
//   4. Het wegennet rond een aangeklikte plek wordt al opgehaald terwijl
//      de BAG de woning zoekt, en het gebied rond de woning is kleiner.
//   5. De uitslag verschijnt stap voor stap: eerst de 30 en de hemelsbrede
//      300, dan de 3, daarna de looproute.
//
// #####################################################################

var OSM = { lopend: new Map(), woning: null, duur: null };  // var: wordt al eerder aangeroepen

// Hoe snel antwoordde elke Overpass-dienst de vorige keren? (bewaard in de browser)
// Bij een woning begint het dashboard bij de snelste dienst.
function overpassDuur(url, ms) {
  OSM.duur ||= leesOpslag('overpass-duur') || {};
  const oud = OSM.duur[url];
  OSM.duur[url] = oud == null ? ms : Math.round(oud * 0.5 + ms * 0.5);
  schrijfOpslag('overpass-duur', OSM.duur);
}
function snelsteDiensten() {
  OSM.duur ||= leesOpslag('overpass-duur') || {};
  return OVERPASS_URLS.map((u, i) => [u, OSM.duur[u] ?? 6000 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}

// Tegelnummer en -grenzen in graden (vast raster, zodat gemeente en woning dezelfde tegels gebruiken)
const osmTegelVan = (lon, lat) => [Math.floor(lon / OSM_TEGEL_GRAD.lon), Math.floor(lat / OSM_TEGEL_GRAD.lat)];
const osmTegelBB = (i, j) => [i * OSM_TEGEL_GRAD.lon, j * OSM_TEGEL_GRAD.lat, (i + 1) * OSM_TEGEL_GRAD.lon, (j + 1) * OSM_TEGEL_GRAD.lat];
function osmTegels([w, z, o, n]) {
  const [i0, j0] = osmTegelVan(w, z), [i1, j1] = osmTegelVan(o, n), t = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) t.push([i, j]);
  return t;
}

// Eén Overpass-verzoek met tijdslimiet; afbreken kan ook van buiten (signaal)
async function overpassVerzoek(url, vraag, ms, extern) {
  const stop = new AbortController();
  const klok = setTimeout(() => stop.abort(new Error('geen antwoord binnen ' + Math.round(ms / 1000) + ' s')), ms);
  const doorgeven = () => stop.abort(new Error('afgebroken'));
  extern?.addEventListener('abort', doorgeven);
  const t0 = performance.now();
  try {
    const antwoord = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(vraag), signal: stop.signal,
                                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
    const j = await antwoord.json();
    if (!Array.isArray(j.elements)) throw new Error('onverwacht antwoord');
    if (j.remark && /error|timed out|timeout/i.test(j.remark)) throw new Error(j.remark.slice(0, 120));
    overpassDuur(url, performance.now() - t0);
    return j;
  } catch (e) {
    if (!extern?.aborted) overpassDuur(url, Math.max(ms, 30000));        // fout of te traag: achteraan
    throw stop.signal.aborted && stop.signal.reason instanceof Error ? stop.signal.reason : e;
  } finally {
    clearTimeout(klok);
    extern?.removeEventListener('abort', doorgeven);
  }
}

// Eén stuk wegennet. snel = true (woning): na OVERPASS_WACHT_MS ook de volgende dienst proberen,
// het eerste goede antwoord telt. snel = false (gemeente): de diensten na elkaar, met tijdslimiet.
async function haalOverpass(bb, voorkeur = 0, snel = false) {
  const vraag = overpassVraag(bb).replace('[timeout:180]', `[timeout:${Math.round(OVERPASS_LIMIET_MS / 1000)}]`);
  // gemeente: verdeeld over de diensten. woning: de snelste dienst eerst.
  const diensten = snel ? snelsteDiensten() : OVERPASS_URLS.map((u, i) => OVERPASS_URLS[(i + voorkeur) % OVERPASS_URLS.length]);
  const klaar = j => {
    const stand = j.osm3s?.timestamp_osm_base;                          // stand van de OSM-gegevens
    if (stand && (!NET.osmStand || stand < NET.osmStand)) NET.osmStand = stand;
    return j.elements;
  };
  if (!snel) {
    let fout = null;
    for (let poging = 0; poging < 2; poging++) {
      for (const url of diensten) {
        try { return klaar(await overpassVerzoek(url, vraag, OVERPASS_LIMIET_MS)); } catch (e) { fout = e; }
      }
      await new Promise(k => setTimeout(k, 1500));
    }
    throw new Error(`wegennet van OpenStreetMap niet op te halen (${fout?.message || 'onbekende fout'})`);
  }
  // snel: gespreide start over de diensten
  const alles = new AbortController();
  return await new Promise((gelukt, mislukt) => {
    let lopend = 0, volgende = 0, klaarGemeld = false, laatsteFout = null, wachter = null;
    const start = () => {
      if (klaarGemeld || volgende >= diensten.length) return;
      const url = diensten[volgende++];
      lopend++;
      clearTimeout(wachter);
      wachter = setTimeout(start, OVERPASS_WACHT_MS);              // nog geen antwoord: ook de volgende dienst
      overpassVerzoek(url, vraag, OVERPASS_WONING_LIMIET_MS, alles.signal).then(j => {
        if (klaarGemeld) return;
        klaarGemeld = true; clearTimeout(wachter); alles.abort();
        gelukt(klaar(j));
      }, e => {
        lopend--; laatsteFout = e;
        if (klaarGemeld) return;
        if (volgende < diensten.length) start();                   // fout: meteen de volgende dienst
        else if (!lopend) { clearTimeout(wachter); mislukt(new Error(`wegennet van OpenStreetMap niet op te halen (${laatsteFout?.message || 'onbekende fout'})`)); }
      });
    };
    start();
  });
}

// Eén tegel: uit het geheugen van de browser, uit een lopend verzoek, of ophalen en bewaren.
// Wacht een woning (snel) op een tegel die de gemeente nog ophaalt, dan vraagt de woning
// hem ook zelf snel op: wat het eerst binnen is, telt.
function haalOsmTegel(i, j, voorkeur, snel) {
  const sleutel = `osm-tegel-r2:${i}:${j}`;   // nieuwe rekenregels: andere wegen dan de andere dashboards
  const lopend = OSM.lopend.get(sleutel);
  if (lopend && (lopend.snel || !snel)) return lopend.p;
  const ophalen = async () => {
    const voor = NET.osmStand;
    const elementen = await haalOverpass(osmTegelBB(i, j), voorkeur, snel);
    naarCache(sleutel, { elementen, stand: NET.osmStand || voor || null });
    return elementen;
  };
  let p;
  if (lopend) {
    // eerste geslaagde van de twee (Promise.any), anders de fout van het lopende verzoek
    p = Promise.any([lopend.p, ophalen()]).catch(() => lopend.p);
  } else {
    p = (async () => {
      const bewaard = await uitCache(sleutel, OSM_TEGEL_BEWAAR_DAGEN);
      if (bewaard?.elementen) {
        if (bewaard.stand && (!NET.osmStand || bewaard.stand < NET.osmStand)) NET.osmStand = bewaard.stand;
        return bewaard.elementen;
      }
      return ophalen();
    })();
  }
  const item = { p, snel };
  OSM.lopend.set(sleutel, item);
  const weg = () => { if (OSM.lopend.get(sleutel) === item) OSM.lopend.delete(sleutel); };
  p.then(weg, weg);
  return p;
}

// Wegennet voor een gebied, uit vaste tegels (vervangt de eerdere versie uit deel H)
async function haalNetwerk(bb, voortgang, snel = false) {
  const tegels = osmTegels(bb);
  const knopen = new Map(), wegen = new Map();
  let klaar = 0, volgende = 0;
  async function werker(k) {
    while (volgende < tegels.length) {
      const [i, j] = tegels[volgende++];
      for (const el of await haalOsmTegel(i, j, k + i + j, snel)) (el.type === 'node' ? knopen : wegen).set(el.id, el);
      klaar++;
      if (voortgang) voortgang(klaar, tegels.length);
    }
  }
  const tegelijk = snel ? tegels.length : Math.min(OVERPASS_URLS.length * OVERPASS_PER_DIENST, tegels.length);
  await Promise.all(Array.from({ length: tegelijk }, (x, k) => werker(k)));
  return bouwGraaf([...wegen.values(), ...knopen.values()], bb);
}

// Wegennet rond een woning (of aangeklikte plek). Het laatste wordt onthouden:
// een volgende klik in dezelfde tegels is dan meteen klaar.
function woningNetwerk(lon, lat, n) {
  const straal = Math.min(NETWERK_WONING_MAX_M, n.park * 1.5 + 400);
  const mLat = 111320, mLon = 111320 * Math.cos(lat * Math.PI / 180);
  const bb = [lon - straal / mLon, lat - straal / mLat, lon + straal / mLon, lat + straal / mLat];
  const sleutel = osmTegels(bb).map(t => t.join(':')).sort().join('|');
  if (OSM.woning?.sleutel === sleutel) return OSM.woning.graaf;
  const graaf = haalNetwerk(bb, null, true);
  OSM.woning = { sleutel, graaf };
  graaf.catch(() => { if (OSM.woning?.graaf === graaf) OSM.woning = null; });
  return graaf;
}


// #####################################################################
//
//   DEEL U: EENVOUDIGE WEERGAVE, NORMTOETS EN VERANTWOORDING
//
//   Naar aanleiding van het gesprek met beleid (4 november 2026):
//   1. Eenvoudige weergave (standaard): het dashboard neemt de gebruiker
//      in vier stappen mee (gebied, hoe groen, laagste buurten, adres).
//      Instellingen, grafieken en het lagenpaneel staan onder de knop
//      "Uitgebreid". Het tabblad Databronnen staat er altijd (sinds 26-11-2026). De keuze wordt onthouden.
//   2. Normtoets: per onderdeel de huidige stand tegenover de norm, met de
//      afstand tot de norm en een zin in gewone taal, in plaats van losse
//      percentages.
//   3. Verantwoording: een vaste regel met disclaimer onder het dashboard,
//      het venster "Over dit dashboard" (doel, disclaimer, normen, gebruik
//      op woningniveau, privacy, bronnen met actualiteit, beheer), een
//      disclaimer bij elke woning en in de exports.
//
// #####################################################################

// ---------------------------------------------------------------------
//  1. Eenvoudige en uitgebreide weergave
// ---------------------------------------------------------------------
function zetWeergave(w) {
  const eenvoudig = w !== 'uitgebreid';
  document.body.classList.toggle('eenvoudig', eenvoudig);
  const knop = document.getElementById('dashWeergave');
  knop.setAttribute('aria-pressed', String(!eenvoudig));
  knop.textContent = eenvoudig ? 'Uitgebreid' : 'Eenvoudig';
  knop.title = eenvoudig ? 'Alle instellingen, grafieken en kaartlagen tonen' : 'Terug naar de eenvoudige weergave in vier stappen';
  if (eenvoudig) {
    for (const id of ['d3LaagsteSectie', 'd3WoningSectie']) { const d = document.getElementById(id); if (d) d.open = true; }
  }
  schrijfOpslag('weergave', eenvoudig ? 'eenvoudig' : 'uitgebreid');
  if (typeof planOntwarLabels === 'function') planOntwarLabels();
}
document.getElementById('dashWeergave').addEventListener('click', () =>
  zetWeergave(document.body.classList.contains('eenvoudig') ? 'uitgebreid' : 'eenvoudig'));
zetWeergave(leesOpslag('weergave') || WEERGAVE_START);
// "Normen aanpassen" in de normtoets: naar de uitgebreide weergave, blok Instellingen open
document.getElementById('d3Normtoets').addEventListener('click', e => {
  if (e.target.id !== 'd3NormAanpassen') return;
  zetWeergave('uitgebreid');
  const inst = document.getElementById('d3InstellingenSectie');
  inst.open = true;
  inst.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
if (!WONINGNIVEAU_AAN) document.body.classList.add('geen-woning');

// ---------------------------------------------------------------------
//  2. Normtoets: huidige stand tegenover de norm
// ---------------------------------------------------------------------
function renderNormtoets() {
  const el = document.getElementById('d3Normtoets');
  if (!el) return;
  const s = D3.stat, n = D3.norm;
  if (!s || !s.buurten) { el.innerHTML = ''; return; }
  const gebied = D3.wijk ? wijkMetWoord(wijkNaam(D3.wijk), true) : gemeenteNaam(D3.gemeente) || 'de gemeente';
  const wie3 = telt3PerWoning() ? 'van de woningen' : 'van het buurtoppervlak';
  const wie300 = D3.afstandVeld === 'top10nl' ? (telt300PerWoning() ? 'van de woningen' : 'van het buurtoppervlak') : 'van de inwoners';
  const gw = typeof groenWoord === 'function' && D3.afstandVeld === 'top10nl' ? groenWoord() : (AFSTAND_KORT[D3.afstandVeld] || 'park');
  const voorlopig = typeof voorlopig300 === 'function' && voorlopig300();
  const ligt = wie300 === 'van de inwoners' ? 'woont' : 'ligt';
  const rijen = [
    { nr: '3', naam: 'bomen in zicht', stand: s.pct3, doel: 100,
      wat: `${n.bomen} bomen in zicht vanuit de woning`,
      tekst: v => `${dec(v, 0)}% ${wie3} voldoet`,
      afstand: v => v >= 100 ? 'iedereen voldoet' : `${dec(100 - v, 0)}% ${wie3} voldoet nog niet` },
    { nr: '30', naam: 'boomkroon rond de woning', stand: s.pct30, doel: 100,
      wat: `${n.kroon}% boomkroon binnen ${STRAAL_30_M} m van de woning`,
      tekst: v => `${dec(v, 0)}% ${wie3} voldoet`,
      afstand: v => `${v >= 100 ? 'iedereen voldoet' : `${dec(100 - v, 0)}% ${wie3} voldoet nog niet`}${s.kroon500gem != null ? ` (gemiddeld ${dec(s.kroon500gem, 1)}% boomkroon rond de woningen)` : ''}` },
    { nr: '300', naam: `${gw} dichtbij`, stand: s.pct300, doel: 100,
      wat: `binnen ${n.park} m van een ${gw}`,
      tekst: v => `${voorlopig ? '≈ ' : ''}${dec(v, 0)}% ${wie300} ${ligt} binnen ${n.park} m`,
      afstand: v => v >= 100 ? 'alles binnen de norm' : `${dec(100 - v, 0)}% ${wie300} ${ligt} verder weg${voorlopig ? ' (voorlopig, hemelsbreed)' : ''}` },
  ];
  const html = rijen.map(r => {
    if (r.stand == null) return `<div class="nt-rij"><span class="nr">${r.nr}</span><div class="nt-midden">
      <div class="nt-wat">${esc(r.wat)}</div><div class="nt-tekst">geen gegevens</div></div></div>`;
    const ratio = Math.min(1, r.stand / r.doel), schaal = r.schaal || 100;
    const status = ratio >= 1 ? ['voldoet', 'ok'] : ratio >= 0.75 ? ['bijna', 'bijna'] : ['onder de norm', 'niet'];
    return `<div class="nt-rij"><span class="nr">${r.nr}</span><div class="nt-midden">
      <div class="nt-wat">${esc(r.wat)} <span class="nt-status ${status[1]}">${status[0]}</span></div>
      <div class="nt-tekst"><strong>${r.tekst(r.stand)}</strong></div>
      <div class="nt-spoor" role="img" aria-label="${esc(r.tekst(r.stand))}, norm ${r.doel}%">
        <span class="nt-vulling" style="width:${Math.min(100, r.stand / schaal * 100)}%;background:${schaalKleur(ratio)}"></span>
        <span class="nt-norm" style="left:${Math.min(100, r.doel / schaal * 100)}%" title="norm"></span></div>
      <div class="nt-afstand">${r.afstand(r.stand)}</div></div></div>`;
  }).join('');
  // de zin in gewone taal: hoeveel onderdelen halen de norm, en waar zit het grootste tekort
  const bekend = rijen.filter(r => r.stand != null);
  const halen = bekend.filter(r => r.stand >= r.doel).length;
  const zwakst = bekend.slice().sort((a, b) => a.stand / a.doel - b.stand / b.doel)[0];
  const zin = !bekend.length ? '' : halen === bekend.length ? `${esc(gebied)} haalt de norm op alle onderdelen.`
    : `${esc(gebied)} haalt de norm op ${halen} van de ${bekend.length} onderdelen. Het grootste tekort is de <strong>${zwakst.nr}</strong> (${esc(zwakst.naam)}).`;
  const hs = typeof hoogteStat === 'function' ? hoogteStat() : null;
  const extra = hs ? `<p class="nt-extra">Boomhoogte: gemiddeld <strong>${dec(hs.gem, 1)} m</strong>, ${dec(hs.hoog, 0)}% van de kroon is ${BOOM_HOOG_M} m of hoger (AHN).</p>`
    : typeof BH !== 'undefined' && BH && BH.status === 'bezig' ? '' : '';
  el.innerHTML = `<p class="nt-zin">${zin}</p>${html}${extra}
    <p class="nt-voet">Norm <strong>${n.bomen}-${n.kroon}-${n.park}</strong>. Welke norm de provincie of een gemeente aanhoudt, is een beleidskeuze.
      <button type="button" class="linkknop" id="d3NormAanpassen">Normen aanpassen</button></p>`;
}

// ---------------------------------------------------------------------
//  3. Verantwoording: Over dit dashboard
// ---------------------------------------------------------------------
function overInhoud() {
  const rij = (bron, wat, licentie, stand) => `<tr><td>${bron}</td><td>${wat}</td><td>${licentie}</td><td>${stand}</td></tr>`;
  const parkMeta = PARKEN.data?.metadata || {};
  const bronnen = [
    rij('RIVM, Bomenkaart', 'boomkronen per 10 m uit lidar (de 30, en waar bomen staan voor de 3)', 'open data', esc(typeof bomenkaartLaag === 'function' ? bomenkaartLaag() : BOMENKAART.laag)),
    rij('CBS, Wijken en Buurten', 'buurtgrenzen, inwoners, woningen', 'CC BY 4.0', D3.cbsJaar ? `jaar ${D3.cbsJaar}` : 'jaar van de nieuwste gevulde versie'),
    rij('CBS, Vierkantstatistieken 100 m', 'woningen en 65-plussers per vierkant', 'CC BY 4.0', typeof WONINGEN !== 'undefined' && WONINGEN.jaar ? `jaar ${WONINGEN.jaar}` : 'nieuwste jaar'),
    rij('Kadaster, BRT TOP10NL', 'groen van zeven typen (de 300), water (de 30 en de 300)', 'CC BY 4.0', esc(parkMeta.top10nl_stand ? `stand ${parkMeta.top10nl_stand}` : 'zie Databronnen')),
    rij('OpenStreetMap', 'parken vanaf 300 m², poorten en ingangen (de 300)', 'ODbL, © OpenStreetMap-bijdragers', 'bij het ophalen'),
    rij('OpenStreetMap', 'wegen en paden voor de looproute', 'ODbL, © OpenStreetMap-bijdragers', NET.osmStand ? `stand ${esc(String(NET.osmStand).slice(0, 10))}` : 'bij het ophalen'),
    rij('Kadaster, BAG', 'panden en adressen met woonfunctie (de 3 en de 300 per woning)', 'CC0', 'actueel (opgevraagd)'),
    rij('PDOK, Locatieserver', 'adres zoeken', 'CC0', 'actueel (opgevraagd)'),
    rij('Rijkswaterstaat, AHN', 'oppervlak en maaiveld (boomtoppen en zichtlijnen voor de 3)', 'CC0', 'AHN4, opnamen 2020 tot 2022'),
    rij('RIVM, hittekaarten', 'hitte-eiland en verkoeling door groen', 'open data', 'zie Databronnen'),
    rij('Provincie Zuid-Holland', 'gevoelstemperatuur (externe bron)', 'geen licentie vermeld', 'geen datum vermeld'),
  ].join('');
  return `
    <h3>Doel</h3>
    <p>Dit dashboard laat zien in hoeverre gemeenten, wijken en buurten in ${esc(PROVINCIE.naam)} voldoen aan de 3-30-300-regel voor groen in de woonomgeving,
       en waar extra groen het meeste oplevert, ook voor hitte. Het is een hulpmiddel voor beleidsmedewerkers van provincie en gemeenten, geen toetsingskader.</p>
    <h3>Disclaimer</h3>
    <p>De uitkomsten zijn berekend uit open, landelijke data met vereenvoudigde rekenregels. Ze zijn een <strong>indicatie</strong> en kunnen afwijken van de werkelijkheid
       en van eigen gegevens van gemeenten, zoals een bomenregister. Het dashboard geeft geen officieel oordeel van de Provincie Zuid-Holland. De provincie is niet
       aansprakelijk voor beslissingen die op dit dashboard zijn gebaseerd. Laat uitkomsten controleren door een deskundige voordat ze naar buiten gaan.</p>
    <h3>Normen</h3>
    <p>De 3-30-300-regel (Konijnendijk, 2023) is een richtlijn: 3 bomen in zicht vanuit elke woning, 30% boomkroonbedekking in de omgeving van de woning en een park binnen 300 meter.
       Dit dashboard rekent met de rekenregels van de repository 3-30-300-regel: de 3 telt de bomen tot 30 m ver die je ziet vanaf de beste plek net buiten de gevel, de 30 is de boomkroon op het land binnen ${STRAAL_30_M} m van de gevel
       en de 300 is de looproute van het adres naar de ingang van een park of ander openbaar groen van minstens 300 m².
       Welke norm de provincie of een gemeente aanhoudt, is een beleidskeuze. De normen in dit dashboard zijn instelbaar, standaard 3-30-300.</p>
    <h3>Gebruik op woningniveau</h3>
    <p>${WONINGNIVEAU_AAN ? 'De uitkomst voor één adres is een indicatie voor de omgeving van dat adres, berekend uit openbare data. Ze is niet bedoeld als oordeel over een individuele woning of eigenaar.'
       : 'De analyse per woning staat in deze versie uit (instelling WONINGNIVEAU_AAN).'} Er worden geen persoonsgegevens gebruikt.</p>
    <h3>Privacy</h3>
    <p>Het dashboard verwerkt geen persoonsgegevens en gebruikt geen cookies of meetdiensten. Een adres wordt alleen opgezocht in de openbare BAG.
       Instellingen en berekende uitkomsten worden alleen in deze browser bewaard, op dit apparaat.</p>
    <h3>Bronnen</h3>
    <div class="over-tabel"><table><thead><tr><th>Bron</th><th>Waarvoor</th><th>Licentie</th><th>Actualiteit</th></tr></thead><tbody>${bronnen}</tbody></table></div>
    <h3>Beheer</h3>
    <p>Technisch beheer: ${esc(BEHEER.technisch)}.<br>Inhoudelijk aanspreekpunt: ${esc(BEHEER.inhoudelijk)}.${BEHEER.contact ? `<br>Contact: ${esc(BEHEER.contact)}.` : ''}</p>
    <p class="klein">${esc(document.querySelector('#dashKop .versie')?.textContent || '')}. Open source software, zie de technische documentatie.</p>`;
}
{
  const venster = document.getElementById('overVenster');
  document.getElementById('dashOver').addEventListener('click', () => {
    document.getElementById('overTekst').innerHTML = overInhoud();
    venster.showModal();
  });
  document.getElementById('overSluit').onclick = () => venster.close();
  venster.addEventListener('click', e => { if (e.target === venster) venster.close(); });
}

// Na elke keer tekenen van het dashboard: normtoets bijwerken
{
  const vorige = typeof naRenderD3 === 'function' ? naRenderD3 : null;
  naRenderD3 = function () { if (vorige) vorige(); renderNormtoets(); };
}


// #####################################################################
//
//   DEEL V: WIJK ZOEKEN
//
//   Het wijkveld is een zoekveld, net als het buurtveld: typ een deel van
//   de wijknaam (of het wijknummer) en kies een wijk uit de lijst, met de
//   muis of met de pijltjestoetsen en Enter. Bovenaan de lijst staat
//   "Alle wijken". Het bolletje voor elke wijk heeft de kleur van de
//   gemiddelde groenscore van de wijk. Het veld leegmaken (✕) kiest weer
//   alle wijken.
//   De verborgen keuzelijst #d3Wijk blijft de plek waar de gekozen wijk
//   staat, zodat de rest van het dashboard niet verandert.
//
// #####################################################################

var WZ = { items: [], actief: -1 };                         // var: kan al eerder worden aangeroepen

// Gemiddelde groenscore van een wijk (gewogen naar inwoners)
function wijkScore(code) {
  let som = 0, gewicht = 0;
  for (const f of D3.buurten) {
    const b = f.properties;
    if (b.wijkcode !== code) continue;
    const t = D3.resultaten.get(b.buurtcode)?.totaal;
    if (t == null) continue;
    const g = b.inwoners || 1;
    som += t * g; gewicht += g;
  }
  return gewicht ? som / gewicht : null;
}

// Het zoekveld laat de gekozen wijk zien (aangeroepen na het vullen van de lijst en na het kiezen)
function werkWijkVeldBij() {
  const veld = document.getElementById('d3WijkZoek');
  if (!veld || !WZ) return;
  const n = WIJK.lijst.length;
  veld.disabled = !n;
  veld.value = D3.wijk ? wijkNaam(D3.wijk) : '';
  veld.placeholder = n ? `Alle wijken (${n}): typ om te zoeken` : 'Wijken laden…';
}

function wijkSuggesties(tekst) {
  const t = tekst.trim().toLowerCase();
  const lijst = WIJK.lijst
    .filter(w => !t || w.naam.toLowerCase().includes(t) || String(w.code).toLowerCase().includes(t))
    .sort((a, b) => {
      const pa = a.naam.toLowerCase().startsWith(t) ? 0 : 1, pb = b.naam.toLowerCase().startsWith(t) ? 0 : 1;
      return pa - pb || a.naam.localeCompare(b.naam, 'nl', { numeric: true });
    });
  return t ? lijst : [{ code: '', naam: 'Alle wijken', n: D3.buurten.length, alle: true }, ...lijst];
}

function toonWijkSuggesties() {
  const lijst = document.getElementById('d3WijkLijst'), veld = document.getElementById('d3WijkZoek');
  lijst.innerHTML = WZ.items.length ? WZ.items.map((w, i) => {
    const s = w.alle ? null : wijkScore(w.code);
    return `<li role="option" id="d3WijkOptie-${i}" data-i="${i}" aria-selected="${i === WZ.actief}"${w.code === (D3.wijk || '') ? ' class="gekozen"' : ''}>
      ${w.alle ? '<span class="stip" style="background:transparent;border:1px solid #9aa4b2"></span>'
               : `<span class="stip" style="background:${schaalKleur(s == null ? null : s / 100)}" title="gemiddelde groenscore ${s == null ? 'onbekend' : dec(s, 0)}"></span>`}${esc(w.naam)}
      <span class="klein"> · ${w.alle ? 'hele gemeente' : `${w.n} ${w.n === 1 ? 'buurt' : 'buurten'}`}</span></li>`;
  }).join('') : '<li class="leeg-optie" aria-disabled="true">Geen wijk gevonden</li>';
  lijst.hidden = false;
  veld.setAttribute('aria-expanded', 'true');
  veld.setAttribute('aria-activedescendant', WZ.actief >= 0 ? `d3WijkOptie-${WZ.actief}` : '');
}
function sluitWijkLijst() {
  WZ.items = []; WZ.actief = -1;
  const lijst = document.getElementById('d3WijkLijst'), veld = document.getElementById('d3WijkZoek');
  lijst.hidden = true; lijst.innerHTML = '';
  veld.setAttribute('aria-expanded', 'false');
  veld.removeAttribute('aria-activedescendant');
}

// Een wijk kiezen: via de verborgen keuzelijst, zodat kiesWijk (deel P) alles bijwerkt
function kiesWijkUitLijst(w) {
  sluitWijkLijst();
  const keuze = document.getElementById('d3Wijk');
  if ((keuze.value || '') !== (w.code || '')) {
    keuze.value = w.code || '';
    keuze.dispatchEvent(new Event('change', { bubbles: true }));
  }
  werkWijkVeldBij();
}

{
  const veld = document.getElementById('d3WijkZoek'), lijst = document.getElementById('d3WijkLijst');
  const toon = alles => {
    WZ.items = wijkSuggesties(alles ? '' : veld.value);
    const nu = WZ.items.findIndex(w => (w.code || '') === (D3.wijk || ''));
    WZ.actief = alles && nu >= 0 ? nu : WZ.items.length ? 0 : -1;
    toonWijkSuggesties();
    if (alles && nu >= 0) document.getElementById(`d3WijkOptie-${nu}`)?.scrollIntoView({ block: 'nearest' });
  };
  veld.addEventListener('focus', () => { veld.select(); toon(true); });
  veld.addEventListener('click', () => { if (lijst.hidden) { veld.select(); toon(true); } });   // opnieuw klikken: meteen overtypen
  veld.addEventListener('input', () => toon(false));
  veld.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (lijst.hidden) { toon(true); return; }
      if (!WZ.items.length) return;
      WZ.actief = (WZ.actief + (e.key === 'ArrowDown' ? 1 : -1) + WZ.items.length) % WZ.items.length;
      toonWijkSuggesties();
      document.getElementById(`d3WijkOptie-${WZ.actief}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!veld.value.trim()) kiesWijkUitLijst({ code: '' });
      else if (WZ.items[WZ.actief]) kiesWijkUitLijst(WZ.items[WZ.actief]);
    } else if (e.key === 'Escape') {
      e.preventDefault();                                     // niet ook de woning wissen
      sluitWijkLijst(); werkWijkVeldBij();
    }
  });
  // het kruisje in het zoekveld: weer alle wijken
  veld.addEventListener('search', () => { if (!veld.value.trim()) kiesWijkUitLijst({ code: '' }); });
  lijst.addEventListener('mousedown', e => {
    const li = e.target.closest('[data-i]');
    if (li) { e.preventDefault(); kiesWijkUitLijst(WZ.items[+li.dataset.i]); }
  });
  // weg zonder te kiezen: de gekozen wijk weer tonen (een leeg veld = alle wijken)
  veld.addEventListener('blur', () => setTimeout(() => {
    if (lijst.hidden) return;
    if (!veld.value.trim() && D3.wijk) kiesWijkUitLijst({ code: '' });
    else { sluitWijkLijst(); werkWijkVeldBij(); }
  }, 150));
  werkWijkVeldBij();
}


// #####################################################################
//
//   DEEL W: BOOMHOOGTE (AHN, Actueel Hoogtebestand Nederland)
//
//   De hoogte van een boom = hoogte van het oppervlak (DSM, met bomen en
//   gebouwen) min de hoogte van de grond (DTM). Beide komen uit het AHN
//   (cellen van 0,5 m, PDOK, CC0). Instelling 22.
//
//   1. Per buurt: voor elke cel van de Bomenkaart die grotendeels boomkroon
//      is, de hoogte van de kroon. Daaruit per buurt een verdeling in
//      stappen van 1 m, en daarmee de gemiddelde boomhoogte en het aandeel
//      hoge bomen (vanaf BOOM_HOOG_M). Bewaard in de browser.
//      Op de kaart: "Kleur op: Boomhoogte".
//   2. Per woning: het hoogtebestand rond de woning (cellen van 1 m). Waar
//      de Bomenkaart kroon geeft en geen gebouw (BAG) staat, worden de
//      boomtoppen gezocht (hoogste punt in de buurt, minstens de gekozen
//      minimale hoogte). Zo worden de bomen binnen 30 m echt geteld, met
//      hun hoogte. Op de kaart staat bij elke boom een boompje met de hoogte.
//   3. "Boom telt vanaf" (Instellingen): bomen lager dan deze hoogte tellen
//      niet mee bij de woning en in de boomhoogte per buurt. De 3 en de 30
//      per buurt komen uit de Bomenkaart (bomen vanaf 2,5 m).
//   Lukt het hoogtebestand niet, dan werkt alles zoals zonder boomhoogte.
//
// #####################################################################

var BH = { status: '', fout: '', formaat: null, versie: null };      // var: kan al eerder worden aangeroepen
const BH_STAP_M = 1, BH_MAX_M = 40;                                     // verdeling in stappen van 1 m, tot 40 m

// Een stuk hoogtebestand (DSM of DTM) als getallen in meter (NaN = geen gegevens).
// Probeert WCS 1.0.0 met een paar bestandsformaten, daarna WCS 2.0.1; wat werkt wordt onthouden.
async function haalAhnStuk(coverage, [w, z, o, n], W, H) {
  // was de dienst net onbereikbaar, dan niet steeds opnieuw wachten (5 minuten)
  if (BH.onbereikbaar && Date.now() - BH.onbereikbaar < 300000) throw new Error('hoogtebestand AHN nu niet bereikbaar');
  await laadGeoTiff();
  const v1 = fmt => AHN.wcs + '?' + new URLSearchParams({ service: 'WCS', version: '1.0.0', request: 'GetCoverage', coverage,
    crs: 'EPSG:28992', response_crs: 'EPSG:28992', bbox: [w, z, o, n].map(v => Math.round(v * 10) / 10).join(','), width: W, height: H, format: fmt });
  const v2 = fmt => `${AHN.wcs}?service=WCS&version=2.0.1&request=GetCoverage&coverageId=${coverage}&format=${encodeURIComponent(fmt)}`
    + `&subset=x(${w},${o})&subset=y(${z},${n})&scalesize=x(${W}),y(${H})`;
  const pogingen = [];
  if (BH.formaat) pogingen.push([BH.versie, BH.formaat]);
  for (const fmt of ['image/tiff', 'GEOTIFF_FLOAT32', 'GeoTIFF']) pogingen.push(['1', fmt]);
  pogingen.push(['2', 'image/tiff']);
  let laatste = null;
  for (const [versie, fmt] of pogingen) {
    try {
      const stop = new AbortController(), klok = setTimeout(() => stop.abort(), AHN.limietMs);   // nooit blijven wachten
      let antwoord;
      try { antwoord = await fetch(versie === '2' ? v2(fmt) : v1(fmt), { signal: stop.signal }); }
      catch (e) { BH.onbereikbaar = Date.now(); throw Object.assign(new Error('geen verbinding of geen antwoord'), { netwerk: true }); }
      finally { clearTimeout(klok); }
      if (!antwoord.ok) throw new Error(`HTTP ${antwoord.status}`);
      const buf = await antwoord.arrayBuffer();
      const kop = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
      if (!((kop[0] === 0x49 && kop[1] === 0x49) || (kop[0] === 0x4d && kop[1] === 0x4d)))
        throw new Error(new TextDecoder().decode(buf.slice(0, 300)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'geen GeoTIFF');
      const img = await (await GeoTIFF.fromArrayBuffer(buf)).getImage();
      const [band] = await img.readRasters();
      const iw = img.getWidth(), ih = img.getHeight(), nodata = img.getGDALNoData();
      const uit = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        const sy = Math.min(ih - 1, Math.floor(y * ih / H));
        for (let x = 0; x < W; x++) {
          const v = band[sy * iw + Math.min(iw - 1, Math.floor(x * iw / W))];
          uit[y * W + x] = v == null || isNaN(v) || v === nodata || v > 1000 || v < -100 ? NaN : v;
        }
      }
      BH.versie = versie; BH.formaat = fmt;
      return uit;
    } catch (e) { laatste = e; if (e.netwerk) break; }          // geen verbinding: andere formaten helpen niet
  }
  throw new Error(`hoogtebestand AHN niet in te lezen (${laatste?.message || 'onbekende fout'})`);
}
// Groot gebied in stukken van hoogstens 1500 bij 1500 cellen
async function haalAhn(coverage, [w, z, o, n], W, H) {
  const MAX = 1500, uit = new Float32Array(W * H).fill(NaN), dx = (o - w) / W, dy = (n - z) / H, taken = [];
  for (let y0 = 0; y0 < H; y0 += MAX) for (let x0 = 0; x0 < W; x0 += MAX) {
    const bw = Math.min(MAX, W - x0), bh = Math.min(MAX, H - y0);
    taken.push(haalAhnStuk(coverage, [w + x0 * dx, n - (y0 + bh) * dy, w + (x0 + bw) * dx, n - y0 * dy], bw, bh).then(stuk => {
      for (let y = 0; y < bh; y++) uit.set(stuk.subarray(y * bw, (y + 1) * bw), (y0 + y) * W + x0);
    }));
  }
  await Promise.all(taken);
  return uit;
}
// Boomhoogte (DSM min DTM) voor een raster
async function haalKroonhoogte(bb, W, H) {
  const [dsm, dtm] = await Promise.all([haalAhn(AHN.dsm, bb, W, H), haalAhn(AHN.dtm, bb, W, H)]);
  const uit = new Float32Array(W * H);
  for (let i = 0; i < uit.length; i++) uit[i] = isNaN(dsm[i]) || isNaN(dtm[i]) ? NaN : Math.max(0, dsm[i] - dtm[i]);
  return uit;
}

// ---------------------------------------------------------------------
//  1. Boomhoogte per buurt
// ---------------------------------------------------------------------
async function boomhoogteVoorGemeente(code, buurten, nr) {
  if (!BOOMHOOGTE_AAN || !buurten.length) return;
  const sleutel = `boomhoogte1:${code}:${bomenkaartLaag()}:${D3.cbsJaar || ''}`;
  const bewaard = await uitCache(sleutel, LIVE_BEWAAR_DAGEN);
  if (nr !== D3.volgnummer) return;
  if (bewaard?.buurten) { zetBoomhoogte(buurten, bewaard); BH.status = 'ok'; renderD3(); return; }
  BH.status = 'bezig'; BH.fout = '';
  try {
    await laadGeoTiff();
    const vlakkenVan = g => (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []);
    const rd = buurten.map(f => vlakkenVan(f.geometry).map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y)))));
    let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
    for (const vl of rd) for (const v of vl) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
    w = Math.floor(w / 10) * 10; z = Math.floor(z / 10) * 10; o = Math.ceil(o / 10) * 10; n = Math.ceil(n / 10) * 10;
    let cel = 10;
    if ((o - w) * (n - z) / cel ** 2 > LIVE_MAX_CELLEN) cel = Math.ceil(Math.sqrt((o - w) * (n - z) / LIVE_MAX_CELLEN) / 10) * 10;
    const W = Math.ceil((o - w) / cel), H = Math.ceil((n - z) / cel), bb = [w, n - H * cel, w + W * cel, n];
    const [pct, hoogte] = await Promise.all([haalBomenkaart(bomenkaartLaag(), bb, W, H), haalKroonhoogte(bb, W, H)]);
    if (nr !== D3.volgnummer) return;
    const ids = new Int32Array(W * H);
    rd.forEach((vl, i) => { for (const v of vl) vulVlak(ids, i + 1, v, w, n, cel, cel, W, H); });
    const stappen = BH_MAX_M / BH_STAP_M + 1;
    const hist = Array.from({ length: buurten.length + 1 }, () => new Array(stappen).fill(0));
    for (let k = 0; k < W * H; k++) {
      const id = ids[k];
      if (!id || pct[k] < LIVE_BOOMCEL_PCT || isNaN(hoogte[k])) continue;      // alleen cellen die grotendeels boomkroon zijn
      hist[id][Math.min(stappen - 1, Math.floor(hoogte[k] / BH_STAP_M))]++;
    }
    const uit = { tijd: Date.now(), cel, buurten: {} };
    buurten.forEach((f, i) => { if (hist[i + 1].some(v => v)) uit.buurten[f.properties.buurtcode] = hist[i + 1]; });
    zetBoomhoogte(buurten, uit);
    naarCache(sleutel, uit);
    BH.status = 'ok';
  } catch (e) {
    if (nr !== D3.volgnummer) return;
    console.warn('Boomhoogte:', e);
    BH.status = 'fout'; BH.fout = e.message;
  }
  renderD3();
}
function zetBoomhoogte(buurten, uit) {
  BH.info = { tijd: uit.tijd, cel: uit.cel };
  for (const f of buurten) f.properties.boom_hoogte_hist = uit.buurten[f.properties.buurtcode] || null;
}
// Gemiddelde hoogte en aandeel hoge bomen uit een verdeling, voor bomen vanaf de gekozen minimale hoogte
function hoogteUitVerdeling(hist) {
  if (!hist) return null;
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  let n = 0, som = 0, hoog = 0;
  hist.forEach((aantal, i) => {
    const h = (i + 0.5) * BH_STAP_M;
    if (!aantal || h < min) return;
    n += aantal; som += aantal * h; if (h >= BOOM_HOOG_M) hoog += aantal;
  });
  return n ? { gem: som / n, hoog: hoog / n * 100, n } : null;
}
// Voor de gemeente of de gekozen wijk: alle verdelingen samen
function hoogteStat() {
  const stappen = BH_MAX_M / BH_STAP_M + 1, som = new Array(stappen).fill(0);
  let iets = false;
  for (const f of (typeof gefilterdeBuurten === 'function' ? gefilterdeBuurten() : D3.buurten)) {
    const h = f.properties.boom_hoogte_hist;
    if (h) { iets = true; h.forEach((v, i) => som[i] += v); }
  }
  return iets ? hoogteUitVerdeling(som) : null;
}
// Kleur op boomhoogte: 0 m = 0, 20 m of hoger = 1 (hoge bomen geven meer schaduw)
const hoogteWaarde = h => (h == null ? null : Math.max(0, Math.min(1, h / 20)));
const buurtHoogte = b => hoogteUitVerdeling(b.boom_hoogte_hist);

// ---------------------------------------------------------------------
//  2. Bomen rond een woning tellen, met hun hoogte
// ---------------------------------------------------------------------
async function bomenMetHoogte(x, y, panden) {
  const r = LIVE_STRAAL_3_M + 10, cel = 1;
  const bb = [Math.floor(x - r), Math.floor(y - r), Math.ceil(x + r), Math.ceil(y + r)];
  const W = (bb[2] - bb[0]) / cel, H = (bb[3] - bb[1]) / cel;
  const k10 = [Math.floor((x - r) / 10) * 10, Math.floor((y - r) / 10) * 10, Math.ceil((x + r) / 10) * 10, Math.ceil((y + r) / 10) * 10];
  const K = (k10[2] - k10[0]) / 10, L = (k10[3] - k10[1]) / 10;
  const [chm, pct] = await Promise.all([haalKroonhoogte(bb, W, H), haalBomenkaart(bomenkaartLaag(), k10, K, L)]);
  // gebouwen (BAG) en plekken zonder kroon in de Bomenkaart tellen niet
  const masker = new Uint8Array(W * H);
  for (const p of panden || []) {
    const vlakken = p.geometry?.type === 'Polygon' ? [p.geometry.coordinates] : p.geometry?.coordinates || [];
    for (const v of vlakken) vulVlak(masker, 1, v.map(ring => ring.map(([lo, la]) => naarRD(lo, la))), bb[0], bb[3], cel, cel, W, H);
  }
  const h = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, cx = bb[0] + (i + 0.5) * cel, cy = bb[3] - (j + 0.5) * cel;
    const ki = Math.floor((cx - k10[0]) / 10), kj = Math.floor((k10[3] - cy) / 10);
    const kroon = ki >= 0 && kj >= 0 && ki < K && kj < L ? pct[kj * K + ki] : -1;
    h[k] = masker[k] || !(kroon > 0) || isNaN(chm[k]) ? 0 : chm[k];
  }
  // boomtoppen en kroonbreedte (zoekBoomtoppen, deel X: dezelfde werkwijze als de bomen in 3D)
  return zoekBoomtoppen(h, W, H, bb, cel)
    .map(t => ({ ...t, afstand: Math.hypot(t.x - x, t.y - y) }))
    .filter(t => t.afstand <= LIVE_STRAAL_3_M + 3);
}
// Panden (BAG) rond een woning: daar staan geen bomen
async function pandenRond(lon, lat) {
  const dLon = 0.0007, dLat = 0.00045;                                   // ruim 40 m rond de woning
  const j = await haalJson(`${BAG_OGC}/pand/items?f=json&limit=300&bbox=${lon - dLon},${lat - dLat},${lon + dLon},${lat + dLat}`);
  return j.features || [];
}
// Tellen met de gekozen minimale hoogte (opnieuw te doen zonder nieuw verzoek)
function telBomenWoning(u) {
  if (!u.boomtoppen) return;
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  u.bomenAhn = u.boomtoppen.filter(t => t.afstand <= LIVE_STRAAL_3_M && t.hoogte >= min);
}
function boomtoppenTekst(u) {
  // nieuwe rekenregels (deel AC): alleen bomen die je ziet van net buiten de gevel
  const b = u.bomenAhn || [], min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  const weg = (u.bomenVerborgen || []).filter(t => t.hoogte >= min).length;
  const wegTekst = weg ? ` ${weg} ${weg === 1 ? 'andere boom staat' : 'andere bomen staan'} binnen ${LIVE_STRAAL_3_M} m van de gevel maar ${weg === 1 ? 'is' : 'zijn'} vanaf die plek niet te zien (achter een gebouw of een andere boom).` : '';
  if (!b.length) return `Vanaf geen enkele plek net buiten de gevel is een boom van ${dec(min, 1)} m of hoger te zien (binnen ${LIVE_STRAAL_3_M} m).${wegTekst}`;
  const hs = b.map(t => t.hoogte), gem = hs.reduce((s, v) => s + v, 0) / hs.length;
  return `${b.length} ${b.length === 1 ? 'boom' : 'bomen'} te zien vanaf de plek net buiten de gevel met het meeste zicht (ring van ${dec(REGELS.ringM, 1)} m, bomen tot ${LIVE_STRAAL_3_M} m), ${b.length === 1 ? `${dec(hs[0], 0)} m hoog`
    : `${dec(Math.min(...hs), 0)} tot ${dec(Math.max(...hs), 0)} m hoog, gemiddeld ${dec(gem, 0)} m`} (zichtlijnen over het hoogtebestand AHN).${wegTekst}`;
}
// Boompje met de hoogte, voor op de kaart
const BOOM_BEELD = new Map();
function boomBeeld(hoogte) {
  const sleutel = Math.round(hoogte);
  if (BOOM_BEELD.has(sleutel)) return BOOM_BEELD.get(sleutel);
  const s = 2, c = document.createElement('canvas'); c.width = 40 * s; c.height = 46 * s;
  const g = c.getContext('2d'); g.scale(s, s);
  g.fillStyle = '#6d4c2f'; g.fillRect(18, 26, 4, 10);
  g.fillStyle = '#2e7d32'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(20, 17, 12, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.roundRect ? g.roundRect(4, 34, 32, 12, 4) : g.rect(4, 34, 32, 12); g.fill();
  g.fillStyle = '#1f2a44'; g.font = '700 10px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${sleutel} m`, 20, 40.5);
  BOOM_BEELD.set(sleutel, c);
  return c;
}
// Na tekenWoning: de getelde bomen op de kaart, groter naarmate ze hoger zijn
function tekenBoomtoppen(ds, u) {
  for (const t of u.bomenAhn || []) {
    const [lon, lat] = naarWgs(t.x, t.y);
    ds.entities.add({ name: `Boom, ${dec(t.hoogte, 0)} m hoog`, position: Cesium.Cartesian3.fromDegrees(lon, lat),
      description: `<p>Boom van ongeveer ${dec(t.hoogte, 1)} m hoog, op ${dec(t.afstand, 0)} m van de gevel. Te zien vanaf de plek voor de gevel met het meeste zicht, telt mee voor de 3.</p>
        <p class="klein">Hoogte uit het Actueel Hoogtebestand Nederland (AHN): oppervlak min maaiveld. Indicatie.</p>`,
      billboard: { image: boomBeeld(t.hoogte), scale: 0.45 + Math.min(0.45, t.hoogte / 40), verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
                   heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  }
}
// RD naar graden (omgekeerde van naarRD, benaderingsformules Schreutelkamp en Strang van Hees)
function naarWgs(x, y) {
  const dx = (x - 155000) * 1e-5, dy = (y - 463000) * 1e-5;
  const K = [[0, 1, 3235.65389], [2, 0, -32.58297], [0, 2, -0.24750], [2, 1, -0.84978], [0, 3, -0.06550], [2, 2, -0.01709], [1, 0, -0.00738],
             [4, 0, 0.00530], [2, 3, -0.00039], [4, 1, 0.00033], [1, 1, -0.00012]];
  const L = [[1, 0, 5260.52916], [1, 1, 105.94684], [1, 2, 2.45656], [3, 0, -0.81885], [1, 3, 0.05594], [3, 1, -0.05607], [0, 1, 0.01199],
             [3, 2, -0.00256], [1, 4, 0.00128], [0, 2, 0.00022], [2, 0, -0.00022], [5, 0, 0.00026]];
  let la = 0, lo = 0;
  for (const [p, q, c] of K) la += c * dx ** p * dy ** q;
  for (const [p, q, c] of L) lo += c * dx ** p * dy ** q;
  return [5.38720621 + lo / 3600, 52.15517440 + la / 3600];
}

// ---------------------------------------------------------------------
//  3. Bediening: "Boom telt vanaf"
// ---------------------------------------------------------------------
{
  const keuze = document.getElementById('d3BoomMin');
  if (keuze) {
    keuze.innerHTML = BOOM_MIN_KEUZES.map(h => `<option value="${h}">${dec(h, 1)} m</option>`).join('');
    keuze.value = String(D3.boomMinH);
    keuze.addEventListener('change', e => {
      e.stopPropagation();
      D3.boomMinH = Number(keuze.value);
      bewaarD3();
      if (WONING.uitslag?.boomtoppen) {
        telBomenWoning(WONING.uitslag);
        if (WONING.uitslag.vooraf) voorafUitslag(WONING.uitslag);   // de 3 blijft de vooraf berekende waarde (versie 07-12-2026 b), de nieuwe telling is alleen voor de bomen op de kaart
        tekenWoning(); renderWoning();
      }
      kleurBuurten(); renderD3();
      if (typeof hertekenBomen3D === 'function') hertekenBomen3D();      // bomen in 3D (deel X)
    });
  }
  if (!BOOMHOOGTE_AAN) document.body.classList.add('geen-boomhoogte');
}


// #####################################################################
//
//   DEEL X: BOMEN IN 3D
//
//   Zoom je in (camera lager dan BOMEN3D_TOT_M), dan staan de bomen als
//   3D-model op de kaart: een stam en een kroon, zo hoog en zo breed als
//   ze in het hoogtebestand (AHN) zijn. Werkwijze per tegel van
//   BOMEN3D_TEGEL_M (vast raster in RD):
//   1. Kroonhoogte (oppervlak min maaiveld) in cellen van 1 m, alleen waar
//      de Bomenkaart kroon geeft en geen pand (BAG) staat.
//   2. Boomtoppen zoeken (zoekBoomtoppen, ook gebruikt bij een woning):
//      het hoogste punt binnen 3 m, met rondom een duidelijk lagere kroon
//      (zo vallen platte daken en muren af). Per boom de kroonbreedte:
//      waar de kroon tot ruim de helft van de tophoogte is gezakt.
//   3. De bomen bewaren in de browser (BOMEN3D_BEWAAR_DAGEN) en tekenen als
//      één 3D-object per tegel (snel, ook met duizenden bomen). Een loofboom
//      is een stam met een kroon als wolk van vijf bollen, een smalle hoge
//      boom (kroon smaller dan 14% van de hoogte) een naaldboom van drie
//      gestapelde kegels. De voet van
//      elke boom staat op het terrein van de kaart.
//   Alleen de tegels rond het midden van het beeld worden geladen, de
//   dichtstbijzijnde eerst. Klik op een boom voor zijn hoogte.
//   Bij een gekozen woning staan boven de getelde bomen hun hoogtes en een
//   ring in de kleur van de uitslag (deel W).
//
// #####################################################################

var B3D = { tegels: new Map(), bezig: 0, wachtrij: [], aan: BOMEN3D_AAN, status: '' };   // var: kan al eerder worden aangeroepen

// ---------------------------------------------------------------------
//  1. Boomtoppen in een raster van kroonhoogtes (gedeeld met de woning)
//     h  = kroonhoogte per cel (0 = geen boom), W x H cellen van cel m,
//     bb = [west, zuid, oost, noord] in RD. Geeft [{ x, y, hoogte, straal }].
// ---------------------------------------------------------------------
function zoekBoomtoppen(h, W, H, bb, cel) {
  // licht gladstrijken (3 bij 3) tegen ruis in de kroon
  const g = new Float32Array(W * H);
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (!(h[j * W + i] > 0)) continue;
    let s = 0, c = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = h[(j + b) * W + i + a]; if (v > 0) { s += v; c++; } }
    g[j * W + i] = s / c;
  }
  const rr = Math.max(1, Math.round(BOOM_TOP_AFSTAND_M / cel)), toppen = [];
  const rmax = Math.round(9 / cel);
  for (let j = rr; j < H - rr; j++) for (let i = rr; i < W - rr; i++) {
    const v = g[j * W + i];
    if (v < 2) continue;
    let top = true;
    for (let b = -rr; b <= rr && top; b++) for (let a = -rr; a <= rr; a++) {
      if ((a || b) && a * a + b * b <= rr * rr && g[(j + b) * W + i + a] > v) { top = false; break; }
    }
    if (!top) continue;
    // een kroon is bol, een dak of muur is plat: rondom (op ongeveer 3 m) moet het duidelijk lager zijn
    let rs = 0, rc = 0;
    for (let q = 0; q < 16; q++) {
      const a = q / 16 * Math.PI * 2, ii = Math.round(i + Math.cos(a) * rr), jj = Math.round(j + Math.sin(a) * rr);
      if (ii >= 0 && jj >= 0 && ii < W && jj < H && g[jj * W + ii] > 0) { rs += g[jj * W + ii]; rc++; }   // alleen punten op de kroon zelf
    }
    if (rc >= 4 && rs / rc > v - Math.max(0.3, v * 0.04)) continue;
    const tx = bb[0] + (i + 0.5) * cel, ty = bb[3] - (j + 0.5) * cel;
    if (toppen.some(t => Math.abs(t.x - tx) < BOOM_TOP_AFSTAND_M && Math.abs(t.y - ty) < BOOM_TOP_AFSTAND_M
                         && Math.hypot(t.x - tx, t.y - ty) < BOOM_TOP_AFSTAND_M)) continue;   // gelijke toppen naast elkaar: één boom
    // kroonbreedte: in 8 richtingen tot waar de kroon onder 55% van de tophoogte zakt
    let som = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const stap = Math.hypot(dx, dy);
      let k = 1;
      for (; k <= rmax; k++) {
        const ii = i + dx * k, jj = j + dy * k;
        if (ii < 0 || jj < 0 || ii >= W || jj >= H || !(g[jj * W + ii] >= 0.55 * v)) break;
      }
      som += (k - 0.5) * stap * cel;
    }
    toppen.push({ x: tx, y: ty, hoogte: h[j * W + i] || v, straal: Math.max(1.2, Math.min(9, som / 8)) });
  }
  return toppen;
}

// ---------------------------------------------------------------------
//  2. Eén tegel: bomen berekenen of uit het geheugen van de browser halen
// ---------------------------------------------------------------------
async function bomenVanTegel(i, j) {
  const T = BOMEN3D_TEGEL_M, sleutel = `bomen3d1:${T}:${i}:${j}:${bomenkaartLaag()}`;
  const bewaard = await uitCache(sleutel, BOMEN3D_BEWAAR_DAGEN);
  if (bewaard?.bomen) return bewaard.bomen;
  const bb = [i * T, j * T, (i + 1) * T, (j + 1) * T], cel = 1, W = T / cel, H = T / cel;
  const K = T / 10;
  const [lo1, la1] = naarWgs(bb[0], bb[1]), [lo2, la2] = naarWgs(bb[2], bb[3]);
  const [chm, pct, panden] = await Promise.all([
    haalKroonhoogte(bb, W, H),
    haalBomenkaart(bomenkaartLaag(), bb, K, K),
    ogcAlle(`${BAG_OGC}/pand/items?f=json&limit=1000&bbox=${Math.min(lo1, lo2) - 0.0002},${Math.min(la1, la2) - 0.0002},${Math.max(lo1, lo2) + 0.0002},${Math.max(la1, la2) + 0.0002}`).catch(() => []),
  ]);
  const masker = new Uint8Array(W * H);
  for (const p of panden) {
    const vlakken = p.geometry?.type === 'Polygon' ? [p.geometry.coordinates] : p.geometry?.coordinates || [];
    for (const v of vlakken) vulVlak(masker, 1, v.map(ring => ring.map(([lo, la]) => naarRD(lo, la))), bb[0], bb[3], cel, cel, W, H);
  }
  const h = new Float32Array(W * H);
  for (let jj = 0; jj < H; jj++) for (let ii = 0; ii < W; ii++) {
    const k = jj * W + ii, kroon = pct[Math.floor(jj / 10) * K + Math.floor(ii / 10)];
    h[k] = masker[k] || !(kroon > 0) || isNaN(chm[k]) ? 0 : chm[k];
  }
  const bomen = zoekBoomtoppen(h, W, H, bb, cel).filter(t => t.hoogte >= 2.5)
    .map(t => [Math.round(t.x * 10) / 10, Math.round(t.y * 10) / 10, Math.round(t.hoogte * 10) / 10, Math.round(t.straal * 10) / 10]);
  naarCache(sleutel, { bomen, tijd: Date.now() });
  return bomen;
}

// ---------------------------------------------------------------------
//  3. Tekenen: stam en kroon per boom, één 3D-object per tegel
// ---------------------------------------------------------------------
const KROON_LAAG = Cesium.Color.fromCssColorString('#7cb661'), KROON_HOOG = Cesium.Color.fromCssColorString('#2f6d33');
const STAM_KLEUR = Cesium.Color.fromCssColorString('#6d4c2f');
async function tekenTegelBomen(tegel) {
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  const bomen = tegel.bomen.filter(b => b[2] >= min);
  if (!bomen.length) return;
  // voet van elke boom op het terrein van de kaart (zelfde hoogte als de gebouwen van 3DBAG)
  const plekken = bomen.map(([x, y]) => { const [lo, la] = naarWgs(x, y); return Cesium.Cartographic.fromDegrees(lo, la); });
  try {
    await Promise.race([Cesium.sampleTerrainMostDetailed(viewer.terrainProvider, plekken),
                        new Promise((k, f) => setTimeout(() => f(new Error('terrein te traag')), 8000))]);
  } catch { for (const p of plekken) if (!isFinite(p.height)) p.height = 0; }
  const instanties = [];
  const VF = Cesium.PerInstanceColorAppearance.VERTEX_FORMAT;
  const bol = new Cesium.EllipsoidGeometry({ radii: new Cesium.Cartesian3(1, 1, 1), stackPartitions: 6, slicePartitions: 9, vertexFormat: VF });
  const kegel = new Cesium.CylinderGeometry({ length: 1, topRadius: 0, bottomRadius: 1, slices: 9, vertexFormat: VF });
  const kleur = c => ({ color: Cesium.ColorGeometryInstanceAttribute.fromColor(c) });
  // een vorm (bol of kegel) op plek (dx, dy, dz) in meter vanaf de voet, geschaald naar (sx, sy, sz)
  const vorm = (geo, enu, dx, dy, dz, sx, sy, sz, c, id) => {
    const m = Cesium.Matrix4.multiplyByTranslation(enu, new Cesium.Cartesian3(dx, dy, dz), new Cesium.Matrix4());
    Cesium.Matrix4.multiplyByScale(m, new Cesium.Cartesian3(sx, sy, sz), m);
    instanties.push(new Cesium.GeometryInstance({ geometry: geo, modelMatrix: m, attributes: kleur(c), id }));
  };
  bomen.forEach(([x, y, hoogte, straal], k) => {
    const voet = Cesium.Cartesian3.fromRadians(plekken[k].longitude, plekken[k].latitude, isFinite(plekken[k].height) ? plekken[k].height : 0);
    const enu = Cesium.Transforms.eastNorthUpToFixedFrame(voet);
    const id = { boom: true, hoogte, straal };
    const toeval = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1;      // vaste "willekeur" per boom (draaiing, kleur)
    const t = Math.max(0, Math.min(1, (hoogte - 4) / 16));
    const groen = Cesium.Color.lerp(KROON_LAAG, KROON_HOOG, t, new Cesium.Color());
    const licht = Cesium.Color.lerp(groen, Cesium.Color.fromCssColorString('#a6d27f'), 0.35, new Cesium.Color());
    const donker = Cesium.Color.lerp(groen, Cesium.Color.fromCssColorString('#1e4a22'), 0.25, new Cesium.Color());
    // kroonbreedte: gemeten, maar minstens 30% en hoogstens 45% van de hoogte (een kroon is ongeveer even breed als hoog)
    const r = Math.max(1.2, Math.min(hoogte * 0.45, Math.max(straal, hoogte * 0.3)));
    const naald = straal < hoogte * 0.14 && hoogte > 8;                      // smal en hoog: naaldboom (kegels)
    const basis = hoogte * (naald ? 0.2 : 0.35);                             // onderkant van de kroon
    const Hc = (hoogte - basis) / 2, cz = basis + Hc;                        // halve kroonhoogte en midden van de kroon
    // stam: tot in de kroon, dikker bij hogere bomen
    const stamL = naald ? hoogte * 0.5 : cz;
    vorm(new Cesium.CylinderGeometry({ length: stamL, topRadius: 0.1 + hoogte * 0.008, bottomRadius: 0.16 + hoogte * 0.014, slices: 6, vertexFormat: VF }),
         enu, 0, 0, stamL / 2, 1, 1, 1, STAM_KLEUR, id);
    if (naald) {
      // naaldboom: drie gestapelde kegels
      const rn = Math.max(1, straal * 1.1);
      vorm(kegel, enu, 0, 0, basis + Hc * 0.55, rn, rn, Hc * 1.1, donker, id);
      vorm(kegel, enu, 0, 0, basis + Hc * 1.05, rn * 0.78, rn * 0.78, Hc * 0.95, groen, id);
      vorm(kegel, enu, 0, 0, basis + Hc * 1.5, rn * 0.52, rn * 0.52, Hc * 0.8, licht, id);
      return;
    }
    // loofboom: een wolk van vijf bollen (midden, top en drie of vier rondom, iets lager)
    vorm(bol, enu, 0, 0, cz + Hc * 0.1, r * 0.75, r * 0.75, Hc * 0.8, groen, id);
    vorm(bol, enu, 0, 0, cz + Hc * 0.55, r * 0.48, r * 0.48, Hc * 0.45, licht, id);
    const n = hoogte > 6 ? 4 : 3;
    for (let q = 0; q < n; q++) {
      const a = (q / n + toeval) * Math.PI * 2, d = r * 0.42;
      vorm(bol, enu, Math.cos(a) * d, Math.sin(a) * d, cz - Hc * (0.1 + 0.1 * ((q + toeval * 3) % 2)), r * 0.58, r * 0.58, Hc * 0.62, q % 2 ? donker : groen, id);
    }
  });
  if (tegel.primitive) viewer.scene.primitives.remove(tegel.primitive);
  tegel.primitive = viewer.scene.primitives.add(new Cesium.Primitive({
    geometryInstances: instanties, asynchronous: true, releaseGeometryInstances: true,
    appearance: new Cesium.PerInstanceColorAppearance({ closed: true, translucent: false }) }));
  tegel.primitive.show = B3D.aan && tegel.inBeeld;
  tegel.getekendMin = min;
  blijfTekenen(3000);
}

// ---------------------------------------------------------------------
//  4. Welke tegels zijn nodig? (na elke camerabeweging)
// ---------------------------------------------------------------------
function middenVanBeeld() {
  const c = viewer.scene.canvas, ray = viewer.camera.getPickRay(new Cesium.Cartesian2(c.clientWidth / 2, c.clientHeight / 2));
  const p = ray && viewer.scene.globe.pick(ray, viewer.scene);
  const carto = p ? Cesium.Cartographic.fromCartesian(p) : viewer.camera.positionCartographic;
  return naarRD(Cesium.Math.toDegrees(carto.longitude), Cesium.Math.toDegrees(carto.latitude));
}
function werkBomen3DBij() {
  const hoogte = viewer.camera.positionCartographic.height;
  const dichtbij = B3D.aan && hoogte < BOMEN3D_TOT_M;
  const nodig = new Set();
  if (dichtbij) {
    const [mx, my] = middenVanBeeld(), T = BOMEN3D_TEGEL_M;
    const straal = Math.max(T, Math.min(1500, hoogte * 1.2));
    const kandidaten = [];
    for (let j = Math.floor((my - straal) / T); j <= Math.floor((my + straal) / T); j++)
      for (let i = Math.floor((mx - straal) / T); i <= Math.floor((mx + straal) / T); i++) {
        const d = Math.hypot((i + 0.5) * T - mx, (j + 0.5) * T - my);
        if (d <= straal + T * 0.71) kandidaten.push([d, i, j]);
      }
    kandidaten.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of kandidaten.slice(0, BOMEN3D_MAX_TEGELS)) nodig.add(`${i}:${j}`);
  }
  for (const [sleutel, tegel] of B3D.tegels) {
    tegel.inBeeld = nodig.has(sleutel);
    if (tegel.primitive) tegel.primitive.show = B3D.aan && tegel.inBeeld;
  }
  for (const sleutel of nodig) {
    if (B3D.tegels.has(sleutel)) continue;
    const [i, j] = sleutel.split(':').map(Number);
    const tegel = { i, j, inBeeld: true, bomen: null, primitive: null };
    B3D.tegels.set(sleutel, tegel);
    B3D.wachtrij.push(tegel);
  }
  // niet meer nodige tegels in de wachtrij overslaan; oude tegels opruimen als het er te veel worden
  B3D.wachtrij = B3D.wachtrij.filter(t => t.inBeeld);
  if (B3D.tegels.size > BOMEN3D_MAX_TEGELS * 3) {
    for (const [sleutel, tegel] of B3D.tegels) {
      if (tegel.inBeeld || !tegel.bomen) continue;
      if (tegel.primitive) viewer.scene.primitives.remove(tegel.primitive);
      B3D.tegels.delete(sleutel);
      if (B3D.tegels.size <= BOMEN3D_MAX_TEGELS * 2) break;
    }
  }
  laadVolgendeTegels();
  blijfTekenen(500);
}
function laadVolgendeTegels() {
  while (B3D.bezig < 3 && B3D.wachtrij.length) {
    const tegel = B3D.wachtrij.shift();
    if (!tegel.inBeeld) { B3D.tegels.delete(`${tegel.i}:${tegel.j}`); continue; }
    B3D.bezig++; B3D.status = 'bezig';
    bomenVanTegel(tegel.i, tegel.j)
      .then(bomen => { tegel.bomen = bomen; return tekenTegelBomen(tegel); })
      .catch(e => { console.warn('Bomen in 3D:', e); tegel.fout = e.message; B3D.fout = e.message; })
      .finally(() => { B3D.bezig--; B3D.status = B3D.bezig || B3D.wachtrij.length ? 'bezig' : ''; laadVolgendeTegels(); });
  }
}
// "Boom telt vanaf" veranderd: tegels opnieuw tekenen (zonder nieuw verzoek)
function hertekenBomen3D() {
  for (const tegel of B3D.tegels.values()) if (tegel.bomen && tegel.getekendMin !== D3.boomMinH) tekenTegelBomen(tegel);
}
function zetBomen3D(aan) {
  B3D.aan = aan;
  schrijfOpslag('bomen3d-2', aan);
  const vinkje = document.getElementById('d3Bomen3D');
  if (vinkje) vinkje.checked = aan;
  werkBomen3DBij();
}

// ---------------------------------------------------------------------
//  5. Bediening, klikken op een boom, labels bij de woning
// ---------------------------------------------------------------------
if (BOMEN3D_AAN && BOOMHOOGTE_AAN) {
  const bewaard = leesOpslag('bomen3d-2');
  B3D.aan = typeof bewaard === 'boolean' ? bewaard : BOMEN3D_START;
  document.getElementById('d3Bomen3D')?.addEventListener('change', e => { e.stopPropagation(); zetBomen3D(e.target.checked); });
  const vinkje = document.getElementById('d3Bomen3D');
  if (vinkje) vinkje.checked = B3D.aan;
  viewer.camera.moveEnd.addEventListener(werkBomen3DBij);
  // klik op een boom: hoogte en kroonbreedte in een korte melding
  new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas).setInputAction(klik => {
    const p = viewer.scene.pick(klik.position);
    if (p?.id?.boom) kaartMelding(`Boom van ongeveer ${dec(p.id.hoogte, 0)} m hoog, kroon ${dec(p.id.straal * 2, 0)} m breed (AHN)`);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  setTimeout(werkBomen3DBij, 3000);
} else {
  B3D.aan = false;
  document.body.classList.add('geen-bomen3d');
}

// Bij een woning: boven elke getelde boom de hoogte, en een ring in de kleur van de uitslag.
// Staan de bomen niet in 3D (uit of niet gelukt), dan een boompje zoals in deel W.
const tekenBoomtoppenPlat = tekenBoomtoppen;
tekenBoomtoppen = function (ds, u) {
  if (!B3D.aan) return tekenBoomtoppenPlat(ds, u);
  const kleur = Cesium.Color.fromCssColorString(okKleur(u.ok3));
  for (const t of u.bomenAhn || []) {
    const [lon, lat] = naarWgs(t.x, t.y);
    ds.entities.add({ name: `Boom, ${dec(t.hoogte, 0)} m hoog`, position: Cesium.Cartesian3.fromDegrees(lon, lat, t.hoogte + 2),
      description: `<p>Boom van ongeveer ${dec(t.hoogte, 1)} m hoog, op ${dec(t.afstand, 0)} m van de woning. Telt mee voor de 3.</p>
        <p class="klein">Hoogte uit het Actueel Hoogtebestand Nederland (AHN): oppervlak min maaiveld. Indicatie.</p>`,
      label: { text: `${dec(t.hoogte, 0)} m`, font: '700 13px system-ui, sans-serif', fillColor: Cesium.Color.WHITE,
               outlineColor: Cesium.Color.fromCssColorString('#1f2a44'), outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
               heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND, verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
               disableDepthTestDistance: Number.POSITIVE_INFINITY },
      ellipse: { semiMajorAxis: Math.max(1.5, t.straal || 2.5), semiMinorAxis: Math.max(1.5, t.straal || 2.5), material: kleur.withAlpha(0.35),
                 classificationType: Cesium.ClassificationType.TERRAIN, zIndex: 6 } });
  }
  // de tegels rond de woning meteen laden, ook als de camera nog hoog staat
  if (u.bomenAhn?.length) {
    const T = BOMEN3D_TEGEL_M, [x, y] = naarRD(u.lon, u.lat);
    for (let j = Math.floor((y - 40) / T); j <= Math.floor((y + 40) / T); j++) for (let i = Math.floor((x - 40) / T); i <= Math.floor((x + 40) / T); i++) {
      const sleutel = `${i}:${j}`;
      if (!B3D.tegels.has(sleutel)) { const tegel = { i, j, inBeeld: true, bomen: null, primitive: null }; B3D.tegels.set(sleutel, tegel); B3D.wachtrij.unshift(tegel); }
    }
    laadVolgendeTegels();
  }
};


// #####################################################################
//
//   DEEL AC: NIEUWE REKENREGELS (dashboards "nieuwe rekenregels")
//   Versie 30-11-2026: gelijkgetrokken met de repository
//   RobertoTjesse/3-30-300-regel (indicator_3_bomen en indicator_300_park).
//
//   3   = per woning het grootste aantal bomen dat te ZIEN is vanaf één plek
//         net buiten de gevel (ring van 1,5 m rond het pand, buiten alle panden,
//         cellen van 0,5 m). Per boom een zichtlijn vanaf de kroontop (hoogste
//         punt van het oppervlak binnen 1,5 m, geen gebouw) naar 1,8 m boven het
//         oppervlak in de ring, hoogstens 30 m ver, over het oppervlaktemodel
//         van het AHN. Repository: 02_compute_viewsheds.py en 04_score_buildings.py.
//         Woningen: BAG-adressen met woonfunctie in gebruik, per pand; het pand
//         hoort bij de buurt waar zijn middelpunt ligt (06_area_summaries.py).
//   30  = oppervlak onder boomkronen gedeeld door het LANDoppervlak binnen
//         500 m van de gevel (ongewijzigd sinds 27-11-2026).
//   300 = looproute van het BAG-adres naar de dichtstbijzijnde ingang van een
//         park of ander openbaar groen van minstens 300 m² (repository:
//         01_prepare.py en 03_grass.py): groen uit TOP10NL (7 typen, zonder begraafplaatsen en volkstuinen) en parken
//         uit OpenStreetMap, zonder water en smalle stroken; ingangen waar een
//         pad de rand kruist, bij een poort, of langs een open rand; adres naar
//         de dichtstbijzijnde weg binnen 75 m; een adres in het groen = 0 m.
//
//   Instelling 25: REGELS (hieronder).
//
// #####################################################################

// =====================================================================
//  25. NIEUWE REKENREGELS
//      De 3 (repository indicator_3_bomen/etl/config.py):
//      doelHoogte     = het doel ligt zoveel meter boven het oppervlak (TARGET_HEIGHT)
//      ringM          = breedte van de ring buiten de gevel (FACADE_RING_M)
//      kroonTopStraal = de kroontop is het hoogste punt binnen zoveel meter (TREE_HEIGHT_BUFFER_RADIUS)
//      maxBoomH       = hoger dan dit is geen boom (TREE_HEIGHT_MAX_PLAUSIBLE)
//      ahnCel         = cel van het hoogtebestand (AHN 0,5 m)
//      zichtStap      = stap langs een zichtlijn (m)
//      bagStatus      = BAG-statussen die als bewoond tellen (BAG_STATUSES_IN_USE)
//      tegelM         = woningen per vak van zoveel meter samen rekenen
//      bagPaginas     = hoogstens zoveel pagina's van 1000 BAG-objecten per buurt
//      De 30:
//      water          = waterkaart (TOP10NL waterdeel, WMS), ook om water uit het groen te knippen (300)
//      De 300 (repository indicator_300_park/etl/config.py):
//      groenMinM2     = kleinste groen dat meetelt (MIN_PARK_AREA_M2)
//      randVerhouding = smalle strook: omtrek / oppervlak groter dan dit (MAX_EDGE_RATIO)
//      woningSnapM    = een adres verder dan dit van een weg krijgt geen afstand (HOME_SNAP_M)
//      poortM         = een poort zoveel meter van de rand is een ingang (GATE_SNAP_M)
//      randStapM      = punten langs een open rand om de zoveel meter (EDGE_SPACING_M)
//      randBreedM / randSmalM = een weg binnen zoveel meter van de rand: park, landgoed,
//                       recreatiegebied, heemtuin en botanische tuin / de rest (EDGE_STREET_WIDE_M, EDGE_STREET_M)
//      ingangKoppelM  = een ingang wordt met een rechte lijn aan de weg gekoppeld tot zoveel meter (v.net connect)
// =====================================================================
var REGELS = {
  doelHoogte: 1.8, ringM: 1.5, kroonTopStraal: 1.5, maxBoomH: 35, ahnCel: 0.5, zichtStap: 0.5,
  bagStatus: ['verblijfsobject in gebruik', 'verblijfsobject in gebruik (niet ingemeten)', 'verbouwing verblijfsobject'],
  tegelM: 300, bagPaginas: 5,
  water: { wms: 'https://service.pdok.nl/brt/top10nl/wms/v1_0', laag: 'waterdeel', maxCelM: 10 },
  groenMinM2: 300, randVerhouding: 0.35, woningSnapM: 75, poortM: 5, randStapM: 25, randBreedM: 25, randSmalM: 10, ingangKoppelM: 30,
};
var RAND_BREED_TYPEN = ['park', 'recreatiegebied', 'landgoed', 'heemtuin', 'botanischetuin', 'openbaar'];
var ZICHT = { status: '', klaar: 0, totaal: 0, fout: '', buurten: new Map(), wachtrij: [], code: null };
var WATER = { fout: '' };
var GROEN = { status: '', fout: '', aantal: 0 };
var BAG300 = { klaar: 0 };                                       // buurten met de 300 per BAG-adres

// ---------------------------------------------------------------------
//  1. Hulpjes: vlakken in RD, afstanden, punten voor de gevel
// ---------------------------------------------------------------------
function rdVlakken(geom) {
  const vl = geom?.type === 'Polygon' ? [geom.coordinates] : geom?.type === 'MultiPolygon' ? geom.coordinates : [];
  return vl.map(v => v.map(ring => ring.map(([lo, la]) => naarRD(lo, la))));
}
function bbVan(vlakken) {
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const v of vlakken) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
  return [w, z, o, n];
}
// Afstand van een punt tot een pand (0 als het punt erin ligt)
function afstandTotVlakken(x, y, vlakken) {
  if (binnenRD(x, y, vlakken)) return 0;
  let beste = Infinity;
  for (const v of vlakken) for (const ring of v) for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
    if (d < beste) beste = d;
  }
  return beste;
}
// Middelpunt (zwaartepunt) van een pand in RD
function middelpunt(vlakken) {
  let A = 0, cx = 0, cy = 0;
  for (const v of vlakken) {
    const r = v[0];
    for (let i = 1; i < r.length; i++) {
      const k = r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1];
      A += k; cx += (r[i - 1][0] + r[i][0]) * k; cy += (r[i - 1][1] + r[i][1]) * k;
    }
  }
  if (Math.abs(A) < 1e-9) { const b = bbVan(vlakken); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  return [cx / (3 * A), cy / (3 * A)];
}
// Omhullende (convex) van punten
function omhullende(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kruis = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const onder = [], boven = [];
  for (const q of p) { while (onder.length >= 2 && kruis(onder[onder.length - 2], onder[onder.length - 1], q) <= 0) onder.pop(); onder.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (boven.length >= 2 && kruis(boven[boven.length - 2], boven[boven.length - 1], q) <= 0) boven.pop(); boven.push(q); }
  return onder.slice(0, -1).concat(boven.slice(0, -1));
}
// Zone tot r meter van de gevel, als ring in graden (voor op de kaart)
function gevelRing(u, r) {
  const vl = u.pand?.geometry ? rdVlakken(u.pand.geometry) : [];
  const [x0, y0] = naarRD(u.lon, u.lat);
  const basis = vl.length ? vl.flatMap(v => v[0]) : [[x0, y0]];
  const punten = [];
  for (const [x, y] of basis) for (let k = 0; k < 36; k++) { const a = k / 36 * 2 * Math.PI; punten.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
  const h = omhullende(punten);
  h.push(h[0]);
  return h.map(([x, y]) => naarWgs(x, y));
}
// Oppervlakte in m² (graden -> RD), voor het openbaar groen
function oppRD(ring) {
  let s = 0;
  for (let i = 1; i < ring.length; i++) s += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  return Math.abs(s) / 2;
}
// "1 ha" of "300 m²"
function oppTekst(ha) {
  ha = +ha;
  return ha >= 1 ? `${haTekst(ha)} ha` : `${getal(Math.round(ha * 1e4))} m²`;
}

// ---------------------------------------------------------------------
//  2. Hoogtebestand (DSM en DTM) en bomen in een stuk kaart
// ---------------------------------------------------------------------
async function haalAhnRaster(bb, cel) {
  const W = Math.round((bb[2] - bb[0]) / cel), H = Math.round((bb[3] - bb[1]) / cel);
  const [dsm, dtm] = await Promise.all([haalAhn(AHN.dsm, bb, W, H), haalAhn(AHN.dtm, bb, W, H)]);
  vulGaten(dtm, W, H);
  return { w: bb[0], n: bb[3], cel, W, H, dsm, dtm };
}
// Gaten in het maaiveld (onder gebouwen en water) vullen met de dichtstbijzijnde waarde in de rij of kolom
function vulGaten(a, W, H) {
  for (let ronde = 0; ronde < 2; ronde++) {
    const rij = ronde === 0;
    const N = rij ? H : W, M = rij ? W : H, idx = (i, j) => (rij ? i * W + j : j * W + i);
    for (let i = 0; i < N; i++) {
      let vorige = NaN, vorigeJ = -1;
      const links = new Float32Array(M).fill(NaN), afst = new Float32Array(M).fill(Infinity);
      for (let j = 0; j < M; j++) { const v = a[idx(i, j)]; if (!isNaN(v)) { vorige = v; vorigeJ = j; } else if (vorigeJ >= 0) { links[j] = vorige; afst[j] = j - vorigeJ; } }
      vorige = NaN; vorigeJ = -1;
      for (let j = M - 1; j >= 0; j--) {
        const k = idx(i, j), v = a[k];
        if (!isNaN(v)) { vorige = v; vorigeJ = j; continue; }
        if (vorigeJ >= 0 && vorigeJ - j < afst[j]) a[k] = vorige; else if (!isNaN(links[j])) a[k] = links[j];
      }
    }
  }
}
function celVan(R, x, y) {
  const i = Math.floor((x - R.w) / R.cel), j = Math.floor((R.n - y) / R.cel);
  return i < 0 || j < 0 || i >= R.W || j >= R.H ? -1 : j * R.W + i;
}
// Panden als masker op het raster (1 = gebouw)
function pandMasker(R, vlakkenLijst) {
  const m = new Uint8Array(R.W * R.H), [w, z, o, n] = [R.w, R.n - R.H * R.cel, R.w + R.W * R.cel, R.n];
  for (const vl of vlakkenLijst) {
    const b = bbVan(vl);
    if (b[2] < w || b[0] > o || b[3] < z || b[1] > n) continue;
    for (const v of vl) vulVlak(m, 1, v, R.w, R.n, R.cel, R.cel, R.W, R.H);
  }
  return m;
}
// Boomtoppen: waar de Bomenkaart kroon geeft en geen gebouw staat (zoekBoomtoppen, deel X).
// Per boom de kroontop: het hoogste punt van het oppervlak binnen kroonTopStraal, zonder
// gebouwen (repository: TREE_HEIGHT_BUFFER_RADIUS). Hoger dan maxBoomH is geen boom.
function bomenInRaster(R, pct, k10, masker) {
  const K = Math.round((k10[2] - k10[0]) / 10), L = Math.round((k10[3] - k10[1]) / 10);
  const h = new Float32Array(R.W * R.H);
  for (let j = 0; j < R.H; j++) for (let i = 0; i < R.W; i++) {
    const k = j * R.W + i, cx = R.w + (i + 0.5) * R.cel, cy = R.n - (j + 0.5) * R.cel;
    const ki = Math.floor((cx - k10[0]) / 10), kj = Math.floor((k10[3] - cy) / 10);
    const kroon = ki >= 0 && kj >= 0 && ki < K && kj < L ? pct[kj * K + ki] : -1;
    const d = R.dsm[k], g = R.dtm[k];
    h[k] = masker[k] || !(kroon > 0) || isNaN(d) || isNaN(g) ? 0 : Math.max(0, d - g);
  }
  const r = Math.ceil(REGELS.kroonTopStraal / R.cel), uit = [];
  for (const b of zoekBoomtoppen(h, R.W, R.H, [R.w, R.n - R.H * R.cel, R.w + R.W * R.cel, R.n], R.cel)) {
    if (!(b.hoogte <= REGELS.maxBoomH)) continue;
    const i0 = Math.floor((b.x - R.w) / R.cel), j0 = Math.floor((R.n - b.y) / R.cel);
    let top = -Infinity;
    for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
      if (i < 0 || j < 0 || i >= R.W || j >= R.H) continue;
      const k = j * R.W + i, cx = R.w + (i + 0.5) * R.cel, cy = R.n - (j + 0.5) * R.cel;
      if (masker[k] || isNaN(R.dsm[k]) || Math.hypot(cx - b.x, cy - b.y) > REGELS.kroonTopStraal) continue;
      if (R.dsm[k] > top) top = R.dsm[k];
    }
    if (isFinite(top)) uit.push({ ...b, top });
  }
  return uit;
}

// ---------------------------------------------------------------------
//  3. Zichtlijnen (repository: gdal.ViewshedGenerate per boom)
// ---------------------------------------------------------------------
// Is de lijn van de kroontop (bx, by, bz) naar het doel (tx, ty, tz) vrij? Elke cel ertussen
// waar het oppervlak boven de lijn uitkomt, blokkeert. De cel van de boom zelf en die van het
// doel tellen niet.
function zichtVrij(R, bx, by, bz, tx, ty, tz) {
  const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), stap = REGELS.zichtStap;
  const k0 = celVan(R, bx, by), k1 = celVan(R, tx, ty);
  for (let s = 1; s * stap < L; s++) {
    const t = s * stap / L, k = celVan(R, bx + dx * t, by + dy * t);
    if (k < 0 || k === k0 || k === k1) continue;
    if (R.dsm[k] > bz + (tz - bz) * t) return false;
  }
  return true;
}
// De ring: cellen tot ringM buiten de gevel, niet in een pand (ook niet in dat van de buren),
// met het doel doelHoogte boven het oppervlak (repository: 04_score_buildings.py)
function ringCellen(R, vlakken, masker) {
  const [w, z, o, n] = bbVan(vlakken), m = REGELS.ringM + R.cel, uit = [];
  const i0 = Math.max(0, Math.floor((w - m - R.w) / R.cel)), i1 = Math.min(R.W - 1, Math.floor((o + m - R.w) / R.cel));
  const j0 = Math.max(0, Math.floor((R.n - n - m) / R.cel)), j1 = Math.min(R.H - 1, Math.floor((R.n - z + m) / R.cel));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * R.W + i;
    if (masker[k] || isNaN(R.dsm[k])) continue;
    const cx = R.w + (i + 0.5) * R.cel, cy = R.n - (j + 0.5) * R.cel;
    const d = afstandTotVlakken(cx, cy, vlakken);
    if (d > 0 && d <= REGELS.ringM) uit.push([cx, cy, R.dsm[k] + REGELS.doelHoogte]);
  }
  return uit;
}
// Per plek in de ring: hoeveel bomen binnen "straal" zijn te zien? De woning krijgt het grootste
// aantal ("ziet één plek voor de gevel N bomen, dan krijgt het pand N"). Plekken die het
// record niet meer kunnen halen worden overgeslagen. maxTel = stoppen bij zoveel bomen.
function telZicht(R, ring, bomen, straal, maxTel) {
  let beste = { aantal: 0, van: null, zicht: [] };
  if (!ring.length || !bomen.length) return beste;
  const s2 = straal * straal;
  const plekken = ring.map(([x, y, z]) => ({ x, y, z, kand: bomen.filter(b => (b.x - x) ** 2 + (b.y - y) ** 2 <= s2) }))
    .filter(p => p.kand.length).sort((a, b) => b.kand.length - a.kand.length);
  for (const p of plekken) {
    if (p.kand.length <= beste.aantal) break;
    const zicht = [];
    for (let i = 0; i < p.kand.length; i++) {
      if (zicht.length + (p.kand.length - i) <= beste.aantal) break;
      const b = p.kand[i];
      if (zichtVrij(R, b.x, b.y, b.top, p.x, p.y, p.z)) zicht.push(b);
    }
    if (zicht.length > beste.aantal) beste = { aantal: zicht.length, van: [p.x, p.y], zicht };
    if (beste.aantal >= maxTel) break;
  }
  return beste;
}

// ---------------------------------------------------------------------
//  4. BAG: alle objecten in een gebied (met de volgende pagina's)
// ---------------------------------------------------------------------
async function bagAlle(collectie, [w, z, o, n], maxPaginas) {
  let url = `${BAG_OGC}/${collectie}/items?f=json&limit=1000&bbox=${w},${z},${o},${n}`;
  const alle = [];
  for (let p = 0; p < maxPaginas && url; p++) {
    const j = await haalJson(url);
    alle.push(...(j.features || []));
    url = (j.links || []).find(l => l.rel === 'next')?.href || null;
  }
  return alle;
}
function rdNaarWgsBB([w, z, o, n]) {
  const [a, b] = naarWgs(w, z), [c, d] = naarWgs(o, n);
  return [a, b, c, d].map(v => +v.toFixed(7));
}

// ---------------------------------------------------------------------
//  5. De 3 bij één woning: het grootste aantal bomen te zien vanaf één plek voor de gevel
// ---------------------------------------------------------------------
async function bomenZichtbaarWoning(uit) {
  const [x, y] = naarRD(uit.lon, uit.lat);
  const vl = uit.pand?.geometry ? rdVlakken(uit.pand.geometry) : null;
  const vlakken = vl && vl.length ? vl : [[[[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2], [x - 2, y - 2]]]];
  const pbb = bbVan(vlakken), m = LIVE_STRAAL_3_M + REGELS.ringM + 4;
  const bb = [Math.floor(pbb[0] - m), Math.floor(pbb[1] - m), Math.ceil(pbb[2] + m), Math.ceil(pbb[3] + m)];
  const k10 = [Math.floor(bb[0] / 10) * 10, Math.floor(bb[1] / 10) * 10, Math.ceil(bb[2] / 10) * 10, Math.ceil(bb[3] / 10) * 10];
  const [R, pct, panden] = await Promise.all([
    haalAhnRaster(bb, REGELS.ahnCel),
    haalBomenkaart(bomenkaartLaag(), k10, (k10[2] - k10[0]) / 10, (k10[3] - k10[1]) / 10),
    bagAlle('pand', rdNaarWgsBB(bb), 2).catch(() => []),
  ]);
  const masker = pandMasker(R, [...panden.map(p => rdVlakken(p.geometry)), vlakken]);
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  const bomen = bomenInRaster(R, pct, k10, masker).filter(b => b.hoogte >= min)
    .map(b => ({ ...b, afstand: afstandTotVlakken(b.x, b.y, vlakken) }))
    .filter(b => b.afstand <= LIVE_STRAAL_3_M + REGELS.ringM);
  const ring = ringCellen(R, vlakken, masker);
  const beste = telZicht(R, ring, bomen, LIVE_STRAAL_3_M, Infinity);
  const gezien = new Set(beste.zicht);
  uit.zichtInfo = { plekken: ring.length, bomen: bomen.length, van: beste.van };
  uit.bomenVerborgen = bomen.filter(b => !gezien.has(b) && b.afstand <= LIVE_STRAAL_3_M);
  return beste.zicht.map(b => ({ ...b, zichtbaar: true, van: beste.van }));
}

// ---------------------------------------------------------------------
//  6. De 30 bij één woning: boomkroon / landoppervlak binnen 500 m van de gevel
// ---------------------------------------------------------------------
// Waterkaart als aandeel water per cel (0 tot 1), uit de WMS van TOP10NL
async function waterRaster([w, z, o, n], W, H) {
  const MAX = 4000, uit = new Float32Array(W * H), dx = (o - w) / W, dy = (n - z) / H;
  for (let y0 = 0; y0 < H; y0 += MAX) for (let x0 = 0; x0 < W; x0 += MAX) {
    const bw = Math.min(MAX, W - x0), bh = Math.min(MAX, H - y0);
    const bb = [w + x0 * dx, n - (y0 + bh) * dy, w + (x0 + bw) * dx, n - y0 * dy];
    const url = REGELS.water.wms + '?' + new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: REGELS.water.laag, styles: '',
      crs: 'EPSG:28992', bbox: bb.map(v => v.toFixed(1)).join(','), width: bw, height: bh, format: 'image/png', transparent: 'true' });
    const r = await fetch(url);
    if (!r.ok) throw new Error(`waterkaart: HTTP ${r.status}`);
    const blob = await r.blob();
    if (!/^image\//.test(blob.type)) throw new Error('waterkaart: geen afbeelding');
    const beeld = await createImageBitmap(blob);
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bw, bh) : Object.assign(document.createElement('canvas'), { width: bw, height: bh });
    const g = c.getContext('2d');
    g.drawImage(beeld, 0, 0, bw, bh);
    const d = g.getImageData(0, 0, bw, bh).data;
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) uit[(y0 + j) * W + x0 + i] = d[(j * bw + i) * 4 + 3] / 255;
  }
  return uit;
}
// Waterkaart op cellen van "cel" meter; de WMS tekent alleen tot schaal 1:40.000, dus zo nodig fijner ophalen en middelen
async function waterVoor(bb, W, H, cel) {
  const f = Math.max(1, Math.ceil(cel / REGELS.water.maxCelM));
  if (f === 1) return waterRaster(bb, W, H);
  const fijn = await waterRaster(bb, W * f, H * f), uit = new Float32Array(W * H);
  for (let j = 0; j < H * f; j++) for (let i = 0; i < W * f; i++) uit[Math.floor(j / f) * W + Math.floor(i / f)] += fijn[j * W * f + i] / (f * f);
  return uit;
}
async function kroonRondGevel(uit) {
  const [x, y] = naarRD(uit.lon, uit.lat);
  const vl = uit.pand?.geometry ? rdVlakken(uit.pand.geometry) : null;
  const heeftPand = !!(vl && vl.length);
  const pbb = heeftPand ? bbVan(vl) : [x, y, x, y], r = STRAAL_30_M + 10;
  const w = Math.floor((pbb[0] - r) / 10) * 10, z = Math.floor((pbb[1] - r) / 10) * 10;
  const o = Math.ceil((pbb[2] + r) / 10) * 10, n = Math.ceil((pbb[3] + r) / 10) * 10;
  const W = (o - w) / 10, H = (n - z) / 10;
  const [pct, water] = await Promise.all([haalBomenkaart(bomenkaartLaag(), [w, z, o, n], W, H),
    waterVoor([w, z, o, n], W, H, 10).catch(e => { WATER.fout = e.message; return null; })]);
  let kroon = 0, land = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const cx = w + (i + 0.5) * 10, cy = n - (j + 0.5) * 10;
    const d = heeftPand ? afstandTotVlakken(cx, cy, vl) : Math.hypot(cx - x, cy - y);
    if (d > STRAAL_30_M) continue;
    const k = j * W + i, v = pct[k];
    // zonder waterkaart: terug naar de oude regel (alleen cellen met een waarde in de Bomenkaart)
    const wf = water ? Math.min(1, water[k]) : (v < 0 ? 1 : 0);
    land += 1 - wf;
    if (v > 0) kroon += v;
  }
  uit.kroonWater = !!water;
  return land > 0 ? Math.min(100, kroon / land) : null;
}

// ---------------------------------------------------------------------
//  7. De woningen van een buurt (BAG) en de 3 per buurt
// ---------------------------------------------------------------------
// BAG-adressen met woonfunctie die bewoond zijn, per pand; het pand hoort bij de buurt waar
// zijn middelpunt ligt. Geeft de panden (met het aantal woningen) en alle adressen (voor de 300).
async function woningenVanBuurt(f) {
  const vl = rdVlakken(f.geometry);
  if (!vl.length) return null;
  const [w, z, o, n] = bbVan(vl), mv = 60, m = LIVE_STRAAL_3_M + 10;
  const status = new Set(REGELS.bagStatus);
  const vbos = (await bagAlle('verblijfsobject', rdNaarWgsBB([w - mv, z - mv, o + mv, n + mv]), REGELS.bagPaginas))
    .filter(v => String(v.properties.gebruiksdoel || '').includes('woonfunctie')
      && status.has(String(v.properties.status || '').toLowerCase()) && v.geometry?.coordinates);
  const perPand = new Map();
  for (const v of vbos) {
    for (const href of [].concat(v.properties['pand.href'] || [])) {
      const id = String(href).split('/').pop();
      if (id) (perPand.get(id) || perPand.set(id, []).get(id)).push(naarRD(...v.geometry.coordinates));
    }
  }
  const panden = perPand.size ? await bagAlle('pand', rdNaarWgsBB([w - m, z - m, o + m, n + m]), REGELS.bagPaginas + 3) : [];
  const pandRD = new Map();
  for (const p of panden) pandRD.set(String(p.properties.identificatie || p.id), rdVlakken(p.geometry));
  const huizen = [];
  for (const [id, adressen] of perPand) {
    const pvl = pandRD.get(id);
    if (!pvl?.length) continue;
    const [cx, cy] = middelpunt(pvl);
    if (!binnenRD(cx, cy, vl)) continue;
    huizen.push({ id, aantal: adressen.length, adressen, vl: pvl, bb: bbVan(pvl), cx, cy });
  }
  return { huizen, alleVlakken: [...pandRD.values()] };
}
async function zichtVoorBuurt(f) {
  const bag = await woningenVanBuurt(f);
  if (!bag) return null;
  const { huizen, alleVlakken } = bag;
  // alle adressen, voor de 300 (RD, op 0,1 m)
  const punten = [];
  for (const h of huizen) for (const [x, y] of h.adressen) punten.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  if (!huizen.length) return { hist: null, woningen: 0, punten };
  const T = REGELS.tegelM, tegels = new Map();
  for (const h of huizen) { const k = `${Math.floor(h.cx / T)}:${Math.floor(h.cy / T)}`; (tegels.get(k) || tegels.set(k, []).get(k)).push(h); }
  const hist = new Array(LIVE_MAX_BOMEN + 1).fill(0);
  let geteld = 0, geenRing = 0;
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  for (const groep of tegels.values()) {
    let bw = Infinity, bz = Infinity, bo = -Infinity, bn = -Infinity;
    for (const h of groep) { bw = Math.min(bw, h.bb[0]); bz = Math.min(bz, h.bb[1]); bo = Math.max(bo, h.bb[2]); bn = Math.max(bn, h.bb[3]); }
    const mm = LIVE_STRAAL_3_M + REGELS.ringM + 4;
    const bb = [Math.floor(bw - mm), Math.floor(bz - mm), Math.ceil(bo + mm), Math.ceil(bn + mm)];
    const k10 = [Math.floor(bb[0] / 10) * 10, Math.floor(bb[1] / 10) * 10, Math.ceil(bb[2] / 10) * 10, Math.ceil(bb[3] / 10) * 10];
    const [R, pct] = await Promise.all([haalAhnRaster(bb, REGELS.ahnCel),
      haalBomenkaart(bomenkaartLaag(), k10, (k10[2] - k10[0]) / 10, (k10[3] - k10[1]) / 10)]);
    const masker = pandMasker(R, alleVlakken);
    const bomen = bomenInRaster(R, pct, k10, masker).filter(b => b.hoogte >= min);
    for (const h of groep) {
      const r = LIVE_STRAAL_3_M + REGELS.ringM;
      const dichtbij = bomen.filter(b => b.x >= h.bb[0] - r && b.x <= h.bb[2] + r && b.y >= h.bb[1] - r && b.y <= h.bb[3] + r);
      const ring = ringCellen(R, h.vl, masker);
      if (!ring.length) geenRing += h.aantal;                   // geheel ingesloten: telt als 0 (repository: geen ring)
      const aantal = dichtbij.length && ring.length ? telZicht(R, ring, dichtbij, LIVE_STRAAL_3_M, LIVE_MAX_BOMEN).aantal : 0;
      hist[Math.min(LIVE_MAX_BOMEN, aantal)] += h.aantal;
      geteld += h.aantal;
    }
    await new Promise(k => setTimeout(k, 0));                     // de browser even laten ademen
  }
  return { hist: geteld ? hist : null, woningen: geteld, geenRing, panden: huizen.length, punten };
}
function voorlopig3(p) { return p.bomen_bron !== 'zicht' && p.bomen_hist != null; }
function zichtToepassen(buurten) {
  for (const f of buurten) {
    const u = ZICHT.buurten.get(f.properties.buurtcode);
    if (u?.hist) { f.properties.bomen_hist = u.hist; f.properties.bomen_bron = 'zicht'; }
  }
}
let zichtKlok = 0;
function zichtBijwerken(laatste) {
  const nu = Date.now();
  if (!laatste && nu - zichtKlok < 2500) return;
  zichtKlok = nu;
  herbereken(); renderD3();
}
async function zichtVoorGemeente(code, buurten, nr) {
  if (!buurten.length || !BOOMHOOGTE_AAN) return;
  Object.assign(ZICHT, { status: 'bezig', klaar: 0, totaal: buurten.length, fout: '', buurten: new Map(), code,
                         wachtrij: buurten.map(f => f.properties.buurtcode) });
  renderD3();
  let fouten = 0;
  while (ZICHT.wachtrij.length) {
    if (nr !== D3.volgnummer) return;
    // de gekozen buurt eerst
    let i = 0;
    const gekozen = typeof UI !== 'undefined' ? UI.buurt : null;
    if (gekozen) { const j = ZICHT.wachtrij.indexOf(gekozen); if (j >= 0) i = j; }
    const bc = ZICHT.wachtrij.splice(i, 1)[0];
    const f = buurten.find(b => b.properties.buurtcode === bc);
    const sleutel = `zicht3-2:${bc}:${LIVE_STRAAL_3_M}:${REGELS.doelHoogte}:${REGELS.ringM}:${D3.boomMinH ?? BOOM_MIN_HOOGTE_M}`;
    let u = await uitCache(sleutel, LIVE_BEWAAR_DAGEN);
    if (!u && f) {
      try { u = await zichtVoorBuurt(f); if (u) naarCache(sleutel, u); }
      catch (e) {
        fouten++; ZICHT.fout = e.message; console.warn('Zichtbare bomen', bc, e); u = null;
        if (fouten >= 5 && fouten > ZICHT.klaar) { ZICHT.status = 'fout'; renderD3(); return; }
      }
    }
    if (nr !== D3.volgnummer) return;
    if (u) ZICHT.buurten.set(bc, u);
    ZICHT.klaar++;
    zichtToepassen(buurten);
    if (u && f) bag300Toepassen([f]);                             // de 300 per BAG-adres, als het wegennet er is
    zichtBijwerken(false);
  }
  ZICHT.status = 'ok';
  zichtToepassen(buurten);
  zichtBijwerken(true);
}

// ---------------------------------------------------------------------
//  8. De 300: openbaar groen uit OpenStreetMap (vanaf 300 m²)
// ---------------------------------------------------------------------
// Parken uit OpenStreetMap (leisure=park), zoals in de voorzieningenkaart die de repository
// gebruikt ("parks from OpenStreetMap and TOP10NL"). Bos, natuurgebieden en tuinen niet:
// die telden in de eerdere berekening van de repository wel mee en zijn er bewust uit gehaald.
function groenVraag([w, z, o, n]) {
  const bb = [z, w, n, o].map(v => v.toFixed(6)).join(',');
  const open = '["access"!~"^(no|private)$"]';
  return `[out:json][timeout:90][maxsize:536870912];
(
  way["leisure"="park"]${open}(${bb});
  relation["leisure"="park"]${open}(${bb});
);
out geom qt;`;
}
// Losse stukken (wegen van een relatie) aan elkaar tot gesloten ringen
function ringenSamenvoegen(stukken) {
  const gelijk = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  const rest = stukken.filter(s => s.length >= 2).map(s => s.slice()), ringen = [];
  while (rest.length) {
    let r = rest.shift();
    for (let veilig = 0; !gelijk(r[0], r[r.length - 1]) && veilig < 2000; veilig++) {
      const eind = r[r.length - 1];
      const k = rest.findIndex(s => gelijk(s[0], eind) || gelijk(s[s.length - 1], eind));
      if (k < 0) break;
      let s = rest.splice(k, 1)[0];
      if (!gelijk(s[0], eind)) s = s.reverse();
      r = r.concat(s.slice(1));
    }
    if (r.length >= 4 && gelijk(r[0], r[r.length - 1])) ringen.push(r);
  }
  return ringen;
}
function osmNaarGroen(elementen) {
  const uit = [], rd = ring => ring.map(([lo, la]) => naarRD(lo, la));
  for (const el of elementen || []) {
    const t = el.tags || {};
    let vlakken = [];
    if (el.type === 'way' && el.geometry?.length >= 4) {
      const ring = el.geometry.map(p => [p.lon, p.lat]);
      if (Math.abs(ring[0][0] - ring[ring.length - 1][0]) > 1e-9 || Math.abs(ring[0][1] - ring[ring.length - 1][1]) > 1e-9) continue;
      vlakken = [[ring]];
    } else if (el.type === 'relation' && el.members) {
      const lijn = role => el.members.filter(m => m.type === 'way' && (m.role || 'outer') === role && m.geometry).map(m => m.geometry.map(p => [p.lon, p.lat]));
      const buiten = ringenSamenvoegen(lijn('outer')), binnen = ringenSamenvoegen(lijn('inner'));
      vlakken = buiten.map(r => [r]);
      for (const g of binnen) {
        const v = vlakken.find(v => binnenVlak(g[0], { type: 'Polygon', coordinates: v }));
        if (v) v.push(g);
      }
    }
    if (!vlakken.length) continue;
    // begraafplaatsen en volkstuinen tellen niet mee (besloten met Roberto, 01-12-2026)
    if (/^(cemetery|allotments)$/.test(t.landuse || '') || t.amenity === 'grave_yard') continue;
    let m2 = 0, omtrek = 0;
    for (const v of vlakken) {
      m2 += oppRD(rd(v[0])); for (const g of v.slice(1)) m2 -= oppRD(rd(g));
      for (const ring of v) { const r = rd(ring); for (let i = 1; i < r.length; i++) omtrek += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); }
    }
    if (m2 < REGELS.groenMinM2) continue;
    if (omtrek > REGELS.randVerhouding * m2) continue;            // smalle strook (repository: MAX_EDGE_RATIO)
    uit.push({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: vlakken },
      properties: { id: `${el.type}/${el.id}`, naam: t.name || '', type: 'openbaar', opp_ha: Math.round(m2) / 1e4, bron: 'OSM',
                    osm_soort: t.leisure || t.landuse || t.natural || '' } });
  }
  return uit;
}
async function groenVoorGemeente(code, buurten, nr) {
  if (!PARKEN.data) return;
  GROEN.status = 'bezig'; GROEN.fout = '';
  const waterTaak = waterVoorGroen(buurten).catch(e => { GROEN.water = null; WATER.fout = e.message; console.warn('Waterkaart (300):', e); });
  try {
    const sleutel = `osm-park3:${code}:${REGELS.groenMinM2}:${REGELS.randVerhouding}`;
    let fs = await uitCache(sleutel, LIVE_BEWAAR_DAGEN);
    if (!fs) {
      let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
      for (const f of buurten) {
        const vlakken = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
        for (const v of vlakken) for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
      }
      const mLat = 111320, mLon = 111320 * Math.cos((z + n) / 2 * Math.PI / 180), rand = 1000;
      const vraag = groenVraag([w - rand / mLon, z - rand / mLat, o + rand / mLon, n + rand / mLat]);
      let j = null, fout = null;
      for (const url of OVERPASS_URLS) {
        try { j = await overpassVerzoek(url, vraag, OVERPASS_LIMIET_MS); break; } catch (e) { fout = e; }
      }
      if (!j) throw new Error(`openbaar groen uit OpenStreetMap niet op te halen (${fout?.message || 'onbekende fout'})`);
      fs = osmNaarGroen(j.elements);
      naarCache(sleutel, fs);
    }
    await waterTaak;
    if (nr !== D3.volgnummer) return;
    // in het parkenbestand: eerst het groen van een vorige gemeente eruit
    PARKEN.data.features = PARKEN.data.features.filter(f => f.properties.bron !== 'OSM');
    for (const f of fs) {
      f._rd = f.geometry.coordinates.map(v => v.map(ring => ring.map(([x, y]) => naarRD(x, y))));
      f._bb = bbVan(f._rd);
      PARKEN.data.features.push(f);
    }
    GROEN.aantal = fs.length; GROEN.status = 'ok';
    if (NET.graaf) NET.graaf.keuze = null;                        // parkingangen opnieuw bepalen
    parkenBerekenen(buurten); herbereken();
    if (typeof tekenParken === 'function') tekenParken();
  } catch (e) {
    if (nr !== D3.volgnummer) return;
    console.warn('Openbaar groen:', e);
    GROEN.status = 'fout'; GROEN.fout = e.message;
  }
  renderD3();
}

// ---------------------------------------------------------------------
//  10. De 300 zoals in de repository (indicator_300_park): water uit het groen,
//      ingangen, afstand per BAG-adres. Deze functies vervangen die met dezelfde
//      naam uit deel H (parkIngangen, afstandTotPark, routeNaarPark, netwerkHist).
// ---------------------------------------------------------------------
// Waterkaart (TOP10NL waterdeel) als masker van 10 m voor de gemeente plus de rand van het
// wegennet. Groen op water telt niet (repository: CUT_WATER).
async function waterVoorGroen(buurten) {
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (const f of buurten) for (const v of rdVlakken(f.geometry)) for (const [x, y] of v[0]) {
    if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y;
  }
  if (!isFinite(w)) return;
  const cel = REGELS.water.maxCelM, r = NETWERK_RAND_M + 200;
  w = Math.floor((w - r) / cel) * cel; z = Math.floor((z - r) / cel) * cel; o = Math.ceil((o + r) / cel) * cel; n = Math.ceil((n + r) / cel) * cel;
  const W = (o - w) / cel, H = (n - z) / cel, MAX = 2000, data = new Uint8Array(W * H);
  for (let y0 = 0; y0 < H; y0 += MAX) for (let x0 = 0; x0 < W; x0 += MAX) {
    const bw = Math.min(MAX, W - x0), bh = Math.min(MAX, H - y0);
    const bb = [w + x0 * cel, n - (y0 + bh) * cel, w + (x0 + bw) * cel, n - y0 * cel];
    const url = REGELS.water.wms + '?' + new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: REGELS.water.laag, styles: '',
      crs: 'EPSG:28992', bbox: bb.join(','), width: bw, height: bh, format: 'image/png', transparent: 'true' });
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`waterkaart: HTTP ${resp.status}`);
    const blob = await resp.blob();
    if (!/^image\//.test(blob.type)) throw new Error('waterkaart: geen afbeelding');
    const beeld = await createImageBitmap(blob);
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(bw, bh) : Object.assign(document.createElement('canvas'), { width: bw, height: bh });
    const g = c.getContext('2d');
    g.drawImage(beeld, 0, 0, bw, bh);
    const d = g.getImageData(0, 0, bw, bh).data;
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) if (d[(j * bw + i) * 4 + 3] > 127) data[(y0 + j) * W + x0 + i] = 1;
  }
  GROEN.water = { w, n, cel, W, H, data };
}
function opWater(x, y) {
  const m = GROEN.water;
  if (!m) return false;
  const i = Math.floor((x - m.w) / m.cel), j = Math.floor((m.n - y) / m.cel);
  return i >= 0 && j >= 0 && i < m.W && j < m.H && m.data[j * m.W + i] === 1;
}
// In welk groen ligt een punt (index in lijst, of -1)? Water telt niet als groen.
function inGroen(lijst, x, y) {
  for (let p = 0; p < lijst.length; p++) {
    const b = lijst[p]._bb;
    if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && binnenRD(x, y, lijst[p]._rd)) return opWater(x, y) ? -1 : p;
  }
  return -1;
}

// Kanten van het wegennet in vakken van 50 m, om snel het dichtstbijzijnde punt op een weg te vinden
function kantIndex(g) {
  if (g.kIdx) return g.kIdx;
  const A = [], B = [], vak = new Map(), RC = 50;
  for (let a = 0; a < g.n; a++) for (let k = g.start[a]; k < g.start[a + 1]; k++) {
    const b = g.naar[k];
    if (b < a) continue;
    const e = A.length; A.push(a); B.push(b);
    const i0 = Math.floor((Math.min(g.X[a], g.X[b]) - g.x0) / RC), i1 = Math.floor((Math.max(g.X[a], g.X[b]) - g.x0) / RC);
    const j0 = Math.floor((Math.min(g.Y[a], g.Y[b]) - g.y0) / RC), j1 = Math.floor((Math.max(g.Y[a], g.Y[b]) - g.y0) / RC);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const s = i + ':' + j; (vak.get(s) || vak.set(s, []).get(s)).push(e); }
  }
  g.kIdx = { A: Int32Array.from(A), B: Int32Array.from(B), vak, RC };
  return g.kIdx;
}
// Dichtstbijzijnde punt op een weg binnen max meter: de kant (a, b), de loodlijn en de afstand
// langs de kant naar a en naar b (repository: nearest point on the network, HOME_SNAP_M)
function snapNet(g, x, y, max) {
  const K = kantIndex(g), r = Math.ceil(max / K.RC), ci = Math.floor((x - g.x0) / K.RC), cj = Math.floor((y - g.y0) / K.RC);
  let beste = null, bd = max, gezien = new Set();
  for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
    for (const e of K.vak.get(i + ':' + j) || []) {
      if (gezien.has(e)) continue;
      gezien.add(e);
      const a = K.A[e], b = K.B[e], ax = g.X[a], ay = g.Y[a], dx = g.X[b] - ax, dy = g.Y[b] - ay, L2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2)), px = ax + t * dx, py = ay + t * dy, d = Math.hypot(px - x, py - y);
      if (d <= bd) { const L = Math.sqrt(L2); bd = d; beste = { a, b, t, px, py, loodlijn: d, da: t * L, db: (1 - t) * L }; }
    }
  }
  return beste;
}
// Afstand over het wegennet vanaf een punt op een kant (snapNet) naar het groen
function afstandVanSnap(g, s) {
  if (!s || !g.dist) return Infinity;
  return s.loodlijn + Math.min(g.dist[s.a] + s.da, g.dist[s.b] + s.db);
}

// Ingangen van het groen (repository 01_prepare.py, write_entrances):
//   pad   = een begaanbare weg kruist de rand
//   poort = een poort of ingang uit OpenStreetMap op hoogstens poortM van de rand
//   rand  = groen zonder pad of poort: punten om de randStapM langs de rand, waar een weg
//           binnen randBreedM (park, landgoed, recreatiegebied, heemtuin, botanische tuin)
//           of randSmalM (natuur, volkstuinen, begraafplaatsen) ligt; met een rechte lijn
//           aan die weg gekoppeld (v.net connect)
// Bronnen voor Dijkstra: per knoop de kosten om bij een ingang te komen.
function parkIngangen(g, minHa) {
  const [w, z, o, n] = [g.x0 - 50, g.y0 - 50, g.x0 + g.BW * g.RC + 50, g.y0 + g.BH * g.RC + 50];
  const parken = PARKEN.data.features.filter(f => parkTelt(f.properties) &&
    !(f._bb[2] < w || f._bb[0] > o || f._bb[3] < z || f._bb[1] > n));
  const binnen = new Int32Array(g.n);
  for (let i = 0; i < g.n; i++) binnen[i] = inGroen(parken, g.X[i], g.Y[i]);
  const bronnen = [], ingangen = [], heeft = new Uint8Array(parken.length);
  const bron = (knoop, kost, x, y, park, soort) => bronnen.push({ knoop, kost, x, y, park, soort });
  // pad
  for (let a = 0; a < g.n; a++) {
    for (let k = g.start[a]; k < g.start[a + 1]; k++) {
      const b = g.naar[k];
      if (b < a || (binnen[a] >= 0) === (binnen[b] >= 0)) continue;
      const [u, v] = binnen[a] >= 0 ? [b, a] : [a, b];          // u buiten, v binnen
      let lo = 0, hi = 1;
      for (let s = 0; s < 14; s++) {
        const t = (lo + hi) / 2;
        if (inGroen(parken, g.X[u] + (g.X[v] - g.X[u]) * t, g.Y[u] + (g.Y[v] - g.Y[u]) * t) >= 0) hi = t; else lo = t;
      }
      const x = g.X[u] + (g.X[v] - g.X[u]) * hi, y = g.Y[u] + (g.Y[v] - g.Y[u]) * hi, L = g.lengte[k];
      bron(u, L * hi, x, y, binnen[v], 'pad'); bron(v, L * (1 - hi), x, y, binnen[v], 'pad');
      ingangen.push({ x, y, park: binnen[v], soort: 'pad' });
      heeft[binnen[v]] = 1;
    }
  }
  // poort
  for (const q of g.poorten || []) {
    const x = g.X[q], y = g.Y[q];
    let p = binnen[q];
    if (p < 0) {
      for (let k = 0; k < parken.length; k++) {
        const bb = parken[k]._bb;
        if (x < bb[0] - REGELS.poortM || x > bb[2] + REGELS.poortM || y < bb[1] - REGELS.poortM || y > bb[3] + REGELS.poortM) continue;
        if (afstandTotVlakken(x, y, parken[k]._rd) <= REGELS.poortM) { p = k; break; }
      }
    }
    if (p < 0) continue;
    bron(q, 0, x, y, p, 'poort'); ingangen.push({ x, y, park: p, soort: 'poort' }); heeft[p] = 1;
  }
  // rand (open rand langs een straat)
  parken.forEach((f, p) => {
    if (heeft[p]) return;
    const reik = RAND_BREED_TYPEN.includes(f.properties.type || 'park') ? REGELS.randBreedM : REGELS.randSmalM;
    for (const vlak of f._rd) for (const ring of vlak) {
      let d = 0;                                                  // afstand van het begin van de kant tot het volgende punt
      for (let i = 1; i < ring.length; i++) {
        const [ax, ay] = ring[i - 1], [bx, by] = ring[i], L = Math.hypot(bx - ax, by - ay);
        for (; d < L; d += REGELS.randStapM) {
          const x = ax + (bx - ax) * d / L, y = ay + (by - ay) * d / L;
          if (opWater(x, y)) continue;
          const s = snapNet(g, x, y, reik);
          if (!s) continue;
          bron(s.a, s.loodlijn + s.da, x, y, p, 'rand'); bron(s.b, s.loodlijn + s.db, x, y, p, 'rand');
          ingangen.push({ x, y, park: p, soort: 'rand' });
        }
        d -= L;
      }
    }
  });
  const perKnoop = new Map();
  for (const b of bronnen) { const o2 = perKnoop.get(b.knoop); if (!o2 || b.kost < o2.kost) perKnoop.set(b.knoop, b); }
  Object.assign(g, { binnen, bronnen, ingangen, bronPerKnoop: perKnoop, parkLijst: parken, minHa, keuze: parkKeuze(), dist: null,
                     ingangSoorten: { pad: ingangen.filter(e => e.soort === 'pad').length, poort: ingangen.filter(e => e.soort === 'poort').length,
                                      rand: ingangen.filter(e => e.soort === 'rand').length },
                     zonderIngang: parken.filter((f, p) => !ingangen.some(e => e.park === p)).length });
}
// Per knoop de loopafstand tot de dichtstbijzijnde ingang (Dijkstra vanuit alle ingangen tegelijk,
// repository: v.net.distance)
function afstandTotPark(g) {
  const dist = new Float64Array(g.n).fill(Infinity), hoop = new Hoop();
  for (const b of g.bronnen) if (b.kost < dist[b.knoop]) { dist[b.knoop] = b.kost; hoop.push(b.kost, b.knoop); }
  while (!hoop.leeg) {
    const [d, u] = hoop.pop();
    if (d > dist[u]) continue;
    for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const v = g.naar[k], nd = d + g.lengte[k];
      if (nd < dist[v]) { dist[v] = nd; hoop.push(nd, v); }
    }
  }
  g.dist = dist;
}
// Looproute van een adres naar de dichtstbijzijnde ingang (met het pad, voor op de kaart).
// Een adres in het groen: 0 m. Geen weg binnen woningSnapM: null.
function routeNaarPark(g, x, y) {
  const p = inGroen(g.parkLijst || [], x, y);
  if (p >= 0) return { afstand: 0, toegang: 0, pad: [], ingang: naarWgs(x, y), park: g.parkLijst[p], inGroen: true };
  const s = snapNet(g, x, y, REGELS.woningSnapM);
  if (!s) return null;
  const dist = new Float64Array(g.n).fill(Infinity), vorige = new Int32Array(g.n).fill(-1), hoop = new Hoop();
  dist[s.a] = s.loodlijn + s.da; hoop.push(dist[s.a], s.a);
  if (s.loodlijn + s.db < dist[s.b]) { dist[s.b] = s.loodlijn + s.db; hoop.push(dist[s.b], s.b); }
  let beste = { totaal: Infinity };
  while (!hoop.leeg) {
    const [d, u] = hoop.pop();
    if (d > dist[u]) continue;
    if (d >= beste.totaal) break;
    const b = g.bronPerKnoop.get(u);
    if (b && d + b.kost < beste.totaal) beste = { totaal: d + b.kost, knoop: u, bron: b };
    for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const v = g.naar[k], nd = d + g.lengte[k];
      if (nd < dist[v]) { dist[v] = nd; vorige[v] = u; hoop.push(nd, v); }
    }
  }
  if (!isFinite(beste.totaal)) return { afstand: Infinity, toegang: s.loodlijn, pad: [] };
  const pad = [];
  for (let k = beste.knoop; k >= 0; k = vorige[k]) pad.push([g.lon[k], g.lat[k]]);
  pad.push(naarWgs(s.px, s.py));
  pad.reverse();
  const ingang = naarWgs(beste.bron.x, beste.bron.y);
  pad.push(ingang);
  return { afstand: beste.totaal, toegang: s.loodlijn, pad, ingang, park: g.parkLijst[beste.bron.park], soort: beste.bron.soort };
}
// De afstand voor één punt: 0 in het groen, anders over het wegennet (Infinity = geen weg of geen ingang)
function afstand300(g, x, y) {
  if (inGroen(g.parkLijst, x, y) >= 0) return 0;
  return afstandVanSnap(g, snapNet(g, x, y, REGELS.woningSnapM));
}
function histVan(afstanden, gewichten) {
  const bakken = Math.round(PARK_HIST_MAX_M / PARK_HIST_STAP_M) + 1, hist = new Array(bakken).fill(0);
  let som = 0, tel = 0;
  afstanden.forEach((d, i) => {
    const gw = gewichten ? gewichten[i] : 1;
    hist[isFinite(d) ? Math.min(bakken - 1, Math.floor(d / PARK_HIST_STAP_M)) : bakken - 1] += gw;   // geen afstand: telt als ver weg
    som += Math.min(isFinite(d) ? d : 5000, 5000) * gw; tel += gw;
  });
  return tel ? [hist.map(v => Math.round(v * 100) / 100), Math.round(som / tel)] : null;
}
// Voorlopig, tot de BAG-adressen er zijn: per cel van NETWERK_CEL_M, gewogen met de CBS-vierkanten
function netwerkHist(buurten, g) {
  const cel = NETWERK_CEL_M, uit = {};
  buurten.forEach(f => {
    const rd = rdVlakken(f.geometry);
    if (!rd.length) return;
    const [w, z, o, n] = bbVan(rd);
    const W = Math.max(1, Math.ceil((o - w) / cel)), H = Math.max(1, Math.ceil((n - z) / cel));
    const ids = new Int32Array(W * H);
    for (const v of rd) vulVlak(ids, 1, v, w, n, cel, cel, W, H);
    let gewogen = false;
    if (perWoning()) for (let k = 0; k < W * H && !gewogen; k++) {
      if (ids[k] && celGewicht(w + (k % W + 0.5) * cel, n - (Math.floor(k / W) + 0.5) * cel, cel) > 0) gewogen = true;
    }
    const afst = [], gew = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!ids[y * W + x]) continue;
      const cx = w + (x + 0.5) * cel, cy = n - (y + 0.5) * cel, gw = gewogen ? celGewicht(cx, cy, cel) : 1;
      if (!gw) continue;
      afst.push(afstand300(g, cx, cy)); gew.push(gw);
    }
    const h = histVan(afst, gew);
    if (h) uit[f.properties.buurtcode] = h;
  });
  return uit;
}
// De 300 per BAG-adres (repository: 03_grass.py, homes), voor de buurten waarvan de adressen er zijn
function bag300Toepassen(buurten) {
  const g = NET.graaf;
  if (!g?.dist || g.keuze !== parkKeuze() || NET.gemeente !== D3.gemeente) return;
  for (const f of buurten) {
    const u = ZICHT.buurten.get(f.properties.buurtcode), p = u?.punten;
    if (!p?.length) continue;
    const afst = [];
    for (let i = 0; i < p.length; i += 2) afst.push(afstand300(g, p[i], p[i + 1]));
    const h = histVan(afst);
    if (!h) continue;
    f.properties.park_net_hist = h[0]; f.properties.park_net_gem_m = h[1]; f.properties.park_bron = 'bag';
  }
  BAG300.klaar = D3.buurten.filter(f => f.properties.park_bron === 'bag').length;
}
function voorlopig300b(p) { return p.park_bron !== 'bag' && p.park_net_hist != null; }

// ---------------------------------------------------------------------
//  9. Op de kaart: zichtlijnen naar de bomen die je ziet, en de bomen uit het zicht
// ---------------------------------------------------------------------
function tekenZichtlijnen(ds, u) {
  const zicht = (u.bomenAhn || []).filter(t => t.van), weg = (u.bomenVerborgen || []).filter(t => t.hoogte >= (D3.boomMinH ?? BOOM_MIN_HOOGTE_M));
  if (true) {
    for (const t of zicht) {
      const a = naarWgs(t.van[0], t.van[1]), b = naarWgs(t.x, t.y);
      ds.entities.add({ polyline: { positions: Cesium.Cartesian3.fromDegreesArray([...a, ...b]), clampToGround: true, width: 2,
        material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.fromCssColorString(OK_KLEUR), dashLength: 8 }) } });
    }
    for (const t of weg) {
      const [lon, lat] = naarWgs(t.x, t.y);
      ds.entities.add({ name: `Boom uit het zicht, ${dec(t.hoogte, 0)} m hoog`, position: Cesium.Cartesian3.fromDegrees(lon, lat),
        description: `<p>Boom van ongeveer ${dec(t.hoogte, 1)} m hoog, op ${dec(t.afstand, 0)} m van de gevel. Niet te zien vanaf net buiten de gevel
          (een gebouw of een andere boom staat ertussen). Telt niet mee voor de 3.</p>`,
        point: { pixelSize: 9, color: Cesium.Color.fromCssColorString('#8a8f98'), outlineColor: Cesium.Color.WHITE, outlineWidth: 1.5,
                 heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
    }
  } else {
    for (const t of zicht) {
      const a = naarWgs(t.van[0], t.van[1]), b = naarWgs(t.x, t.y);
      L.polyline([[a[1], a[0]], [b[1], b[0]]], { pane: 'woning', color: OK_KLEUR, weight: 1.6, dashArray: '4 4', opacity: 0.85, interactive: false }).addTo(ds);
    }
    for (const t of weg) {
      const [lon, lat] = naarWgs(t.x, t.y);
      L.circleMarker([lat, lon], { pane: 'woning', radius: 4.5, color: '#ffffff', weight: 1.5, fillColor: '#8a8f98', fillOpacity: 0.95 })
        .bindTooltip(`Boom van ${dec(t.hoogte, 0)} m, uit het zicht (telt niet mee voor de 3)`, { direction: 'top', offset: [0, -4] }).addTo(ds);
    }
  }
}


// #####################################################################
//
//   DEEL Z: KLEURENBLIND MODUS AAN OF UIT
//
//   Standaard kleurt het dashboard zoals Cobra Groeninzicht: van rood
//   (niet groen) naar groen (zeer groen). Met de knop met het oog bovenin
//   het dashboard, of het vinkje onder de legenda, zet de gebruiker de
//   kleurenblind modus aan. Dan lopen de kleuren van roestrood via
//   lichtgrijs naar blauwgroen, en krijgen ook de woning, de status bij de
//   normtoets, de statusbolletjes en de hittestress kleuren die bij elke
//   vorm van kleurenblindheid te onderscheiden zijn (zie deel Y).
//   De browser onthoudt de keuze. Bij het eerste bezoek geldt
//   KLEURENBLIND_START (instelling 11).
//
//   In beide standen staat er bij een kleur ook een getal, woord of
//   symbool (✓ voldoet, ! bijna, ✗ onder de norm).
//
//   Wisselen verandert alleen kleuren: de klassen, de berekening en de
//   gegevens blijven hetzelfde, er wordt niets opnieuw opgehaald.
//
// #####################################################################

var KLEURENBLIND = { aan: false };
const KLEURENBLIND_OPSLAG = 'kleurenblind';    // sleutel in het geheugen van de browser

// De twee kleurensets. De kaartklassen staan bij instelling 11.
const KLEURSETS = {
  standaard: {
    klassen: KLEURKLASSEN_COBRA, geen: KLEUR_GEEN_DATA_COBRA, ok: '#005c2b', niet: '#b03719',
    symbool: { ja: '#1e8e3e', nee: '#d93025' },
    petx: ['#558c22', '#db9a02', '#b03719', '#6b1d0e'],
  },
  kleurenblind: {
    klassen: KLEURKLASSEN_KLEURENBLIND, geen: KLEUR_GEEN_DATA_KLEURENBLIND, ok: '#01665e', niet: '#9c3d10',
    symbool: { ja: '#00796b', nee: '#d55e00' },
    petx: ['#2f948a', '#e6c27a', '#cf7f2e', '#7a2a0c'],
  },
};

// Zet de kleuren van de gekozen set in de lijsten die de rest van het
// dashboard gebruikt (KLEURKLASSEN, OK_KLEUR, ...), en de knop en het vinkje goed
function pasKleurenToe(aan) {
  const set = KLEURSETS[aan ? 'kleurenblind' : 'standaard'];
  KLEURKLASSEN.forEach((k, i) => { if (set.klassen[i]) k.kleur = set.klassen[i]; });
  KLEUR_GEEN_DATA = set.geen;
  OK_KLEUR = set.ok;
  NIET_KLEUR = set.niet;
  Object.assign(WONING_SYMBOOL, set.symbool);
  set.petx.forEach((c, i) => { PETX_KLASSE_KLEUREN[i] = c; });
  document.body.classList.toggle('kleurenblind', aan);      // CSS: status, bolletjes, kerncijfers
  const knop = document.getElementById('dashKleurenblind');
  if (knop) {
    knop.setAttribute('aria-pressed', String(aan));
    knop.title = aan ? 'Kleurenblind modus staat aan. Klik voor de gewone kleuren.'
                     : 'Kleurenblind modus: kleuren die ook bij kleurenblindheid te onderscheiden zijn';
  }
  const vink = document.getElementById('kaartKleurenblind');
  if (vink) vink.checked = aan;
  // het kleine kleurenbalkje in het lagenpaneel (als dat er al is)
  document.querySelectorAll('.kleurbalk > span > span').forEach((s, i) => { if (KLEURKLASSEN[i]) s.style.background = KLEURKLASSEN[i].kleur; });
}

// Aan- of uitzetten door de gebruiker: onthouden, kleuren wisselen, alles opnieuw tekenen
function zetKleurenblind(aan) {
  KLEURENBLIND.aan = !!aan;
  schrijfOpslag(KLEURENBLIND_OPSLAG, KLEURENBLIND.aan);
  pasKleurenToe(KLEURENBLIND.aan);
  hertekenKleuren();
}

// Alles wat een kleur uit de sets gebruikt opnieuw tekenen (zonder opnieuw te rekenen)
function hertekenKleuren() {
  const probeer = (f, ...a) => { try { if (typeof f === 'function') f(...a); } catch (e) { console.warn('[kleurenblind]', e); } };
  if (D3.ds) { probeer(kleurBuurten); probeer(tekenOnderdeelLabels); }
  probeer(werkKaartLegendaBij);
  if (D3.stat) probeer(renderD3);
  if (typeof UI !== 'undefined' && UI.buurt && !document.getElementById('buurtKaart')?.hidden) probeer(toonBuurtKaart, UI.buurt, false);
  if (typeof WONING !== 'undefined' && WONING.uitslag) { probeer(tekenWoning); probeer(renderWoning); }
  if (D3.buurten?.length) { probeer(renderHitteDirect); probeer(renderPrioriteit); }
  viewer.scene.requestRender();
}

// Bij het openen: de onthouden keuze, anders KLEURENBLIND_START. Dit loopt vóór
// het eerste tekenen (startD3), dus er hoeft nog niets opnieuw getekend te worden.
KLEURENBLIND.aan = (leesOpslag(KLEURENBLIND_OPSLAG) ?? KLEURENBLIND_START) === true;
pasKleurenToe(KLEURENBLIND.aan);
document.getElementById('dashKleurenblind').addEventListener('click', () => zetKleurenblind(!KLEURENBLIND.aan));
document.getElementById('kaartKleurenblind').addEventListener('change', e => zetKleurenblind(e.target.checked));

// #####################################################################
//
//   DEEL AE: VOORAF BEREKEND (versie 02-12-2026, isochronen 03-12-2026 b, zonder viewshed op de kaart 03-12-2026 c, woning-pop-up 3D 03-12-2026 d, wolkje los te sluiten 03-12-2026 e, Groen vanaf hersteld 07-12-2026, Boom telt vanaf en Woning wissen 07-12-2026 b, wijk en buurt bij een woning 07-12-2026 c, zonder wijkfilter 08-12-2026, namen Groen vanaf 08-12-2026 b, feedback stagebegeleiders 10-12-2026 c, kopbalk met tabjes 10-12-2026 d, Hittestress per niveau 11-12-2026, wapen scherper 11-12-2026 b, officieel logo 11-12-2026 c, kleiner bestand 11-12-2026 d, deselecteren met de tabjes 14-12-2026 b, gemeente wissen 14-12-2026 c, namen Rijswijk en wijken zonder naam 15-12-2026, kruisje bij een wijk of buurt in grijs 15-12-2026 b, hitte tegenover de gemeente 16-12-2026, woning alleen op het niveau Woning 16-12-2026 b, losse bestanden en gegevens 17-12-2026)
//
//   Dit dashboard rekent bij het openen niets meer uit voor de 3-30-300-regel.
//   Alles staat vooraf berekend in dit bestand (maak_voorberekening_3_30_300.py,
//   ingebouwd met maak_dashboard_voorberekend.py):
//   - per buurt de verdelingen voor de 3 (bomen in zicht: viewshed per boom uit
//     de repository RobertoTjesse/3-30-300-regel), de 30 en de 300 (looproute
//     met de isochronenmethode van de repository), voor groen vanaf 300 m² en
//     voor parken vanaf 1 ha;
//   - de isochronen: het gebied binnen 300 m lopen van dat groen;
//   - de gemeenten, gemeentegrenzen en wijknamen.
//   De reguliere rekenregels en die van Roberto zitten samen in dit dashboard
//   (geen tabjes meer): de 3 en de 30 volgens de repository, de 300 voor beide
//   ondergrenzen. Welke ondergrens in de score telt, kies je bij Instellingen
//   ("Groen vanaf"); de andere staat er steeds naast. Elk park op de kaart zegt
//   of het groter is dan 1 ha of tussen 300 m² en 1 ha.
//   Verder:
//   - gemeentenamen pas bij inzoomen, niet over elkaar heen en niet dubbel met
//     de plaatsnamen van de achtergrondkaart (BRT);
//   - viewshed vanuit elke boom (de 3): bij inzoomen kleurt elke plek naar het
//     aantal bomen dat je daar kunt zien (zichtlijnen over het AHN, zoals de
//     repository: tot 30 m, doel 1,8 m boven het oppervlak);
//   - de woninganalyse leest de vooraf berekende waarden per pand
//     (static/data/woningen/GMxxxx.bin).
//   Functies met dezelfde naam als in eerdere delen worden hier vervangen.
//
// #####################################################################

// =====================================================================
//  26. VOORAF BEREKEND
//      GEMEENTENAAM_VANAF_M / _TOT_M = gemeentenamen tonen als de camera tussen
//                         deze afstanden (meter) is (3D). Helemaal uitgezoomd
//                         staan er geen namen.
//      GEMEENTENAAM_VANAF_ZOOM / _TOT_ZOOM = hetzelfde in zoomniveaus (2D)
//      ISOKROON_START   = isochroon bij het openen op de kaart (true/false)
//      ISOKROON_KLEUR   = kleur van de isochroon van 5 minuten (300 m, doorgetrokken lijn)
//      ISOCHROON_15_M   = de tweede isochroon: binnen zoveel meter lopen (900 m is ongeveer 15 minuten,
//                         zoals 300 m ongeveer 5 minuten is), uit de vooraf berekende looproute per woning
//      ISOCHROON_15_KLEUR = kleur van die isochroon (streepjeslijn)
//      INGANG_KLEUR     = kleur van de stippen bij de ingangen van het groen
//      INGANGEN_VANAF_ZOOM = ingangen van het groen vanaf dit zoomniveau (2D)
//      INGANGEN_TOT_M   = ingangen van het groen als de camera lager is dan dit (3D, meter)
//      ISOCHROON_GAT_MIN_HA = gaten in een isochroon kleiner dan dit (hectare) worden niet getekend
//      VIEWSHED_START   = viewshed vanuit elke boom op de kaart (staat uit sinds versie 03-12-2026 c:
//                         de viewshed zit in de 3, per pand en per buurt, en staat niet op de kaart)
//      VIEWSHED_TOT_M   = viewshed als de camera lager is dan dit (3D, meter)
//      VIEWSHED_VANAF_ZOOM = viewshed vanaf dit zoomniveau (2D)
//      VIEWSHED_TEGEL_M = de viewshed wordt per tegel van zoveel meter getekend
//      WONINGEN_URLS    = waar de waarden per pand staan (eerste die werkt)
//      PARK_KLEUR_KLEIN = kleur van groen tussen 300 m² en 1 ha
// =====================================================================
var GEMEENTENAAM_VANAF_M = 2500, GEMEENTENAAM_TOT_M = 60000;
var GEMEENTENAAM_VANAF_ZOOM = 10, GEMEENTENAAM_TOT_ZOOM = 14;
var ISOKROON_START = true;
var ISOKROON_KLEUR = '#1b6b2f';
var ISOCHROON_15_M = 900;
var ISOCHROON_15_KLEUR = '#e8762b';
var INGANG_KLEUR = '#0d4f24';
var INGANGEN_VANAF_ZOOM = 15, INGANGEN_TOT_M = 4000;
var ISOCHROON_GAT_MIN_HA = 10;
var VIEWSHED_START = false;
var VIEWSHED_TOT_M = 900, VIEWSHED_VANAF_ZOOM = 17;
var VIEWSHED_TEGEL_M = 200;
var WONINGEN_URLS = [...new Set([window.DATA_MAP + 'woningen/', 'data/woningen/', '/static/data/woningen/', window.DATA_ONLINE + 'woningen/'])];
var PARK_KLEUR_KLEIN = '#74b56f';

// ---------------------------------------------------------------------
//  1. De ingebouwde gegevens
// ---------------------------------------------------------------------
// 17-12-2026: de gegevens staan niet meer in de pagina maar in data/zuid-holland.json.
// js/gedeeld/laden.js haalt ze op voordat deze code start.
var VOORAF_DATA = window.VOORAF_DATA_EXTERN || null;
var DATA_MAP = window.DATA_MAP || 'data/';
// Per gemeente (17-12-2026): de vormen van de buurten en de isochronen in en rond de gemeente,
// uit data/gemeenten/<gemeentecode>.json. Een gemeente wordt maar een keer opgehaald.
const GEMEENTE_DATA = new Map();
async function laadGemeenteGegevens(code) {
  if (!GEMEENTE_DATA.has(code)) {
    GEMEENTE_DATA.set(code, (async () => {
      for (const map of [...new Set([DATA_MAP, 'data/', '/static/data/', window.DATA_ONLINE])]) {
        try { const r = await fetch(`${map}gemeenten/${code}.json`); if (r.ok) return await r.json(); }
        catch { /* volgende map */ }
      }
      return null;
    })());
  }
  const g = await GEMEENTE_DATA.get(code);
  if (!g) { GEMEENTE_DATA.delete(code); return false; }          // niet gevonden: bij een volgende keuze opnieuw proberen
  for (const f of VOORAF_DATA?.buurten || []) {
    if (f.properties.gemeentecode === code && g.buurten[f.properties.buurtcode]) f.geometry = g.buurten[f.properties.buurtcode];
  }
  if (code === D3.gemeente && VOORAF_DATA) VOORAF_DATA.isochronen = g.isochronen;   // de isochronen van de gekozen gemeente
  return true;
}
// Namen om te tonen (15-12-2026). Codes en cijfers blijven zoals het CBS ze geeft.
//  - '(ZH.)' achter Rijswijk weg: in een dashboard van alleen Zuid-Holland is dat overbodig.
//  - Een wijk die bij het CBS alleen een nummer heeft ('Wijk 01') krijgt de namen van haar buurten erbij:
//    'Wijk 1: Cromvliet en Leeuwendaal', of bij drie of meer buurten 'Wijk 2: Oud-Rijswijk e.a.'.
//    WIJK_BUURTNAMEN houdt voor die wijken alle buurtnamen bij, voor de wijklijst.
var WIJK_BUURTNAMEN = new Map();
(() => {
  if (!VOORAF_DATA) return;
  const kort = n => String(n || '').replace(/\s*\(ZH\.\)\s*$/, '');
  for (const g of VOORAF_DATA.gemeenten || []) g.naam = kort(g.naam);
  const perWijk = new Map();
  for (const f of VOORAF_DATA.buurten || []) {
    const p = f.properties;
    if (p.gemeentenaam) p.gemeentenaam = kort(p.gemeentenaam);
    if (!perWijk.has(p.wijkcode)) perWijk.set(p.wijkcode, []);
    perWijk.get(p.wijkcode).push([p.buurtcode, p.buurtnaam]);
  }
  for (const lijst of Object.values(VOORAF_DATA.wijken || {})) {
    for (const w of lijst) {
      const m = /^\s*wijk\s*0*(\d+)\s*$/i.exec(w[1] || '');
      if (!m) continue;
      const b = (perWijk.get(w[0]) || []).sort((x, y) => String(x[0]).localeCompare(String(y[0]))).map(x => x[1]).filter(Boolean);
      w[1] = `Wijk ${m[1]}` + (!b.length ? '' : `: ${b.length === 1 ? b[0] : b.length === 2 ? `${b[0]} en ${b[1]}` : `${b[0]} e.a.`}`);
      if (b.length) WIJK_BUURTNAMEN.set(w[0], b.join(', '));
    }
  }
})();
var IS3D = typeof Cesium !== 'undefined' && typeof viewer !== 'undefined';
const vbDrempel = ha => (Number(ha) >= 1 ? '1' : '03');                 // sleutel in de gegevens
const vbAnder = k => (k === '1' ? '03' : '1');
const vbGroenNaam = k => (k === '1' ? 'groen park vanaf 1 ha' : 'groen park vanaf 300 m²');   // namen gelijk (10-12-2026)
const vbGroenKort = k => (k === '1' ? 'groen park ≥ 1 ha' : 'groen park ≥ 300 m²');
// inwoners per gemeente (voor de volgorde van de gemeentenamen: grote gemeenten eerst)
const VB_INWONERS = new Map();
for (const f of VOORAF_DATA?.buurten || []) {
  const p = f.properties;
  VB_INWONERS.set(p.gemeentenaam, (VB_INWONERS.get(p.gemeentenaam) || 0) + (p.inwoners || 0));
}
// D3.groenTypen: al het groen telt (de soorten zijn vast, zoals de repository)
D3.groenTypen = [...GROEN_TYPEN_START];
D3.parkMethode = 'route';
if (!PARK_MIN_KEUZES.includes(D3.parkMinHa)) D3.parkMinHa = PARK_MIN_HA;

// ---------------------------------------------------------------------
//  2. Vervangen: gemeenten, buurten en wijken uit de ingebouwde gegevens
// ---------------------------------------------------------------------
laadProvincieGemeenten = async function () {
  if (!VOORAF_DATA?.gemeenten?.length) throw new Error('geen vooraf berekende gemeenten');
  return { tijd: Date.now(), provincie: PROVINCIE.code, jaar: VOORAF_DATA.metadata.gebiedsindeling_jaar,
           lijst: VOORAF_DATA.gemeenten.map(g => ({ ...g })) };
};
cbsJaren = async function () { return VOORAF_DATA?.metadata?.cbs_jaar ? [VOORAF_DATA.metadata.cbs_jaar] : []; };
laadRekendata = async function () { D3.rekenFout = ''; };
vulGemeenteKeuze = function () {
  const keuze = document.getElementById('d3Gemeente');
  keuze.innerHTML = D3.gemeenten.length
    ? D3.gemeenten.map(g => `<option value="${esc(g.code)}">${esc(g.naam)}</option>`).join('')
    : '<option value="">Geen gemeenten gevonden</option>';
  if (D3.gemeente) keuze.value = D3.gemeente;
};
// De verdeling van de loopafstand voor de gekozen ondergrens in de velden die deel D leest
function voorafDrempel(buurten) {
  const k = vbDrempel(D3.parkMinHa);
  for (const f of buurten || []) {
    const p = f.properties;
    p.park_net_hist = p['park_net_hist_' + k] || null;
    p.park_net_gem_m = p['park_net_gem_m_' + k] ?? null;
    p.park_hist = p.park_net_hist; p.park_gem_m = p.park_net_gem_m;      // "hemelsbreed" bestaat niet meer
    p.park_bron = p.park_net_hist ? 'bag' : null;
  }
}
kiesGemeente = async function (code) {
  const nr = ++D3.volgnummer;
  D3.gemeente = code;
  bewaarD3();
  markeerGemeente();
  verwijderBuurtlaag();
  D3.wijk = '';
  if (typeof vulWijkKeuze === 'function') { WIJK.lijst = []; vulWijkKeuze(); document.getElementById('d3BuurtZoek').value = ''; }
  if (typeof sluitWijkLijst === 'function' && typeof WZ !== 'undefined' && WZ) sluitWijkLijst();
  // 17-12-2026: eerst de vormen van de buurten en de isochronen van deze gemeente ophalen (data/gemeenten/)
  D3.laden = true; renderD3();
  const gevonden = await laadGemeenteGegevens(code);
  if (nr !== D3.volgnummer) return;
  const buurten = !gevonden ? [] : (VOORAF_DATA?.buurten || []).filter(f => f.properties.gemeentecode === code && f.geometry)
    .map(f => ({ type: 'Feature', geometry: f.geometry, properties: { ...f.properties } }));
  Object.assign(D3, { laden: false, laadFout: !gevonden ? `De gegevens van deze gemeente zijn niet gevonden (data/gemeenten/${code}.json).`
                                              : buurten.length ? '' : 'Voor deze gemeente zijn geen vooraf berekende gegevens.',
                      buurten, resultaten: new Map(), stat: null, bron: 'voorberekend', cbsJaar: VOORAF_DATA?.metadata?.cbs_jaar,
                      bomenBron: 'voorberekend', liveStatus: '', liveFout: '', netStatus: 'ok', netFout: '',
                      netInfo: { gewicht: 'woningen' } });
  PARKEN.laatste = { gewicht: 'woningen' };
  voorafDrempel(buurten);
  WONINGEN = { code, kaart: null, status: '' };
  herbereken();
  renderD3();
  await tekenBuurten(nr);
  if (nr !== D3.volgnummer) return;
  herbereken();
  laadWijken(code, buurten, nr);
  voorafWoningen(code);                                          // waarden per pand alvast laden (woninganalyse)
  tekenIsokroon();
  // Hitte, gevoelstemperatuur en boomhoogte (tabblad Hittestress, Kleur op): op de achtergrond, zonder meldingen
  if (HITTE_AAN) hitteVoorGemeente(code, buurten, nr);
  if (PET_EXTERN_AAN) petVoorGemeente(code, buurten, nr);
  if (WONINGEN_AAN) haalVierkanten(code, buurten, nr).then(() => {
    if (nr !== D3.volgnummer || !WONINGEN.kaart) return;
    ouderenPerBuurt(buurten); herbereken(); renderD3();
  }).catch(() => {});
  if (typeof boomhoogteVoorGemeente === 'function') boomhoogteVoorGemeente(code, buurten, nr);
  if (typeof eersteKaartKlaar === 'function') eersteKaartKlaar();
  renderD3();
};
laadWijken = async function (code, buurten, nr) {
  WIJK.gemeente = code;
  const telling = new Map();
  for (const f of buurten) { const c = f.properties.wijkcode; if (c) telling.set(c, (telling.get(c) || 0) + 1); }
  const namen = new Map(VOORAF_DATA?.wijken?.[code] || []);
  WIJK.lijst = [...telling].map(([c, n]) => ({ code: c, naam: namen.get(c) || `Wijk ${c.slice(-2)}`, n }));
  if (nr !== D3.volgnummer) return;
  vulWijkKeuze();
  renderD3();
};
// Niets meer voorlopig, niets meer live: de functies van de live berekening doen niets meer
voorlopig3 = () => false;
voorlopig300b = () => false;
voorlopig300 = () => false;
netwerkNaParkMin = function () {};
bag300Toepassen = function () {};
if (typeof lopendeTaken === 'function') lopendeTaken = () => [];
telt3PerWoning = () => true;
telt300PerWoning = () => true;

// ---------------------------------------------------------------------
//  3. Groen: beide ondergrenzen
// ---------------------------------------------------------------------
parkTelt = p => p.opp_ha >= D3.parkMinHa;
parkKeuze = () => `${D3.parkMinHa}|vooraf`;
alleenPark = () => D3.parkMinHa >= 1;
groenWoord = () => 'groen park';                                 // namen gelijk (10-12-2026)
const parkGroot = p => p.opp_ha >= 1;
function parkKlasseTekst(p) {
  return parkGroot(p) ? 'groter dan 1 hectare (10.000 m²)' : 'groter dan 300 m², kleiner dan 1 hectare';
}
function parkLabelTekst(p) {
  return `${p.naam ? p.naam + ' · ' : ''}${parkGroot(p) ? '≥ 1 ha' : '300 m² – 1 ha'}`;
}
function parkBeschrijving(p) {
  const soort = (GROEN_TYPEN[p.type || 'park']?.naam || 'park').replace(/^./, c => c.toUpperCase());
  const rij = (k, v) => `<tr><th style="text-align:left;padding-right:12px">${k}</th><td>${v}</td></tr>`;
  return `<table>
    ${rij(esc(soort), esc(p.naam || '(zonder naam)'))}
    ${rij('Oppervlakte', `${oppTekst(p.opp_ha)} (${getal(Math.round(p.opp_ha * 1e4))} m²)`)}
    ${rij('Grootte', `<strong>${parkGroot(p) ? 'vanaf 1 ha' : '300 m² tot 1 ha'}</strong>: ${parkKlasseTekst(p)}`)}
    ${rij('Telt mee voor de 300', `groen park vanaf 300 m²: ja · groen park vanaf 1 ha: ${parkGroot(p) ? 'ja' : 'nee'}<br><span class="klein">Nu in de score: ${esc(vbGroenNaam(vbDrempel(D3.parkMinHa)))} (${parkTelt(p) ? 'telt mee' : 'telt niet mee'})</span>`)}
    ${rij('Bron', p.bron === 'OSM' ? `OpenStreetMap (${esc(p.id)}), © OpenStreetMap-bijdragers` : `BRT TOP10NL (Kadaster), object ${esc(p.id)}, bronactualiteit ${esc(p.bronactualiteit || '?')}`)}
  </table>`;
}
// Een park uit OpenStreetMap dat ook in TOP10NL staat, krijgt geen eigen label (anders staan er twee over elkaar)
function parkZonderLabel(f) {
  if (f._zonderLabel !== undefined) return f._zonderLabel;
  f._zonderLabel = false;
  if (f.properties.bron !== 'OSM') return false;
  const [lon, lat] = f._lp || (f._lp = parkLabelPunt(f));
  for (const t of PARKEN.data.features) {
    if (t.properties.bron === 'OSM') continue;
    if (!t._bbg) t._bbg = buurtGrenzenGraden([t]);
    const b = t._bbg;
    if (b && lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3] && binnenVlak([lon, lat], t.geometry)) { f._zonderLabel = true; break; }
  }
  return f._zonderLabel;
}
// Een punt binnen een vlak voor het label (midden van de rechthoek, of anders een hoekpunt)
function parkLabelPunt(f) {
  const vlakken = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let groot = vlakken[0], opp = -1;
  for (const v of vlakken) { const a = oppRD(v[0].map(([x, y]) => naarRD(x, y))); if (a > opp) { opp = a; groot = v; } }
  let w = 180, s = 90, o = -180, n = -90;
  for (const [x, y] of groot[0]) { if (x < w) w = x; if (x > o) o = x; if (y < s) s = y; if (y > n) n = y; }
  const m = [(w + o) / 2, (s + n) / 2];
  return binnenVlak(m, { type: 'Polygon', coordinates: groot }) ? m : groot[0][Math.floor(groot[0].length / 2)];
}
tekenParken = function () {
  if (!PARKEN.data) return;
  if (IS3D) {
    if (!PARKEN.ds) { PARKEN.ds = new Cesium.CustomDataSource('Parken en groen'); viewer.dataSources.add(PARKEN.ds); }
    const ds = PARKEN.ds;
    ds.entities.removeAll();
    for (const f of PARKEN.data.features) {
      const p = f.properties, telt = parkTelt(p);
      const kleur = Cesium.Color.fromCssColorString(parkGroot(p) ? PARK_KLEUR : PARK_KLEUR_KLEIN).withAlpha(telt ? 0.55 : 0.25);
      const vlakken = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
      const beschrijving = parkBeschrijving(p);
      for (const v of vlakken) {
        ds.entities.add({ name: p.naam || GROEN_TYPEN[p.type || 'park']?.naam || 'Park', description: beschrijving,
          polygon: { hierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(v[0].flat()),
                       v.slice(1).map(gat => new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(gat.flat())))),
                     material: kleur, classificationType: Cesium.ClassificationType.TERRAIN, zIndex: 2 } });
      }
      // label met de grootte, alleen als je ingezoomd bent
      if (parkZonderLabel(f)) continue;
      const [lon, lat] = f._lp || (f._lp = parkLabelPunt(f));
      ds.entities.add({ name: p.naam || 'Park', description: beschrijving, position: Cesium.Cartesian3.fromDegrees(lon, lat),
        label: { text: parkLabelTekst(p), font: '600 12px system-ui, sans-serif', fillColor: Cesium.Color.WHITE,
                 outlineColor: Cesium.Color.fromCssColorString('#123d1c'), outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                 heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY,
                 distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, parkGroot(p) ? 4000 : 2000),
                 scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 4000, 0.8) } });
    }
    ds.show = D3.parken;
    viewer.scene.requestRender();
    return;
  }
  // 2D (Leaflet)
  if (PARKEN.ds) kaart.removeLayer(PARKEN.ds);
  const groep = L.layerGroup();
  groep.addLayer(L.geoJSON(PARKEN.data, {
    pane: 'parken', renderer: TEKENAAR.parken, bubblingMouseEvents: false,
    style: f => { const p = f.properties, telt = parkTelt(p), k = parkGroot(p) ? PARK_KLEUR : PARK_KLEUR_KLEIN;
                  return { color: k, weight: 1, opacity: telt ? 0.85 : 0.55, fillColor: k, fillOpacity: telt ? 0.45 : 0.2, dashArray: telt ? null : '3 3' }; },
    onEachFeature: (f, l) => {
      l.bindTooltip(esc(parkLabelTekst(f.properties)), { sticky: true, className: 'kaart-tekst' });
      l.on('click', e => {
        if (kaart.getZoom() >= WONING_KLIK_ZOOM || woningModus) { kaartKlik(e); return; }
        const p = f.properties;
        selecteer({ soort: 'park', naam: p.naam, latlng: e.latlng, html: () => `<h4>${esc(p.naam || '(zonder naam)')}</h4>${parkBeschrijving(p)}` });
      });
    },
  }));
  PARKEN.labelLaag = L.layerGroup();
  groep.addLayer(PARKEN.labelLaag);
  PARKEN.ds = groep;
  zetZichtbaar(PARKEN.ds, D3.parken);
  werkParkLabelsBij();
};
// 2D: vaste labels met de grootte van het park, alleen ver ingezoomd en alleen in beeld
function werkParkLabelsBij() {
  if (IS3D || !PARKEN.labelLaag || !PARKEN.data) return;
  PARKEN.labelLaag.clearLayers();
  if (kaart.getZoom() < 15) return;
  const b = kaart.getBounds().pad(0.1), geplaatst = [];
  const lijst = PARKEN.data.features.filter(f => {
    if (!f._lp) f._lp = parkLabelPunt(f);
    return b.contains([f._lp[1], f._lp[0]]) && (parkGroot(f.properties) || kaart.getZoom() >= 16) && !parkZonderLabel(f);
  }).sort((a, c) => c.properties.opp_ha - a.properties.opp_ha);   // grote parken eerst
  for (const f of lijst) {
    const [lon, lat] = f._lp;
    const p = kaart.latLngToContainerPoint([lat, lon]), w = parkLabelTekst(f.properties).length * 6.2 + 8;
    const v = { x1: p.x - w / 2, x2: p.x + w / 2, y1: p.y - 9, y2: p.y + 9 };
    if (geplaatst.some(g => v.x1 < g.x2 && v.x2 > g.x1 && v.y1 < g.y2 && v.y2 > g.y1)) continue;   // niet over elkaar
    geplaatst.push(v);
    L.marker([lat, lon], { pane: 'labels', interactive: false, keyboard: false,
      icon: L.divIcon({ className: 'parklabel', html: esc(parkLabelTekst(f.properties)), iconSize: null }) }).addTo(PARKEN.labelLaag);
  }
}
if (!IS3D) kaart.on('moveend', werkParkLabelsBij);

zetParkMin = function (ha) {
  if (!PARK_MIN_KEUZES.includes(ha)) return;
  D3.parkMinHa = ha;
  bewaarD3();
  voorafDrempel(D3.buurten);
  tekenParken();
  tekenIsokroon();
  herbereken();
  renderD3();
  const keuze = document.getElementById('d3ParkMin');
  if (keuze) keuze.value = ha;
  const u = WONING.uitslag;
  if (u?.vooraf) { u.minHa = ha; voorafUitslag(u); tekenWoning(); renderWoning(); }
  else if (u && u.isoBinnen !== undefined) { u.minHa = ha; u.isoBinnen = puntInIsokroon(u.lon, u.lat, vbDrempel(ha)); u.ok300 = u.norm.park === 300 ? u.isoBinnen : null; tekenWoning(); renderWoning(); }
  if (u?.status === 'klaar') voorafRoute(u, WONING.bezig);           // looproute naar het groen dat nu meetelt
};

// Het aandeel woningen binnen de norm voor een ondergrens, per buurt en voor het gebied
function pct300Drempel(b, k) {
  const h = b['park_net_hist_' + k];
  const a = h ? aandeelBinnen(h, D3.norm.park) : null;
  return a == null ? null : a * 100;
}
function stat300Drempel(k) {
  let tot = 0, binnen = 0;
  for (const f of (typeof gefilterdeBuurten === 'function' ? gefilterdeBuurten() : D3.buurten)) {
    const h = f.properties['park_net_hist_' + k];
    if (!h) continue;
    const t = h.reduce((s, v) => s + v, 0);
    tot += t; binnen += (aandeelBinnen(h, D3.norm.park) || 0) * t;
  }
  return tot ? binnen / tot * 100 : null;
}

// ---------------------------------------------------------------------
//  4. Isochronen: 5 minuten (300 m, vooraf berekend) en 15 minuten lopen
//     (ISOCHROON_15_M, uit de vooraf berekende looproute per woning), met de
//     ingangen van het groen (bij inzoomen, uit het wegennet in beeld)
//     Op de kaart als lijnen, zonder vulling: 5 minuten doorgetrokken (groen),
//     15 minuten als streepjeslijn (oranje), de ingangen als stippen.
//     300 m is ongeveer 5 minuten lopen, 900 m ongeveer 15 minuten (zoals bij de 3-30-300-regel).
// ---------------------------------------------------------------------
var ISO = { aan: leesOpslag('isokroon-aan') ?? ISOKROON_START, laag: null, sleutel: '',
            laag15: null, ingangen: null, sleutel15: '', nr15: 0, status15: '', fout15: '', voortgang15: '',
            ingSleutel: '', ingNr: 0, ingStatus: '', ingFout: '', ingKlok: 0 };
function isokroonVlakken(k) {
  const g = VOORAF_DATA?.isochronen?.[k];
  if (!g) return [];
  if (!g._bb) {
    // compact opgeslagen (maak_voorberekening_3_30_300.py, kompakt_rd): RD in hele meters, verschil met het vorige punt
    const vl = g.type === 'rd-delta'
      ? g.vlakken.map(v => v.map(r => {
          const ring = [];
          let x = 0, y = 0;
          for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ring.push(naarWgs(x, y)); }
          ring.push(ring[0]);
          return ring;
        }))
      : g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    g._vl = vl;
    g._bb = vl.map(v => { let w = 180, s = 90, o = -180, n = -90; for (const [x, y] of v[0]) { if (x < w) w = x; if (x > o) o = x; if (y < s) s = y; if (y > n) n = y; } return [w, s, o, n]; });
  }
  return g._vl;
}
function puntInIsokroon(lon, lat, k) {
  const vl = isokroonVlakken(k), bb = VOORAF_DATA?.isochronen?.[k]?._bb || [];
  for (let i = 0; i < vl.length; i++) {
    const b = bb[i];
    if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    if (binnenVlak([lon, lat], { type: 'Polygon', coordinates: vl[i] })) return true;
  }
  return false;
}
function kleurAlpha(hex, a) {
  const [r, g, b] = hex.match(/\w\w/g).map(h => parseInt(h, 16));
  return `rgba(${r},${g},${b},${a})`;
}
// Oppervlakte van een ring in lon/lat, in hectare (bij benadering, genoeg om kleine gaten over te slaan)
function ringHa(ring) {
  let s = 0;
  for (let i = 1; i < ring.length; i++) s += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  return Math.abs(s) / 2 * 111320 * 111320 * Math.cos(ring[0][1] * Math.PI / 180) / 1e4;
}
// De lijnen van de isochroon van 5 minuten (vooraf berekend) in en rond de gemeente: de buitenranden en de grote gaten
function isochroonLijnen5(k, [w, s, o, n]) {
  const vl = isokroonVlakken(k), bb = VOORAF_DATA.isochronen[k]._bb, lijnen = [];
  vl.forEach((v, i) => {
    const b = bb[i];
    if (b[2] < w || b[0] > o || b[3] < s || b[1] > n) return;
    v.forEach((ring, j) => { if (!j || ringHa(ring) >= ISOCHROON_GAT_MIN_HA) lijnen.push(ring); });
  });
  return lijnen;
}
// 2D: eigen laag boven de buurten, parken en grenzen, onder de woning
function isochroonTekenaar() {
  if (!ISO.tekenaar) {
    kaart.createPane('isochroon').style.zIndex = 432;
    kaart.getPane('isochroon').style.pointerEvents = 'none';
    ISO.tekenaar = L.canvas({ pane: 'isochroon', padding: 0.4 });
  }
  return ISO.tekenaar;
}
// Lijnen op de kaart (lon/lat-ringen), doorgetrokken of als streepjeslijn
function tekenIsochroonLijnen(lijnen, kleur, streep) {
  if (!lijnen.length) return null;
  if (IS3D) {
    const ds = new Cesium.CustomDataSource('Isochroon');
    const c = Cesium.Color.fromCssColorString(kleur);
    const materiaal = streep ? new Cesium.PolylineDashMaterialProperty({ color: c, dashLength: 14 }) : new Cesium.ColorMaterialProperty(c);
    for (const r of lijnen) {
      if (r.length < 2) continue;
      ds.entities.add({ polyline: { positions: Cesium.Cartesian3.fromDegreesArray(r.flat()), clampToGround: true, width: 3, material: materiaal } });
    }
    viewer.dataSources.add(ds);
    viewer.scene.requestRender();
    return ds;
  }
  const latlngs = lijnen.map(r => r.map(([x, y]) => [y, x])), tekenaar = isochroonTekenaar();
  return L.layerGroup([
    L.polyline(latlngs, { pane: 'isochroon', renderer: tekenaar, color: '#ffffff', weight: 5, opacity: 0.75, interactive: false }),
    L.polyline(latlngs, { pane: 'isochroon', renderer: tekenaar, color: kleur, weight: 2.5, opacity: 1, dashArray: streep ? '7 6' : null, lineCap: streep ? 'butt' : 'round', interactive: false }),
  ]).addTo(kaart);
}
// De ingangen van het groen als stippen, alleen bij inzoomen (2D vanaf INGANGEN_VANAF_ZOOM, 3D als de camera
// lager is dan INGANGEN_TOT_M): het wegennet in beeld (een paar vaste tegels, die de browser bewaart), daarop
// de ingangen zoals bij de woninganalyse (een pad of weg kruist de rand, een poort, of een open rand langs een weg)
function ingangenGebied() {
  if (!ISO.aan || !PARKEN.data) return null;
  let lon, lat, w, z, o, n;
  if (IS3D) {
    const c = viewer.camera.positionCartographic;
    if (!c || c.height > INGANGEN_TOT_M) return null;
    const p = viewer.camera.pickEllipsoid(new Cesium.Cartesian2(viewer.canvas.clientWidth / 2, viewer.canvas.clientHeight / 2));
    const m = p ? Cesium.Cartographic.fromCartesian(p) : c;
    lon = Cesium.Math.toDegrees(m.longitude); lat = Cesium.Math.toDegrees(m.latitude);
    [w, z, o, n] = [lon - 0.025, lat - 0.016, lon + 0.025, lat + 0.016];
  } else {
    if (kaart.getZoom() < INGANGEN_VANAF_ZOOM) return null;
    const b = kaart.getBounds().pad(0.1), c = kaart.getCenter();
    lon = c.lng; lat = c.lat;
    [w, z, o, n] = [Math.max(b.getWest(), lon - 0.045), Math.max(b.getSouth(), lat - 0.03), Math.min(b.getEast(), lon + 0.045), Math.min(b.getNorth(), lat + 0.03)];
  }
  return [w, z, o, n];
}
function planIngangen() {
  clearTimeout(ISO.ingKlok);
  ISO.ingKlok = setTimeout(werkIngangenBij, 500);
}
async function werkIngangenBij() {
  const bb = ingangenGebied();
  if (!bb) {
    if (ISO.ingangen && !IS3D) kaart.removeLayer(ISO.ingangen);
    if (ISO.ingangen && IS3D) ISO.ingangen.show = false;
    if (ISO.ingStatus === 'bezig') { ISO.ingNr++; ISO.ingStatus = ''; }
    werkVoorafLegendaBij();
    return;
  }
  const sleutel = osmTegels(bb).map(t => t.join(':')).sort().join('|') + '|' + parkKeuze();
  if (sleutel === ISO.ingSleutel && ISO.ingangen) {
    if (IS3D) { ISO.ingangen.show = true; viewer.scene.requestRender(); } else if (!kaart.hasLayer(ISO.ingangen)) ISO.ingangen.addTo(kaart);
    return;
  }
  if (sleutel === ISO.ingSleutel && ISO.ingStatus === 'bezig') return;
  const nr = ++ISO.ingNr, nogDit = () => ISO.ingNr === nr && ISO.aan;
  Object.assign(ISO, { ingSleutel: sleutel, ingStatus: 'bezig', ingFout: '' });
  werkVoorafLegendaBij();
  try {
    const g = await haalNetwerk(bb, null, true);
    if (!nogDit()) return;
    parkIngangen(g, D3.parkMinHa);
    const laag = await tekenIngangen(g, nogDit);
    if (!nogDit()) { verwijderIsochroonLaag(laag); return; }
    verwijderIsochroonLaag(ISO.ingangen);
    ISO.ingangen = laag;
    ISO.ingStatus = 'ok';
  } catch (e) {
    if (!nogDit()) return;
    console.warn('Ingangen van groen:', e);
    Object.assign(ISO, { ingStatus: 'fout', ingFout: e?.message || String(e), ingSleutel: '' });
  }
  werkVoorafLegendaBij();
}
async function tekenIngangen(g, nogDit) {
  const gezien = new Set(), punten = [];
  for (const e of g.ingangen || []) {
    const s = Math.round(e.x / 15) + ':' + Math.round(e.y / 15);       // niet twee stippen op dezelfde plek
    if (gezien.has(s)) continue;
    gezien.add(s);
    punten.push(naarWgs(e.x, e.y));
  }
  if (!punten.length) return null;
  if (IS3D) {
    // hoogte van het terrein (grof is genoeg: het land is vlak), zodat de stippen op de grond staan
    const plekken = punten.map(([lon, lat]) => Cesium.Cartographic.fromDegrees(lon, lat));
    try {
      await Promise.race([Cesium.sampleTerrain(viewer.terrainProvider, 12, plekken),
                          new Promise((k, f) => setTimeout(() => f(new Error('terrein te traag')), 8000))]);
    } catch { /* dan op hoogte 0 */ }
    if (!nogDit()) return null;
    const pc = new Cesium.PointPrimitiveCollection(), kleur = Cesium.Color.fromCssColorString(INGANG_KLEUR);
    const zicht = new Cesium.DistanceDisplayCondition(0, INGANGEN_TOT_M);
    for (const p of plekken) {
      pc.add({ position: Cesium.Cartesian3.fromRadians(p.longitude, p.latitude, (isFinite(p.height) ? p.height : 0) + 1),
               pixelSize: 7, color: kleur, outlineColor: Cesium.Color.WHITE, outlineWidth: 1.5,
               disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: zicht });
    }
    viewer.scene.primitives.add(pc);
    viewer.scene.requestRender();
    return pc;
  }
  const tekenaar = isochroonTekenaar();
  return L.layerGroup(punten.map(([lon, lat]) => L.circleMarker([lat, lon], { pane: 'isochroon', renderer: tekenaar, radius: 3.5,
    color: '#ffffff', weight: 1.2, fillColor: INGANG_KLEUR, fillOpacity: 1, interactive: false }))).addTo(kaart);
}
if (IS3D) viewer.camera.moveEnd.addEventListener(planIngangen); else kaart.on('moveend', planIngangen);
function verwijderIsochroonLaag(laag) {
  if (!laag) return;
  if (IS3D) {
    if (laag instanceof Cesium.PointPrimitiveCollection) viewer.scene.primitives.remove(laag); else viewer.dataSources.remove(laag, true);
    viewer.scene.requestRender();
  } else kaart.removeLayer(laag);
}
function verwijderIsochroon15() {
  verwijderIsochroonLaag(ISO.laag15);
  Object.assign(ISO, { laag15: null, sleutel15: '', status15: '', fout15: '', voortgang15: '' });
  ISO.nr15++;                                                     // een berekening die nog loopt, stopt
}
function verwijderIngangen() {
  verwijderIsochroonLaag(ISO.ingangen);
  Object.assign(ISO, { ingangen: null, ingSleutel: '', ingStatus: '', ingFout: '' });
  ISO.ingNr++;
}
function verwijderIsokroon() {
  verwijderIsochroonLaag(ISO.laag);
  ISO.laag = null; ISO.sleutel = '';
  verwijderIsochroon15();
  verwijderIngangen();
}
async function tekenIsokroon() {
  const k = vbDrempel(D3.parkMinHa);
  const r = D3.buurten?.length ? buurtGrenzenGraden(D3.buurten) : null;
  if (!ISO.aan || !r) { verwijderIsokroon(); werkVoorafLegendaBij(); return; }
  // 5 minuten: de vooraf berekende isochroon van 300 m
  const sleutel = `${D3.gemeente}|${k}`;
  if (ISO.sleutel !== sleutel) {
    verwijderIsochroonLaag(ISO.laag);
    ISO.laag = null; ISO.sleutel = sleutel;
    if (VOORAF_DATA?.isochronen?.[k]) {
      const marge = 0.015;
      ISO.laag = tekenIsochroonLijnen(isochroonLijnen5(k, [r[0] - marge, r[1] - marge * 0.6, r[2] + marge, r[3] + marge * 0.6]), ISOKROON_KLEUR, false);
    }
  }
  werkVoorafLegendaBij();
  // de ingangen bij inzoomen (opnieuw als het groen dat meetelt anders is)
  planIngangen();
  // 15 minuten: uit de vooraf berekende looproute per woning
  await isochroon15();
}

const pauze = () => new Promise(k => setTimeout(k, 0));

// De isochroon van ISOCHROON_15_M uit de vooraf berekende looproute per woning (WONINGEN_URLS, GMxxxx.bin),
// dezelfde afstanden als in de score: de lijn ligt tussen de woningen die binnen en die buiten 15 minuten lopen
// van het groen liggen. Er is geen internetdienst voor nodig.
async function isochroon15() {
  const code = D3.gemeente, k = vbDrempel(D3.parkMinHa), sleutel = `${code}|${k}`;
  if (!code || !D3.buurten?.length) return;
  if (ISO.sleutel15 === sleutel) return;                           // al klaar, bezig of mislukt voor deze keuze
  verwijderIsochroon15();
  const nr = ISO.nr15, nogDit = () => ISO.nr15 === nr && ISO.aan && D3.gemeente === code;
  Object.assign(ISO, { sleutel15: sleutel, status15: 'bezig', voortgang15: 'woningen laden' });
  werkVoorafLegendaBij();
  try {
    const d = await voorafWoningen(code);
    if (!nogDit()) return;
    if (!d) throw new Error('de vooraf berekende woningen van deze gemeente zijn niet gevonden');
    ISO.voortgang15 = 'zone tekenen'; werkVoorafLegendaBij();
    await pauze();
    if (!nogDit()) return;
    const lijnen = woningZone(d, k === '1' ? d.d1 : d.d03, ISOCHROON_15_M);
    if (!nogDit()) return;
    ISO.laag15 = tekenIsochroonLijnen(lijnen, ISOCHROON_15_KLEUR, true);
    ISO.status15 = 'ok'; ISO.voortgang15 = '';
  } catch (e) {
    if (!nogDit()) return;
    console.warn('Isochroon 15 minuten:', e);
    ISO.status15 = 'fout'; ISO.fout15 = e?.message || String(e);
  }
  werkVoorafLegendaBij();
}

// De grens tussen woningen binnen en buiten maxM als lijnen (lon/lat). Elke plek tot ZONE_STRAAL_M van een
// woning hoort bij de dichtstbijzijnde woning (cellen van 10 m). De lijn komt alleen waar een plek bij een woning
// binnen grenst aan een plek bij een woning buiten: niet langs de rand van een wijk of rond een park of
// bedrijventerrein zonder woningen (daar zegt de looproute per woning niets). Heel kleine stukjes vallen weg.
function woningZone(d, afst, maxM) {
  const ZONE_STRAAL_M = 100;
  let w = Infinity, z = Infinity, o = -Infinity, n = -Infinity;
  for (let i = 0; i < d.n; i++) { const x = d.x[i], y = d.y[i]; if (x < w) w = x; if (x > o) o = x; if (y < z) z = y; if (y > n) n = y; }
  if (!isFinite(w)) return [];
  const cel = Math.max(10, Math.sqrt((o - w + 2 * ZONE_STRAAL_M) * (n - z + 2 * ZONE_STRAAL_M) / 10e6));   // hoogstens 10 miljoen cellen
  const rI = Math.ceil(ZONE_STRAAL_M / cel), x0 = w - (rI + 2) * cel, y0 = z - (rI + 2) * cel;
  const W = Math.ceil((o - x0) / cel) + rI + 3, H = Math.ceil((n - y0) / cel) + rI + 3, N = W * H;
  const best = new Float32Array(N).fill(Infinity), lab = new Uint8Array(N);   // 1 = binnen, 2 = buiten
  const offs = [];
  for (let dj = -rI; dj <= rI; dj++) for (let di = -rI; di <= rI; di++) if (di * di + dj * dj <= rI * rI) offs.push(di, dj);
  for (let i = 0; i < d.n; i++) {
    const v = afst[i], binnen = v !== 65535 && v <= maxM ? 1 : 2;
    const fx = (d.x[i] - x0) / cel, fy = (d.y[i] - y0) / cel, ci = Math.round(fx), cj = Math.round(fy);
    for (let q = 0; q < offs.length; q += 2) {
      const ii = ci + offs[q], jj = cj + offs[q + 1], c = jj * W + ii, a = (ii - fx) ** 2 + (jj - fy) ** 2;
      if (a < best[c]) { best[c] = a; lab[c] = binnen; }
    }
  }
  // marching squares op "binnen"; een stukje rand telt alleen als aan de andere kant een woning buiten ligt
  const buren = new Map();
  const koppel = (a, b) => {
    const x = buren.get(a); if (x) x.push(b); else buren.set(a, [b]);
    const y = buren.get(b); if (y) y.push(a); else buren.set(b, [a]);
  };
  const hz = (i, j) => 2 * (j * W + i), vt = (i, j) => 2 * (j * W + i) + 1;
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const c = j * W + i;
      const geval = (lab[c] === 1) | (lab[c + 1] === 1) << 1 | (lab[c + W + 1] === 1) << 2 | (lab[c + W] === 1) << 3;
      if (!geval || geval === 15) continue;
      const S = hz(i, j), E = vt(i + 1, j), Nz = hz(i, j + 1), Wz = vt(i, j);
      switch (geval) {
        case 1: case 14: koppel(S, Wz); break;
        case 2: case 13: koppel(S, E); break;
        case 3: case 12: koppel(Wz, E); break;
        case 4: case 11: koppel(E, Nz); break;
        case 6: case 9: koppel(S, Nz); break;
        case 7: case 8: koppel(Wz, Nz); break;
        case 5: koppel(S, Wz); koppel(E, Nz); break;
        case 10: koppel(S, E); koppel(Wz, Nz); break;
      }
    }
  }
  const echt = e => { const c = e >> 1, b = e & 1 ? c + W : c + 1; return lab[c] === 2 || lab[b] === 2; };
  const punt = e => {
    const c = e >> 1, i = c % W, j = (c - i) / W;
    return e & 1 ? [x0 + i * cel, y0 + (j + 0.5) * cel] : [x0 + (i + 0.5) * cel, y0 + j * cel];
  };
  const lijnen = [], tol = cel * 0.7;
  const lengte = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  const opp = p => { let s = 0; for (let i = 1; i < p.length; i++) s += p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1]; return Math.abs(s) / 2; };
  for (const e0 of buren.keys()) {
    const ring = [];
    let vorige = -1, nu = e0;
    for (;;) {
      const nb = buren.get(nu);
      if (!nb) break;
      buren.delete(nu);
      ring.push(nu);
      const volgende = nb[0] !== vorige ? nb[0] : nb[1];
      vorige = nu; nu = volgende;
      if (nu === e0 || nu === undefined) break;
    }
    if (ring.length < 4) continue;
    const m = ring.length, goed = ring.map(echt), s0 = goed.indexOf(false);
    if (s0 < 0) {
      const p = ring.map(punt); p.push(p[0]);
      if (opp(p) >= 2e4) lijnen.push(gladRing(vereenvoudigRing(p, tol)).map(([x, y]) => naarWgs(x, y)));   // hoogstens 2 ha: weg
      continue;
    }
    let stuk = [];
    const klaar = () => {
      if (stuk.length >= 2) { const p = stuk.map(punt); if (lengte(p) >= 100) lijnen.push(gladLijn(vereenvoudigLijn(p, tol)).map(([x, y]) => naarWgs(x, y))); }
      stuk = [];
    };
    for (let q = 1; q <= m; q++) { const i = (s0 + q) % m; if (goed[i]) stuk.push(ring[i]); else klaar(); }
    klaar();
  }
  return lijnen;
}
// Douglas-Peucker voor een open lijn en voor een gesloten ring (in twee helften)
function vereenvoudigLijn(q, tol) {
    if (q.length < 3) return q;
    const houd = new Uint8Array(q.length), stapel = [[0, q.length - 1]];
    houd[0] = houd[q.length - 1] = 1;
    while (stapel.length) {
      const [a, b] = stapel.pop();
      const [ax, ay] = q[a], dx = q[b][0] - ax, dy = q[b][1] - ay, L = Math.hypot(dx, dy) || 1e-9;
      let max = 0, idx = -1;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((q[i][0] - ax) * dy - (q[i][1] - ay) * dx) / L;
        if (d > max) { max = d; idx = i; }
      }
      if (max > tol) { houd[idx] = 1; stapel.push([a, idx], [idx, b]); }
    }
    return q.filter((x, i) => houd[i]);
}
function vereenvoudigRing(p, tol) {
  const m = Math.floor(p.length / 2);
  const r = [...vereenvoudigLijn(p.slice(0, m + 1), tol), ...vereenvoudigLijn(p.slice(m), tol).slice(1)];
  return r.length >= 4 ? r : p;
}
// Iets afronden (Chaikin, één keer), zodat de trapjes van de cellen niet te zien zijn
function gladRing(p) {
  const q = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1];
    q.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
  }
  q.push(q[0]);
  return q;
}
function gladLijn(p) {
  if (p.length < 3) return p;
  const q = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1];
    if (i > 0) q.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by]);
    if (i < p.length - 2) q.push([0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
  }
  q.push(p[p.length - 1]);
  return q;
}

// De looproute van de woning naar de dichtstbijzijnde ingang, voor op de kaart (de uitslag blijft de vooraf berekende afstand)
async function voorafRoute(uit, nr) {
  if (!PARKEN.data || !WONINGNIVEAU_AAN) return;
  const [x, y] = naarRD(uit.lon, uit.lat);
  uit.groen = groenWoord();
  try {
    let g = NET.graaf;
    if (!dektGraaf(g, x, y)) g = await woningNetwerk(uit.lon, uit.lat, uit.norm);
    if (nr !== WONING.bezig || WONING.uitslag !== uit) return;
    if (g.keuze !== parkKeuze() || !g.ingangen) parkIngangen(g, D3.parkMinHa);
    uit.route = routeNaarPark(g, x, y);
    uit.routeFout = uit.route ? '' : 'geen weg of pad binnen ' + REGELS.woningSnapM + ' m van de woning';
  } catch (e) {
    uit.route = null; uit.routeFout = e?.message || String(e);
  }
  if (nr !== WONING.bezig || WONING.uitslag !== uit) return;
  tekenWoning(); renderWoning();
}
// De bomen rond de woning, voor op de kaart en voor de tekst (zoals de eerdere woninganalyse): de bomen die je
// ziet vanaf de plek net buiten de gevel met het meeste zicht, met hun hoogte, en de bomen uit het zicht.
// De uitslag voor de 3 blijft de vooraf berekende telling.
async function voorafBomen(uit, nr) {
  if (!BOOMHOOGTE_AAN || typeof bomenZichtbaarWoning !== 'function') return;
  uit.bomenBezig = true;
  try {
    uit.boomtoppen = await bomenZichtbaarWoning(uit);
    telBomenWoning(uit);
  } catch (e) {
    uit.hoogteFout = e?.message || String(e);
  }
  uit.bomenBezig = false;
  if (nr !== WONING.bezig || WONING.uitslag !== uit) return;
  tekenWoning(); renderWoning();
}
// Andere soorten groen aangevinkt: ingangen, isochroon van 15 minuten en looproute opnieuw
{
  const vorigeGroenTypen = zetGroenTypen;
  zetGroenTypen = function (typen) {
    const voor = parkKeuze();
    vorigeGroenTypen(typen);
    if (parkKeuze() === voor) return;
    tekenIsokroon();
    const u = WONING.uitslag;
    if (u?.status === 'klaar') voorafRoute(u, WONING.bezig);
  };
}
function buurtGrenzenGraden(features) {
  let w = 180, s = 90, o = -180, n = -90;
  const loop = c => {
    if (typeof c[0] === 'number') { if (c[0] < w) w = c[0]; if (c[0] > o) o = c[0]; if (c[1] < s) s = c[1]; if (c[1] > n) n = c[1]; }
    else for (const d of c) loop(d);
  };
  for (const f of features) if (f.geometry?.coordinates) loop(f.geometry.coordinates);
  return w <= o ? [w, s, o, n] : null;
}
function zetIsokroon(aan) {
  ISO.aan = !!aan;
  schrijfOpslag('isokroon-aan', ISO.aan);
  syncVoorafVinkjes();
  tekenIsokroon();
}

// ---------------------------------------------------------------------
//  4b. 3D: de uitslag van een woning boven de woning (zoals de pop-up in 2D); het
//      kruisje sluit alleen het wolkje, klik op de woning om het weer te openen
//      In plaats van het infovenster rechtsboven staat de uitslag in een wit
//      venster met een punt naar de woning, dat met de camera meebeweegt.
//      De woning blijft gekozen als de kaart opnieuw tekent (looproute en
//      bomen komen na de uitslag binnen): daarvoor sloot het venster.
// ---------------------------------------------------------------------
var WP = { el: null, inhoud: null, html: '' };
if (IS3D) {
  // De woning opnieuw tekenen haalt alle onderdelen weg, ook het gekozen punt: daarna weer kiezen
  const tekenWoningEerder = tekenWoning;
  tekenWoning = function () {
    const sel = viewer.selectedEntity, was = !!(sel && WONING.ds?.entities.contains(sel));
    tekenWoningEerder();
    if (was && WONING.punt && viewer.selectedEntity !== WONING.punt && !(typeof WV !== 'undefined' && WV.verborgen)) viewer.selectedEntity = WONING.punt;
    werkWoningPopupBij();
  };
  const renderWoningEerder = renderWoning;
  renderWoning = function (...a) {
    const r = renderWoningEerder.apply(this, a);
    werkWoningPopupBij();
    return r;
  };
  WP.el = document.createElement('div');
  WP.el.className = 'woning-popup';
  WP.el.hidden = true;
  WP.el.innerHTML = '<button type="button" class="wp-sluit" title="Tekstwolkje sluiten: de woning en de bomen blijven op de kaart. Klik op de woning om het weer te openen. Woning wissen: Esc of de rechtermuisknop." aria-label="Tekstwolkje sluiten">×</button><div class="wp-inhoud"></div>';
  WP.inhoud = WP.el.querySelector('.wp-inhoud');
  viewer.container.appendChild(WP.el);
  // het kruisje sluit alleen het wolkje (de woning is dan niet meer gekozen, maar blijft met de bomen op de kaart)
  WP.el.querySelector('.wp-sluit').addEventListener('click', e => { e.stopPropagation(); viewer.selectedEntity = undefined; });
  for (const t of ['pointerdown', 'wheel', 'dblclick']) WP.el.addEventListener(t, e => e.stopPropagation());
  viewer.selectedEntityChanged.addEventListener(() => setTimeout(werkWoningPopupBij));
  viewer.scene.postRender.addEventListener(plaatsWoningPopup);
}
// Is de woning (het punt, het pand of de looproute) gekozen?
function woningPopupNodig() {
  const e = viewer.selectedEntity;
  return !!(WONING.uitslag && e && WONING.ds?.entities.contains(e) && (e === WONING.punt || e.name === 'Pand' || e.name === 'Looproute'));
}
function werkWoningPopupBij() {
  if (!WP.el) return;
  const aan = woningPopupNodig();
  document.body.classList.toggle('woning-popup-open', aan);
  if (!aan) { WP.el.hidden = true; WP.html = ''; return; }
  const html = woningHtml(WONING.uitslag, true);
  if (html !== WP.html) { WP.inhoud.innerHTML = html; WP.html = html; }
  WP.el.hidden = false;
  plaatsWoningPopup();
  viewer.scene.requestRender();
}
// Boven de woning (iets boven de grond, ongeveer op dakhoogte); past het er niet boven, dan eronder
function plaatsWoningPopup() {
  if (!WP.el || WP.el.hidden) return;
  const u = WONING.uitslag;
  if (!u) return;
  const grond = viewer.scene.globe.getHeight(Cesium.Cartographic.fromDegrees(u.lon, u.lat)) ?? 0;
  const p = Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, Cesium.Cartesian3.fromDegrees(u.lon, u.lat, grond + 10));
  if (!p || p.x < 0 || p.y < 0 || p.x > viewer.canvas.clientWidth || p.y > viewer.canvas.clientHeight) { WP.el.style.visibility = 'hidden'; return; }
  WP.el.style.visibility = '';
  // binnen de kaart houden, links van het dashboard als dat openstaat; de punt blijft naar de woning wijzen
  let rechts = viewer.canvas.clientWidth - 8;
  const dash = document.getElementById('dashboard');
  if (dash && getComputedStyle(dash).display !== 'none' && !dash.classList.contains('dicht')) {
    const r = dash.getBoundingClientRect(), k = viewer.container.getBoundingClientRect();
    if (r.width && r.left - k.left > 300) rechts = Math.min(rechts, r.left - k.left - 8);
  }
  const half = WP.el.offsetWidth / 2, x = Math.max(half + 8, Math.min(rechts - half, p.x));
  WP.el.style.setProperty('--pijl', `${Math.max(-half + 16, Math.min(half - 16, p.x - x))}px`);
  WP.el.style.left = `${Math.round(x)}px`;
  WP.el.style.top = `${Math.round(p.y)}px`;
  // liefst erboven; is daar weinig ruimte, dan schuift de inhoud (en pas bij heel weinig ruimte eronder)
  const boven = p.y - 16 - 8, onder = viewer.canvas.clientHeight - p.y - 16 - 8, kop = 24;
  const eronder = boven < 220 && onder > boven;
  WP.el.classList.toggle('onder', eronder);
  WP.inhoud.style.maxHeight = `${Math.max(120, Math.min(window.innerHeight * 0.46, (eronder ? onder : boven) - kop))}px`;
}

// ---------------------------------------------------------------------
//  5. Viewshed vanuit elke boom (de 3)
//     Per tegel: hoogtebestand (AHN, 0,5 m), bomen (Bomenkaart + AHN, zoals de 3D-bomen
//     en de woninganalyse), panden (BAG). Per boom een viewshed: stralen vanaf de kroontop
//     tot LIVE_STRAAL_3_M, een plek is te zien als de lijn naar 1,8 m boven het oppervlak
//     daar niet door het oppervlak (gebouwen, bomen) wordt onderbroken. Elke plek krijgt
//     het aantal bomen dat er te zien is. Zelfde regels als zichtVrij (deel AC) en de
//     repository (02_compute_viewsheds.py). Op daken wordt niet geteld.
// ---------------------------------------------------------------------
var VS = { aan: VIEWSHED_START, tegels: new Map(), lagen: new Map(), wachtrij: [], bezig: false, actief: false, klok: 0 };
function viewshedMidden() {
  if (IS3D) {
    const cam = viewer.camera;
    if (cam.positionCartographic.height > VIEWSHED_TOT_M) return null;
    const c = viewer.scene.canvas;
    const straal = cam.getPickRay(new Cesium.Cartesian2(c.clientWidth / 2, c.clientHeight / 2));
    const p = straal && (viewer.scene.globe.pick(straal, viewer.scene) || cam.pickEllipsoid(new Cesium.Cartesian2(c.clientWidth / 2, c.clientHeight / 2)));
    if (!p) return null;
    const g = Cesium.Cartographic.fromCartesian(p);
    return naarRD(Cesium.Math.toDegrees(g.longitude), Cesium.Math.toDegrees(g.latitude));
  }
  if (kaart.getZoom() < VIEWSHED_VANAF_ZOOM) return null;
  const m = kaart.getCenter();
  return naarRD(m.lng, m.lat);
}
function planViewshed() {
  clearTimeout(VS.klok);
  VS.klok = setTimeout(werkViewshedBij, 350);
}
function werkViewshedBij() {
  const m = VS.aan && BOOMHOOGTE_AAN ? viewshedMidden() : null;
  VS.actief = !!m;
  const nodig = new Set();
  if (m) {
    const T = VIEWSHED_TEGEL_M, ti = Math.floor(m[0] / T), tj = Math.floor(m[1] / T);
    const lijst = [];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) lijst.push([ti + di, tj + dj, di * di + dj * dj]);
    lijst.sort((a, b) => a[2] - b[2]);
    VS.wachtrij = [];
    for (const [i, j] of lijst) {
      const s = `${i}:${j}:${D3.boomMinH ?? BOOM_MIN_HOOGTE_M}`;
      nodig.add(s);
      if (VS.tegels.has(s)) toonViewshedTegel(s); else VS.wachtrij.push([i, j, s]);
    }
  }
  for (const s of [...VS.lagen.keys()]) if (!nodig.has(s)) verbergViewshedTegel(s);
  // 3D: de buurtkleur op de grond ligt over de kaartlagen; zolang de viewshed te zien is alleen de gebouwen kleuren
  if (IS3D) {
    for (const ents of D3.entiteiten.values()) for (const e of ents) if (e.isGrond && e.show === VS.actief) e.show = !VS.actief;
    viewer.scene.requestRender();
  }
  if (VS.tegels.size > 60) for (const s of [...VS.tegels.keys()].slice(0, VS.tegels.size - 60)) if (!nodig.has(s)) VS.tegels.delete(s);
  werkVoorafLegendaBij();
  verwerkViewshedWachtrij();
}
async function verwerkViewshedWachtrij() {
  if (VS.bezig) return;
  VS.bezig = true;
  try {
    while (VS.wachtrij.length) {
      const [i, j, s] = VS.wachtrij.shift();
      if (VS.tegels.has(s)) continue;
      try { VS.tegels.set(s, await viewshedTegel(i, j)); }
      catch (e) { console.info('Viewshed', s, e.message); VS.tegels.set(s, null); }
      if (VS.actief && VS.wachtrij.every(w => w[2] !== s)) toonViewshedTegel(s);
    }
  } finally { VS.bezig = false; }
}
async function viewshedTegel(ti, tj) {
  const T = VIEWSHED_TEGEL_M, M = LIVE_STRAAL_3_M + 2;
  const kern = [ti * T, tj * T, (ti + 1) * T, (tj + 1) * T];
  const bb = [kern[0] - M, kern[1] - M, kern[2] + M, kern[3] + M];
  const k10 = [Math.floor(bb[0] / 10) * 10, Math.floor(bb[1] / 10) * 10, Math.ceil(bb[2] / 10) * 10, Math.ceil(bb[3] / 10) * 10];
  const [R, pct, panden] = await Promise.all([
    haalAhnRaster(bb, REGELS.ahnCel),
    haalBomenkaart(bomenkaartLaag(), k10, (k10[2] - k10[0]) / 10, (k10[3] - k10[1]) / 10),
    bagAlle('pand', rdNaarWgsBB(bb), 3).catch(() => []),
  ]);
  const masker = pandMasker(R, panden.map(p => rdVlakken(p.geometry)));
  const min = D3.boomMinH ?? BOOM_MIN_HOOGTE_M;
  const bomen = bomenInRaster(R, pct, k10, masker).filter(b => b.hoogte >= min);
  const tel = new Uint8Array(R.W * R.H), stempel = new Int32Array(R.W * R.H).fill(-1);
  const r = LIVE_STRAAL_3_M, stap = R.cel, N = Math.ceil(2 * Math.PI * r / R.cel) * 2;
  const cos = new Float64Array(N), sin = new Float64Array(N);
  for (let a = 0; a < N; a++) { cos[a] = Math.cos(a / N * 2 * Math.PI); sin[a] = Math.sin(a / N * 2 * Math.PI); }
  const doelH = REGELS.doelHoogte;
  for (let bi = 0; bi < bomen.length; bi++) {
    const b = bomen[bi], k0 = celVan(R, b.x, b.y);
    for (let a = 0; a < N; a++) {
      let max = -Infinity;
      for (let d = stap; d <= r; d += stap) {
        const k = celVan(R, b.x + cos[a] * d, b.y + sin[a] * d);
        if (k < 0) break;
        if (k === k0) continue;
        const h = R.dsm[k];
        if (isNaN(h)) continue;
        if (!masker[k] && stempel[k] !== bi && (h + doelH - b.top) / d >= max) { stempel[k] = bi; if (tel[k] < 255) tel[k]++; }
        const helling = (h - b.top) / d;
        if (helling > max) max = helling;
      }
    }
    if (bi % 60 === 59) await new Promise(k => setTimeout(k, 0));        // de browser laten ademen
  }
  return { R: { w: R.w, n: R.n, cel: R.cel, W: R.W, H: R.H }, tel, kern, bomen: bomen.length };
}
function viewshedBeeld(t) {
  const [x0, y0, x1, y1] = t.kern;
  const hoeken = [naarWgs(x0, y0), naarWgs(x1, y0), naarWgs(x0, y1), naarWgs(x1, y1)];
  const w = Math.min(...hoeken.map(h => h[0])), o = Math.max(...hoeken.map(h => h[0]));
  const s = Math.min(...hoeken.map(h => h[1])), n = Math.max(...hoeken.map(h => h[1]));
  const PW = Math.round((x1 - x0) / t.R.cel), PH = PW;
  const c = document.createElement('canvas');
  c.width = PW; c.height = PH;
  const g = c.getContext('2d'), img = g.createImageData(PW, PH);
  const norm = Math.max(1, D3.norm.bomen);
  const kleuren = KLEURKLASSEN.map(k => k.kleur.match(/\w\w/g).map(h => parseInt(h, 16)));
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const [x, y] = naarRD(w + (px + 0.5) / PW * (o - w), n - (py + 0.5) / PH * (n - s));
    if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
    const i = Math.floor((x - t.R.w) / t.R.cel), j = Math.floor((t.R.n - y) / t.R.cel);
    if (i < 0 || j < 0 || i >= t.R.W || j >= t.R.H) continue;
    const v = t.tel[j * t.R.W + i];
    if (!v) continue;
    const kl = kleuren[v >= norm ? kleuren.length - 1 : Math.min(kleuren.length - 2, Math.floor(v / norm * (kleuren.length - 1)) + 1)];
    const q = (py * PW + px) * 4;
    img.data[q] = kl[0]; img.data[q + 1] = kl[1]; img.data[q + 2] = kl[2]; img.data[q + 3] = 150;
  }
  g.putImageData(img, 0, 0);
  return { url: c.toDataURL('image/png'), bb: [w, s, o, n] };
}
async function toonViewshedTegel(s) {
  const t = VS.tegels.get(s);
  if (!t || VS.lagen.has(s)) return;
  const sleutel = `${D3.norm.bomen}|${KLEURKLASSEN[0].kleur}`;
  const beeld = viewshedBeeld(t);
  VS.lagen.set(s, { laden: true, sleutel });
  let laag;
  if (IS3D) {
    const bron = await Cesium.SingleTileImageryProvider.fromUrl(beeld.url, { rectangle: Cesium.Rectangle.fromDegrees(...beeld.bb) });
    if (!VS.lagen.has(s)) return;
    laag = viewer.imageryLayers.addImageryProvider(bron);
    viewer.scene.requestRender();
  } else {
    if (!kaart.getPane('viewshed')) kaart.createPane('viewshed').style.zIndex = 425;
    laag = L.imageOverlay(beeld.url, [[beeld.bb[1], beeld.bb[0]], [beeld.bb[3], beeld.bb[2]]], { pane: 'viewshed', interactive: false }).addTo(kaart);
  }
  VS.lagen.set(s, { laag, sleutel });
}
function verbergViewshedTegel(s) {
  const l = VS.lagen.get(s);
  VS.lagen.delete(s);
  if (!l?.laag) return;
  if (IS3D) { viewer.imageryLayers.remove(l.laag, true); viewer.scene.requestRender(); } else kaart.removeLayer(l.laag);
}
// Norm of kleuren veranderd: de tegels opnieuw kleuren (zonder opnieuw te rekenen)
function herkleurViewshed() {
  const sleutel = `${D3.norm.bomen}|${KLEURKLASSEN[0].kleur}`;
  for (const [s, l] of [...VS.lagen]) if (l.sleutel !== sleutel && !l.laden) { verbergViewshedTegel(s); toonViewshedTegel(s); }
}
function zetViewshed(aan) {
  VS.aan = !!aan;
  schrijfOpslag('viewshed-aan', VS.aan);
  syncVoorafVinkjes();
  werkViewshedBij();
}
if (VIEWSHED_START) { if (IS3D) viewer.camera.moveEnd.addEventListener(planViewshed); else kaart.on('moveend', planViewshed); }

// ---------------------------------------------------------------------
//  6. Legenda en vinkjes voor de isochronen en de viewshed
// ---------------------------------------------------------------------
function werkVoorafLegendaBij() {
  const doos = document.getElementById('kaartLegenda');
  if (!doos) return;
  let el = document.getElementById('voorafLegenda');
  if (!el) {
    el = document.createElement('div');
    el.id = 'voorafLegenda';
    el.className = 'vooraf-legenda';
    const hint = document.getElementById('kaartLegendaHint');
    doos.insertBefore(el, hint || null);
  }
  const k = vbDrempel(D3.parkMinHa), regels = [];
  if (ISO.aan && (ISO.laag || ISO.status15 || ISO.ingStatus)) {
    const uitleg = 'Lopen: 300 m is ongeveer 5 minuten, ' + getal(ISOCHROON_15_M) + ' m ongeveer 15 minuten. 5 minuten: de vooraf berekende isochroon. 15 minuten: de grens tussen woningen binnen en buiten ' + getal(ISOCHROON_15_M) + ' m lopen, uit de vooraf berekende looproute per woning. De ingangen komen bij inzoomen uit het wegennet van OpenStreetMap.';
    if (ISO.laag) regels.push(`<div title="${uitleg}"><span class="vl-lijn" style="border-top-color:${ISOKROON_KLEUR}"></span>Isochroon 5 minuten: binnen ${VOORAF_DATA?.metadata?.regels?.isokroon_m || 300} m lopen van een ${esc(vbGroenNaam(k))}</div>`);
    const stand = ISO.status15 === 'bezig' ? ` <span class="klein">(wordt berekend${ISO.voortgang15 ? ': ' + esc(ISO.voortgang15) : ''}…)</span>`
      : ISO.status15 === 'fout' ? ` <span class="klein">(niet beschikbaar: ${esc(ISO.fout15)})</span>` : '';
    if (ISO.status15) regels.push(`<div title="${uitleg}"><span class="vl-lijn vl-streep" style="border-top-color:${ISOCHROON_15_KLEUR}"></span>Isochroon 15 minuten: binnen ${getal(ISOCHROON_15_M)} m lopen${stand}</div>`);
    const ing = ISO.ingStatus === 'bezig' ? ', <span class="klein">worden opgehaald…</span>' : ISO.ingStatus === 'fout' ? `, <span class="klein">nu niet op te halen: ${esc(ISO.ingFout)}</span>` : '';
    regels.push(`<div title="${uitleg}"><span class="vl-punt" style="background:${INGANG_KLEUR}"></span>Ingang van groen (bij inzoomen${ing})</div>`);
  }
  if (VS.aan && VS.actief) {
    const norm = Math.max(1, D3.norm.bomen), stappen = [];
    for (let v = 1; v <= norm; v++) {
      const i = v >= norm ? KLEURKLASSEN.length - 1 : Math.min(KLEURKLASSEN.length - 2, Math.floor(v / norm * (KLEURKLASSEN.length - 1)) + 1);
      stappen.push(`<span class="vl-stap"><span class="vl-vak" style="background:${KLEURKLASSEN[i].kleur}"></span>${v}${v >= norm ? '+' : ''}</span>`);
    }
    regels.push(`<div>Viewshed (3): bomen te zien vanaf die plek ${stappen.join('')}</div>`);
  }
  el.innerHTML = regels.join('');
  el.hidden = !regels.length;
}
function syncVoorafVinkjes() {
  for (const [id, aan] of [['d3Isokroon', ISO.aan], ['d3Viewshed', VS.aan]]) { const b = document.getElementById(id); if (b) b.checked = aan; }
  if (VS.rij) VS.rij.box.checked = VS.aan;
  if (ISO.rij) ISO.rij.box.checked = ISO.aan;
}
{
  document.getElementById('d3Isokroon')?.addEventListener('change', e => { e.stopPropagation(); zetIsokroon(e.target.checked); });
  document.getElementById('d3Viewshed')?.addEventListener('change', e => { e.stopPropagation(); zetViewshed(e.target.checked); });
  // ook in het lagenpaneel, naast de parken
  const grensRij = typeof D3_LAAG_VINKJES !== 'undefined' ? D3_LAAG_VINKJES.get('grenzen')?.closest('.laag') : null;
  if (grensRij) {
    ISO.rij = laagRij(grensRij.parentElement, { tekst: 'Isochronen 5 en 15 minuten lopen, ingangen van groen', altijd: true, sleutel: 'd3|isokroon', aan: ISO.aan,
      tooltip: 'Het gebied binnen 5 minuten (300 m) en 15 minuten (900 m) lopen van het groen dat nu meetelt (vanaf 1 ha of vanaf 300 m²), vooraf berekend. Bij inzoomen de ingangen als stippen. Isochronenmethode van de repository 3-30-300-regel.',
      bijWijziging: v => zetIsokroon(v) });
    grensRij.parentElement.insertBefore(ISO.rij.rij, grensRij);
  }
  syncVoorafVinkjes();
}

// ---------------------------------------------------------------------
//  7. Gemeentenamen: pas bij inzoomen, niet over elkaar, niet dubbel
//     (tekenGemeentegrenzen slaat de gemeenten over waarvan de achtergrondkaart de
//     naam al toont: een gemeente die heet als een van haar woonplaatsen)
// ---------------------------------------------------------------------
var GN = { gepland: false };
function ontwarGemeentenamen(groep) {
  const geplaatst = [];
  const vrij = v => !geplaatst.some(g => v.x1 < g.x2 && v.x2 > g.x1 && v.y1 < g.y2 && v.y2 > g.y1);
  if (IS3D) {
    GN.gepland = false;
    if (!D3.grensDs) return;
    const scene = viewer.scene, cam = scene.camera, oog = cam.positionWC;
    const occluder = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84, oog);
    const nu = Cesium.JulianDate.now();
    const hoogte = cam.positionCartographic.height;
    const inBereik = hoogte >= GEMEENTENAAM_VANAF_M && hoogte <= GEMEENTENAAM_TOT_M;
    const breed = scene.canvas.clientWidth, hoog = scene.canvas.clientHeight;
    const labels = D3.grensDs.entities.values.filter(e => e._gemeenteLabel)
      .sort((a, b) => (VB_INWONERS.get(b._gemeenteLabel) || 0) - (VB_INWONERS.get(a._gemeenteLabel) || 0));
    for (const e of labels) {
      const pos = e.position.getValue(nu);
      const afstand = Cesium.Cartesian3.distance(oog, pos);
      let zicht = inBereik && afstand >= GEMEENTENAAM_VANAF_M && afstand <= GEMEENTENAAM_TOT_M && occluder.isPointVisible(pos);
      if (zicht) {
        const xy = Cesium.SceneTransforms.worldToWindowCoordinates(scene, pos);
        if (!xy || xy.x < 0 || xy.y < 0 || xy.x > breed || xy.y > hoog) zicht = false;
        else {
          const w = e._gemeenteLabel.length * 7.6 + 10, h = 20;
          const v = { x1: xy.x - w / 2, x2: xy.x + w / 2, y1: xy.y - h / 2, y2: xy.y + h / 2 };
          zicht = vrij(v);
          if (zicht) geplaatst.push(v);
        }
      }
      if (e.show !== zicht) e.show = zicht;
    }
    scene.requestRender();
    return;
  }
  const lagen = [];
  (groep || GN.groep)?.eachLayer(l => lagen.push(l));
  if (groep) GN.groep = groep;
  const naam = l => String(l.options.title || '').replace(/^Gemeente /, '').replace(/ kiezen$/, '');
  lagen.sort((a, b) => (VB_INWONERS.get(naam(b)) || 0) - (VB_INWONERS.get(naam(a)) || 0));
  for (const l of lagen) {
    const el = l.getElement?.();
    if (!el) continue;
    const p = kaart.latLngToContainerPoint(l.getLatLng());
    const w = el.offsetWidth || 70, h = el.offsetHeight || 16;
    const v = { x1: p.x - w / 2 - 4, x2: p.x + w / 2 + 4, y1: p.y - h / 2 - 2, y2: p.y + h / 2 + 2 };
    const ok = vrij(v);
    if (ok) geplaatst.push(v);
    el.style.visibility = ok ? '' : 'hidden';
  }
}
if (IS3D) {
  const plan = () => { if (!GN.gepland) { GN.gepland = true; requestAnimationFrame(() => ontwarGemeentenamen()); } };
  viewer.camera.changed.addEventListener(plan);
  viewer.camera.moveEnd.addEventListener(plan);
}

// ---------------------------------------------------------------------
//  8. De woning: vooraf berekende waarden per pand
// ---------------------------------------------------------------------
var VW = { code: null, data: null, laden: null };
function voorafWoningen(code) {
  if (!code) return Promise.resolve(null);
  if (VW.code === code && VW.data) return Promise.resolve(VW.data);
  if (VW.code === code && VW.laden) return VW.laden;
  VW.code = code; VW.data = null;
  const taak = (async () => {
    for (const basis of WONINGEN_URLS) {
      try {
        const r = await fetch(basis + code + '.bin');
        if (!r.ok) continue;
        const buf = await r.arrayBuffer();
        const n = new DataView(buf).getUint32(0, true);
        if (buf.byteLength < 4 + 16 * n) continue;
        let o = 4;
        const x = new Float32Array(buf, o, n); o += 4 * n;
        const y = new Float32Array(buf, o, n); o += 4 * n;
        const d03 = new Uint16Array(buf, o, n); o += 2 * n;
        const d1 = new Uint16Array(buf, o, n); o += 2 * n;
        const bomen = new Uint8Array(buf, o, n); o += n;
        const kroon = new Uint8Array(buf, o, n); o += n;
        const won = new Uint16Array(buf, o, n);
        const d = { code, n, x, y, d03, d1, bomen, kroon, won };
        if (VW.code === code) VW.data = d;
        return d;
      } catch { /* volgende adres */ }
    }
    return null;
  })();
  VW.laden = taak;
  taak.finally(() => { if (VW.laden === taak) VW.laden = null; });
  return taak;
}
// Het vooraf berekende pand bij een woning: het midden ligt in het BAG-pand, of (zonder pand) het dichtstbijzijnde binnen 15 m
function pandVooraf(d, uit) {
  const vl = uit.pand?.geometry ? rdVlakken(uit.pand.geometry) : null;
  const [x0, y0] = naarRD(uit.lon, uit.lat);
  const bb = vl?.length ? bbVan(vl) : [x0 - 15, y0 - 15, x0 + 15, y0 + 15];
  let beste = -1, bd = Infinity;
  for (let i = 0; i < d.n; i++) {
    const x = d.x[i], y = d.y[i];
    if (x < bb[0] - 0.5 || x > bb[2] + 0.5 || y < bb[1] - 0.5 || y > bb[3] + 0.5) continue;
    if (vl?.length && !binnenRD(x, y, vl)) continue;
    const a = Math.hypot(x - x0, y - y0);
    if (a < bd && (vl?.length || a <= 15)) { bd = a; beste = i; }
  }
  return beste;
}
function gemeenteVanPunt(lon, lat) {
  // 17-12-2026: met de gemeentegrenzen, want de vormen van de buurten staan per gemeente in data/gemeenten/
  const codes = new Set(D3.gemeenten.map(g => g.code));
  for (const f of VOORAF_DATA?.grenzen || []) {
    if (!codes.has(f.properties.statcode) || !f.geometry) continue;
    if (!f._bb) f._bb = buurtGrenzenGraden([f]);
    const b = f._bb;
    if (b && lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3] && binnenVlak([lon, lat], f.geometry)) return f.properties.statcode;
  }
  return null;
}
function voorafUitslag(uit) {
  const v = uit.vooraf, n = uit.norm, k = vbDrempel(uit.minHa);
  uit.bomen = v.bomen; uit.ok3 = v.bomen >= n.bomen;
  uit.kroon = v.kroon; uit.ok30 = v.kroon == null ? null : v.kroon >= n.kroon;
  uit.ok300 = isFinite(v.afstand[k]) ? v.afstand[k] <= n.park : false;
}
woningAnalyse = async function (lon, lat, vboId = null) {
  const nr = ++WONING.bezig;
  const n = { ...D3.norm };
  if (!WONINGNIVEAU_AAN) return;
  const uit = { lon, lat, norm: n, minHa: D3.parkMinHa, status: 'bezig' };
  WONING.uitslag = uit;
  tekenWoning(); renderWoning();
  document.getElementById('d3WoningSectie').open = true;
  try {
    const bag = await zoekWoning(lon, lat, vboId);
    Object.assign(uit, bag);
    if (bag.woning) [uit.lon, uit.lat] = bag.woning.geometry.coordinates;
  } catch (e) { uit.bagFout = e.message; }
  if (nr !== WONING.bezig) return;
  uit.buurt = D3.buurten.find(f => binnenVlak([uit.lon, uit.lat], f.geometry)) || null;
  const code = uit.buurt?.properties.gemeentecode || gemeenteVanPunt(uit.lon, uit.lat);
  const d = code ? await voorafWoningen(code) : null;
  if (nr !== WONING.bezig) return;
  const i = d ? pandVooraf(d, uit) : -1;
  if (i >= 0) {
    uit.vooraf = { bomen: d.bomen[i], kroon: d.kroon[i] === 255 ? null : d.kroon[i], woningen: d.won[i],
                   afstand: { '03': d.d03[i] === 65535 ? Infinity : d.d03[i], '1': d.d1[i] === 65535 ? Infinity : d.d1[i] } };
    voorafUitslag(uit);
  } else {
    // geen vooraf berekend pand met woningen: de 300 uit de isochroon (alleen voor de norm van 300 m)
    uit.isoBinnen = puntInIsokroon(uit.lon, uit.lat, vbDrempel(uit.minHa));
    uit.ok3 = null; uit.ok30 = null; uit.ok300 = n.park === 300 ? uit.isoBinnen : null;
  }
  uit.status = 'klaar';
  tekenWoning(); renderWoning();
  if (IS3D && WONING.punt) viewer.selectedEntity = WONING.punt;
  voorafRoute(uit, nr);                                          // looproute naar de dichtstbijzijnde ingang, voor op de kaart
  voorafBomen(uit, nr);                                          // de bomen rond de woning, met hun hoogte
};
// De bomen rond de woning in de tekst (voorafBomen): hoeveel, hoe hoog, en welke uit het zicht
function bomenRegel(u, v) {
  if (u.boomtoppen) {
    const anders = v && u.bomenAhn && Math.min(u.bomenAhn.length, LIVE_MAX_BOMEN) !== Math.min(v.bomen, LIVE_MAX_BOMEN);
    return `<br><span class="klein">Op de kaart: ${boomtoppenTekst(u)}${anders ? ' Deze telling is net gemaakt en kan iets afwijken van de vooraf berekende telling.' : ''}</span>`;
  }
  if (u.bomenBezig) return '<br><span class="klein">De bomen rond de woning worden opgehaald…</span>';
  if (u.hoogteFout) return `<br><span class="klein">De bomen rond de woning zijn nu niet op te halen (${esc(u.hoogteFout)}).</span>`;
  return '';
}
woningHtml = function (u, kort = false) {
  const n = u.norm, t = woningTelling(u), p = u.woning?.properties;
  const regel = (ok, kop, tekst) => `<div style="display:flex;gap:8px;align-items:flex-start;margin:4px 0">
      <span style="flex:none;min-width:34px;text-align:center;border-radius:4px;padding:1px 4px;font-weight:700;color:#fff;background:${okKleur(ok)}">${kop}</span>
      <div style="min-width:0">${ok == null ? '' : ok ? '<strong>Voldoet.</strong> ' : '<strong>Voldoet niet.</strong> '}${tekst}</div></div>`;
  // uitleg per onderdeel inklapbaar; open of dicht blijft bewaard zolang de pagina open is (10-12-2026)
  const uitleg = (sl, inhoud) => { const s = `${kort ? 'w' : 'p'}${sl}`;
    return `<details class="wolk-uitleg" data-uitleg="${s}"${WOLK_UITLEG[s] ? ' open' : ''}><summary>Uitleg</summary><div class="wolk-uitleg-tekst">${inhoud}</div></details>`; };
  let html = `${kort ? '' : '<div class="bk-soort">Woning</div>'}<div style="font-weight:700">${esc(woningTitel(u))}${p?.postcode ? ` <span class="klein" style="font-weight:400">${esc(p.postcode)} ${esc(p.woonplaats_naam || '')}</span>` : ''}</div>`;
  if (u.status !== 'klaar') return html;
  if (!u.bagFout && !u.pand) html += '<div class="klein">Hier staat geen pand in de BAG; de uitslag geldt voor de aangeklikte plek.</div>';
  else if (u.pand && !u.woningen?.length) html += `<div class="klein">Dit pand heeft geen woning (gebruiksdoel: ${esc((u.gebruiksdoelen || []).join(', ') || 'onbekend')}).</div>`;
  else if (u.woningen?.length > 1) html += `<div class="klein">Een van ${getal(u.woningen.length)} woningen in dit pand${u.pand?.properties?.bouwjaar ? `, bouwjaar ${u.pand.properties.bouwjaar}` : ''}.</div>`;
  html += `<div style="margin:6px 0;padding:6px 8px;border-radius:6px;color:#fff;font-weight:700;background:${uitslagKleur(t.voldoet)}">
      Voldoet aan ${t.voldoet} van de 3 onderdelen${t.bekend < 3 ? ` (${3 - t.bekend} zonder gegevens)` : ''} van ${n.bomen}-${n.kroon}-${n.park}</div>`;
  const v = u.vooraf, k = vbDrempel(u.minHa), ander = vbAnder(k);
  const snap = VOORAF_DATA?.metadata?.regels?.woning_snap_m || 75;
  const afst = d => (isFinite(d) ? `${getal(Math.round(d))} m` : `geen weg of pad binnen ${snap} m (telt als te ver)`);
  if (v) {
    const aantal = v.bomen >= LIVE_MAX_BOMEN ? `${LIVE_MAX_BOMEN} of meer bomen` : `${v.bomen} ${v.bomen === 1 ? 'boom' : 'bomen'}`;
    const tekort3 = n.bomen - v.bomen;
    html += regel(u.ok3, '3', `${aantal} in zicht vanaf de gevel (norm ${n.bomen}).${!u.ok3 && tekort3 > 0 ? ` <span class="wolk-nodig">Er ${tekort3 === 1 ? 'is' : 'zijn'} nog ${tekort3} ${tekort3 === 1 ? 'boom' : 'bomen'} in zicht nodig.</span>` : ''}`
      + uitleg('3', `${aantal} te zien vanaf de beste plek net buiten de gevel (tot ${LIVE_STRAAL_3_M} m ver, viewshed per boom over het AHN). Norm ${n.bomen}.${bomenRegel(u, v)}`));
    const tekort30 = v.kroon == null ? 0 : n.kroon - v.kroon;
    html += regel(u.ok30, '30', v.kroon != null
      ? `${v.kroon}% boomkroon binnen ${STRAAL_30_M} m van de gevel (norm ${n.kroon}%).${!u.ok30 && tekort30 > 0 ? ` <span class="wolk-nodig">Er is nog ${tekort30} procentpunt boomkroon nodig.</span>` : ''}`
        + uitleg('30', `${v.kroon}% van het land binnen ${STRAAL_30_M} m van de gevel ligt onder boomkronen (norm ${n.kroon}%). Water telt niet mee, gebouwen wel.`)
      : 'Geen gegevens over de boomkroon voor dit pand.');
    const d300 = v.afstand[k], teVer = isFinite(d300) ? Math.round(d300) - n.park : 0;
    html += regel(u.ok300, '300', `Looproute ${afst(d300)} naar de ingang van een ${esc(vbGroenNaam(k))} (norm ${n.park} m)${d300 === 0 ? '; de woning ligt in het groen' : ''}.${!u.ok300 && teVer > 0 ? ` <span class="wolk-nodig">De looproute is ${getal(teVer)} m te lang.</span>` : ''}`
      + uitleg('300', `${esc(vbGroenNaam(ander).replace(/^./, c => c.toUpperCase()))}: ${afst(v.afstand[ander])}${isFinite(v.afstand[ander]) ? (v.afstand[ander] <= n.park ? ', binnen de norm' : ', verder dan de norm') : ''}. De looproute gaat over wegen en paden uit OpenStreetMap naar de dichtstbijzijnde ingang van het groen.`));
  } else {
    html += regel(null, '3', `Voor deze plek zijn geen vooraf berekende gegevens (geen pand met woningen).${bomenRegel(u, null)}`);
    html += regel(null, '30', 'Voor deze plek zijn geen vooraf berekende gegevens.');
    html += regel(u.ok300, '300', `${u.isoBinnen ? 'Binnen' : 'Buiten'} de isochroon: ${u.isoBinnen ? 'binnen' : 'verder dan'} 300 m lopen van een ${esc(vbGroenNaam(k))}${n.park !== 300 ? ` (de isochroon geldt voor 300 m, de norm is nu ${n.park} m)` : ''}.`);
  }
  if (!kort) html += `<div class="disclaimer">Indicatie op basis van landelijke open data, vooraf berekend (${esc(VOORAF_DATA?.metadata?.gemaakt ? datumTijd(VOORAF_DATA.metadata.gemaakt) : '')}). Lokale gegevens, zoals een bomenregister van de gemeente, kunnen afwijken. Niet bedoeld als oordeel over deze woning.</div>
      <details class="wolk-uitleg" data-uitleg="pkaart"${WOLK_UITLEG.pkaart ? ' open' : ''}><summary>Wat staat er op de kaart?</summary><div class="klein" style="margin-top:4px">Op de kaart: het pand in de kleur van de uitslag, de zone tot ${LIVE_STRAAL_3_M} m van de gevel (3) met de bomen die je vanaf de gevel ziet (boompje met de hoogte, stippellijn = zichtlijn, grijze stip = boom uit het zicht),
      de zone tot ${STRAAL_30_M} m van de gevel (30, stippellijn) en de looproute naar de dichtstbijzijnde ingang van het groen (300).
      De isochronen tonen het gebied binnen 5 minuten (300 m, doorgetrokken lijn) en 15 minuten (${getal(ISOCHROON_15_M)} m, streepjeslijn) lopen van het groen, de stippen zijn de ingangen. Wegennet: © OpenStreetMap-bijdragers.</div></details>
      <div class="knoppen"><button class="knopje" id="d3WoningWis" title="Ook met de rechtermuisknop op de kaart of de Esc-toets">Woning wissen</button><button class="knopje" id="d3WoningVlieg">Naar de woning</button></div>
      <p class="klein">Deselecteren: rechtermuisknop op de kaart of Esc.</p>`;
  return html;
};

// ---------------------------------------------------------------------
//  8b. Knop "Woning wissen" onderaan het tekstwolkje (versie 07-12-2026 b)
//      Doet hetzelfde als Esc of de rechtermuisknop: de woning, de bomen, de looproute en de uitslag gaan weg.
//      Het kruisje sluit nog steeds alleen het wolkje.
// ---------------------------------------------------------------------
{
  const basisWoningHtml = woningHtml;
  woningHtml = function (u, kort = false) {
    const html = basisWoningHtml(u, kort);
    if (!kort || !u || u.status !== 'klaar') return html;
    return html + '<div class="knoppen wolk-knoppen"><button type="button" class="knopje wolk-wis" '
      + 'title="De woning, de bomen, de looproute en de uitslag van de kaart halen. Kan ook met Esc of de rechtermuisknop.">Woning wissen</button></div>';
  };
  document.addEventListener('click', e => {
    if (!e.target.closest?.('.wolk-wis')) return;
    e.preventDefault(); e.stopPropagation();
    deselecteerWoning();
  }, true);
}

// ---------------------------------------------------------------------
//  8c. Wijk en buurt van een aangeklikte woning in het paneel (07-12-2026 c, aangepast 08-12-2026)
//      Na het analyseren van een woning tonen de velden Wijk en Buurt de wijk en buurt van de woning
//      en staat het buurtkaartje van die buurt bovenaan. Het wijkfilter verandert niet: alle buurten en
//      wijken van de gemeente blijven op de kaart en in de cijfers. Andere gemeente: eerst die gemeente
//      kiezen. De kaart blijft bij de woning staan.
// ---------------------------------------------------------------------
{
  const IS3D = typeof Cesium !== 'undefined' && typeof viewer !== 'undefined';
  let bkDicht = false, getoondVoor = null, ingevuld = null;
  // het kruisje van het buurtkaartje: dan het kaartje niet meteen weer tonen
  document.addEventListener('click', e => {
    if (!e.target.closest?.('#buurtKaartSluit')) return;
    bkDicht = true; setTimeout(() => { bkDicht = false; }, 0);
  }, true);

  function bewaarBeeld() {
    if (IS3D) {
      const c = viewer.camera;
      const beeld = { destination: c.positionWC.clone(), orientation: { heading: c.heading, pitch: c.pitch, roll: c.roll } };
      return () => { c.cancelFlight(); c.setView(beeld); };
    }
    const midden = kaart.getCenter(), zoom = kaart.getZoom();
    return () => { kaart.stop(); kaart.setView(midden, zoom, { animate: false }); };
  }

  // de buurt van de woning, als die in de gekozen gemeente ligt en past bij een eventueel gekozen wijk
  function woningBuurt() {
    const b = WONING.uitslag?.buurt?.properties;
    return b && b.gemeentecode === D3.gemeente && (!D3.wijk || D3.wijk === b.wijkcode) ? b : null;
  }
  // het veld Wijk: zonder gekozen wijk de wijk van de woning tonen (alleen tekst, geen filter)
  const basisWijkVeld = werkWijkVeldBij;
  werkWijkVeldBij = function () {
    basisWijkVeld();
    const veld = document.getElementById('d3WijkZoek'), b = woningBuurt();
    if (veld && b?.wijkcode && !D3.wijk && WIJK.lijst.length && document.activeElement !== veld) veld.value = wijkNaam(b.wijkcode);
  };
  function vulVelden() {
    werkWijkVeldBij();
    const b = woningBuurt(), zoek = document.getElementById('d3BuurtZoek');
    if (b && zoek) { zoek.value = b.buurtnaam || ''; ingevuld = zoek.value; }
  }
  function leegVelden() {
    if (ingevuld === null) return;
    werkWijkVeldBij();
    const zoek = document.getElementById('d3BuurtZoek');
    if (zoek && zoek.value === ingevuld && document.activeElement !== zoek) zoek.value = '';
    ingevuld = null;
  }

  async function wijkBuurtVanWoning(u) {
    if (!u || WONING.uitslag !== u) return;
    const code = u.buurt?.properties.gemeentecode || gemeenteVanPunt(u.lon, u.lat);
    if (code && code !== D3.gemeente && D3.gemeenten.some(g => g.code === code)) {
      const terug = bewaarBeeld();
      const naam = D3.gemeenten.find(g => g.code === code)?.naam || '';
      if (typeof zoekMelding === 'function') zoekMelding(`Gemeente ${naam} laden…`);
      document.getElementById('d3Gemeente').value = code;
      kiesGemeente(code);
      await wachtOpGemeente(code);
      if (typeof zoekMelding === 'function') zoekMelding('');
      terug();
      if (WONING.uitslag !== u) return;
    }
    if (!u.buurt || u.buurt.properties.gemeentecode !== D3.gemeente)
      u.buurt = D3.buurten.find(f => binnenVlak([u.lon, u.lat], f.geometry)) || null;
    vulVelden();
  }

  const basisAnalyse = woningAnalyse;
  woningAnalyse = async function (...args) {
    const mijnNr = WONING.bezig + 1;
    const r = await basisAnalyse.apply(this, args);
    if (WONING.bezig === mijnNr) {
      try { await wijkBuurtVanWoning(WONING.uitslag); }
      catch (e) { console.info('Wijk en buurt van de woning:', e.message); }
    }
    return r;
  };

  // het buurtkaartje van de woning tonen als de woning gekozen is (of het wolkje dicht is)
  function toonWoningBuurt() {
    const dicht = bkDicht; bkDicht = false;
    const u = WONING.uitslag;
    if (!u) { leegVelden(); return; }                // woning gewist: de velden weer zoals het filter is
    const code = woningBuurt()?.buurtcode;
    if (!code || dicht) return;
    toonBuurtKaart(code, getoondVoor !== u);   // alleen bij een nieuwe woning naar boven in het paneel
    getoondVoor = u;
  }
  if (IS3D) viewer.selectedEntityChanged.addEventListener(ent => { if (!ent || ent === WONING.punt) toonWoningBuurt(); });
  else opSelectie(sel => { if (!sel || sel.soort === 'woning') toonWoningBuurt(); });
}

// ---------------------------------------------------------------------
//  8d. Verbeteringen 10-12-2026 (feedback stagebegeleiders en eigen punten)
//      a. Gemeenten op de kaart in de kleur van hun totaalscore: groen (hoogste kwart van de
//         gemeenten), geel, oranje, rood (laagste kwart), als licht gekleurd vlak als je verder
//         uitzoomt. De gekozen gemeente niet: daar staan de buurten in kleur. De namen blijven
//         zoals ze waren (10-12-2026 b: geen dubbele namen met de achtergrondkaart).
//      b. Waar de cijfers voor staan: pad bovenin, zin boven de kerncijfers, gebied in de balk.
//      c. Aandeel woningen dat aan alle drie de onderdelen tegelijk voldoet (bestanden per woning).
//      d. Uitleg bij een woning inklapbaar (de stand blijft bewaard zolang de pagina open is).
// ---------------------------------------------------------------------
var GEMSCORE = { scores: new Map(), klasse: new Map() };
var WOLK_UITLEG = {};
var ALLE3 = { code: null, d: null, idx: null, codes: [], pct: new Map() };
const GN_KWART = { groen: 'hoogste kwart', geel: 'tweede kwart', oranje: 'derde kwart', rood: 'laagste kwart' };
const GN_KLEUREN = {
  standaard:    { groen: ['#4f8a24', '#ffffff'], geel: ['#fcd93d', '#1b1b1b'], oranje: ['#ef9a2d', '#1b1b1b'], rood: ['#b03719', '#ffffff'] },
  kleurenblind: { groen: ['#01665e', '#ffffff'], geel: ['#f3e3b0', '#1b1b1b'], oranje: ['#e3a857', '#1b1b1b'], rood: ['#9c3d10', '#ffffff'] },
};

// a. totaalscore per gemeente (gewogen naar inwoners, zoals de kerncijfers) en de kleur per kwart
function berekenGemeenteScores() {
  const k = vbDrempel(D3.parkMinHa), som = new Map();
  for (const f of VOORAF_DATA?.buurten || []) {
    const p = f.properties;
    const q = Object.assign({}, p, { park_net_hist: p['park_net_hist_' + k] || null, park_net_gem_m: p['park_net_gem_m_' + k] ?? null });
    q.park_hist = q.park_net_hist; q.park_gem_m = q.park_net_gem_m; q.park_bron = q.park_net_hist ? 'bag' : null;
    let r;
    try { r = bereken330300(q, D3.norm, D3.gewicht); } catch { continue; }
    if (r?.totaal == null) continue;
    const g = p.inwoners || 1, a = som.get(p.gemeentecode) || [0, 0];
    a[0] += r.totaal * g; a[1] += g;
    som.set(p.gemeentecode, a);
  }
  const scores = new Map([...som].map(([c, [s, g]]) => [c, s / g]));
  const lijst = [...scores].sort((a, b) => a[1] - b[1]), klasse = new Map();
  lijst.forEach(([c], i) => klasse.set(c, ['rood', 'oranje', 'geel', 'groen'][Math.min(3, Math.floor(i * 4 / lijst.length))]));
  GEMSCORE = { scores, klasse };
}
var GV = { laag: null, lagen: new Map(), bij: null, prim: null, nodig: false };
const GV_DEKKING = 0.33;
function gemeenteVlakKleur(code) {
  const kl = GEMSCORE.klasse.get(code);
  if (!kl || code === D3.gemeente) return null;
  return GN_KLEUREN[document.body.classList.contains('kleurenblind') ? 'kleurenblind' : 'standaard'][kl][0];
}
// de vlakken een keer tekenen (na de gemeentegrenzen); de kleur zet zetGemeenteKleuren
function tekenGemeenteVlakken() {
  const grenzen = VOORAF_DATA?.grenzen || [];
  if (!grenzen.length || !D3.grensEnt) return;
  if (!IS3D) {
    if (!kaart.getPane('gemeentevlak')) { const p = kaart.createPane('gemeentevlak'); p.style.zIndex = 405; p.style.pointerEvents = 'none'; }
    if (GV.bij) kaart.off('zoomend', GV.bij);
    GV.laag = L.layerGroup(); GV.lagen = new Map();
    for (const f of grenzen) {
      const code = f.properties.statcode;
      if (!D3.grensEnt.has(code) || !f.geometry) continue;
      const l = L.geoJSON(f, { pane: 'gemeentevlak', interactive: false, style: { stroke: false, fill: true, fillColor: '#000', fillOpacity: 0 } });
      GV.laag.addLayer(l); GV.lagen.set(code, l);
    }
    const lijnen = D3.grensDs;
    GV.bij = () => { if (!lijnen) return; if (kaart.getZoom() < GEMEENTENAAM_TOT_ZOOM) lijnen.addLayer(GV.laag); else lijnen.removeLayer(GV.laag); };
    kaart.on('zoomend', GV.bij);
    GV.bij();
    return;
  }
  if (!Cesium.GroundPrimitive.isSupported(viewer.scene)) return;
  if (GV.prim) { viewer.scene.groundPrimitives.remove(GV.prim); GV.prim = null; }
  const ring = r => Cesium.Cartesian3.fromDegreesArray(r.flatMap(p => [p[0], p[1]]));
  const inst = [];
  for (const f of grenzen) {
    const code = f.properties.statcode;
    if (!D3.grensEnt.has(code) || !f.geometry) continue;
    const vlakken = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    vlakken.forEach((v, k) => inst.push(new Cesium.GeometryInstance({
      id: `gv|${code}|${k}`,
      geometry: new Cesium.PolygonGeometry({ polygonHierarchy: new Cesium.PolygonHierarchy(ring(v[0]), v.slice(1).map(r => new Cesium.PolygonHierarchy(ring(r)))) }),
      attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(new Cesium.Color(0, 0, 0, 0)) },
    })));
  }
  GV.ids = inst.map(x => x.id);
  GV.prim = viewer.scene.groundPrimitives.add(new Cesium.GroundPrimitive({
    geometryInstances: inst, appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: true }), allowPicking: false,
    classificationType: Cesium.ClassificationType.TERRAIN }));   // alleen de grond, niet de 3D-gebouwen
  GV.prim.show = false;
  GV.nodig = true;
  if (!GV.luisteraar) {
    // kleur zetten zodra de vlakken klaar zijn, en alleen tonen bij de gemeentegrenzen en als je verder uitzoomt
    GV.luisteraar = viewer.scene.postRender.addEventListener(() => {
      const p = GV.prim;
      if (!p || !p.ready) return;
      if (GV.nodig) { GV.nodig = false; zetVlakKleuren3D(); }
      const zicht = !!(D3.grensDs && D3.grensDs.show) && viewer.camera.positionCartographic.height >= GEMEENTENAAM_VANAF_M;
      if (p.show !== zicht) { p.show = zicht; viewer.scene.requestRender(); }
    });
  }
}
function zetVlakKleuren3D() {
  const p = GV.prim;
  if (!p || !p.ready) { GV.nodig = true; return; }
  for (const id of GV.ids || []) {
    const kleur = gemeenteVlakKleur(id.split('|')[1]);
    const c = kleur ? Cesium.Color.fromCssColorString(kleur).withAlpha(GV_DEKKING) : new Cesium.Color(0, 0, 0, 0);
    const a = p.getGeometryInstanceAttributes(id);
    if (a) a.color = Cesium.ColorGeometryInstanceAttribute.toValue(c);
  }
  viewer.scene.requestRender();
}
function zetGemeenteKleuren() {
  if (!IS3D) {
    for (const [code, l] of GV.lagen) {
      const kleur = gemeenteVlakKleur(code);
      l.setStyle({ fillColor: kleur || '#000', fillOpacity: kleur ? GV_DEKKING : 0 });
    }
    return;
  }
  zetVlakKleuren3D();
}
// legenda: een regel over de kleur van de gemeenten
{
  const basisLegenda = werkKaartLegendaBij;
  werkKaartLegendaBij = function () {
    basisLegenda.apply(this, arguments);
    const inhoud = document.getElementById('kaartLegendaInhoud');
    if (!inhoud) return;
    inhoud.querySelector('.gn-legenda')?.remove();
    if (!D3.grenzen || !GEMSCORE.scores.size) return;
    inhoud.insertAdjacentHTML('beforeend', `<div class="gn-legenda" title="Kleur van de andere gemeenten als je verder uitzoomt: de totaalscore van de gemeente tegenover de andere ${GEMSCORE.scores.size} gemeenten van ${esc(PROVINCIE.naam)}. De gekozen gemeente heeft geen vlakkleur, daar staan de buurten in kleur.">
      <span class="gn-leg-kop">Andere gemeenten (uitgezoomd): totaalscore tegenover de andere gemeenten</span>
      <span class="gn-stap"><span class="gn-vak gn-groen"></span>hoogste kwart</span><span class="gn-stap"><span class="gn-vak gn-geel"></span>tweede</span><span class="gn-stap"><span class="gn-vak gn-oranje"></span>derde</span><span class="gn-stap"><span class="gn-vak gn-rood"></span>laagste kwart</span></div>`);
  };
}
{
  const basisGrenzen = tekenGemeentegrenzen;
  tekenGemeentegrenzen = async function () {
    const r = await basisGrenzen.apply(this, arguments);
    try { tekenGemeenteVlakken(); zetGemeenteKleuren(); } catch (e) { console.info('Kleur gemeenten:', e.message); }
    return r;
  };
  const basisKleuren = pasKleurenToe;
  pasKleurenToe = function () {
    const r = basisKleuren.apply(this, arguments);
    try { zetGemeenteKleuren(); } catch { /* kaart nog niet klaar */ }
    return r;
  };
}

// c. aandeel woningen dat aan alle drie de onderdelen tegelijk voldoet
//    Per pand uit het bestand per gemeente (data/woningen/GMxxxx.bin): bomen, boomkroon en looproute,
//    gewogen naar het aantal woningen. Eén keer per gemeente zoeken in welke buurt elk pand ligt.
function alle3Index(d) {
  const bs = D3.buurten.map(f => { const vl = rdVlakken(f.geometry); return { code: f.properties.buurtcode, vl, bb: vl.length ? bbVan(vl) : null }; });
  const CEL = 500, raster = new Map();
  bs.forEach((b, j) => {
    if (!b.bb) return;
    for (let cx = Math.floor(b.bb[0] / CEL); cx <= Math.floor(b.bb[2] / CEL); cx++)
      for (let cy = Math.floor(b.bb[1] / CEL); cy <= Math.floor(b.bb[3] / CEL); cy++) {
        const sl = cx * 100000 + cy;
        if (!raster.has(sl)) raster.set(sl, []);
        raster.get(sl).push(j);
      }
  });
  const idx = new Int32Array(d.n).fill(-1);
  for (let i = 0; i < d.n; i++) {
    const x = d.x[i], y = d.y[i], kand = raster.get(Math.floor(x / CEL) * 100000 + Math.floor(y / CEL));
    if (!kand) continue;
    for (const j of kand) {
      const b = bs[j];
      if (x < b.bb[0] || x > b.bb[2] || y < b.bb[1] || y > b.bb[3]) continue;
      if (binnenRD(x, y, b.vl)) { idx[i] = j; break; }
    }
  }
  return { idx, codes: bs.map(b => b.code) };
}
function alle3Tellen() {
  ALLE3.pct = new Map();
  const d = typeof VW !== 'undefined' ? VW.data : null;
  if (!d || d.code !== D3.gemeente || D3.afstandVeld !== 'top10nl' || D3.bron !== 'voorberekend' || !D3.buurten.length) return;
  if (ALLE3.d !== d || ALLE3.code !== D3.gemeente || ALLE3.codes.length !== D3.buurten.length) {
    const r = alle3Index(d);
    Object.assign(ALLE3, { code: D3.gemeente, d, idx: r.idx, codes: r.codes });
  }
  const n = D3.norm, afst = vbDrempel(D3.parkMinHa) === '1' ? d.d1 : d.d03;
  const ja = new Float64Array(ALLE3.codes.length), alle = new Float64Array(ALLE3.codes.length);
  for (let i = 0; i < d.n; i++) {
    const j = ALLE3.idx[i], w = d.won[i];
    if (j < 0 || !w) continue;
    alle[j] += w;
    if (d.bomen[i] >= n.bomen && d.kroon[i] !== 255 && d.kroon[i] >= n.kroon && afst[i] !== 65535 && afst[i] <= n.park) ja[j] += w;
  }
  ALLE3.codes.forEach((c, j) => { if (alle[j]) ALLE3.pct.set(c, { pct: ja[j] / alle[j] * 100, ja: ja[j], alle: alle[j] }); });
}
function alle3Gebied() {
  if (!ALLE3.pct.size) return null;
  let ja = 0, alle = 0;
  for (const f of gefilterdeBuurten()) { const a = ALLE3.pct.get(f.properties.buurtcode); if (a) { ja += a.ja; alle += a.alle; } }
  return alle ? ja / alle * 100 : null;
}
const alle3Tekst = p => `${dec(p, p > 0 && p < 10 ? 1 : 0)}%`;
const ALLE3_UITLEG = 'Het aandeel woningen dat de 3, de 30 en de 300 alle drie haalt, met de normen en de ondergrens van het groen die nu gekozen zijn. Uit de vooraf berekende waarden per pand, gewogen naar het aantal woningen. De groenscore is iets anders: het gemiddelde van de drie percentages.';
{
  const basisNormtoets = renderNormtoets;
  renderNormtoets = function () {
    basisNormtoets.apply(this, arguments);
    const el = document.getElementById('d3Normtoets'), p = alle3Gebied();
    if (!el || p == null || !el.querySelector('.nt-zin')) return;
    el.querySelector('.nt-zin').insertAdjacentHTML('afterend', `<p class="nt-alle3" title="${esc(ALLE3_UITLEG)}">Aan alle drie de onderdelen tegelijk voldoet <strong>${alle3Tekst(p)}</strong> van de woningen.</p>`);
  };
  const basisBuurtKaart = toonBuurtKaart;
  toonBuurtKaart = function (code) {
    basisBuurtKaart.apply(this, arguments);
    const a = ALLE3.pct.get(code), score = document.querySelector('#buurtKaart .bk-score');
    if (a && score && UI.buurt === code)
      score.insertAdjacentHTML('afterend', `<div class="bk-alle3" title="${esc(ALLE3_UITLEG)}">Aan alle drie tegelijk voldoet <strong>${alle3Tekst(a.pct)}</strong> van de woningen in deze buurt.</div>`);
  };
  const basisHerbereken = herbereken;
  herbereken = function () {
    const r = basisHerbereken.apply(this, arguments);
    try { alle3Tellen(); } catch (e) { console.info('Alle drie:', e.message); }
    try { berekenGemeenteScores(); zetGemeenteKleuren(); } catch (e) { console.info('Kleur gemeentenamen:', e.message); }
    return r;
  };
  const basisVW = voorafWoningen;
  voorafWoningen = function (code) {
    const p = basisVW.apply(this, arguments);
    Promise.resolve(p).then(d => {
      if (!d || d.code !== D3.gemeente) return;
      try { alle3Tellen(); } catch (e) { console.info('Alle drie:', e.message); return; }
      if (ALLE3.pct.size) { renderD3(); if (UI.buurt) toonBuurtKaart(UI.buurt, false); }
    });
    return p;
  };
}

// b. waar de cijfers voor staan
function gebiedTekst() {
  const gem = gemeenteNaam(D3.gemeente);
  return D3.wijk ? `${wijkMetWoord(wijkNaam(D3.wijk))} in gemeente ${gem}` : `gemeente ${gem}`;
}
function miniScopeTekst() {
  return D3.gemeente ? `<span class="mini-scope">Kerncijfers van ${esc(gebiedTekst())}</span>` : '';
}
function padDelen() {
  if (!D3.gemeente) return [];
  const delen = [['Gemeente', gemeenteNaam(D3.gemeente)]];
  const u = typeof WONING !== 'undefined' && WONING.uitslag?.status === 'klaar' ? WONING.uitslag : null;
  const ub = UI.buurt ? D3.buurten.find(f => f.properties.buurtcode === UI.buurt)?.properties : null;
  const wb = u?.buurt?.properties?.gemeentecode === D3.gemeente ? u.buurt.properties : null;
  const b = ub || wb, wk = D3.wijk || b?.wijkcode;
  if (wk) delen.push(['Wijk', String(wijkNaam(wk) || '').replace(/^wijk\s+/i, '')]);
  if (b) delen.push(['Buurt', b.buurtnaam]);
  if (u) delen.push(['Woning', woningTitel(u)]);
  return delen;
}
{
  let vorigPad = null, vorigScope = null;
  const bij = () => {
    const pad = document.getElementById('d3Pad'), scope = document.getElementById('d3Scope');
    const tab = document.querySelector('#dashTabs [aria-selected="true"]')?.dataset.tab;
    const delen = padDelen();
    const html = delen.map(([soort, naam]) => `<span class="pad-deel"><span class="pad-soort">${soort}</span><strong>${esc(naam || '')}</strong></span>`).join('<span class="pad-pijl" aria-hidden="true">›</span>');
    if (pad) {
      const verberg = !delen.length || tab === 'bronnen';
      if (html !== vorigPad) { pad.innerHTML = html; pad.setAttribute('aria-label', 'Je bekijkt: ' + delen.map(([s, n]) => `${s} ${n}`).join(', ')); vorigPad = html; }
      if (pad.hidden !== verberg) pad.hidden = verberg;
    }
    if (scope) {
      const s = D3.stat;
      const extra = UI.buurt ? ' De cijfers van de aangeklikte buurt staan in het buurtkaartje bovenaan.'
        : (typeof WONING !== 'undefined' && WONING.uitslag?.status === 'klaar') ? ' De uitslag van de woning staat bij stap 4.' : '';
      const t = D3.gemeente && s?.buurten ? `De cijfers hieronder gaan over <strong>${esc(gebiedTekst())}</strong> (${getal(s.buurten)} ${s.buurten === 1 ? 'buurt' : 'buurten'}).${extra}` : '';
      if (t !== vorigScope) { scope.innerHTML = t; scope.hidden = !t; vorigScope = t; }
    }
  };
  setInterval(bij, 400);
}

// d. open of dicht van de uitleg bij een woning onthouden; het wolkje past zich aan
document.addEventListener('toggle', e => {
  const d = e.target;
  if (!d?.matches?.('details.wolk-uitleg[data-uitleg]')) return;
  WOLK_UITLEG[d.dataset.uitleg] = d.open;
  // 2D: het wolkje alleen opnieuw laten passen. update() zou de oude inhoud terugzetten en de uitleg weer dichtklappen (10-12-2026 c)
  const pop = !IS3D && typeof kaart !== 'undefined' ? kaart._popup : null;
  if (pop && pop._contentNode && pop._contentNode.contains(d)) {
    if (typeof pop._content === 'string') pop._content = pop._contentNode.innerHTML;   // open of dicht blijft bewaard bij een latere update
    try { pop._updateLayout(); pop._updatePosition(); pop._adjustPan(); } catch { /* wolkje net gesloten */ }
  }
}, true);

// ---------------------------------------------------------------------
//  9. Teksten: bron, rekenwijze en beide ondergrenzen naast elkaar
// ---------------------------------------------------------------------
function voorafBronTekst(s) {
  const n = s?.buurten || 0;
  return `${n} ${n === 1 ? 'buurt' : 'buurten'}. Vooraf berekend: de 3, de 30 en de 300 per woning (BAG), CBS ${esc(String(D3.cbsJaar || ''))}.`;
}
renderActualiteit = function () {
  const m = VOORAF_DATA?.metadata || {}, r = m.regels || {};
  const ingangen = k => Object.values(m.ingangen?.[k] || {}).reduce((a, b) => a + b, 0);
  const regels = [
    `<div class="klein">Vooraf berekend op ${m.gemaakt ? datumTijd(m.gemaakt) : '?'} (${esc(m.script || 'maak_voorberekening_3_30_300.py')}). Bij het openen wordt niets meer berekend voor de 3, de 30 en de 300.</div>`,
    `<div class="klein">3: bomen in zicht vanaf de gevel, per pand uit de repository ${esc(m.repository || '3-30-300-regel')} (viewshed per boom over het AHN, tot ${LIVE_STRAAL_3_M} m, doel ${dec(REGELS.doelHoogte, 1)} m boven het oppervlak; uitkomsten opgehaald op ${esc(m.repository_data?.['3'] || '?')}). ${getal(m.aantal_woningen || 0)} woningen in ${getal(m.aantal_panden || 0)} panden.</div>`,
    `<div class="klein">30: boomkroon op het land binnen ${STRAAL_30_M} m van de gevel, per pand uit dezelfde repository.</div>`,
    `<div class="klein">300: looproute (${dec(r.lopen_kmh || 5.1, 1)} km/u, isochronenmethode van de repository, wegennet ${esc(m.osm || 'OpenStreetMap')}) naar de dichtstbijzijnde ingang van groen vanaf 300 m² (${getal(ingangen('03'))} ingangen) en van een park vanaf 1 ha (${getal(ingangen('1'))} ingangen). Groen: TOP10NL (stand ${esc(m.top10nl_stand || '?')}) en parken uit OpenStreetMap, zonder water, begraafplaatsen en volkstuinen. © OpenStreetMap-bijdragers (ODbL).</div>`,
    `<div class="klein">Isochronen: het land binnen ${r.buffer_m || 30} m van een punt van het wegennet dat binnen ${r.isokroon_m || 300} m lopen van een ingang ligt (cellen van ${r.cel_m || 10} m): ${getal(Math.round(m.isokroon_km2?.['03'] || 0))} km² voor groen vanaf 300 m², ${getal(Math.round(m.isokroon_km2?.['1'] || 0))} km² voor parken vanaf 1 ha.</div>`,
    `<div class="klein">CBS Wijken en Buurten ${esc(String(D3.cbsJaar || m.cbs_jaar || ''))}. Gemeentegrenzen: CBS-gebiedsindeling ${esc(String(m.gebiedsindeling_jaar || ''))}, ${D3.gemeenten.length} gemeenten in ${esc(PROVINCIE.naam)}.</div>`,
  ];
  if (typeof PETX !== 'undefined' && PETX?.status === 'ok' && PETX.info) regels.push(`<div class="klein">Gevoelstemperatuur: externe bron, ${esc(PET_EXTERN.organisatie)} (${esc(PET_EXTERN.titel)}), ingelezen ${datumTijd(PETX.info.tijd)}.</div>`);
  const el = document.getElementById('d3Melding');
  if (el) el.innerHTML = '';
  const rw = document.getElementById('d3Rekenwijze');
  if (rw) rw.innerHTML = regels.join('');
};
// Na elke keer tekenen: de andere ondergrens naast de gekozen zetten
{
  const _renderD3 = renderD3;
  renderD3 = function () {
    _renderD3.apply(this, arguments);
    try { voorafNaRender(); } catch (e) { console.warn('[vooraf]', e); }
  };
}
function voorafNaRender() {
  werkVoorafLegendaBij();
  herkleurViewshed();
  const s = D3.stat;
  if (!s || D3.afstandVeld !== 'top10nl') return;
  const k = vbDrempel(D3.parkMinHa), ander = vbAnder(k), n = D3.norm;
  const pa = stat300Drempel(ander);
  const tekst = `${vbGroenKort(ander)}: ${pa == null ? '–' : dec(pa, 0) + '%'}`;
  const tegel = document.querySelectorAll('#d3Kpis .kpi')[3];
  if (tegel) {
    const label = tegel.querySelector('.label');
    if (label) label.textContent = `${n.park} m ${vbGroenKort(k)}`;
    if (!tegel.querySelector('.vooraf-ander')) tegel.insertAdjacentHTML('beforeend', `<div class="uitleg vooraf-ander" title="De andere ondergrens, ter vergelijking (telt niet in de score)">${esc(tekst)}</div>`);
  }
  const rij = document.querySelectorAll('#d3Normtoets .nt-rij')[2];
  if (rij && !rij.querySelector('.vooraf-ander')) {
    const wat = rij.querySelector('.nt-wat');
    if (wat?.firstChild?.nodeType === 3) wat.firstChild.textContent = wat.firstChild.textContent.replace(/\s*$/, ` (${k === '1' ? 'vanaf 1 ha' : 'vanaf 300 m²'}) `);
    rij.querySelector('.nt-midden')?.insertAdjacentHTML('beforeend', `<div class="nt-afstand vooraf-ander">Ter vergelijking: ${pa == null ? '–' : dec(pa, 0) + '%'} van de woningen ligt binnen ${n.park} m van een ${esc(vbGroenNaam(ander))}.</div>`);
  }
}
{
  const _bb = buurtBeschrijving;
  buurtBeschrijving = function (b, r = {}) {
    const html = _bb(b, r);
    if (D3.afstandVeld !== 'top10nl') return html;
    const k = vbDrempel(D3.parkMinHa), ander = vbAnder(k), pa = pct300Drempel(b, ander);
    const rij = `<tr><th style="text-align:left;padding-right:12px">Binnen ${D3.norm.park} m van een ${esc(vbGroenKort(ander))} (ter vergelijking)</th><td>${pa == null ? 'onbekend' : `${dec(pa, 0)}% van de woningen (looproute)`}</td></tr>`;
    return html.replace(/<\/table>\s*$/, rij + '</table>');
  };
}
if (typeof toonBuurtKaart === 'function') {
  const _tbk = toonBuurtKaart;
  toonBuurtKaart = function (code) {
    const uit = _tbk.apply(this, arguments);
    try {
      const el = document.getElementById('buurtKaart'), f = D3.buurten.find(x => x.properties.buurtcode === code);
      if (el && f && D3.afstandVeld === 'top10nl' && !el.querySelector('.vooraf-ander')) {
        const k = vbDrempel(D3.parkMinHa), ander = vbAnder(k), pa = pct300Drempel(f.properties, ander);
        el.insertAdjacentHTML('beforeend', `<p class="klein vooraf-ander">300 met ${esc(vbGroenNaam(k))} telt in de score. Ter vergelijking, ${esc(vbGroenNaam(ander))}: ${pa == null ? '–' : dec(pa, 0) + '%'} van de woningen binnen ${D3.norm.park} m.</p>`);
      }
    } catch (e) { console.warn('[vooraf]', e); }
    return uit;
  };
}
{
  const _sync = syncParken;
  syncParken = function () {
    _sync();
    for (const id of ['d3ParkMethodeVeld', 'd3GroenVeld']) { const el = document.getElementById(id); if (el) el.hidden = true; }
    if (parkVinkje) parkVinkje.label.childNodes[1].textContent = ' Parken en groen (vanaf 1 ha en 300 m² – 1 ha)';
  };
}

// ---------------------------------------------------------------------
//  8e. Kopbalk (10-12-2026 d, feedback UI/UX)
//      a. Tabjes Gemeente, Wijk, Buurt en Woning met de gekozen naam. Een klik op een tabje opent de
//         lijst om te kiezen. Het paneel rechts toont alleen de cijfers van dat niveau. Een klik op de
//         kaart op een buurt of woning zet het tabje mee. Een andere gemeente of wijk kiezen laat de
//         buurt en de woning vervallen als die er niet in liggen.
//      b. Eén zoekveld met een loep: adres (PDOK), buurt, wijk of gemeente (uit de gegevens in dit bestand).
//      c. Weergave Eenvoudig of Uitgebreid als keuzemenu.
//      d. Legenda uit te zetten met een kruisje en terug te halen met "Legenda tonen".
// ---------------------------------------------------------------------
var NIVO = { nu: 'gemeente', laatsteWijk: null, keuze: null, items: [], actief: -1, bezig: 0, stil: 0, hadWoning: false, hadBuurt: false,
             zoek: { items: [], actief: -1, nr: 0, timer: null, melding: '' } };
var LEGENDA_UIT = false;
const NIVOS = ['gemeente', 'wijk', 'buurt', 'woning'];
const NIVO_NAMEN = { gemeente: 'Gemeente', wijk: 'Wijk', buurt: 'Buurt', woning: 'Woning' };
const nivoTab = n => document.querySelector(`#kbNiveaus .kb-tab[data-nivo="${n}"]`);
const kortWijk = naam => String(naam || '').replace(/^Wijk\s+\d+\s+/i, '') || String(naam || '');
const kortGemeente = naam => String(naam || '').replace(/\s*\(ZH\.\)\s*$/, '');
const nivoStip = score => schaalKleur(score == null ? null : score / 100);
const NIVO_WIJKNAMEN = new Map(Object.values(VOORAF_DATA?.wijken || {}).flat());

function nivoBuurt() {
  return UI.buurt ? D3.buurten.find(f => f.properties.buurtcode === UI.buurt)?.properties || null : null;
}
function nivoWoningBuurt() {
  const b = WONING.uitslag?.buurt?.properties;
  return b && b.gemeentecode === D3.gemeente ? b : null;
}
// De wijk die het tabje Wijk laat zien als er geen wijk is gekozen: die van de buurt of woning, of de vorige keuze
function nivoContextWijk() {
  const wb = nivoWoningBuurt();
  if (NIVO.nu === 'woning' && wb?.wijkcode && WIJK.lijst.some(w => w.code === wb.wijkcode)) return wb.wijkcode;
  if (D3.wijk) return D3.wijk;
  const b = nivoBuurt() || wb;
  if (b?.wijkcode && WIJK.lijst.some(w => w.code === b.wijkcode)) return b.wijkcode;
  if (NIVO.laatsteWijk && WIJK.lijst.some(w => w.code === NIVO.laatsteWijk)) return NIVO.laatsteWijk;
  return null;
}
// De buurt die het tabje Buurt laat zien: op het niveau Woning die van de woning, anders de gekozen buurt
function nivoContextBuurt() {
  const wb = nivoWoningBuurt();
  if (NIVO.nu === 'woning' && wb) return wb;
  return nivoBuurt() || wb;
}
function gemeenteStip(code) {
  const k = GEMSCORE?.klasse?.get(code);
  if (!k) return null;
  return GN_KLEUREN[document.body.classList.contains('kleurenblind') ? 'kleurenblind' : 'standaard'][k]?.[0] || null;
}

function zetNivo(n) {
  if (!NIVOS.includes(n)) return;
  NIVO.nu = n;
  for (const m of NIVOS) document.body.classList.toggle('nivo-' + m, m === n);
  if (n === 'woning') { const s = document.getElementById('d3WoningSectie'); if (s && !s.open) s.open = true; }
  NIVO.hadWoning = !!WONING.uitslag;
  NIVO.hadBuurt = !!UI.buurt;
  werkNivoBij();
}

function werkNivoBij() {
  const u = WONING.uitslag, b = nivoContextBuurt(), ctx = nivoContextWijk();
  const t = {
    gemeente: D3.gemeente ? [kortGemeente(gemeenteNaam(D3.gemeente)), false, 'klik om een andere gemeente te kiezen'] : ['Kies een gemeente', true, ''],
    wijk: ctx && ctx === D3.wijk ? [kortWijk(wijkNaam(ctx)), false, 'klik om een andere wijk te kiezen']
        : ctx ? [kortWijk(wijkNaam(ctx)), true, 'klik om de cijfers van deze wijk te zien'] : ['Alle wijken', true, 'klik om een wijk te kiezen'],
    buurt: b && b.buurtcode === UI.buurt ? [b.buurtnaam || b.buurtcode, false, 'klik om een andere buurt te kiezen']
         : b ? [b.buurtnaam || b.buurtcode, true, 'klik om de cijfers van deze buurt te zien'] : ['Kies een buurt', true, 'klik om een buurt te kiezen'],
    woning: u ? [woningTitel(u), false, 'de cijfers van deze woning'] : NIVO.bezig ? ['Zoeken…', true, ''] : ['Zoek een adres', true, 'zoek een adres of klik op de kaart op een gebouw'],
  };
  for (const n of NIVOS) {
    const tab = nivoTab(n);
    if (!tab) continue;
    const [tekst, zacht, uitleg] = t[n];
    const el = tab.querySelector('b');
    if (el.textContent !== tekst) el.textContent = tekst;
    el.classList.toggle('zacht', zacht);
    tab.setAttribute('aria-pressed', String(n === NIVO.nu));
    const titel = `${NIVO_NAMEN[n]}: ${tekst}${uitleg ? ` (${uitleg})` : ''}`;
    if (tab.title !== titel) tab.title = titel;
  }
  const hint = document.getElementById('nivoHint');
  let html = '';
  if (NIVO.nu === 'wijk' && !D3.wijk) html = 'Je ziet de cijfers van de hele gemeente. Kies bovenin bij <strong>Wijk</strong> een wijk voor de cijfers van die wijk.';
  if (NIVO.nu === 'buurt' && !UI.buurt) html = 'Klik op de kaart op een buurt, of kies bovenin bij <strong>Buurt</strong> een buurt uit de lijst.';
  if (hint) { if (hint.innerHTML !== html) hint.innerHTML = html; hint.hidden = !html; }
}

// Is de buurt of de woning weggehaald (kruisje, Esc, rechtermuisknop)? Dan een niveau hoger.
function controleerNivo() {
  const woning = !!WONING.uitslag, buurt = !!UI.buurt;
  if (NIVO.nu === 'woning' && NIVO.hadWoning && !woning && !NIVO.bezig) { zetNivo(D3.wijk ? 'wijk' : 'gemeente'); return; }
  if (NIVO.nu === 'buurt' && NIVO.hadBuurt && !buurt) { zetNivo(D3.wijk ? 'wijk' : 'gemeente'); return; }
  if (woning) NIVO.hadWoning = true;
  if (buurt) NIVO.hadBuurt = true;
  werkNivoBij();
}

function naarPaneelD3() {
  toonDashboard();
  const tab = document.getElementById('tab-d3');
  if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
}
function kiesWijkStil(code) {
  code = code || '';
  const keuze = document.getElementById('d3Wijk');
  NIVO.stil++;
  try {
    if (keuze) keuze.value = code;
    if ((D3.wijk || '') !== code) kiesWijk(code);
  } finally { NIVO.stil--; }
}
function wisBuurtSelectie() {
  if (IS3D) { if (viewer.selectedEntity && buurtcodeVan(viewer.selectedEntity)) viewer.selectedEntity = undefined; }
  else if (SELECTIE.huidig?.soort === 'buurt') selecteer(null);
  verbergBuurtKaart();
}
function kiesGemeenteNivo(code) {
  if (!code) return;
  if (code === D3.gemeente) { if (D3.wijk) kiesWijkStil(''); zetNivo('gemeente'); return; }
  if (woningGekozen()) deselecteerWoning(false);
  wisBuurtSelectie();
  document.getElementById('d3Gemeente').value = code;
  kiesGemeente(code);                                   // zet het niveau op Gemeente
}
function kiesWijkNivo(code) {
  if (code) {
    const wb = WONING.uitslag?.buurt?.properties;
    if (WONING.uitslag && (!wb || wb.wijkcode !== code)) deselecteerWoning(false);
    const b = nivoBuurt();
    if (b && b.wijkcode !== code) wisBuurtSelectie();
    NIVO.laatsteWijk = code;
  }
  kiesWijkStil(code);
  zetNivo(code ? 'wijk' : 'gemeente');
}
function kiesBuurtNivo(code) {
  const f = D3.buurten.find(x => x.properties.buurtcode === code);
  if (!f) return;
  const wb = WONING.uitslag?.buurt?.properties;
  if (WONING.uitslag && (!wb || wb.buurtcode !== code)) deselecteerWoning(false);
  if (D3.wijk && f.properties.wijkcode !== D3.wijk) kiesWijkStil(f.properties.wijkcode);
  toonBuurt(code);
  zetNivo('buurt');
}

// ---- a. de tabjes en de keuzelijst eronder ----
function klikTab(n) {
  naarPaneelD3();
  if (n === 'gemeente') {
    if (D3.wijk) { NIVO.laatsteWijk = D3.wijk; kiesWijkStil(''); }
    zetNivo('gemeente');
    openKeuze('gemeente');
  } else if (n === 'wijk') {
    const w = nivoContextWijk();
    if (w && w !== D3.wijk) kiesWijkNivo(w); else zetNivo('wijk');
    openKeuze('wijk');
  } else if (n === 'buurt') {
    const b = nivoContextBuurt();
    if (b && b.buurtcode !== UI.buurt) kiesBuurtNivo(b.buurtcode); else zetNivo('buurt');
    openKeuze('buurt');
  } else {
    sluitKeuze();
    zetNivo('woning');
    if (!WONING.uitslag) {
      const veld = document.getElementById('kbZoek');
      veld.focus();
      veld.classList.remove('kb-flits'); void veld.offsetWidth; veld.classList.add('kb-flits');
    }
  }
}

function keuzeItems(n, tekst) {
  const t = tekst.trim().toLowerCase();
  const past = s => !t || String(s || '').toLowerCase().includes(t);
  const eerst = (a, b) => ((a.naam.toLowerCase().startsWith(t) ? 0 : 1) - (b.naam.toLowerCase().startsWith(t) ? 0 : 1))
    || a.naam.localeCompare(b.naam, 'nl', { numeric: true });
  if (n === 'gemeente') {
    return [...document.getElementById('d3Gemeente').options].filter(o => o.value && !o.disabled)
      .map(o => ({ code: o.value, naam: o.textContent.trim(), gekozen: o.value === D3.gemeente, stip: gemeenteStip(o.value) }))
      .filter(x => past(x.naam)).sort(eerst);
  }
  if (n === 'wijk') {
    const lijst = WIJK.lijst.map(w => {
      const bn = WIJK_BUURTNAMEN.get(w.code);
      return { code: w.code, naam: bn ? w.naam.replace(/:.*$/, '') : w.naam, onder: bn || '', zoek: bn ? `${w.naam} ${bn}` : w.naam,
               sub: `${w.n} ${w.n === 1 ? 'buurt' : 'buurten'}`, gekozen: w.code === D3.wijk, stip: nivoStip(wijkScore(w.code)) };
    }).filter(x => past(x.zoek)).sort(eerst);
    return t ? lijst : [{ code: '', naam: 'Hele gemeente (alle wijken)', sub: `${D3.buurten.length} buurten`, gekozen: !D3.wijk, stip: null }, ...lijst];
  }
  return gefilterdeBuurten().map(f => f.properties)
    .map(b => ({ code: b.buurtcode, naam: b.buurtnaam || b.buurtcode, sub: D3.wijk ? '' : kortWijk(wijkNaam(b.wijkcode)), gekozen: b.buurtcode === UI.buurt,
                 stip: nivoStip(D3.resultaten.get(b.buurtcode)?.totaal) }))
    .filter(x => past(x.naam) || (!D3.wijk && past(x.sub))).sort(eerst);
}

function tekenKeuze() {
  const lijst = document.getElementById('kbKeuzeLijst'), filter = document.getElementById('kbKeuzeFilter');
  lijst.innerHTML = NIVO.items.length ? NIVO.items.map((x, i) =>
    `<li role="option" id="kbOptie-${i}" data-i="${i}" aria-selected="${i === NIVO.actief}"${x.gekozen ? ' class="gekozen"' : ''}>`
    + `<span class="stip" style="${x.stip ? `background:${x.stip}` : 'background:transparent;border:1px solid #9aa4b2'}"></span>`
    + `<span class="naam">${esc(x.naam)}${x.onder ? `<span class="onder">${esc(x.onder)}</span>` : ''}</span>${x.sub ? `<span class="sub">${esc(x.sub)}</span>` : ''}${x.gekozen ? '<span class="vink" aria-label="gekozen">✓</span>' : ''}</li>`).join('')
    : `<li class="leeg-optie" aria-disabled="true">${D3.laden ? 'Laden…' : 'Niets gevonden'}</li>`;
  filter.setAttribute('aria-activedescendant', NIVO.actief >= 0 ? `kbOptie-${NIVO.actief}` : '');
}
function vulKeuze(naarGekozen = false) {
  const n = NIVO.keuze;
  if (!n) return;
  const filter = document.getElementById('kbKeuzeFilter');
  NIVO.items = keuzeItems(n, filter.value);
  const g = NIVO.items.findIndex(x => x.gekozen);
  NIVO.actief = naarGekozen && g >= 0 ? g : NIVO.items.length ? 0 : -1;
  const gem = kortGemeente(gemeenteNaam(D3.gemeente));
  document.getElementById('kbKeuzeKop').textContent = n === 'gemeente' ? 'Gemeenten in Zuid-Holland'
    : n === 'wijk' ? `Wijken in ${gem}` : D3.wijk ? `Buurten in ${kortWijk(wijkNaam(D3.wijk))}` : `Buurten in ${gem}`;
  document.getElementById('kbKeuzeVoet').textContent = n === 'gemeente'
    ? 'Bolletje: totaalscore tegenover de andere gemeenten, van groen (hoogste kwart) tot rood (laagste kwart).'
    : 'Bolletje: gemiddelde groenscore, van rood (niet groen) tot donkergroen (zeer groen).';
  tekenKeuze();
  if (NIVO.actief >= 0) document.getElementById(`kbOptie-${NIVO.actief}`)?.scrollIntoView({ block: 'nearest' });
}
function openKeuze(n) {
  const pop = document.getElementById('kbKeuze'), tab = nivoTab(n), filter = document.getElementById('kbKeuzeFilter');
  if (NIVO.keuze === n && !pop.hidden) { sluitKeuze(); return; }
  sluitZoekLijst();
  NIVO.keuze = n;
  for (const m of NIVOS) if (m !== 'woning') nivoTab(m)?.setAttribute('aria-expanded', String(m === n));
  const r = tab.getBoundingClientRect();
  pop.hidden = false;
  pop.style.left = `${Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8))}px`;
  filter.value = '';
  filter.placeholder = { gemeente: 'Typ om een gemeente te zoeken', wijk: 'Typ om een wijk te zoeken', buurt: 'Typ om een buurt te zoeken' }[n];
  vulKeuze(true);
  filter.focus();
}
function sluitKeuze(focusTab = false) {
  const pop = document.getElementById('kbKeuze');
  if (!pop || pop.hidden) return;
  const n = NIVO.keuze;
  pop.hidden = true;
  NIVO.keuze = null; NIVO.items = []; NIVO.actief = -1;
  for (const m of NIVOS) if (m !== 'woning') nivoTab(m)?.setAttribute('aria-expanded', 'false');
  if (focusTab && n) nivoTab(n)?.focus();
}
function kiesUitKeuze(i) {
  const x = NIVO.items[i], n = NIVO.keuze;
  if (!x) return;
  sluitKeuze();
  if (n === 'gemeente') kiesGemeenteNivo(x.code);
  else if (n === 'wijk') kiesWijkNivo(x.code);
  else kiesBuurtNivo(x.code);
}

// ---- b. één zoekveld met een loep ----
function zoekLokaal(tekst) {
  const t = tekst.trim().toLowerCase();
  if (t.length < 2) return [];
  const score = s => {
    s = String(s || '').toLowerCase();
    const i = s.indexOf(t);
    return i < 0 ? -1 : i === 0 ? 0 : /[\s\-'(./]/.test(s[i - 1]) ? 1 : 2;
  };
  const hier = c => (c === D3.gemeente ? 0 : 1);
  const orde = (a, b) => a.s - b.s || hier(a.gemeente) - hier(b.gemeente) || a.naam.localeCompare(b.naam, 'nl', { numeric: true });
  const gemeenten = D3.gemeenten.map(g => ({ soort: 'gemeente', code: g.code, gemeente: g.code, naam: kortGemeente(g.naam), s: score(g.naam) }))
    .filter(x => x.s >= 0).sort(orde).slice(0, 4);
  const wijken = [];
  for (const [gc, lijst] of Object.entries(VOORAF_DATA?.wijken || {})) {
    for (const [code, naam] of lijst) {
      const s = score(kortWijk(naam));
      if (s >= 0) wijken.push({ soort: 'wijk', code, gemeente: gc, naam: kortWijk(naam), sub: kortGemeente(gemeenteNaam(gc)), s });
    }
  }
  wijken.sort(orde);
  const buurten = [];
  for (const f of VOORAF_DATA?.buurten || []) {
    const p = f.properties, s = score(p.buurtnaam);
    if (s >= 0) buurten.push({ soort: 'buurt', code: p.buurtcode, gemeente: p.gemeentecode, naam: p.buurtnaam,
                               sub: `${kortWijk(NIVO_WIJKNAMEN.get(p.wijkcode) || '')}${p.wijkcode ? ' · ' : ''}${kortGemeente(p.gemeentenaam || gemeenteNaam(p.gemeentecode))}`, s });
  }
  buurten.sort(orde);
  return [...gemeenten, ...wijken.slice(0, 5), ...buurten.slice(0, 6)];
}
function tekenZoekLijst() {
  const lijst = document.getElementById('kbZoekLijst'), veld = document.getElementById('kbZoek');
  const groepen = { gemeente: 'Gemeenten', wijk: 'Wijken', buurt: 'Buurten', adres: 'Adressen' };
  let html = '', vorige = null;
  NIVO.zoek.items.forEach((x, i) => {
    if (x.soort !== vorige) { html += `<li class="kb-groep" role="presentation">${groepen[x.soort]}</li>`; vorige = x.soort; }
    html += `<li role="option" id="kbZoek-${i}" data-i="${i}" aria-selected="${i === NIVO.zoek.actief}"><span class="naam">${esc(x.naam)}</span>${x.sub ? `<span class="sub">${esc(x.sub)}</span>` : ''}</li>`;
  });
  if (NIVO.zoek.melding) html += `<li class="kb-melding" role="presentation">${esc(NIVO.zoek.melding)}</li>`;
  lijst.innerHTML = html;
  lijst.hidden = !html;
  veld.setAttribute('aria-expanded', String(!lijst.hidden));
  veld.setAttribute('aria-activedescendant', NIVO.zoek.actief >= 0 ? `kbZoek-${NIVO.zoek.actief}` : '');
  if (NIVO.zoek.actief >= 0) document.getElementById(`kbZoek-${NIVO.zoek.actief}`)?.scrollIntoView({ block: 'nearest' });
}
function sluitZoekLijst() {
  clearTimeout(NIVO.zoek.timer);
  NIVO.zoek.nr++;
  NIVO.zoek.items = []; NIVO.zoek.actief = -1; NIVO.zoek.melding = '';
  const lijst = document.getElementById('kbZoekLijst');
  if (lijst && !lijst.hidden) tekenZoekLijst();
}
function zoekNu(tekst) {
  clearTimeout(NIVO.zoek.timer);
  const t = tekst.trim();
  const nr = ++NIVO.zoek.nr;
  NIVO.zoek.items = zoekLokaal(t);
  NIVO.zoek.actief = NIVO.zoek.items.length ? 0 : -1;
  NIVO.zoek.melding = t.length < 2 ? '' : WONINGNIVEAU_AAN && t.length >= 3 ? 'Adressen zoeken…' : NIVO.zoek.items.length ? '' : 'Niets gevonden';
  tekenZoekLijst();
  if (!WONINGNIVEAU_AAN || t.length < 3) return;
  NIVO.zoek.timer = setTimeout(async () => {
    let adressen = [], fout = '';
    try { adressen = await adresSuggesties(t); } catch (e) { fout = e.message || 'niet bereikbaar'; }
    if (nr !== NIVO.zoek.nr) return;
    NIVO.zoek.items = [...NIVO.zoek.items.filter(x => x.soort !== 'adres'), ...adressen.map(a => ({ soort: 'adres', id: a.id, naam: a.naam }))];
    if (NIVO.zoek.actief < 0 && NIVO.zoek.items.length) NIVO.zoek.actief = 0;
    NIVO.zoek.melding = fout ? `Adressen zoeken lukt nu niet (${fout}).` : NIVO.zoek.items.length ? '' : `Niets gevonden in ${PROVINCIE.naam}.`;
    tekenZoekLijst();
  }, 250);
}
async function wachtTot(voorwaarde, ms = 15000) {
  for (let t = 0; t < ms; t += 150) {
    try { if (voorwaarde()) return true; } catch {}
    await new Promise(k => setTimeout(k, 150));
  }
  return false;
}
async function kiesZoekItem(x) {
  const veld = document.getElementById('kbZoek');
  sluitZoekLijst();
  veld.value = '';                                      // de keuze staat in de tabjes
  veld.blur();
  naarPaneelD3();
  if (x.soort === 'gemeente') { kiesGemeenteNivo(x.code); return; }
  if (x.soort === 'adres') {
    NIVO.bezig++;
    zetNivo('woning');
    try { await kiesAdres({ id: x.id, naam: x.naam }); } finally { NIVO.bezig--; werkNivoBij(); }
    return;
  }
  if (x.gemeente !== D3.gemeente) {
    kiesGemeenteNivo(x.gemeente);
    if (!await wachtOpGemeente(x.gemeente)) return;
  }
  if (x.soort === 'wijk') {
    if (await wachtTot(() => WIJK.lijst.some(w => w.code === x.code))) kiesWijkNivo(x.code);
  } else {
    const klaar = IS3D ? () => D3.entiteiten?.get(x.code)?.length : () => D3.ds && D3.resultaten?.size;
    await wachtTot(klaar);
    kiesBuurtNivo(x.code);
  }
}

// ---- hooks: het niveau volgt wat er gebeurt ----
{
  const basisAnalyse = woningAnalyse;
  woningAnalyse = async function (...a) {
    NIVO.bezig++;
    zetNivo('woning');
    try { return await basisAnalyse.apply(this, a); }
    finally { NIVO.bezig--; werkNivoBij(); }
  };
  const basisGemeente = kiesGemeente;
  kiesGemeente = function (...a) {
    if (!NIVO.bezig) { NIVO.laatsteWijk = null; zetNivo('gemeente'); }
    const r = basisGemeente.apply(this, a);
    setTimeout(werkNivoBij, 0);
    return r;
  };
  const basisWijk = kiesWijk;
  kiesWijk = function (code, ...rest) {
    const r = basisWijk.call(this, code, ...rest);
    if (NIVO.stil) werkNivoBij();
    else if (code) { NIVO.laatsteWijk = code; zetNivo('wijk'); }
    else if (NIVO.nu === 'wijk') zetNivo('gemeente');
    else werkNivoBij();
    return r;
  };
  const basisWeergave = zetWeergave;
  zetWeergave = function (...a) {
    const r = basisWeergave.apply(this, a);
    const keuze = document.getElementById('kbWeergave');
    if (keuze) keuze.value = document.body.classList.contains('eenvoudig') ? 'eenvoudig' : 'uitgebreid';
    return r;
  };
  if (IS3D) {
    viewer.selectedEntityChanged.addEventListener(ent => {
      if (ent && WONING.ds?.entities.contains(ent)) zetNivo('woning');
      else if (ent && buurtcodeVan(ent)) zetNivo('buurt');
      setTimeout(controleerNivo, 0);
    });
  } else {
    opSelectie(sel => {
      if (sel?.soort === 'buurt') zetNivo('buurt');
      else if (sel?.soort === 'woning') zetNivo('woning');
      setTimeout(controleerNivo, 0);
    });
  }
  setInterval(controleerNivo, 400);
}

// ---- bediening ----
{
  const tabs = document.getElementById('kbNiveaus');
  tabs.addEventListener('click', e => { const tab = e.target.closest('.kb-tab'); if (tab) klikTab(tab.dataset.nivo); });
  tabs.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const lijst = [...tabs.querySelectorAll('.kb-tab')].filter(t => t.offsetParent);
    const i = lijst.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    lijst[(i + (e.key === 'ArrowRight' ? 1 : -1) + lijst.length) % lijst.length].focus();
  });

  const filter = document.getElementById('kbKeuzeFilter'), keuzeLijst = document.getElementById('kbKeuzeLijst');
  filter.addEventListener('input', () => vulKeuze(false));
  filter.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!NIVO.items.length) return;
      NIVO.actief = (NIVO.actief + (e.key === 'ArrowDown' ? 1 : -1) + NIVO.items.length) % NIVO.items.length;
      tekenKeuze();
      document.getElementById(`kbOptie-${NIVO.actief}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (NIVO.actief >= 0) kiesUitKeuze(NIVO.actief);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      sluitKeuze(true);
    } else if (e.key === 'Tab') sluitKeuze();
  });
  keuzeLijst.addEventListener('mousedown', e => e.preventDefault());
  keuzeLijst.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) kiesUitKeuze(+li.dataset.i); });

  const veld = document.getElementById('kbZoek'), zoekLijst = document.getElementById('kbZoekLijst');
  veld.addEventListener('input', () => {
    sluitKeuze();
    const t = veld.value.trim();
    if (t.length < 2) { sluitZoekLijst(); return; }
    clearTimeout(NIVO.zoek.timer);
    NIVO.zoek.timer = setTimeout(() => zoekNu(veld.value), 120);
  });
  veld.addEventListener('focus', () => { sluitKeuze(); if (veld.value.trim().length >= 2) { veld.select(); zoekNu(veld.value); } });
  veld.addEventListener('keydown', e => {
    const n = NIVO.zoek.items.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!n) return;
      NIVO.zoek.actief = (NIVO.zoek.actief + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      tekenZoekLijst();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (NIVO.zoek.items[NIVO.zoek.actief]) kiesZoekItem(NIVO.zoek.items[NIVO.zoek.actief]);
      else if (veld.value.trim().length >= 2) zoekNu(veld.value);
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (!zoekLijst.hidden) sluitZoekLijst(); else veld.blur();
    }
  });
  zoekLijst.addEventListener('mousedown', e => e.preventDefault());
  zoekLijst.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) kiesZoekItem(NIVO.zoek.items[+li.dataset.i]); });

  // ergens anders klikken sluit de lijsten
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#kbKeuze, #kbNiveaus')) sluitKeuze();
    if (!e.target.closest('#kbZoekVak')) sluitZoekLijst();
  }, true);
  addEventListener('resize', () => sluitKeuze());

  const zetTekst = () => { const w = veld.getBoundingClientRect().width; veld.placeholder = w >= 285 ? 'Zoek adres, buurt, wijk of gemeente' : w >= 200 ? 'Zoek adres of gebied' : 'Zoeken'; };
  veld.title = 'Zoek een adres, buurt, wijk of gemeente';
  addEventListener('resize', zetTekst);
  veld.addEventListener('transitionend', zetTekst);
  zetTekst();

  const weergave = document.getElementById('kbWeergave');
  weergave.value = document.body.classList.contains('eenvoudig') ? 'eenvoudig' : 'uitgebreid';
  weergave.addEventListener('change', () => zetWeergave(weergave.value));
}

// ---- d. legenda uit te zetten ----
{
  const doos = document.getElementById('kaartLegenda');
  const basisLegenda = werkKaartLegendaBij;
  werkKaartLegendaBij = function (...a) {
    const r = basisLegenda.apply(this, a);
    doos?.classList.toggle('uit', LEGENDA_UIT);
    return r;
  };
  document.getElementById('kaartLegendaUit').addEventListener('click', e => {
    e.stopPropagation();
    LEGENDA_UIT = true;
    werkKaartLegendaBij();
    document.getElementById('kaartLegendaAan').focus();
  });
  document.getElementById('kaartLegendaAan').addEventListener('click', e => {
    e.stopPropagation();
    LEGENDA_UIT = false;
    werkKaartLegendaBij();
    document.getElementById('kaartLegendaUit').focus();
  });
}

zetNivo('gemeente');

// ---------------------------------------------------------------------
//  8g. Deselecteren met de tabjes (14-12-2026 b)
//      Een kruisje in elk tabje zodra er op dat niveau iets is gekozen. Gemeente wist alles binnen de
//      gemeente, Wijk haalt alleen het wijkfilter weg, Buurt sluit de buurt, Woning wist de woning.
//      Wat lager gekozen is, blijft staan (behalve bij Gemeente).
// ---------------------------------------------------------------------
// Wat het tabje Wijk of Buurt laat zien (15-12-2026 b): 'keuze' = zelf gekozen (vet),
// 'context' = de wijk of buurt van de woning of de gekozen buurt (grijs), null = niets
function wisModus(n) {
  if (n === 'wijk') { const c = nivoContextWijk(); return !c ? null : D3.wijk && c === D3.wijk ? 'keuze' : 'context'; }
  if (n === 'buurt') { const b = nivoContextBuurt(); return !b ? null : UI.buurt && b.buurtcode === UI.buurt ? 'keuze' : 'context'; }
  return null;
}
function nivoGekozen(n) {
  if (n === 'gemeente') return !!D3.gemeente;
  if (n === 'wijk' || n === 'buurt') return !!wisModus(n);
  return !!WONING.uitslag;
}
function werkWisKnoppenBij() {
  document.querySelectorAll('#kbNiveaus .kb-wis').forEach(k => {
    const weg = !nivoGekozen(k.dataset.wis);
    if (k.hidden !== weg) k.hidden = weg;
  });
  // Gemeente: eerst wijk, buurt en woning wissen, daarna de gemeente zelf (14-12-2026 c)
  const g = document.querySelector('#kbNiveaus .kb-wis[data-wis="gemeente"]');
  const t = (D3.wijk || UI.buurt || WONING.uitslag) ? 'Wijk, buurt en woning wissen (de hele gemeente tonen)' : 'Gemeente wissen (overzicht van Zuid-Holland)';
  if (g && g.title !== t) { g.title = t; g.setAttribute('aria-label', t); }
  // Wijk en Buurt: de naam van het kruisje zegt wat het wist (15-12-2026 b)
  const titels = {
    wijk: wisModus('wijk') === 'context'
      ? `${WONING.uitslag ? (UI.buurt ? 'Woning en buurt' : 'Woning') : UI.buurt ? 'Buurt' : 'Wijk'} wissen (${D3.wijk ? 'de gekozen wijk' : 'de hele gemeente'} tonen)`
      : 'Wijk wissen (de hele gemeente tonen)',
    buurt: wisModus('buurt') === 'context' ? 'Woning wissen (deze buurt is die van de woning)' : 'Buurt wissen',
  };
  for (const [n, tt] of Object.entries(titels)) {
    const k = document.querySelector(`#kbNiveaus .kb-wis[data-wis="${n}"]`);
    if (k && k.title !== tt) { k.title = tt; k.setAttribute('aria-label', tt); }
  }
}
function vliegNaarGemeente() {
  if (!D3.ds) return;
  if (IS3D) viewer.flyTo(D3.ds, { duration: 1.2 });
  else vliegNaarGebied(buurtRechthoek(D3.buurten));
}
// Een gekozen buurt weer selecteren zonder de kaart te verplaatsen (het wissen van de woning wist ook de buurtselectie)
function herstelBuurt(code) {
  const f = D3.buurten.find(x => x.properties.buurtcode === code);
  if (!f) return;
  if (IS3D) { const ents = D3.entiteiten.get(code); if (ents?.length) viewer.selectedEntity = ents[0]; }
  else selecteer({ soort: 'buurt', code, naam: f.properties.buurtnaam });
}
function wisNivo(n) {
  sluitKeuze();
  // Een wijk of buurt in grijs hoort bij de woning (of bij de gekozen buurt): het kruisje wist wat eronder gekozen is (15-12-2026 b)
  if ((n === 'wijk' || n === 'buurt') && wisModus(n) === 'context') {
    const buurt = UI.buurt;
    if (woningGekozen()) deselecteerWoning(false);
    if (n === 'wijk') { if (UI.buurt) document.getElementById('buurtKaartSluit')?.click(); NIVO.laatsteWijk = null; }
    else if (buurt && !UI.buurt) herstelBuurt(buurt);          // een zelf gekozen buurt blijft staan
    zetNivo(UI.buurt ? 'buurt' : D3.wijk ? 'wijk' : 'gemeente');
    setTimeout(controleerNivo, 0);
    werkNivoBij();
    nivoTab(n)?.focus();
    return;
  }
  if (n === 'gemeente' && !(D3.wijk || UI.buurt || WONING.uitslag)) { geenGemeente(); nivoTab('gemeente')?.focus(); return; }
  if (n === 'woning') {
    const buurt = UI.buurt;
    if (woningGekozen()) deselecteerWoning(false);
    if (buurt && !UI.buurt) herstelBuurt(buurt);
  }
  if (n === 'gemeente') { if (woningGekozen()) deselecteerWoning(false); }
  if (n === 'buurt' || n === 'gemeente') { if (UI.buurt) document.getElementById('buurtKaartSluit')?.click(); }
  if (n === 'wijk' || n === 'gemeente') {
    NIVO.laatsteWijk = null;
    const hadWijk = !!D3.wijk;
    if (hadWijk) kiesWijkStil('');
    if (n === 'gemeente' && !hadWijk) vliegNaarGemeente();
  }
  if (n === 'gemeente') zetNivo('gemeente');
  else if (NIVO.nu === n) zetNivo(n === 'woning' ? (UI.buurt ? 'buurt' : D3.wijk ? 'wijk' : 'gemeente') : n === 'buurt' ? (D3.wijk ? 'wijk' : 'gemeente') : 'gemeente');
  setTimeout(controleerNivo, 0);
  werkNivoBij();
  nivoTab(n)?.focus();
}
{
  const basisWis = werkNivoBij;
  werkNivoBij = function (...a) { const r = basisWis.apply(this, a); werkWisKnoppenBij(); return r; };
  document.getElementById('kbNiveaus').addEventListener('click', e => {
    const k = e.target.closest('.kb-wis');
    if (!k) return;
    e.preventDefault(); e.stopPropagation();
    wisNivo(k.dataset.wis);
  }, true);
  werkWisKnoppenBij();
}

// ---------------------------------------------------------------------
//  8i. De woning alleen op het niveau Woning (16-12-2026 b)
//      Ga je naar Gemeente, Wijk of Buurt terwijl er een woning is gekozen, dan verdwijnen het tekstwolkje
//      en de woning met de cirkel, de looproute en de bomen van de kaart. Zo staan er nooit cijfers van
//      twee niveaus tegelijk in beeld. De woning blijft gekozen: met het tabje Woning komt alles terug,
//      ook het wolkje als dat open was.
// ---------------------------------------------------------------------
var WV = { verborgen: false, wolkWasOpen: false };
function woningWolkOpen() {
  if (IS3D) return typeof woningPopupNodig === 'function' && woningPopupNodig();
  return !!(SELECTIE.popup && SELECTIE.huidig?.soort === 'woning');
}
function woningOpKaart(aan) {
  if (!WONING.ds) return;
  if (IS3D) { if (WONING.ds.show !== aan) { WONING.ds.show = aan; viewer.scene.requestRender(); } }
  else {
    const op = kaart.hasLayer(WONING.ds);
    if (aan && !op) WONING.ds.addTo(kaart);
    else if (!aan && op) kaart.removeLayer(WONING.ds);
  }
}
function woningVolgtNivo() {
  const tonen = !WONING.uitslag || NIVO.nu === 'woning';
  if (!tonen && !WV.verborgen) {
    WV.wolkWasOpen = woningWolkOpen();
    WV.verborgen = true;
    document.body.classList.add('woning-verborgen');
    if (IS3D) werkWoningPopupBij();
    else if (SELECTIE.popup && SELECTIE.huidig?.soort === 'woning') {
      // alleen het wolkje dicht, zonder de selectie te wissen (dat zou het buurtkaartje van de woning tonen)
      SELECTIE.doorCode = true; kaart.closePopup(SELECTIE.popup); SELECTIE.doorCode = false; SELECTIE.popup = null;
    }
    woningOpKaart(false);
  } else if (tonen && WV.verborgen) {
    WV.verborgen = false;
    document.body.classList.remove('woning-verborgen');
    woningOpKaart(true);
    if (WONING.uitslag && WV.wolkWasOpen) {
      if (IS3D) { if (WONING.punt && viewer.selectedEntity !== WONING.punt) viewer.selectedEntity = WONING.punt; werkWoningPopupBij(); }
      else if (!SELECTIE.popup) selecteerWoning();
    }
    WV.wolkWasOpen = false;
  }
}
{
  if (IS3D) {
    const basisNodig = woningPopupNodig;
    woningPopupNodig = function (...a) { return !WV.verborgen && basisNodig.apply(this, a); };
  }
  const basisNivoWV = werkNivoBij;
  werkNivoBij = function (...a) { const r = basisNivoWV.apply(this, a); woningVolgtNivo(); return r; };
}

// ---------------------------------------------------------------------
//  8h. Geen gemeente gekozen: overzicht van Zuid-Holland (14-12-2026 c)
//      Het kruisje bij Gemeente wist de gemeente als er verder niets is gekozen. Dan staan alle
//      gemeenten op de kaart in de kleur van hun totaalscore en staat rechts 'Kies een gemeente'.
//      Een gemeente kiezen (kaart, lijst, tabje of zoeken) gaat zoals altijd.
//      Heb je bij je vorige bezoek de gemeente gewist, dan opent het dashboard weer zonder gemeente.
// ---------------------------------------------------------------------
var GG = { aan: false, start: undefined };
function ggStartZonderGemeente() {
  if (GG.start === undefined) {
    let link = null;
    try { link = leesDeellink(); } catch { /* geen deellink */ }
    GG.start = leesOpslag('geen-gemeente') === true && !link?.gemeente?.code;
  }
  const s = GG.start;
  GG.start = false;
  return s;
}
function vliegNaarProvincie() {
  const [w, z, o, n] = PROVINCIE.bbox;
  if (IS3D) viewer.camera.flyTo({ destination: Cesium.Rectangle.fromDegrees(w, z, o, n), duration: 1.2 });
  else kaart.flyToBounds([[z, w], [n, o]], { duration: 1.2 });
}
function tekenGemeenteOverzicht() {
  const el = document.getElementById('ggOverzicht');
  if (!el) return;
  if (!GG.aan) { if (!el.hidden) el.hidden = true; return; }
  const kb = document.body.classList.contains('kleurenblind') ? 'kleurenblind' : 'standaard';
  const kleur = kl => (kl ? GN_KLEUREN[kb][kl][0] : 'transparent');
  const lijst = D3.gemeenten.map(g => ({ code: g.code, naam: kortGemeente(g.naam), score: GEMSCORE.scores.get(g.code), kl: GEMSCORE.klasse.get(g.code) }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.naam.localeCompare(b.naam, 'nl'));
  const html = `<h3 id="ggKop">Kies een gemeente</h3>
    <p>Je ziet heel ${esc(PROVINCIE.naam)}. Op de kaart heeft elke gemeente de kleur van haar groenscore tegenover de andere gemeenten.
       Klik op de kaart op een gemeente, kies er een in de lijst hieronder of zoek bovenin een adres.</p>
    <div class="gg-legenda" aria-label="Kleuren op de kaart">${['groen', 'geel', 'oranje', 'rood'].map(k =>
      `<span><span class="gg-vak" style="background:${kleur(k)}"></span>${GN_KWART[k]}</span>`).join('')}</div>
    <table class="dashTabel gg-tabel"><caption class="gg-verborgen">Gemeenten van hoog naar laag op groenscore</caption>
      <tr><th class="getal">#</th><th>Gemeente</th><th class="getal">Groenscore</th></tr>
      ${lijst.map((g, i) => `<tr><td class="getal">${i + 1}</td><td><button type="button" class="linkknop" data-gemeente="${esc(g.code)}">${esc(g.naam)}</button></td>
        <td class="getal"><span class="stip" style="background:${kleur(g.kl)}"></span>${g.score == null ? '–' : dec(g.score, 0)}</td></tr>`).join('')}</table>
    <p class="klein">Groenscore van 0 tot 100, per inwoner, met de normen en weegfactoren van de instellingen.</p>`;
  if (el.innerHTML !== html) el.innerHTML = html;
  el.hidden = false;
}
function geenGemeente() {
  sluitKeuze();
  if (woningGekozen()) deselecteerWoning(false);
  wisBuurtSelectie();
  NIVO.laatsteWijk = null;
  ++D3.volgnummer;                                   // wat nog voor de vorige gemeente aan het laden is, stopt
  D3.gemeente = '';
  D3.wijk = '';
  bewaarD3();
  verwijderBuurtlaag();
  if (typeof vulWijkKeuze === 'function') { WIJK.lijst = []; vulWijkKeuze(); const z = document.getElementById('d3BuurtZoek'); if (z) z.value = ''; }
  const keuze = document.getElementById('d3Gemeente');
  if (keuze) keuze.value = '';
  Object.assign(D3, { laden: false, laadFout: '', buurten: [], resultaten: new Map(), stat: null });
  try { verwijderIsochroon15(); werkVoorafLegendaBij(); } catch { /* geen isochroon */ }   // de 15 minuten hoort bij een gemeente
  GG.aan = true;
  document.body.classList.add('geen-gemeente');
  schrijfOpslag('geen-gemeente', true);
  markeerGemeente();
  try { if (!GEMSCORE.scores.size) berekenGemeenteScores(); zetGemeenteKleuren(); } catch { /* kaart nog niet klaar */ }
  naarPaneelD3();
  try { renderD3(); } catch (e) { console.info('Overzicht zonder gemeente:', e.message); }
  tekenGemeenteOverzicht();
  zetNivo('gemeente');
  vliegNaarProvincie();
  if (typeof eersteKaartKlaar === 'function') eersteKaartKlaar();
}
{
  const basisKies = kiesGemeente;
  kiesGemeente = function (code, ...rest) {
    if (ggStartZonderGemeente()) { geenGemeente(); return Promise.resolve(); }
    if (GG.aan) { GG.aan = false; document.body.classList.remove('geen-gemeente'); tekenGemeenteOverzicht(); }
    if (code) schrijfOpslag('geen-gemeente', false);
    return basisKies.call(this, code, ...rest);
  };
  const basisRender = renderD3;
  renderD3 = function (...a) { const r = basisRender.apply(this, a); if (GG.aan) tekenGemeenteOverzicht(); return r; };
  const basisKleuren = pasKleurenToe;
  pasKleurenToe = function (...a) { const r = basisKleuren.apply(this, a); if (GG.aan) tekenGemeenteOverzicht(); return r; };
  // Wijk en Buurt zonder gemeente: eerst een gemeente kiezen
  const basisTab = klikTab;
  klikTab = function (n) { return basisTab.call(this, !D3.gemeente && (n === 'wijk' || n === 'buurt') ? 'gemeente' : n); };
  const basisNivo = werkNivoBij;
  werkNivoBij = function (...a) {
    const r = basisNivo.apply(this, a);
    if (!D3.gemeente) for (const n of ['wijk', 'buurt']) {
      const tab = nivoTab(n), t = `${NIVO_NAMEN[n]}: kies eerst een gemeente`;
      if (tab && tab.title !== t) tab.title = t;
    }
    return r;
  };
  // 3D: zonder gemeente kiest een klik ergens in een gemeente die gemeente (in 2D doet de kaartklik dat al)
  if (IS3D) new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas).setInputAction(klik => {
    if (!GG.aan) return;
    const plek = viewer.camera.pickEllipsoid(klik.position, viewer.scene.globe.ellipsoid);
    if (!plek) return;
    const c = Cesium.Cartographic.fromCartesian(plek);
    const code = gemeenteVanPunt(Cesium.Math.toDegrees(c.longitude), Cesium.Math.toDegrees(c.latitude));
    if (code) kiesGemeenteNivo(code);
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  document.getElementById('ggOverzicht').addEventListener('click', e => {
    const b = e.target.closest('[data-gemeente]');
    if (b) kiesGemeenteNivo(b.dataset.gemeente);
  });
}

// ---------------------------------------------------------------------
//  8f. Hittestress volgt de tabjes, instellingen op elk niveau (11-12-2026)
//      Het gebied van het tabblad Hittestress: Gemeente = alle buurten, Wijk = de buurten van de wijk,
//      Buurt = die buurt, Woning = de buurt van de woning (hitte is per buurt bekend). Prioriteit en het
//      verschil tussen schaduw en zon blijven over de hele gemeente berekend.
// ---------------------------------------------------------------------
var HITTE_SCOPE = { soort: 'gemeente', code: null, sleutel: '' };
function bepaalHitteScope() {
  const n = NIVO.nu;
  if (n === 'woning') { const b = nivoWoningBuurt(); return b ? { soort: 'woning', code: b.buurtcode } : { soort: 'gemeente', code: null, leeg: 'woning' }; }
  if (n === 'buurt') return UI.buurt ? { soort: 'buurt', code: UI.buurt } : { soort: 'gemeente', code: null, leeg: 'buurt' };
  if (D3.wijk) return { soort: 'wijk', code: D3.wijk };
  return { soort: 'gemeente', code: null };
}
function hitteInScope(b) {
  const s = HITTE_SCOPE;
  if (!b || s.soort === 'gemeente') return true;
  if (s.soort === 'wijk') return b.wijkcode === s.code;
  return b.buurtcode === s.code;
}
function hitteEen() { return HITTE_SCOPE.soort === 'buurt' || HITTE_SCOPE.soort === 'woning'; }
function hitteDeel() { return HITTE_SCOPE.soort !== 'gemeente'; }
function hitteBuurtNaam() { return D3.buurten.find(f => f.properties.buurtcode === HITTE_SCOPE.code)?.properties.buurtnaam || HITTE_SCOPE.code || ''; }
function hitteScopeNaam() {
  const s = HITTE_SCOPE;
  if (s.soort === 'wijk') return wijkMetWoord(wijkNaam(s.code));
  if (s.soort === 'buurt' || s.soort === 'woning') return `Buurt ${hitteBuurtNaam()}`;
  return gemeenteNaam?.(D3.gemeente) || '';
}
// Plek in de gemeente: 1 = warmste (of heetste) buurt
function hittePlek(b, veld) {
  const lijst = D3.buurten.map(f => f.properties).filter(x => x[veld] != null).sort((a, c) => c[veld] - a[veld]);
  const i = lijst.findIndex(x => x.buurtcode === b.buurtcode);
  return i < 0 ? '–' : `${i + 1} van ${lijst.length}`;
}
function werkHitteScopeBij() {
  const s = HITTE_SCOPE, el = document.getElementById('hitteScope');
  document.body.classList.toggle('hitte-een', hitteEen());
  if (!el) return;
  const gem = kortGemeente(gemeenteNaam(D3.gemeente));
  const n = D3.buurten.filter(f => hitteInScope(f.properties)).length;
  let t = '';
  if (s.soort === 'gemeente') t = `De hittecijfers hieronder gaan over gemeente <strong>${esc(gem)}</strong> (${n} buurten). Hitte is per buurt berekend.`
    + (s.leeg === 'buurt' ? ' Kies bovenin bij <strong>Buurt</strong> een buurt voor de cijfers van die buurt.' : '')
    + (s.leeg === 'woning' ? ' Kies een woning (zoek bovenin met de loep of klik op een gebouw) voor de cijfers van de buurt waar die woning ligt.' : '');
  else if (s.soort === 'wijk') t = `De hittecijfers hieronder gaan over <strong>${esc(wijkMetWoord(wijkNaam(s.code)))}</strong> in ${esc(gem)} (${n} ${n === 1 ? 'buurt' : 'buurten'}).`;
  else if (s.soort === 'buurt') t = `De hittecijfers hieronder gaan over buurt <strong>${esc(hitteBuurtNaam())}</strong> in ${esc(gem)}.`;
  else t = `Hitte is per buurt bekend, niet per woning. Daarom staan hieronder de cijfers van buurt <strong>${esc(hitteBuurtNaam())}</strong>, waar <strong>${esc(woningTitel(WONING.uitslag))}</strong> ligt.`;
  if (hitteEen()) {
    const b = D3.buurten.find(f => f.properties.buurtcode === s.code)?.properties;
    if (b?.prioriteit != null) t += ` Prioriteit voor vergroening: <strong>${b.prioriteit}</strong> (plek ${hittePlek(b, 'prioriteit')} in de gemeente).`;
  }
  if (el.innerHTML !== t) el.innerHTML = t;
}
function renderHitteScope() {
  try {
    werkHitteScopeBij();
    renderHitteDirect();
    if (typeof renderPetExtern === 'function') renderPetExtern();
    if (typeof renderVergroening === 'function') renderVergroening();
    if (typeof renderPrioriteit === 'function') renderPrioriteit();
    werkHitteScopeBij();                                // de prioriteit is nu bijgewerkt
  } catch (e) { console.warn('Hittestress per niveau:', e); }
}
function controleerHitteScope(forceer = false) {
  const s = bepaalHitteScope();
  const sleutel = `${D3.gemeente}|${s.soort}|${s.code}|${s.leeg || ''}|${WONING.uitslag ? woningTitel(WONING.uitslag) : ''}`;
  if (!forceer && sleutel === HITTE_SCOPE.sleutel) return;
  HITTE_SCOPE = { ...s, sleutel };
  renderHitteScope();
}
{
  const basisNivo = werkNivoBij;
  werkNivoBij = function (...a) { const r = basisNivo.apply(this, a); controleerHitteScope(); return r; };
  // bij elke nieuwe berekening (andere gemeente, nieuwe hittegegevens) het opschrift en het gebied bijwerken
  const basisRender = renderHitteDirect;
  renderHitteDirect = function (...a) {
    const s = bepaalHitteScope();
    if (s.soort !== HITTE_SCOPE.soort || s.code !== HITTE_SCOPE.code) { controleerHitteScope(); return; }
    const r = basisRender.apply(this, a);
    werkHitteScopeBij();
    return r;
  };
  // een gekozen tabje laat het tabblad Hittestress staan (alleen vanaf Databronnen naar 3-30-300)
  naarPaneelD3 = function () {
    toonDashboard();
    const tab = document.getElementById('tab-d3'), hitte = document.getElementById('tab-hitte');
    if (hitte && hitte.getAttribute('aria-selected') === 'true') return;
    if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
  };
  // een gekozen woning rekent opnieuw als de norm verandert (Groen vanaf deed dat al)
  const basisHerbereken = herbereken;
  herbereken = function (...a) {
    const r = basisHerbereken.apply(this, a);
    const u = WONING.uitslag;
    if (u?.vooraf && u.norm && ['bomen', 'kroon', 'park'].some(k => u.norm[k] !== D3.norm[k])) {
      u.norm = { ...D3.norm };
      voorafUitslag(u);
      tekenWoning();
      renderWoning();
    }
    return r;
  };
}


document.getElementById('dashDisclaimer').textContent = DISCLAIMER_KORT;
startD3();

// =====================================================================
//  8j. Openbare versie zonder de 3 en de 30 (17-12-2026 c)
//  Los geopend (bijvoorbeeld via Teams) haalt het dashboard de openbare gegevens uit de
//  GitHub-repository. Daarin zitten de 3 en de 30 niet, omdat die uit bronnen komen die niet
//  openbaar zijn (bomenregister van NEO, BKB 2024). Herkenbaar aan metadata.openbare_versie. Dan:
//   a. staat er een melding in het dashboard, onder de legenda en in het gemeentenoverzicht,
//   b. vervalt de totaalscore, en daarmee de kleur van de gemeenten die erop is gebaseerd,
//   c. kleuren de buurten op de 300 en zijn de vinkjes voor de 3 en de 30 uitgezet,
//   d. toont de lijst met de laagste buurten de 300,
//   e. staat bij een woning en bij de isochroon van 15 minuten dat dit niet in de openbare versie zit.
//  Met de volledige gegevens (de map data/ naast het bestand) verandert er niets.
// =====================================================================
var OPENBAAR = !!(VOORAF_DATA && VOORAF_DATA.metadata && VOORAF_DATA.metadata.openbare_versie);
const OPENBAAR_MELDING = 'De 3 en de 30 zitten niet in deze openbare versie, omdat ze uit bronnen komen die niet openbaar zijn. ' +
  'Je ziet alleen de 300 en er is geen totaalscore. De volledige cijfers staan in het dashboard op de server van de provincie.';
if (OPENBAAR) {
  document.body.classList.add('openbare-versie');
  document.head.insertAdjacentHTML('beforeend', `<style id="stijl-openbaar">
    .openbare-melding { margin: 6px 0 10px; padding: 8px 10px; border-radius: 6px; background: #fff4ce; border: 1px solid #d9b84a; color: #3d3100; font-size: 13px; line-height: 1.45; }
    .openbare-legenda { margin-top: 4px; font-size: 12px; color: #5a4a00; }
    body.openbare-versie #d3VerdelingSectie, body.openbare-versie #hitteSpreidingSectie, body.openbare-versie .bk-score,
    body.openbare-versie .gn-legenda, body.openbare-versie .gg-legenda, body.openbare-versie #ggOverzicht > p.klein,
    body.openbare-versie .gg-tabel th:nth-child(3), body.openbare-versie .gg-tabel td:nth-child(3),
    body.openbare-versie .stip[title^="gemiddelde groenscore"], body.openbare-versie .openbaar-weg { display: none !important; }
  </style>`);
  const melding = (id) => `<div class="openbare-melding" role="note" id="${id}"><strong>Openbare versie.</strong> ${OPENBAAR_MELDING}</div>`;

  // b. geen totaalscore
  const basisScore = bereken330300;
  bereken330300 = function () { const r = basisScore.apply(this, arguments); if (r) r.totaal = null; return r; };

  // c. de buurten kleuren op de 300, de 3 en de 30 kunnen niet aan
  const alleen300 = () => {
    if (D3.onderdelen.bomen || D3.onderdelen.kroon || !D3.onderdelen.park) {
      D3.onderdelen = Object.assign({}, D3.onderdelen, { bomen: false, kroon: false, park: true });
      if (['totaal', 'selectie', 'bomen', 'kroon'].includes(D3.kleurOp) || !D3.kleurOp) {
        D3.kleurOp = 'park';
        const keuze = document.getElementById('d3KleurOp');
        if (keuze) keuze.value = 'park';
      }
      return true;
    }
    return false;
  };
  const vinkjes = () => {
    for (const k of ['bomen', 'kroon']) {
      const box = D3_LAAG_VINKJES.get(k);
      if (!box) continue;
      box.checked = false; box.disabled = true;
      const rij = box.closest('label') || box.parentElement;
      if (rij) { rij.title = 'Niet beschikbaar in de openbare versie'; rij.style.opacity = '0.55'; }
    }
  };
  alleen300();

  // d. de laagste buurten op de 300
  const laagste300 = () => {
    const el = document.getElementById('d3Laagste');
    if (!el || !D3.resultaten) return;
    const lijst = gefilterdeBuurten().map(f => ({ b: f.properties, r: D3.resultaten.get(f.properties.buurtcode) }))
      .filter(x => x.r?.pct300 != null && (x.b.inwoners || 0) > 0)
      .sort((a, b) => a.r.pct300 - b.r.pct300).slice(0, 8);
    el.innerHTML = lijst.length
      ? `<table class="dashTabel"><tr><th>Buurt</th><th class="getal">Inwoners</th><th class="getal">300</th></tr>${lijst.map(x =>
          `<tr><td><button class="linkknop" data-buurt="${esc(x.b.buurtcode)}">${esc(x.b.buurtnaam)}</button></td>
           <td class="getal">${x.b.inwoners != null ? getal(x.b.inwoners) : ''}</td>
           <td class="getal"><span class="stip" style="background:${schaalKleur(x.r.pct300 / 100)}"></span>${dec(x.r.pct300, 0)}%</td></tr>`).join('')}</table>`
      : '<p class="leeg">Nog geen buurten</p>';
    const kop = document.querySelector('#d3LaagsteSectie > summary');
    if (kop && !kop.dataset.openbaar) { kop.dataset.openbaar = '1'; kop.firstChild.textContent = 'Buurten met de laagste 300 '; }
  };

  // e. bij een woning: zeggen waarom de 3 en de 30 ontbreken
  const GEEN_WONINGEN = 'de vooraf berekende woningen van deze gemeente zijn niet gevonden';
  const NIET_OPENBAAR = 'Niet in de openbare versie: dit komt uit bronnen die niet openbaar zijn.';
  const basisWoningHtml = woningHtml;
  woningHtml = function () {
    return String(basisWoningHtml.apply(this, arguments))
      .replace('Voor deze plek zijn geen vooraf berekende gegevens (geen pand met woningen).', NIET_OPENBAAR)
      .replace('Voor deze plek zijn geen vooraf berekende gegevens.', NIET_OPENBAAR);
  };

  // a. melding in het dashboard, onder de legenda en in het gemeentenoverzicht. Daarnaast wat over de totaalscore gaat verbergen.
  const bijwerken = () => {
    const inhoud = document.getElementById('dashInhoud');
    if (inhoud && !document.getElementById('openbareMelding')) inhoud.insertAdjacentHTML('afterbegin', melding('openbareMelding'));
    const kop = document.getElementById('kaartLegendaKop');
    if (kop && !document.getElementById('openbareLegenda'))
      kop.insertAdjacentHTML('afterend', '<div class="openbare-legenda" id="openbareLegenda">Openbare versie: alleen de 300, zonder de 3 en de 30.</div>');
    const leg = document.getElementById('kaartLegenda');
    if (leg) {
      const w = document.createTreeWalker(leg, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.textContent.includes(GEEN_WONINGEN)) w.currentNode.textContent = w.currentNode.textContent.replace(GEEN_WONINGEN, 'niet in de openbare versie');
    }
    for (const kpi of document.querySelectorAll('#d3Kpis .kpi'))
      if (kpi.querySelector('.label')?.textContent === 'Totaalscore') kpi.classList.add('openbaar-weg');
    for (const th of document.querySelectorAll('th, td'))
      if (/^Groenscore \(totaal\)/.test(th.textContent) && th.parentElement?.tagName === 'TR') th.parentElement.classList.add('openbaar-weg');
    for (const s of document.querySelectorAll('details > summary'))
      if (/^Groenscore tegenover/.test(s.textContent)) s.parentElement.classList.add('openbaar-weg');
    vinkjes();
  };
  const basisRenderOpenbaar = renderD3;
  renderD3 = function () {
    const veranderd = alleen300();
    const r = basisRenderOpenbaar.apply(this, arguments);
    try { laagste300(); bijwerken(); } catch (e) { console.info('Openbare versie:', e.message); }
    if (veranderd) { try { syncD3Lagen(); if (typeof kleurBuurten === 'function') kleurBuurten(); } catch { /* kaart nog niet klaar */ } }
    return r;
  };
  const basisOverzicht = tekenGemeenteOverzicht;
  tekenGemeenteOverzicht = function () {
    const r = basisOverzicht.apply(this, arguments);
    const el = document.getElementById('ggOverzicht');
    if (el && !el.hidden && !el.querySelector('.openbare-melding')) {
      const p = el.querySelector('p');
      if (p) p.textContent = p.textContent.replace(/Op de kaart heeft elke gemeente de kleur van haar groenscore tegenover de andere gemeenten\.\s*/, '');
      el.querySelector('h3')?.insertAdjacentHTML('afterend', melding('openbareMeldingGG'));
    }
    return r;
  };
  if (typeof werkKaartLegendaBij === 'function') {
    const basisLegenda = werkKaartLegendaBij;
    werkKaartLegendaBij = function () { const r = basisLegenda.apply(this, arguments); try { bijwerken(); } catch { /* nog niet klaar */ } return r; };
  }
  // wolkjes en het buurtkaartje komen later in beeld: kort daarna nog eens bijwerken
  new MutationObserver(() => { if (!bijwerken.gepland) { bijwerken.gepland = true; requestAnimationFrame(() => { bijwerken.gepland = false; try { bijwerken(); } catch { /* */ } }); } })
    .observe(document.body, { childList: true, subtree: true });
}
