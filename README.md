# ART33 Gallery

De collectie, werkpagina’s, formulieren en uitleg zijn beschikbaar in het Nederlands en Engels. Nieuwe bezoekers starten in het Nederlands. De knop NL / EN onthoudt de taalkeuze in een cookie.

## Je eigen collectie

Vervang vóór publicatie de negen fictieve voorbeelden, de prijzen en de voorbeeldteksten. De schilderijen, de foto van de lijstenmaker, het interieur en het woordmerk zijn gemaakt met de ingebouwde beeldgenerator. De prompts staan in [IMAGE-PROMPTS.md](IMAGE-PROMPTS.md).

1. Neem een rechte foto van alleen het schilderij. De website voegt zelf de lijst toe en toont een impressie in een woonkamer. De weergave in de kamer is een benadering.
2. Maak de grote en kleine afbeelding met `npm run artwork -- "/pad/naar/foto.jpg" rode-stad`. Gebruik voor elk werk een unieke naam met kleine letters, cijfers en streepjes. De bestanden komen in `public/images`. Het script overschrijft geen bestaande foto's.
3. Kopieer in [lib/collection.ts](lib/collection.ts) één vermelding bovenaan de lijst en vul de gegevens in. De `slug` moet gelijk zijn aan de gekozen naam, bijvoorbeeld `rode-stad`. De volgorde in dit bestand bepaalt welke werken als nieuwste verschijnen.
4. Vul breedte en hoogte in centimeters in. Gebruik voor `buy` de koopprijs en voor `rent` het maandbedrag, beide in hele euro’s. Onder `nl` staan de Nederlandse teksten. De kunstenaar en de titel blijven in beide talen gelijk.
5. Met `focus` bepaal je het middelpunt van de detailopname in procenten vanaf links en boven. Met `wall` kies je de muurkleur.
6. Stel per werk de `status` in. Gebruik `available` voor beschikbaar, `rented` voor verhuurd of `sold` voor verkocht. Een aanvraag wijzigt de status niet automatisch. Zodra een huurperiode voorbij is, kun je het werk weer op `available` zetten.

De tekst over de galerie, de lijst en de voorwaarden staat in [lib/i18n.ts](lib/i18n.ts). Controleer of die aansluit bij je werkwijze.

## Huur en beschikbaarheid

Bij beschikbare werken ziet de bezoeker de koopprijs en de standaard maandhuur. Bij verhuurde werken kan de bezoeker vragen wanneer het werk terugkomt. Bij verkochte werken kan de bezoeker naar vergelijkbare kunst vragen. De website controleert bij elke aanvraag of de status nog klopt.

De huurder kan 1, 3, 6 of 12 maanden kiezen of via ‘Andere periode’ zelf een aantal maanden invoeren. De korting geldt vanaf de eerste maand voor de hele periode. De website rondt het maandbedrag af op centen en vermenigvuldigt dit met de looptijd.

| Huurperiode | Korting |
| --- | --- |
| 1–2 maanden | 0% |
| 3–5 maanden | 5% |
| 6–11 maanden | 10% |
| Vanaf 12 maanden | 15% |

Huuraanvragen bevatten de gewenste duur, de eventuele startdatum, de korting, het maandbedrag, de besparing en de totale huurprijs. De berekening staat in [lib/rental.ts](lib/rental.ts). Met `npm test` controleer je de staffels.

## Aanvragen

Elke aanvraag wordt als apart bestand opgeslagen in de afgeschermde projectmap `.data/enquiries`. In Finder kun je deze map openen met Cmd + Shift + G en het volledige pad naar de map. Naast de naam en het e-mailadres kan de bezoeker een telefoonnummer opgeven. Aanvragen voor een werk bevatten ook de gekozen optie, de status, de taal en de titel. Alleen na het opslaan ziet de bezoeker een ontvangstbevestiging.

Je neemt zelf contact op via het opgegeven e-mailadres. De site verstuurt geen automatische e-mail en verwerkt geen betalingen. Bij hosting heeft de website een schrijfbare, blijvende opslaglocatie nodig. Met `ART33_INBOX` kun je een andere privémap buiten `public` aanwijzen.

## Lokaal bekijken

Gebruik Node.js 24 en installeer de pakketten met `npm ci` op een nieuwe computer.

- Met `npm run dev -- --hostname 127.0.0.1` zie je wijzigingen direct op [deze Mac](http://127.0.0.1:3000).
- Met `npm run check` controleer je de types. Met `npm run build` bouw je de versie voor bezoekers.
- Voor een voorbeeld op je eigen netwerk gebruik je na de build `npm run start -- --hostname <lokaal-IP-adres> --port 3001`. Vervang de tekst tussen punthaken, inclusief de punthaken, door het lokale IP-adres van de Mac. Open op je telefoon `http://<lokaal-IP-adres>:3001`. Laat de Mac aan staan.
- Stop de netwerkversie met Ctrl + C voordat je deze opnieuw bouwt en start. Een nieuwe build bevat de laatste wijzigingen.
