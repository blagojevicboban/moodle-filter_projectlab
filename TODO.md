# ProjectLab: predlozi i planirane izmene

## Pre faze H

- Proveriti da li bekap kursa može da obuhvati podatke koje čuva `filter_` plugin. Ako ne može, timski rad ide u
  poseban `mod_` plugin (otvoreno pitanje 4 u planu).

## Otvoreno

- Matrica odlučivanja za izbor modela životnog ciklusa nije urađena (sada se scenariji samo razvrstavaju po modelima). Uraditi uz ocenjivanje ponuđača u fazi F, koje koristi istu težinsku matricu.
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
