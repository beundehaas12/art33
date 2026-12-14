# ART33 Gallery

De collectie, werkpagina’s, formulieren en uitleg zijn beschikbaar in het Nederlands en Engels. Nieuwe bezoekers starten in het Nederlands. De knop NL / EN onthoudt de taalkeuze in een cookie.

## Je eigen collectie

Werken, huurstaffels, aanvragen en alle teksten van de site beheer je op `/admin`. Onder Pages staan de collectie, het verhaal, de vragenlijst en de pagina’s over privacy, cookies en voorwaarden. Maak in Supabase één gebruiker aan en zet openbare registratie uit. Het eerste account dat inlogt, wordt de eigenaar.

Je kunt een werk zonder foto als concept opslaan. Voor publicatie heb je Nederlandse en Engelse tekst en minstens één foto nodig. Voeg per schilderij maximaal twaalf foto’s toe. De eerste foto komt in de collectie. Fotografeer daarvoor het hele werk met de lijst. Sleep de beelden in de gewenste volgorde of gebruik de pijlen. Met ‘Set cover’ kies je de eerste foto en met ‘Frame detail’ markeer je een close-up van de lijst. Vul desgewenst materiaal en afwerking in beide talen in.

De negen voorbeeldwerken hebben tijdelijke lijstbeelden. Zodra je eigen foto’s toevoegt of de lijstgegevens invult, vervallen de voorbeeldlijsten. Verwijder bij het vervangen ook het oorspronkelijke voorbeeldschilderij als je het niet meer wilt tonen. De site toont je eigen foto’s zonder een lijst toe te voegen.

De fotovolgorde staat in `work_images.sort` uit [migratie 0005](supabase/migrations/0005_work_photos.sql). De optionele lijstgegevens en het bestandspad van de detailfoto staan samen met de beschrijving in `work_copy.description` in het formaat `art33/work/v1`. Bestaande beschrijvingen in gewone tekst blijven werken.

Zet de status op `available`, `rented` of `sold`. Een aanvraag wijzigt de status niet. Bij een verhuurd werk kun je de terugkomstdatum invullen. Die datum is alleen in het beheer zichtbaar.

Tekst die je onder Pages opslaat staat meteen op de site. Privacy, cookies en voorwaarden blijven verborgen tot je beide talen publiceert. De huurprijs in een aanvraag volgt de staffels onder Rental pricing. De tekst van de huurvraag bewerk je zelf in de vragenlijst.

## Huur en beschikbaarheid

Bij beschikbare werken ziet de bezoeker de koopprijs en de standaard maandhuur. Bij verhuurde werken kan de bezoeker vragen wanneer het werk terugkomt. Bij verkochte werken kan de bezoeker naar vergelijkbare kunst vragen. De website controleert bij elke aanvraag of de status nog klopt.

De huurder kiest een van de staffels uit het beheer, of via ‘Andere periode’ zelf een aantal maanden. De korting geldt voor de hele periode. De afronding staat ook in het beheer. De beginwaarden zijn: tot op de cent, normaal afgerond, één keer per maand, en daarna vermenigvuldigd met het aantal maanden.

| Huurperiode | Korting |
| --- | --- |
| 1–2 maanden | 0% |
| 3–5 maanden | 5% |
| 6–11 maanden | 10% |
| Vanaf 12 maanden | 15% |

Huuraanvragen bevatten de gewenste duur, de eventuele startdatum, de korting, het maandbedrag, de besparing, de totale huurprijs en de afronding van dat moment. De berekening staat in [lib/rental.ts](lib/rental.ts). Met `npm test` controleer je de staffels.

## Aanvragen

Elke aanvraag komt in het beheer onder Enquiries. Naast de naam en het e-mailadres kan de bezoeker een telefoonnummer opgeven. Aanvragen voor een werk bevatten ook de gekozen optie, de status, de taal, de titel en de prijs op het moment van versturen. Alleen na het opslaan ziet de bezoeker een ontvangstbevestiging.

Je neemt zelf contact op via het opgegeven e-mailadres. De site verstuurt geen automatische e-mail en verwerkt geen betalingen. Een aanvraag verwijder je in het beheer als iemand daarom vraagt.

## Lokaal bekijken

Gebruik Node.js 24 en installeer de pakketten met `npm ci` op een nieuwe computer.

- Met `npm run dev -- --hostname 127.0.0.1` zie je wijzigingen direct op [deze Mac](http://127.0.0.1:3000).
- Met `npm run check` controleer je de types. Met `npm run build` bouw je de versie voor bezoekers.
- Voor een voorbeeld op je eigen netwerk gebruik je na de build `npm run start -- --hostname <lokaal-IP-adres> --port 3001`. Vervang de tekst tussen punthaken, inclusief de punthaken, door het lokale IP-adres van de Mac. Open op je telefoon `http://<lokaal-IP-adres>:3001`. Laat de Mac aan staan.
- Stop de netwerkversie met Ctrl + C voordat je deze opnieuw bouwt en start. Een nieuwe build bevat de laatste wijzigingen.
