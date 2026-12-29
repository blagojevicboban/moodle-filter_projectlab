// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Serbian texts of the ready diagrams and plans (Latin script; the Cyrillic form is made by transliteration).
 *
 * @module     filter_projectlab/presets_sr-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Fields whose text is an identifier or a key, never shown as prose. */
const KEEP_FIELDS = new Set(['id', 'from', 'to', 'parent', 'schema', 'kind', 'type', 'fragment', 'after', 'ask', 'method',
    'terms', 'who']);

/** English text of a preset and its Serbian form. A text kept as it is stands for itself. */
export const SR = {
    // Use cases, sequence, activity, components and deployment.
    'Member': 'Član',
    'Loan': 'Pozajmica',
    'Library': 'Biblioteka',
    'Librarian': 'Bibliotekar',
    'Search books': 'Pretraga knjiga',
    'Borrow a book': 'Pozajmljivanje knjige',
    'Check membership': 'Provera članstva',
    'Pay a fine': 'Plaćanje kazne',
    'Desk': 'Pult',
    'Catalog': 'Katalog',
    'Copy': 'Primerak',
    'available': 'dostupna',
    'not available': 'nije dostupna',
    'borrow(isbn)': 'borrow(isbn)',
    'findCopy(isbn)': 'findCopy(isbn)',
    'copy': 'primerak',
    'new': 'nova',
    'due date': 'rok vraćanja',
    'refusal': 'odbijanje',
    'Bring the book': 'Donese knjigu',
    'Check the card': 'Proveri karticu',
    'Record the loan': 'Zabeleži pozajmicu',
    'Refuse the loan': 'Odbij pozajmicu',
    'valid': 'važi',
    'expired': 'istekla',
    'Web client': 'Veb klijent',
    'Loans': 'Pozajmice',
    'Library service': 'Servis biblioteke',
    'Database': 'Baza podataka',
    'Student PC': 'Računar učenika',
    'Web server': 'Veb server',
    'Database server': 'Server baze podataka',
    'Browser': 'Pregledač',
    'library.war': 'library.war',
    'library.db': 'library.db',
    'HTTPS': 'HTTPS',
    'TCP': 'TCP',
    // WBS and schedules.
    'Library system': 'Sistem biblioteke',
    'Analysis': 'Analiza',
    'Interviews': 'Intervjui',
    'Specification': 'Specifikacija',
    'Design': 'Projektovanje',
    'Database model': 'Model baze podataka',
    'Screens': 'Ekrani',
    'Development': 'Razvoj',
    'Testing': 'Testiranje',
    'Test plan': 'Plan testiranja',
    'Tests': 'Testovi',
    'Requirements': 'Zahtevi',
    'Ana': 'Ana',
    'Boris': 'Boris',
    'User interface': 'Korisnički interfejs',
    'Vesna': 'Vesna',
    'Integration': 'Integracija',
    'User manual': 'Uputstvo za korisnike',
    // Cards: life cycle, roles, quality, DevOps.
    'Requirements analysis': 'Analiza zahteva',
    'System design': 'Projektovanje sistema',
    'Implementation': 'Implementacija',
    'Deployment': 'Isporuka',
    'Maintenance': 'Održavanje',
    'Unit testing': 'Jedinično testiranje',
    'Integration testing': 'Integraciono testiranje',
    'System testing': 'Sistemsko testiranje',
    'Acceptance testing': 'Prihvatno testiranje',
    'Detailed design of a module': 'Detaljno projektovanje modula',
    'Architecture design: how the modules work together': 'Projektovanje arhitekture: kako moduli rade zajedno',
    'System specification: what the whole system does': 'Specifikacija sistema: šta radi ceo sistem',
    'User requirements: what the customer needs': 'Zahtevi korisnika: šta je naručiocu potrebno',
    'Waterfall': 'Vodopad',
    'V-model': 'V-model',
    'Spiral': 'Spirala',
    'Iterative': 'Iterativni model',
    'Agile': 'Agilni model',
    'Requirements are fixed and known, every phase is signed off before the next one':
        'Zahtevi su utvrđeni i poznati, svaka faza se potvrđuje pre sledeće',
    'A medical device: every development phase needs its own planned test level':
        'Medicinski uređaj: svaka razvojna faza ima svoj planirani nivo testiranja',
    'A large, risky project: each round starts by analysing the risks':
        'Veliki rizičan projekat: svaki krug počinje analizom rizika',
    'The system is rebuilt and refined in several passes over the same features':
        'Sistem se gradi i dorađuje u više prolaza kroz iste funkcije',
    'Requirements change often and the customer wants working software every two weeks':
        'Zahtevi se često menjaju, a naručilac želi softver koji radi na svake dve nedelje',
    'Product owner': 'Vlasnik proizvoda',
    'Scrum master': 'Scrum majstor',
    'Developers': 'Razvojni tim',
    'Orders the backlog by value': 'Redosledom vrednosti uređuje spisak zadataka proizvoda',
    'Decides what the product should do': 'Odlučuje šta proizvod treba da radi',
    'Removes obstacles of the team': 'Uklanja prepreke timu',
    'Takes care that the process is followed': 'Stara se da se proces poštuje',
    'Estimate the effort of the items': 'Procenjuje trud za stavke',
    'Build and test the increment': 'Gradi i testira inkrement',
    'Reliability': 'Pouzdanost',
    'Usability': 'Upotrebljivost',
    'Performance': 'Performanse',
    'Security': 'Bezbednost',
    'Maintainability': 'Održivost',
    'The system works for a month without a failure': 'Sistem radi mesec dana bez otkaza',
    'A new user borrows a book without instructions': 'Novi korisnik pozajmljuje knjigu bez uputstva',
    'A search answers in under two seconds': 'Pretraga odgovara za manje od dve sekunde',
    'Only a librarian can delete a member': 'Samo bibliotekar može da obriše člana',
    'A new rule of fines is added without changing other modules': 'Novo pravilo o kaznama se dodaje bez izmene drugih modula',
    'Plan': 'Planiranje',
    'Code': 'Kodiranje',
    'Build': 'Izgradnja',
    'Test': 'Testiranje',
    'Release': 'Izdavanje',
    'Deploy': 'Isporuka',
    'Operate': 'Rad sistema',
    'Monitor': 'Praćenje',
    'Keep doing': 'Nastavi',
    'Stop doing': 'Prestani',
    'Start doing': 'Počni',
    'Short daily meetings helped us find blockers early': 'Kratki dnevni sastanci pomogli su da rano nađemo prepreke',
    'Adding work to the sprint without removing anything': 'Dodavanje posla u sprint bez izbacivanja nečeg drugog',
    'Review each other\'s code before it is merged': 'Pregledati međusobno kod pre spajanja',
    // Scrum, Kanban, user story.
    'Search the catalog': 'Pretraga kataloga',
    'Online reservations': 'Rezervacije preko interneta',
    'Fines for late returns': 'Kazne za kašnjenje',
    'E-mail reminders': 'Podsetnici e-poštom',
    'Return a book': 'Vraćanje knjige',
    'Reading statistics': 'Statistika čitanja',
    'Backlog': 'Spisak zadataka',
    'Done': 'Gotovo',
    'Login': 'Prijava',
    'Catalog search': 'Pretraga kataloga',
    'Borrowing': 'Pozajmljivanje',
    'Returning': 'Vraćanje',
    'Reservations': 'Rezervacije',
    'Reminders': 'Podsetnici',
    'Reports': 'Izveštaji',
    'Fines': 'Kazne',
    'As a member of the library, I want to reserve a book online, so that I do not come for nothing.':
        'Kao član biblioteke, želim da rezervišem knjigu preko interneta kako bih izbegao da dođem uzalud.',
    ['Given a book that is on loan\nWhen the member reserves it\nThen the member is first in the queue\nAnd an '
        + 'e-mail is sent when the book returns']:
        'Dato je da je knjiga pozajmljena\nKada član rezerviše knjigu\nOnda je član prvi u redu\nI šalje se '
            + 'poruka e-poštom kada se knjiga vrati',
    // Estimating, quality, fishbone.
    'Analogous': 'Analogna',
    'Parametric': 'Parametarska',
    'Bottom-up': 'Odozdo nagore',
    'The last library system took 300 hours, this one is about the same size':
        'Prošli sistem biblioteke trajao je 300 sati, a ovaj je približno iste veličine',
    '40 screens at 12 hours a screen, the cost is the number times the rate':
        '40 ekrana po 12 sati po ekranu, cena je broj puta jedinična cena',
    'Every work package is estimated by its owner and the estimates are added up':
        'Svaki radni paket procenjuje njegov vlasnik, a procene se sabiraju',
    'Quality assurance': 'Obezbeđenje kvaliteta',
    'Quality control': 'Kontrola kvaliteta',
    'Define the review process before the project starts': 'Odrediti proces pregleda pre početka projekta',
    'Audit whether the team follows the agreed process': 'Proveriti da li tim poštuje dogovoreni proces',
    'Run the tests on the finished module': 'Pokrenuti testove nad gotovim modulom',
    'Inspect the delivered documents for defects': 'Pregledati isporučena dokumenta u potrazi za greškama',
    'People': 'Ljudi',
    'Methods': 'Metode',
    'Machines': 'Mašine',
    'Materials': 'Materijali',
    'Measurement': 'Merenje',
    'Environment': 'Okruženje',
    'Nobody knows the payment service': 'Niko ne zna servis za plaćanje',
    'There is no checklist for a release': 'Ne postoji kontrolna lista za izdavanje',
    'The build server is slow': 'Server za izgradnju je spor',
    'Requirements arrive as e-mails': 'Zahtevi stižu u porukama e-pošte',
    'Defects are not counted': 'Greške se ne broje',
    'The test server is shared with another team': 'Test server se deli sa drugim timom',
    // Earned value and quality charts.
    'January': 'Januar',
    'February': 'Februar',
    'March': 'Mart',
    'April': 'April',
    'May': 'Maj',
    'Month 1': 'Mesec 1',
    'Month 2': 'Mesec 2',
    'Unclear acceptance criteria': 'Nejasni kriterijumi prihvatanja',
    'Late requirements': 'Zahtevi stižu kasno',
    'Rework after review': 'Prerada posle pregleda',
    'Tool failures': 'Kvarovi alata',
    'Absence': 'Odsustva',
    'Other': 'Ostalo',
    // Risk and procurement.
    'Avoid': 'Izbeći',
    'Mitigate': 'Umanjiti',
    'Transfer': 'Preneti',
    'Accept': 'Prihvatiti',
    'Drop the plan to build our own payment module': 'Odustati od izrade sopstvenog modula za plaćanje',
    'Pair the key developer with a second one who learns the code': 'Ključnom programeru dodati drugog koji uči kod',
    'Buy insurance against the loss of the server room': 'Kupiti osiguranje od gubitka server sale',
    'A small delay of the printed manual: set aside a reserve and go on':
        'Malo kašnjenje štampanog uputstva: odvojiti rezervu i nastaviti',
    'Fixed price': 'Fiksna cena',
    'Time and materials': 'Vreme i materijal',
    'Cost plus': 'Troškovi plus dodatak',
    'The requirements are complete and stable: a copy of an existing web site':
        'Zahtevi su potpuni i stabilni: kopija postojećeg sajta',
    'The scope is not clear and will be found out while working': 'Obim nije jasan i saznaje se u toku rada',
    'Research with an unknown cost, the buyer wants to follow every expense':
        'Istraživanje nepoznate cene, naručilac želi da prati svaki trošak',
    'Key developer leaves': 'Ključni programer odlazi',
    'Requirements change late': 'Zahtevi se menjaju kasno',
    'Server delivered late': 'Server stiže sa zakašnjenjem',
    'Data migration fails': 'Prenos podataka ne uspe',
    'Test environment unavailable': 'Test okruženje nije dostupno',
    'Reader app becomes popular': 'Aplikacija za čitaoce postane popularna',
    'Risk 1': 'Rizik 1',
    'Risk 2': 'Rizik 2',
    'Price': 'Cena',
    'Quality': 'Kvalitet',
    'Support': 'Podrška',
    'Delivery time': 'Rok isporuke',
    'Alfa': 'Alfa',
    'Beta': 'Beta',
    'Gama': 'Gama',
    'Requirements change often': 'Zahtevi se često menjaju',
    'Failure is dangerous': 'Otkaz je opasan',
    'Customer wants early releases': 'Naručilac želi rana izdanja',
    'Scrum': 'Scrum',
    // Stakeholders and change requests.
    'Head librarian': 'Upravnik biblioteke',
    'School director': 'Direktor škole',
    'Readers': 'Čitaoci',
    'IT administrator': 'IT administrator',
    'Book publisher': 'Izdavač knjiga',
    'Local newspaper': 'Lokalne novine',
    'Parents association': 'Savet roditelja',
    'Ministry inspector': 'Inspektor ministarstva',
    'Sponsor': 'Naručilac',
    'Users': 'Korisnici',
    'Add a reading list page': 'Dodati stranicu sa spiskom za čitanje',
    'Replace the search engine': 'Zameniti pretraživač',
    'Drop the mobile layout': 'Izbaciti prikaz za telefon',
    'Change the logo': 'Promeniti logo',
    // Forms.
    'Purpose and justification': 'Svrha i opravdanost',
    ['The school library lends books on paper cards, and the\nlists of loans are lost every year. A web catalogue '
        + 'saves the time of the librarians and of the readers.']:
        'Školska biblioteka pozajmljuje knjige na papirnim karticama, a\nspiskovi pozajmica se svake godine gube. '
            + 'Veb katalog štedi vreme bibliotekara i čitalaca.',
    'Measurable objectives': 'Merljivi ciljevi',
    ['By 30 June the catalogue lists all 6000 books.\nBy 30 September every loan is recorded in the catalogue and a '
        + 'reader can reserve a book online.']:
        'Do 30. juna katalog sadrži svih 6000 knjiga.\nDo 30. septembra svaka pozajmica je zabeležena u katalogu, '
            + 'a čitalac može da rezerviše knjigu preko interneta.',
    'Scope': 'Obim',
    'The scope is the catalogue, the loans, the reservations and the user manual.':
        'Obim čine katalog, pozajmice, rezervacije i uputstvo za korisnike.',
    'Out of scope': 'Van obima',
    'Buying new books and the school web site are not part of the project.':
        'Kupovina novih knjiga i školski sajt nisu deo projekta.',
    'Deliverables': 'Isporuke',
    'The catalogue web application, the imported list of books, the manual for\nlibrarians and the training of two employees.':
        'Veb aplikacija kataloga, uvezen spisak knjiga, uputstvo za\nbibliotekare i obuka dva zaposlena.',
    'Milestones': 'Prekretnice',
    'Requirements on 15 March, design on 15 April, first release on 30 June,\nfinal release on 30 September.':
        'Zahtevi 15. marta, projekat 15. aprila, prvo izdanje 30. juna,\nkonačno izdanje 30. septembra.',
    'Budget': 'Budžet',
    'The budget is 240000, with a reserve of 10 percent for the risks.': 'Budžet je 240000, uz rezervu od 10 '
        + 'procenata za rizike.',
    'Assumptions and risks': 'Pretpostavke i rizici',
    'We assume that the school provides a server.\nThe main risk is that the old lists of loans are incomplete.':
        'Pretpostavljamo da škola obezbeđuje server.\nGlavni rizik je da su stari spiskovi pozajmica nepotpuni.',
    'Stakeholders': 'Zainteresovane strane',
    'The librarians, the readers, the school director and the IT administrator.':
        'Bibliotekari, čitaoci, direktor škole i IT administrator.',
    'Sponsor and project manager': 'Naručilac i rukovodilac projekta',
    'The sponsor is the school director, the project\nmanager is the head librarian.':
        'Naručilac je direktor škole, a rukovodilac\nprojekta je upravnik biblioteke.',
    'Date, place and attendees': 'Datum, mesto i prisutni',
    'Monday 3 March, school library. Ana, Marko and Jovana.': 'Ponedeljak, 3. mart, školska biblioteka. Ana, Marko i Jovana.',
    'Agenda': 'Dnevni red',
    'Status of the catalogue, the problem with the import and the next steps.':
        'Stanje kataloga, problem sa uvozom i sledeći koraci.',
    'Decisions': 'Odluke',
    'Decision: the import of the old lists is moved to the second release.':
        'Odluka: uvoz starih spiskova se prebacuje u drugo izdanje.',
    'Actions with owner and deadline': 'Zadaci sa odgovornim licem i rokom',
    'Marko writes the import script, the deadline is\nFriday 14 March. Ana asks the director for the server.':
        'Marko piše skriptu za uvoz, rok je\npetak, 14. mart. Ana traži server od direktora.',
    'Next meeting': 'Sledeći sastanak',
    'Monday 10 March at the same place.': 'Ponedeljak, 10. mart, na istom mestu.',
    'Description of the change': 'Opis promene',
    'Replace the search of the catalogue with a search engine\nthat finds the words of any form.':
        'Pretragu kataloga zameniti pretraživačem\nkoji pronalazi reči u bilo kom obliku.',
    'Reason': 'Razlog',
    'The librarians could not find books when the title was typed in a different case.':
        'Bibliotekari nisu mogli da nađu knjige kada je naslov ukucan drugačijim slovima.',
    'Effect on the scope': 'Uticaj na obim',
    'The scope grows by one module and a test of the search.': 'Obim raste za jedan modul i test pretrage.',
    'Effect on the schedule and the cost': 'Uticaj na raspored i cenu',
    'The schedule grows by 15 days and the cost by 30000.': 'Raspored se produžava za 15 dana, a cena raste za 30000.',
    'Risks of the change': 'Rizici promene',
    'The new engine may need a stronger server.': 'Novom pretraživaču može biti potreban jači server.',
    'Decision and signature': 'Odluka i potpis',
    'Deliverables accepted by the customer': 'Isporuke koje je naručilac prihvatio',
    'Goals reached and not reached': 'Postignuti i nepostignuti ciljevi',
    'Planned and real schedule and cost': 'Planirani i stvarni raspored i cena',
    'Open issues and who takes them over': 'Otvorena pitanja i ko ih preuzima',
    'Lessons learned': 'Naučene lekcije',
    'Release of the team and the resources': 'Raspuštanje tima i oslobađanje resursa',
    'Purpose of the system': 'Svrha sistema',
    'Users and their roles': 'Korisnici i njihove uloge',
    'Functional requirements': 'Funkcionalni zahtevi',
    'Non-functional requirements': 'Nefunkcionalni zahtevi',
    'Constraints and assumptions': 'Ograničenja i pretpostavke',
    'Acceptance criteria': 'Kriterijumi prihvatanja',
    'What is tested': 'Šta se testira',
    'What is not tested': 'Šta se ne testira',
    'Kinds of tests and who runs them': 'Vrste testova i ko ih izvodi',
    'Test environment and data': 'Test okruženje i podaci',
    'Entry and exit criteria': 'Kriterijumi ulaska i izlaska',
    'Schedule of the tests': 'Raspored testiranja',
    'Tests run, passed and failed': 'Izvedeni, prošli i pali testovi',
    'Defects found and their severity': 'Nađene greške i njihova ozbiljnost',
    'Defects still open': 'Greške koje su još otvorene',
    'Does the system meet the exit criteria': 'Da li sistem ispunjava kriterijume izlaska',
    'Recommendation': 'Preporuka',
    // Additional TIT III/IV and Project Management presets (Faza 3).
    'Introduction': 'Uvod',
    'Problem description': 'Opis problema',
    'User categories': 'Kategorije korisnika',
    'Product description': 'Opis proizvoda',
    'Assumptions and constraints': 'Pretpostavke i ograničenja',
    'Quality and testing': 'Kvalitet i testiranje',
    'Non-functional requirements and technology': 'Nefunkcionalni zahtevi i tehnologija',
    'Additional documentation': 'Dodatna dokumentacija',
    'Work plan and priorities': 'Plan rada i prioriteti',
    'Scope baseline': 'Osnovni plan obima',
    'Schedule and cost baseline': 'Osnovni plan rasporeda i troškova',
    'Quality management plan': 'Plan upravljanja kvalitetom',
    'Risk and communication plan': 'Plan rizika i komunikacije',
    'Change control procedure': 'Postupak kontrole promena',
    'Items to procure': 'Stavke za nabavku',
    'Make or buy rationale': 'Obrazloženje napravi ili kupi',
    'Contract type and payment terms': 'Tip ugovora i uslovi plaćanja',
    'Vendor selection criteria': 'Kriterijumi izbora ponuđača',
    'Delivery schedule and acceptance': 'Dinamika isporuke i prijem',
    'Quality standards and metrics': 'Standardi i metrike kvaliteta',
    'Cost of quality: prevention and appraisal': 'Cena kvaliteta: prevencija i procena',
    'Cost of quality: internal and external failures': 'Cena kvaliteta: interni i eksterni otkazi',
    'Quality checklist and inspections': 'Kontrolna lista i inspekcije kvaliteta',
    'Quality standards': 'Standardi kvaliteta',
    'ISO/IEC 25010 defines reliability, security and maintainability':
        'ISO/IEC 25010 definiše pouzdanost, bezbednost i održivost',
    'ISO 9001 specifies a quality management system': 'ISO 9001 definiše sistem upravljanja kvalitetom',
    'Project constraints': 'Ograničenja projekta',
    'Shortening the deadline raises cost or reduces scope': 'Skraćivanje roka povećava trošak ili smanjuje obim',
    'Available budget, people and equipment limit the solution': 'Raspoloživi budžet, ljudi i oprema ograničavaju rešenje',
    'Versioning and inspection': 'Verzionisanje i inspekcija',
    'Semantic versioning uses MAJOR.MINOR.PATCH numbers': 'Semantičko verzionisanje koristi brojeve MAJOR.MINOR.PATCH',
    'Formal inspection catches defects in design before coding': 'Formalna inspekcija otkriva greške u dizajnu pre kodiranja',
    'Release lifecycle moves from alpha and beta to RC and release':
        'Životni ciklus izdanja ide od alpha i beta do RC i release',
    'Project': 'Projekat',
    'Developing a new school e-library web application': 'Razvoj nove školske veb aplikacije za e-biblioteku',
    'Migrating the student database to a new server before September': 'Migracija baze učenika na novi server pre septembra',
    'Temporary effort with a clear end date and unique deliverable':
        'Privremeni poduhvat sa jasnim rokom i jedinstvenom isporukom',
    'Operation': 'Operacija',
    'Daily backup of the production database every midnight': 'Svakodnevna rezervna kopija produkcione baze u ponoć',
    'Issuing library cards to students every workday': 'Izdavanje članskih kartica učenicima svakog radnog dana',
    'Ongoing repetitive work that keeps the service running': 'Stalan ponavljajući rad koji održava servis u radu',
    'Functional': 'Funkcionalna',
    'Staff report to department heads and the project manager has low authority':
        'Zaposleni odgovaraju šefovima odeljenja, a vođa projekta ima mala ovlašćenja',
    'Specialists are grouped by discipline such as backend or testing':
        'Stručnjaci su grupisani po oblasti, kao što su backend ili testiranje',
    'Matrix': 'Matrična',
    'Team members report to both a functional manager and a project manager':
        'Članovi tima odgovaraju i rukovodiocu odeljenja i vođi projekta',
    'Authority is shared between department and project leads': 'Ovlašćenja su podeljena između šefa odeljenja i vođe projekta',
    'Projectized': 'Projektna',
    'The team works full time for one project under the project manager':
        'Tim radi puno radno vreme na jednom projektu pod vođom projekta',
    'The project manager controls the budget and resources directly': 'Vođa projekta neposredno upravlja budžetom i resursima',
    'Responsible': 'Izvršava (R)',
    'Writes the module code and unit tests': 'Piše kod modula i jedinične testove',
    'Accountable': 'Odgovara (A)',
    'Signs off the final release and owns the outcome': 'Odobrava završno izdanje i snosi odgovornost za ishod',
    'Consulted': 'Konsultovan (C)',
    'Reviews the database schema and gives expert advice': 'Pregleda šemu baze i daje stručni savet',
    'Informed': 'Obavešten (I)',
    'Receives the weekly status report on progress': 'Prima nedeljni izveštaj o napretku',
    'Inputs': 'Ulazi',
    'Project charter and business case': 'Povelja projekta i poslovna opravdanost',
    'Stakeholder register and approved scope baseline': 'Registar zainteresovanih strana i odobreni osnovni plan obima',
    'Tools and techniques': 'Alati i tehnike',
    'Decomposition into a work breakdown structure': 'Razlaganje u strukturu podele posla (WBS)',
    'Expert judgment and facilitated workshops': 'Stručna procena i vođene radionice',
    'Outputs': 'Izlazi',
    'Project management plan and WBS dictionary': 'Plan upravljanja projektom i rečnik WBS-a',
    'Approved change requests and final closure report': 'Odobreni zahtevi za promenu i završni izveštaj o zatvaranju',
    'WebClient': 'WebClient',
    'ApiGateway': 'ApiGateway',
    'OrderService': 'OrderService',
    'MenuService': 'MenuService',
    'MessageBroker': 'MessageBroker',
    'OrderDB': 'OrderDB',
    'MenuDB': 'MenuDB',
    'REST': 'REST',
    'AMQP': 'AMQP',
    'SQL': 'SQL',
    'HTTP': 'HTTP',
    'Proxy container': 'Proksi kontejner',
    'nginx.conf': 'nginx.conf',
    'API container': 'API kontejner',
    'server.js': 'server.js',
    'Database container': 'Kontejner baze',
    'orders.db': 'orders.db',
    'User': 'Korisnik',
    'FitApp': 'FitKorisnik',
    'Enter workout': 'Unese trening',
    'Validate input': 'Proveri unos',
    'Save and update chart': 'Sačuva i osveži grafikon',
    'Show error message': 'Prikaže poruku o grešci',
    'invalid': 'neispravno',
};

