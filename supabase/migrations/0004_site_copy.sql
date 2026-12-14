-- Site text and the question list. Safe to run again: existing edits are left as they are.

create table if not exists public.site_copy (
  key text not null check (key ~ '^[a-z][a-zA-Z0-9]*(\.[0-9]+)?$'),
  locale text not null check (locale in ('nl', 'en')),
  value text not null check (char_length(btrim(value)) > 0 and char_length(value) <= 12000),
  primary key (key, locale)
);

create table if not exists public.faq (
  sort int primary key check (sort between 1 and 40),
  question_nl text not null check (char_length(btrim(question_nl)) > 0),
  answer_nl text not null check (char_length(btrim(answer_nl)) > 0),
  question_en text not null check (char_length(btrim(question_en)) > 0),
  answer_en text not null check (char_length(btrim(answer_en)) > 0)
);

create or replace function public.save_site_copy(rows jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  item_key text;
  item_locale text;
  item_value text;
begin
  if not public.is_gallery_owner() then
    raise exception 'Not allowed';
  end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) = 0 or jsonb_array_length(rows) > 400 then
    raise exception 'Both languages need this text';
  end if;
  for item in select value from jsonb_array_elements(rows)
  loop
    item_key := item->>'key';
    item_locale := item->>'locale';
    item_value := btrim(item->>'value');
    if item_key is null or item_key !~ '^[a-z][a-zA-Z0-9]*(\.[0-9]+)?$'
       or item_locale not in ('nl', 'en')
       or item_value is null or char_length(item_value) = 0 or char_length(item_value) > 12000 then
      raise exception 'Both languages need this text';
    end if;
    insert into public.site_copy (key, locale, value)
    values (item_key, item_locale, item_value)
    on conflict (key, locale) do update set value = excluded.value;
  end loop;
end;
$$;

