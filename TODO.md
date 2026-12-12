# ProjectLab: predlozi i planirane izmene

## Pre faze H

- Provereno 2026-12-12: Moodle nema `backup_filter_plugin`, pa podaci filtra ne ulaze u bekap kursa. ODLUKA korisnika 2026-12-12: timski rad ostaje u `filter_projectlab` sa sopstvenim tabelama (`db/install.xml`), bez `mod_` i bez qtype-a. Posledice: bez ocene u dnevniku ocena (ocenjuje se kroz qtype pojedinačno), bez bekapa stanja tima; privacy provider mora da izvozi i briše tabele; stranicu "sve grupe" za nastavnika daje filter (web servis + prikaz razreda); grupa se čita iz kursa (`groups_get_user_groups`), ključ stanja je kurs + grupa + id vežbe iz `data-` atributa; poslednja izmena po elementu pobeđuje uz istoriju i zaključavanje elementa.

## Otvoreno

- Matrica odlučivanja za izbor modela životnog ciklusa je urađena kao preset `vendors-models` (težinska matrica iz faze F); scenariji se i dalje mogu razvrstavati po modelima karticama.
- Kanban nema pitanje u kvizu; tabla je samo za vežbu na stranici.
- Kod Scrum pitanja nastavnik treba da ostavi `spread 0`, inače učenik ne može da predvidi ishod sprinta.
- U pregledu pitanja sa karticama, sprintom i pričom piše „Tačan dijagram”, a u obrascu „Tačan dijagram (JSON)”; treba naslov „Tačan odgovor”.
- Nastavnik kartice i sprint piše kao tekst; za Kanban tablu postoji samo JSON.
- Presete za faze D (kartice, backlog, priča) čine engleski tekstovi; srpske verzije dolaze uz biblioteku preseta (faza J).
- Test u pregledaču ume da istekne pri prvom učitavanju posle brisanja keša (30 s).
- Mrežni dijagram ređa kutije po dubini; kod većih mreža strelice koje preskaču kolonu mogu da pređu preko kutije.
- Gantov dijagram prikazuje radne dane (vikendi i praznici se ne crtaju), datumi su ispisani na svakom petom danu.
- Na telefonu su nazivi aktivnosti na Gantu široki koliko i pola ekrana; vremenska osa se prevlači prstom.
- Prevlačenje trake na Gantu na dodir nije isprobano (proveren je samo miš).
- Zavisnosti se zadaju u tabeli, ne prevlačenjem po Gantu.
- Zadatak `cpm` ne traži izmenu zavisnosti do ciljnog trajanja (to pokriva samo skraćivanje u `gantt_target`).

## Faza E (troškovi i kvalitet)

- Zadatak „ispravi plan” (zarađena vrednost) nije urađen; pitanje `evm` traži samo brojeve na dan statusa.
- Zarađena vrednost se zadaje zbirnim vrednostima po periodima; tabela radnih paketa sa procentom završenosti nije urađena.
- Procena troškova (analogna, parametarska, odozdo nagore) postoji samo kao kartice za razvrstavanje, bez računanja.
- Pareto i kontrolna karta se samo prikazuju i pišu kao tekst; nemaju pitanje u kvizu (nema PHP blizanca). Riblja kost je samo razvrstavanje uzroka po grupama (kartice), bez crteža.
- Kontrolne liste kvaliteta i plan kvaliteta (cena kvaliteta) nisu urađeni.
- Tolerancija kod pitanja `evm` je ista za sva pitanja (indeksi 0,005, prognoze 1% budžeta); nastavnik je ne može menjati.
- Indeks se u polju unosi sa tačkom ili zarezom (npr. 0.85), a prikazuje se sa tri decimale.

## Faza F (rizik i nabavke)

- Matrica rizika se samo prikazuje; verovatnoća i uticaj se zadaju u tekstu, ne prevlačenjem rizika po matrici.
- Registar rizika nema odgovore na rizik (izbegni, umanji, prenesi, prihvati), vlasnika ni okidač; strategije su samo kartice za razvrstavanje (`cards-risk-response`).
- Jednostavno drvo odluke nije urađeno; očekivana vrednost se računa po riziku, a zbir je zbir svih vrednosti.
- Monte Karlo koristi trougaonu raspodelu u celim danima (težine po danima); beta raspodela i korelacija između aktivnosti nisu urađene. Najviše 50 aktivnosti i 2000 ponavljanja.
- Monte Karlo se pokreće nad rasporedom upisanim u samo pitanje; ne uzima raspored iz drugog pitanja ili stranice. Resursi i kalendar se ne koriste.
- U kvizu učenik čita rezultate Monte Karla iz histograma i tabele brojeva (ne iz gotovih vrednosti); tolerancija šanse je 1 procenat, percentila 0.
- Napravi ili kupi poredi samo dve linije troška (fiksni plus jedinični); nema grafikona troška po količini.
- Ocenjivanje ponuđača: ocene 0 do 10, težine 1 do 100; nema normalizacije težina na zbir 100.
- Pitanje `risk` ima jednu toleranciju za sva pitanja (novac rizika ±1, zbir ±broj vrednosti); nastavnik je ne može menjati.
- Pregled pitanja i obrazac za `risk` nisu isprobani u ručno pokrenutom kvizu (samo u pregledu iz banke).
- Tekstovi preseta za fazu F su na engleskom; srpske verzije dolaze uz biblioteku preseta (faza J).