const LATIN = ['Lj', 'LJ', 'Nj', 'NJ', 'Dž', 'DŽ', 'lj', 'nj', 'dž'];
const CYRILLIC = ['Љ', 'Љ', 'Њ', 'Њ', 'Џ', 'Џ', 'љ', 'њ', 'џ'];
const SINGLE = {A: 'А', B: 'Б', V: 'В', G: 'Г', D: 'Д', Đ: 'Ђ', E: 'Е', Ž: 'Ж', Z: 'З', I: 'И', J: 'Ј',
    K: 'К', L: 'Л',
    M: 'М', N: 'Н', O: 'О', P: 'П', R: 'Р', S: 'С', T: 'Т', Ć: 'Ћ', U: 'У', F: 'Ф', H: 'Х', C: 'Ц', Č: 'Ч', Š: 'Ш',
    a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', đ: 'ђ', e: 'е', ž: 'ж', z: 'з', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м',
    n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', ć: 'ћ', u: 'у', f: 'ф', h: 'х', c: 'ц', č: 'ч', š: 'ш'};

/**
 * Serbian Latin text in Cyrillic. Text that is a code (identifiers with brackets, dots or digits next to letters) is
 * left to the caller: only prose passes through here.
 *
 * @param {string} text
 * @returns {string}
 */
export const toCyrillic = (text) => {
    let out = text;
    LATIN.forEach((digraph, i) => {
        out = out.split(digraph).join(CYRILLIC[i]);
    });
    return Array.from(out, (ch) => SINGLE[ch] || ch).join('');
};

/**
 * Is the text one that keeps its Latin letters in the Cyrillic form too: code, protocols and file names?
 *
 * @param {string} text
 * @returns {boolean}
 */
const isCode = (text) => /[()._]|^[A-Z]{2,}$|^[A-Z][a-z]*-[a-z]+$/.test(text) && !/\s/.test(text);

/**
 * A copy of a preset with its texts in Serbian. A class diagram stays as it is (its names are identifiers of code).
 *
 * @param {Object} model the preset in English
 * @param {boolean} cyrillic write the Cyrillic form
 * @returns {Object}
 */
export const translatePreset = (model, cyrillic = false) => {
    if (model.kind === 'class') {
        return model;
    }
    const tr = (text) => {
        if (!Object.prototype.hasOwnProperty.call(SR, text)) {
            return text;
        }
        const sr = SR[text];
        return cyrillic && !isCode(sr)
            ? sr.split(/(Scrum)/).map((part, i) => (i % 2 ? part : toCyrillic(part))).join('')
            : sr;
    };
    const walk = (value, key) => {
        if (typeof value === 'string') {
            return KEEP_FIELDS.has(key) ? value : tr(value);
        }
        if (Array.isArray(value)) {
            return value.map((item) => walk(item, key));
        }
        if (value && typeof value === 'object') {
            return Object.fromEntries(Object.entries(value).map(([k, item]) => [k, walk(item, k)]));
        }
        return value;
    };
    return walk(model, '');
};

/**
 * Does the language code name Serbian, and in which script?
 *
 * @param {string} lang the lang attribute of the page, e.g. sr-lt, sr-cr, sr-Cyrl
 * @returns {string} '' (not Serbian), 'latin' or 'cyrillic'
 */
export const serbian = (lang) => {
    const code = String(lang || '').toLowerCase();
    if (!/^sr(\b|[-_])/.test(code)) {
        return '';
    }
    return /cr|cyr/.test(code) ? 'cyrillic' : 'latin';
};
