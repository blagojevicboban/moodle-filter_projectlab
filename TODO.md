# ProjectLab: predlozi i planirane izmene

## Pre faze H

- Proveriti da li bekap kursa može da obuhvati podatke koje čuva `filter_` plugin. Ako ne može, timski rad ide u
  poseban `mod_` plugin (otvoreno pitanje 4 u planu).

## Otvoreno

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