- Crtež koji učenik napravi na stranici (`data-mode="edit"`) se ne čuva na serveru; čuvanje rada dolazi uz timski rad
  (faza H) ili ranije, ako zatreba.
- Na dijagramu slučajeva upotrebe oznaka «extend» dodiruje vrh strelice kada je veza kratka.
- Obrazac pitanja i pregled još nisu provereni u ručno pokrenutom kvizu (samo u pregledu pitanja iz banke).
- Fragmenti u dijagramu sekvence se ne ugnežđuju (osim `alt` i `else`).
- Na dijagramu aktivnosti kratak tok između dva čvora jedan ispod drugog ume da napravi mali prelom linije.
- Skelet koda iz klasnog dijagrama postoji samo u uređivaču; za zadatak „iz koda u dijagram” nastavnik ga kopira u tekst
  pitanja. Ako zatreba automatski prikaz u pitanju, potreban je PHP blizanac generatora.
- Dijagrami sekvence, aktivnosti, komponenti i raspoređivanja nisu isprobani u kvizu u pregledaču (ocenjivanje je
  pokriveno PHPUnit vektorima) ni na telefonu (na telefonu je proveren klasni dijagram).

## Faza G (dokumenta)

- Stakeholderi se unose u tekstu, ne prevlačenjem po mreži; mreža se vidi samo u pregledu (rešenje), ne uz zadatak.
- Granica „visoko” je za sve stakeholdere ista (`split`); nema razlike po osi moći i interesa.
- Zahtev za promenu ima samo dane i trošak; obim (opis) i podnosilac nisu deo proračuna. Zbir svih zahteva se primenjuje na osnovni plan odjednom (nema redosleda odobravanja i rezerve).
- Procenti kod zahteva za promenu se računaju od zbira svih zahteva; nastavnik ne može da traži procenat pojedinačnog zahteva.
- Obrazac proverava samo broj reči po odeljku, obavezne reči i reči koje se ne mogu testirati; ne ocenjuje sadržaj (npr. da li je cilj merljiv) ni strukturu unutar odeljka.
- Tekst odeljka u tekstualnom obliku za nastavnika gubi prazne redove i redove koji počinju sa #.
- Obrasci su samo šabloni preseta (engleski tekst); srpske verzije dolaze uz biblioteku preseta (faza J). Plan upravljanja projektom i lista zatvaranja kao posebni obrasci nisu urađeni (`form-closure` pokriva zatvaranje).
- Pitanja `risk` (stakeholderi, promena) i `doc_lint` (obrazac) nisu isprobana u ručno pokrenutom kvizu (samo u pregledu iz banke).

## Faza H (timski rad), ostalo
- Urađeno 2026-12-12: tabele, web servisi, dozvole, privacy, PHPUnit (6 testova); korisnički deo: `data-team="<ključ>"` uz `data-mode="edit"` (klasni i ostali UML dijagrami, WBS i raspored), izbor grupe i uloge, spisak članova, čuvanje 1,5 s posle izmene, osvežavanje na 5 s, poruka o sukobu, pregled grupa i istorija za nastavnika (`amd/src/team.js`, šabloni `team`, `team_overview`). ESLint, phpcs i 54 JS testa prolaze.
- Isprobano u pregledaču 2026-12-13 (kurs PLTEST, `devtools/mkbrowsertest.php`, `devtools/cdp-team.mjs`, 13 provera): dva naloga u istoj grupi, sukob, pregled i istorija nastavnika, tema. Telefon nije proveren. Vežbe tipa `process` (Scrum, rizik, ...) još nemaju timski rad: stanje tih editora nije model, nego odgovor.
- Odstupanje od plana: sukob se rešava po reviziji celog projekta (odbijen upis vraća novije stanje), ne po elementu; zaključavanje elementa nije urađeno.
- Posle toga: zadaci "nađi grešku", izveštaj o vežbi, emitovanje nastavnika, prikaz razreda, tema.