create or replace function public.save_questions(p_guide_nl text, p_guide_en text, rows jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  total int;
begin
  if not public.is_gallery_owner() then
    raise exception 'Not allowed';
  end if;
  if char_length(btrim(p_guide_nl)) = 0 or char_length(btrim(p_guide_en)) = 0 then
    raise exception 'Both languages need the heading';
  end if;
  if jsonb_typeof(rows) <> 'array' or jsonb_array_length(rows) > 40 then
    raise exception 'Both languages need a question and an answer';
  end if;
  total := jsonb_array_length(rows);
  for item in select value from jsonb_array_elements(rows)
  loop
    if char_length(btrim(item->>'question_nl')) = 0 or char_length(btrim(item->>'answer_nl')) = 0
       or char_length(btrim(item->>'question_en')) = 0 or char_length(btrim(item->>'answer_en')) = 0
       or char_length(item->>'question_nl') > 12000 or char_length(item->>'answer_nl') > 12000
       or char_length(item->>'question_en') > 12000 or char_length(item->>'answer_en') > 12000 then
      raise exception 'Both languages need a question and an answer';
    end if;
  end loop;
  insert into public.site_copy (key, locale, value) values
    ('guide', 'nl', btrim(p_guide_nl)),
    ('guide', 'en', btrim(p_guide_en))
  on conflict (key, locale) do update set value = excluded.value;
  delete from public.faq;
  if total > 0 then
    insert into public.faq (sort, question_nl, answer_nl, question_en, answer_en)
    select ordinality::int, btrim(value->>'question_nl'), btrim(value->>'answer_nl'), btrim(value->>'question_en'), btrim(value->>'answer_en')
    from jsonb_array_elements(rows) with ordinality;
  end if;
end;
$$;

alter table public.site_copy enable row level security;
alter table public.faq enable row level security;
drop policy if exists site_copy_read on public.site_copy;
drop policy if exists faq_read on public.faq;
create policy site_copy_read on public.site_copy for select to anon, authenticated using (true);
create policy faq_read on public.faq for select to anon, authenticated using (true);

revoke all on public.site_copy, public.faq from anon, authenticated;
grant select on public.site_copy, public.faq to anon, authenticated;
revoke all on function public.save_site_copy(jsonb) from public;
revoke all on function public.save_questions(text, text, jsonb) from public;
grant execute on function public.save_site_copy(jsonb) to authenticated;
grant execute on function public.save_questions(text, text, jsonb) to authenticated;

insert into public.site_copy (key, locale, value) values
  ($copy$title$copy$, 'nl', $copy$De collectie$copy$),
  ($copy$title$copy$, 'en', $copy$The collection$copy$),
  ($copy$intro$copy$, 'nl', $copy$Handgeschilderde kunst uit de hele wereld.$copy$),
  ($copy$intro$copy$, 'en', $copy$Hand-painted originals from around the world.$copy$),
  ($copy$framed$copy$, 'nl', $copy$Voor elk origineel een lijst op maat.$copy$),
  ($copy$framed$copy$, 'en', $copy$A custom frame for every piece.$copy$),
  ($copy$buyRent$copy$, 'nl', $copy$Te koop of te huur$copy$),
  ($copy$buyRent$copy$, 'en', $copy$Available to buy or rent$copy$),
  ($copy$explore$copy$, 'nl', $copy$Bekijk de collectie$copy$),
  ($copy$explore$copy$, 'en', $copy$Explore collection$copy$),
  ($copy$collection$copy$, 'nl', $copy$Collectie$copy$),
  ($copy$collection$copy$, 'en', $copy$Collection$copy$),
  ($copy$craftTitle$copy$, 'nl', $copy$Van elk werk is er één$copy$),
  ($copy$craftTitle$copy$, 'en', $copy$One of a kind$copy$),
  ($copy$originals$copy$, 'nl', $copy$We kiezen alleen handgeschilderde originelen. In onze collectie vind je geen prints, reproducties of massaproductie.$copy$),
  ($copy$originals$copy$, 'en', $copy$We choose only hand-painted originals. You’ll never find prints, reproductions or mass-produced art in our collection.$copy$),
  ($copy$customFrame$copy$, 'nl', $copy$Samen met onze ervaren lokale lijstenmaker kiezen we elk detail van de lijst, tot aan het smalle randje schaduw tussen het hout en het doek.$copy$),
  ($copy$customFrame$copy$, 'en', $copy$Together with our experienced local framer, we choose every detail of the frame, right down to the sliver of shadow between the wood and the canvas.$copy$),
  ($copy$meta$copy$, 'nl', $copy$Koop of huur unieke, handgeschilderde kunst uit de hele wereld. Samen met onze ervaren lokale lijstenmaker kiezen we voor elk origineel een lijst op maat.$copy$),
  ($copy$meta$copy$, 'en', $copy$Buy or rent one-of-a-kind, hand-painted originals from artists around the world. We choose a custom frame for each painting with our experienced local framer.$copy$),
  ($copy$none$copy$, 'nl', $copy$Geen werken gevonden met deze filters$copy$),
  ($copy$none$copy$, 'en', $copy$No works match these filters$copy$),
  ($copy$clear$copy$, 'nl', $copy$Filters wissen$copy$),
  ($copy$clear$copy$, 'en', $copy$Clear filters$copy$),
  ($copy$allWorks$copy$, 'nl', $copy$Alle werken$copy$),
  ($copy$allWorks$copy$, 'en', $copy$All works$copy$),
  ($copy$shortAll$copy$, 'nl', $copy$Alles$copy$),
  ($copy$shortAll$copy$, 'en', $copy$All works$copy$),
  ($copy$allArtists$copy$, 'nl', $copy$Alle kunstenaars$copy$),
  ($copy$allArtists$copy$, 'en', $copy$All artists$copy$),
  ($copy$artist$copy$, 'nl', $copy$Kunstenaar$copy$),
  ($copy$artist$copy$, 'en', $copy$Artist$copy$),
  ($copy$shortArtist$copy$, 'nl', $copy$Maker$copy$),
  ($copy$shortArtist$copy$, 'en', $copy$Artist$copy$),
  ($copy$allSizes$copy$, 'nl', $copy$Alle formaten$copy$),
  ($copy$allSizes$copy$, 'en', $copy$All sizes$copy$),
  ($copy$size$copy$, 'nl', $copy$Formaat$copy$),
  ($copy$size$copy$, 'en', $copy$Size$copy$),
  ($copy$shortSize$copy$, 'nl', $copy$Maat$copy$),
  ($copy$shortSize$copy$, 'en', $copy$Size$copy$),
  ($copy$sizes.0$copy$, 'nl', $copy$Klein$copy$),
  ($copy$sizes.0$copy$, 'en', $copy$Small$copy$),
  ($copy$under80$copy$, 'nl', $copy$Tot en met 80 cm$copy$),
  ($copy$under80$copy$, 'en', $copy$Up to 80 cm$copy$),
  ($copy$sizes.1$copy$, 'nl', $copy$Middelgroot$copy$),
  ($copy$sizes.1$copy$, 'en', $copy$Medium$copy$),
  ($copy$midSize$copy$, 'nl', $copy$81–100 cm$copy$),
  ($copy$midSize$copy$, 'en', $copy$81–100 cm$copy$),
  ($copy$sizes.2$copy$, 'nl', $copy$Groot$copy$),
  ($copy$sizes.2$copy$, 'en', $copy$Large$copy$),
  ($copy$over100$copy$, 'nl', $copy$Groter dan 100 cm$copy$),
  ($copy$over100$copy$, 'en', $copy$Over 100 cm$copy$),
  ($copy$longest$copy$, 'nl', $copy$Langste zijde$copy$),
  ($copy$longest$copy$, 'en', $copy$Longest side$copy$),
  ($copy$allPrices$copy$, 'nl', $copy$Alle prijzen$copy$),
  ($copy$allPrices$copy$, 'en', $copy$All prices$copy$),
  ($copy$price$copy$, 'nl', $copy$Prijs$copy$),
  ($copy$price$copy$, 'en', $copy$Price$copy$),
  ($copy$under$copy$, 'nl', $copy$Onder$copy$),
  ($copy$under$copy$, 'en', $copy$Under$copy$),
  ($copy$over$copy$, 'nl', $copy$Boven$copy$),
  ($copy$over$copy$, 'en', $copy$Over$copy$),
  ($copy$or$copy$, 'nl', $copy$of$copy$),
  ($copy$or$copy$, 'en', $copy$or$copy$),
  ($copy$monthly$copy$, 'nl', $copy$/mnd$copy$),
  ($copy$monthly$copy$, 'en', $copy$/mo$copy$),
  ($copy$month$copy$, 'nl', $copy$maand$copy$),
  ($copy$month$copy$, 'en', $copy$month$copy$),
  ($copy$sort$copy$, 'nl', $copy$Sorteren$copy$),
  ($copy$sort$copy$, 'en', $copy$Sort$copy$),
  ($copy$newest$copy$, 'nl', $copy$Nieuwste eerst$copy$),
  ($copy$newest$copy$, 'en', $copy$Newest first$copy$),
  ($copy$ascending$copy$, 'nl', $copy$Prijs van laag naar hoog$copy$),
  ($copy$ascending$copy$, 'en', $copy$Price low to high$copy$),
  ($copy$descending$copy$, 'nl', $copy$Prijs van hoog naar laag$copy$),
  ($copy$descending$copy$, 'en', $copy$Price high to low$copy$),
  ($copy$artistSort$copy$, 'nl', $copy$Kunstenaar A–Z$copy$),
  ($copy$artistSort$copy$, 'en', $copy$Artist A–Z$copy$),
  ($copy$grid$copy$, 'nl', $copy$Rasterweergave$copy$),
  ($copy$grid$copy$, 'en', $copy$Grid view$copy$),
  ($copy$list$copy$, 'nl', $copy$Lijstweergave$copy$),
  ($copy$list$copy$, 'en', $copy$List view$copy$),
  ($copy$work$copy$, 'nl', $copy$werk$copy$),
  ($copy$work$copy$, 'en', $copy$work$copy$),
  ($copy$works$copy$, 'nl', $copy$werken$copy$),
  ($copy$works$copy$, 'en', $copy$works$copy$),
  ($copy$about$copy$, 'nl', $copy$Over ART33$copy$),
  ($copy$about$copy$, 'en', $copy$About us$copy$),
  ($copy$aboutTitle$copy$, 'nl', $copy$Over ART33$copy$),
  ($copy$aboutTitle$copy$, 'en', $copy$About ART33$copy$),
  ($copy$story$copy$, 'nl', $copy$Over de hele wereld zoeken we naar unieke, handgeschilderde werken. Wat ons raakt, is de hand van de maker. Je ziet die in de verf die opbolt aan het einde van een penseelstreek of in een potloodlijn die nog net door de kleur heen schemert.

De juiste lijst laat je die details zien. Daarom werken we samen met een lokale lijstenmaker met jarenlange ervaring. In het atelier houden we verschillende profielen langs het doek. We kijken naar de tint van het hout, de breedte van de rand en de schaduw die op het werk valt.

Een paar millimeter kan al het verschil maken. Als alles klopt, maakt onze lijstenmaker de lijst op maat voor dat ene schilderij. De lijst is inbegrepen, of je het werk nu koopt of huurt.$copy$),
  ($copy$story$copy$, 'en', $copy$We search the world for hand-painted originals. What draws us in is the artist’s touch. You can see it in a ridge of paint at the end of a brushstroke or a pencil line just visible beneath the colour.

The right frame helps you notice those details. We work with a local framer who brings years of experience to each piece. Together we hold different profiles against the canvas, looking at the tone of the wood, the width of the edge and the shadow it casts.

A few millimetres can make all the difference. Once we’ve found the right balance, our framer makes the frame for that painting alone. It’s included whether you buy or rent.$copy$),
  ($copy$workshop$copy$, 'nl', $copy$Een lokale lijstenmaker zet een zwarte lijst om een beschilderd doek$copy$),
  ($copy$workshop$copy$, 'en', $copy$A local framer fitting a black frame to a painted canvas$copy$),
  ($copy$framing$copy$, 'nl', $copy$Zo kiezen we de lijst$copy$),
  ($copy$framing$copy$, 'en', $copy$How we choose the frame$copy$),
  ($copy$contact$copy$, 'nl', $copy$Neem contact op$copy$),
  ($copy$contact$copy$, 'en', $copy$Get in touch$copy$),
  ($copy$guide$copy$, 'nl', $copy$Hoe het werkt$copy$),
  ($copy$guide$copy$, 'en', $copy$How it works$copy$),
  ($copy$back$copy$, 'nl', $copy$Terug naar de collectie$copy$),
  ($copy$back$copy$, 'en', $copy$Back to collection$copy$),
  ($copy$by$copy$, 'nl', $copy$van$copy$),
  ($copy$by$copy$, 'en', $copy$by$copy$),
  ($copy$gallery$copy$, 'nl', $copy$Afbeeldingen van het werk$copy$),
  ($copy$gallery$copy$, 'en', $copy$Artwork gallery$copy$),
  ($copy$views.0$copy$, 'nl', $copy$Ingelijst$copy$),
  ($copy$views.0$copy$, 'en', $copy$Framed$copy$),
  ($copy$views.1$copy$, 'nl', $copy$In de woonkamer$copy$),
  ($copy$views.1$copy$, 'en', $copy$In a room$copy$),
  ($copy$views.2$copy$, 'nl', $copy$Detail$copy$),
  ($copy$views.2$copy$, 'en', $copy$Close-up$copy$),
  ($copy$views.3$copy$, 'nl', $copy$Doek$copy$),
  ($copy$views.3$copy$, 'en', $copy$Canvas$copy$),
  ($copy$expand$copy$, 'nl', $copy$Volledig scherm$copy$),
  ($copy$expand$copy$, 'en', $copy$View full screen$copy$),
  ($copy$prev$copy$, 'nl', $copy$Vorige afbeelding$copy$),
  ($copy$prev$copy$, 'en', $copy$Previous image$copy$),
  ($copy$next$copy$, 'nl', $copy$Volgende afbeelding$copy$),
  ($copy$next$copy$, 'en', $copy$Next image$copy$),
  ($copy$of$copy$, 'nl', $copy$van$copy$),
  ($copy$of$copy$, 'en', $copy$of$copy$),
  ($copy$available$copy$, 'nl', $copy$Beschikbaar$copy$),
  ($copy$available$copy$, 'en', $copy$Available$copy$),
  ($copy$year$copy$, 'nl', $copy$Jaar$copy$),
  ($copy$year$copy$, 'en', $copy$Year$copy$),
  ($copy$medium$copy$, 'nl', $copy$Techniek$copy$),
  ($copy$medium$copy$, 'en', $copy$Medium$copy$),
  ($copy$frame$copy$, 'nl', $copy$Lijst$copy$),
  ($copy$frame$copy$, 'en', $copy$Frame$copy$),
  ($copy$frameText$copy$, 'nl', $copy$Matzwart hout, op maat gemaakt$copy$),
  ($copy$frameText$copy$, 'en', $copy$Made to measure in matte black wood$copy$),
  ($copy$originality$copy$, 'nl', $copy$Origineel$copy$),
  ($copy$originality$copy$, 'en', $copy$Original$copy$),
  ($copy$handPainted$copy$, 'nl', $copy$Handgeschilderd, uniek exemplaar$copy$),
  ($copy$handPainted$copy$, 'en', $copy$Hand-painted, one of a kind$copy$),
  ($copy$availability$copy$, 'nl', $copy$Beschikbaarheid$copy$),
  ($copy$availability$copy$, 'en', $copy$Availability$copy$),
  ($copy$rented$copy$, 'nl', $copy$Verhuurd$copy$),
  ($copy$rented$copy$, 'en', $copy$Rented$copy$),
  ($copy$sold$copy$, 'nl', $copy$Verkocht$copy$),
  ($copy$sold$copy$, 'en', $copy$Sold$copy$),
  ($copy$rentedNote$copy$, 'nl', $copy$Dit werk is nu verhuurd. Vraag ons gerust wanneer het weer beschikbaar is.$copy$),
  ($copy$rentedNote$copy$, 'en', $copy$This painting is currently rented. Get in touch and we’ll let you know when it’s available again.$copy$),
  ($copy$soldNote$copy$, 'nl', $copy$Dit werk is verkocht. Vertel ons wat je erin aanspreekt, dan zoeken we samen naar een werk dat bij je past.$copy$),
  ($copy$soldNote$copy$, 'en', $copy$This original has sold. Tell us what caught your eye and we’ll suggest other works you might like.$copy$),
  ($copy$rentedButton$copy$, 'nl', $copy$Vraag naar beschikbaarheid$copy$),
  ($copy$rentedButton$copy$, 'en', $copy$Ask when it’s available$copy$),
  ($copy$soldButton$copy$, 'nl', $copy$Vraag naar vergelijkbare werken$copy$),
  ($copy$soldButton$copy$, 'en', $copy$Ask about similar works$copy$),
  ($copy$rentedForm$copy$, 'nl', $copy$Beschikbaarheid$copy$),
  ($copy$rentedForm$copy$, 'en', $copy$Availability$copy$),
  ($copy$soldForm$copy$, 'nl', $copy$Vergelijkbaar werk$copy$),
  ($copy$soldForm$copy$, 'en', $copy$Similar works$copy$),
  ($copy$availabilityMessage$copy$, 'nl', $copy$Wanneer zou je dit werk graag in huis hebben?$copy$),
  ($copy$availabilityMessage$copy$, 'en', $copy$When would you like to have this painting?$copy$),
  ($copy$similarMessage$copy$, 'nl', $copy$Wat spreekt je aan in dit werk?$copy$),
  ($copy$similarMessage$copy$, 'en', $copy$What do you like about this piece?$copy$),
  ($copy$changed$copy$, 'nl', $copy$De beschikbaarheid van dit werk is gewijzigd. Vernieuw de pagina voor de actuele mogelijkheden.$copy$),
  ($copy$changed$copy$, 'en', $copy$The availability of this work has changed. Please refresh the page to see the latest options.$copy$),
  ($copy$choose$copy$, 'nl', $copy$Kopen of huren$copy$),
  ($copy$choose$copy$, 'en', $copy$Buy or rent$copy$),
  ($copy$buy$copy$, 'nl', $copy$Kopen$copy$),
  ($copy$buy$copy$, 'en', $copy$Buy$copy$),
  ($copy$rent$copy$, 'nl', $copy$Huren$copy$),
  ($copy$rent$copy$, 'en', $copy$Rent$copy$),
  ($copy$buyButton$copy$, 'nl', $copy$Informeer naar aankoop$copy$),
  ($copy$buyButton$copy$, 'en', $copy$Enquire to buy$copy$),
  ($copy$rentButton$copy$, 'nl', $copy$Informeer naar huur$copy$),
  ($copy$rentButton$copy$, 'en', $copy$Enquire to rent$copy$),
  ($copy$months$copy$, 'nl', $copy$maanden$copy$),
  ($copy$months$copy$, 'en', $copy$months$copy$),
  ($copy$monthShort$copy$, 'nl', $copy$mnd$copy$),
  ($copy$monthShort$copy$, 'en', $copy$mo$copy$),
  ($copy$duration$copy$, 'nl', $copy$Huurperiode$copy$),
  ($copy$duration$copy$, 'en', $copy$Rental period$copy$),
  ($copy$monthCount$copy$, 'nl', $copy$Aantal maanden$copy$),
  ($copy$monthCount$copy$, 'en', $copy$Number of months$copy$),
  ($copy$otherDuration$copy$, 'nl', $copy$Andere periode$copy$),
  ($copy$otherDuration$copy$, 'en', $copy$Other duration$copy$),
  ($copy$tiers$copy$, 'nl', $copy$Staffelkorting$copy$),
  ($copy$tiers$copy$, 'en', $copy$Rental discounts$copy$),
  ($copy$standard$copy$, 'nl', $copy$Basistarief$copy$),
  ($copy$standard$copy$, 'en', $copy$Base rate$copy$),
  ($copy$youSave$copy$, 'nl', $copy$Je bespaart$copy$),
  ($copy$youSave$copy$, 'en', $copy$You save$copy$),
  ($copy$rentalTotal$copy$, 'nl', $copy$Totale huurprijs$copy$),
  ($copy$rentalTotal$copy$, 'en', $copy$Total rent$copy$),
  ($copy$startDate$copy$, 'nl', $copy$Gewenste startdatum$copy$),
  ($copy$startDate$copy$, 'en', $copy$Preferred start date$copy$),
  ($copy$chooseDate$copy$, 'nl', $copy$Kies een datum$copy$),
  ($copy$chooseDate$copy$, 'en', $copy$Choose a date$copy$),
  ($copy$previousMonth$copy$, 'nl', $copy$Vorige maand$copy$),
  ($copy$previousMonth$copy$, 'en', $copy$Previous month$copy$),
  ($copy$nextMonth$copy$, 'nl', $copy$Volgende maand$copy$),
  ($copy$nextMonth$copy$, 'en', $copy$Next month$copy$),
  ($copy$clearDate$copy$, 'nl', $copy$Datum wissen$copy$),
  ($copy$clearDate$copy$, 'en', $copy$Clear date$copy$),
  ($copy$today$copy$, 'nl', $copy$Vandaag$copy$),
  ($copy$today$copy$, 'en', $copy$Today$copy$),
  ($copy$buyForm$copy$, 'nl', $copy$Koopaanvraag$copy$),
  ($copy$buyForm$copy$, 'en', $copy$Buy enquiry$copy$),
  ($copy$rentForm$copy$, 'nl', $copy$Huuraanvraag$copy$),
  ($copy$rentForm$copy$, 'en', $copy$Rent enquiry$copy$),
  ($copy$name$copy$, 'nl', $copy$Naam$copy$),
  ($copy$name$copy$, 'en', $copy$Name$copy$),
  ($copy$email$copy$, 'nl', $copy$E-mailadres$copy$),
  ($copy$email$copy$, 'en', $copy$Email$copy$),
  ($copy$phone$copy$, 'nl', $copy$Telefoonnummer$copy$),
  ($copy$phone$copy$, 'en', $copy$Phone number$copy$),
  ($copy$invalidPhone$copy$, 'nl', $copy$Vul een geldig telefoonnummer in, eventueel met landcode.$copy$),
  ($copy$invalidPhone$copy$, 'en', $copy$Enter a phone number, including the country code if needed.$copy$),
  ($copy$message$copy$, 'nl', $copy$Bericht$copy$),
  ($copy$message$copy$, 'en', $copy$Message$copy$),
  ($copy$optional$copy$, 'nl', $copy$optioneel$copy$),
  ($copy$optional$copy$, 'en', $copy$optional$copy$),
  ($copy$dates$copy$, 'nl', $copy$Waar mogen we het schilderij bezorgen?$copy$),
  ($copy$dates$copy$, 'en', $copy$Where would you like us to deliver the painting?$copy$),
  ($copy$ask$copy$, 'nl', $copy$Wat wil je graag weten?$copy$),
  ($copy$ask$copy$, 'en', $copy$What would you like to know?$copy$),
  ($copy$note$copy$, 'nl', $copy$Je aanvraag is vrijblijvend. Je betaalt nu nog niets.$copy$),
  ($copy$note$copy$, 'en', $copy$No payment or commitment at this stage.$copy$),
  ($copy$sending$copy$, 'nl', $copy$Bezig met versturen$copy$),
  ($copy$sending$copy$, 'en', $copy$Sending$copy$),
  ($copy$sendEnquiry$copy$, 'nl', $copy$Aanvraag versturen$copy$),
  ($copy$sendEnquiry$copy$, 'en', $copy$Send enquiry$copy$),
  ($copy$sendMessage$copy$, 'nl', $copy$Bericht versturen$copy$),
  ($copy$sendMessage$copy$, 'en', $copy$Send message$copy$),
  ($copy$thanks$copy$, 'nl', $copy$Bedankt$copy$),
  ($copy$thanks$copy$, 'en', $copy$Thank you$copy$),
  ($copy$received$copy$, 'nl', $copy$We hebben je aanvraag ontvangen voor$copy$),
  ($copy$received$copy$, 'en', $copy$We’ve received your enquiry about$copy$),
  ($copy$receivedGeneral$copy$, 'nl', $copy$We hebben je bericht ontvangen.$copy$),
  ($copy$receivedGeneral$copy$, 'en', $copy$We’ve received your message.$copy$),
  ($copy$reply$copy$, 'nl', $copy$We nemen per e-mail contact met je op.$copy$),
  ($copy$reply$copy$, 'en', $copy$We’ll be in touch by email.$copy$),
  ($copy$done$copy$, 'nl', $copy$Klaar$copy$),
  ($copy$done$copy$, 'en', $copy$Done$copy$),
  ($copy$invalid$copy$, 'nl', $copy$Controleer je gegevens en probeer het opnieuw.$copy$),
  ($copy$invalid$copy$, 'en', $copy$Please check your details and try again.$copy$),
  ($copy$failed$copy$, 'nl', $copy$We konden je aanvraag niet opslaan. Probeer het later opnieuw.$copy$),
  ($copy$failed$copy$, 'en', $copy$We couldn’t save your enquiry. Please try again later.$copy$),
  ($copy$offline$copy$, 'nl', $copy$Versturen is niet gelukt. Controleer je internetverbinding en probeer het opnieuw.$copy$),
  ($copy$offline$copy$, 'en', $copy$Couldn’t send your enquiry. Please check your connection and try again.$copy$),
  ($copy$main$copy$, 'nl', $copy$Hoofdnavigatie$copy$),
  ($copy$main$copy$, 'en', $copy$Main navigation$copy$),
  ($copy$footer$copy$, 'nl', $copy$Voettekst$copy$),
  ($copy$footer$copy$, 'en', $copy$Footer navigation$copy$),
  ($copy$openMenu$copy$, 'nl', $copy$Menu openen$copy$),
  ($copy$openMenu$copy$, 'en', $copy$Open menu$copy$),
  ($copy$close$copy$, 'nl', $copy$Sluiten$copy$),
  ($copy$close$copy$, 'en', $copy$Close$copy$),
  ($copy$legal$copy$, 'nl', $copy$Juridisch$copy$),
  ($copy$legal$copy$, 'en', $copy$Legal$copy$),
  ($copy$privacy$copy$, 'nl', $copy$Privacy$copy$),
  ($copy$privacy$copy$, 'en', $copy$Privacy$copy$),
  ($copy$cookies$copy$, 'nl', $copy$Cookies$copy$),
  ($copy$cookies$copy$, 'en', $copy$Cookies$copy$),
  ($copy$terms$copy$, 'nl', $copy$Voorwaarden$copy$),
  ($copy$terms$copy$, 'en', $copy$Terms$copy$),
  ($copy$languageLabel$copy$, 'nl', $copy$Taal$copy$),
  ($copy$languageLabel$copy$, 'en', $copy$Language$copy$),
  ($copy$dutchName$copy$, 'nl', $copy$Nederlands$copy$),
  ($copy$dutchName$copy$, 'en', $copy$Nederlands$copy$),
  ($copy$englishName$copy$, 'nl', $copy$English$copy$),
  ($copy$englishName$copy$, 'en', $copy$English$copy$),
  ($copy$missing$copy$, 'nl', $copy$Pagina niet gevonden$copy$),
  ($copy$missing$copy$, 'en', $copy$Page not found$copy$),
  ($copy$unavailable$copy$, 'nl', $copy$De collectie is even niet bereikbaar$copy$),
  ($copy$unavailable$copy$, 'en', $copy$The collection is unavailable$copy$)
on conflict (key, locale) do nothing;

insert into public.faq (sort, question_nl, answer_nl, question_en, answer_en) values
  (1, $copy$Is elk schilderij een origineel?$copy$, $copy$Ja. We kopen alleen unieke, handgeschilderde werken. Prints, reproducties en massaproductie sluiten we uit. Je krijgt precies het schilderij dat je in de collectie ziet.$copy$, $copy$Is every painting an original?$copy$, $copy$Yes. We buy only original paintings made by hand. We never offer prints, reproductions or mass-produced pieces. The work you see in the collection is the very one you’ll receive.$copy$),
  (2, $copy$Waar komt de kunst vandaan?$copy$, $copy$We kopen originele werken van kunstenaars uit de hele wereld. Bij elk werk vind je de naam van de kunstenaar, de plaats van herkomst en de gebruikte materialen.$copy$, $copy$Where does the art come from?$copy$, $copy$We select paintings by artists from around the world. Each work’s page tells you about the artist, where they’re based and the materials they used.$copy$),
  (3, $copy$Hoe kiezen jullie de lijst?$copy$, $copy$We kiezen de lijst samen met onze lokale lijstenmaker. Een smalle rand kan de fijne lijnen in een portret versterken. Een diepere lijst kan precies genoeg schaduw geven om het doek te laten zweven. We proberen verschillende profielen uit bij het origineel voordat onze lijstenmaker de lijst op maat maakt.$copy$, $copy$How do you choose the frame?$copy$, $copy$We choose it together with our local framer. A narrow edge can echo a fine line in a portrait. A deeper frame can cast a sliver of shadow that makes the canvas appear to float. We try different profiles against the original before our framer makes the final piece to measure.$copy$),
  (4, $copy$Is de lijst inbegrepen?$copy$, $copy$Ja. De prijs is inclusief de speciaal voor dit werk gemaakte lijst, zowel bij koop als bij huur.$copy$, $copy$Is the frame included?$copy$, $copy$Yes. The price you see includes the custom frame, whether you buy the painting or rent it.$copy$),
  (5, $copy$Hoe werkt kopen?$copy$, $copy$Kies Kopen bij een beschikbaar werk en stuur ons een aanvraag. We bespreken de bezorgkosten en de betaling met je voordat je beslist.$copy$, $copy$How does buying work?$copy$, $copy$Choose Buy on an available painting and send us an enquiry. We’ll confirm the delivery cost and payment details with you before you decide.$copy$),
  (6, $copy$Hoe werkt huren?$copy$, $copy$Kies Huren en stel het aantal maanden in. Vanaf 3 maanden krijg je 5% korting, vanaf 6 maanden 10% en vanaf 12 maanden 15%. De korting geldt voor de hele huurperiode. Geef je gewenste startdatum door, dan spreken we samen af wanneer we het werk bezorgen en ophalen.$copy$, $copy$How does renting work?$copy$, $copy$Choose Rent and select the number of months. We take 5% off for 3 months or more, 10% from 6 months and 15% from 12 months. The discount applies to every month. Send us your preferred start date and we’ll arrange delivery and return with you.$copy$),
  (7, $copy$Wat als een werk verhuurd of verkocht is?$copy$, $copy$Is een werk verhuurd? Vraag ons dan wanneer het weer beschikbaar is. Is het verkocht? Dan helpen we je graag een ander werk te vinden dat je net zo aanspreekt.$copy$, $copy$What if a painting is rented or sold?$copy$, $copy$If a painting is rented, ask us when it will be available again. If it’s sold, we can help you find another work with a similar feel.$copy$),
  (8, $copy$Zijn er meer foto’s beschikbaar?$copy$, $copy$Ja. Stuur ons de titel en vertel welk detail je van dichtbij wilt zien, bijvoorbeeld de structuur van de verf of de afwerking van de lijst.$copy$, $copy$Are more photos available?$copy$, $copy$Yes. Send us the title and tell us what you’d like to see up close, such as the texture of the paint or the finish of the frame.$copy$)
on conflict (sort) do nothing;

notify pgrst, 'reload schema';
