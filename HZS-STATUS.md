# Korak · Pregled ciljeva za HZS 9

Prema [uputstvu organizatora](PREZENTACIJAhzs.pdf), najvažnije je pokazati kako tim zakazuje sastanak i kako razgovor s mentorom menja rešenje. Oba koraka postoje u aplikaciji. **Najveća praznina je dokaz da učenicima i mentorima ovaj način rada zaista pomaže.**

Pregled od 12. decembra 2026. obuhvata kod i dokumentaciju u repozitorijumu. „Nema dokaza” znači da rezultat nije dokumentovan ovde.

## Tema i obavezni uslovi

| Slajd | Šta postoji | Šta još proveriti |
| ---|---|---|
| 5–7 · Mentorstvo za početnike | Učenik može da se prijavi sam ili u paru, bez prethodnog projekta. Kompanija bira prijavu i dodeljuje mentora. | Zamoliti učenika bez iskustva da pronađe radionicu i objasni ko vidi rad i šta sledi nakon prijave. |
| 8, 10 · Istraživanje i stvarna potreba | [Plan pilot-probe](MENTORSTVO-PLAN.md) predlaže razgovore s učenicima i kompanijama. [Raniji pregled](MENTORSTVO-AUDIT.md) beleži procene AI recenzenata. | Nema dokumentovanih rezultata razgovora s korisnicima pre izrade. Ako ih nema, sprovesti kratku probu sada i navesti kada je obavljena, broj učesnika, prepreku i izmenu koju je podstakla. |
| 10 · Komunikacija | Nakon potvrde termina tim i dodeljeni mentor razmenjuju poruke uz prvobitni rad. Učenici čuvaju izmenu i obrazloženje u portfoliju. | Pokazati konkretno pitanje mentora i odgovor tima. Proveriti da drugi tim ne vidi razgovor. |
| 10 · Zakazivanje | Tim predlaže slobodan termin, a mentor ga potvrđuje. [Model](model.js) sprečava da dva tima zauzmu isti termin kod istog mentora. | Postoje samo dva unapred zadata termina po mentoru. Mentor još ne može sam da uređuje raspoloživost. |
| 11 · Celina, originalnost i zakonitost | Prijava, termin, razgovor i izmena čine celinu. [Izvori fotografija](client/static/ARTWORK.md) su navedeni. | Tim treba da proveri prava korišćenja materijala i sa organizatorima razjasni uslove za originalnost koda uz korišćenje AI alata. |

## Dodatni ciljevi i razvoj

- **13 · Pristup nalozima.** Registracija, prijava i odjava postoje na vebu i u mobilnom klijentu. U Chromium-u su proverene sve tri uloge. Server proverava sesiju i pravo pristupa pri svakoj izmeni. Za registraciju mentora potreban je pozivni kod kompanije. Brzi ulaz u ogledne naloge služi za probu. Za pokazivanje zaštite koristiti zasebno registrovane naloge.
- **13 · Rad sa 100+ korisnika.** [Lokalni test](scripts/check-live-load.js) sa 101 istovremeno povezanim nalogom prošao je bez grešaka. Jedna kompanija objavila je redom 20 takmičenja. Kompanija i 100 učenika primili su ukupno 2.020 ažuriranja. Od slanja zahteva do odgovora i prijema kod svih klijenata proteklo je do 27 ms za 95% objava, najviše 28 ms. Test je sa registracijom i povezivanjem trajao 2,01 s na jednom računaru (Node.js 24.22.3). Merenje obuhvata HTTP i WebSocket, bez iscrtavanja stranice, spoljne mreže ili dugotrajnog opterećenja. Ponoviti komandom `node scripts/check-live-load.js`.
- **13 · Hosting i spoljni API.** Lokalno pokretanje je dokumentovano. Nema dokaza o postavljanju na hosting kod provajdera. Integracija sa spoljnim servisom nedostaje. Veb i mobilni klijent koriste sopstveni Korak API.
- **14 · Više timova i deljenje znanja.** Mentor može da vodi dva tima u odvojenim sobama. Nedostaje prostor za razmenu znanja među mentorima i timovima. Organizatori ovo navode kao moguć pravac razvoja.

## Priprema nastupa i rokovi

- **15 · Konsultacije u 13 i 20 h.** Teme su izvodljivost ideje i problemi tokom izrade.
- **16–17 · Repozitorijum.** GitHub je 12. decembra za [FONIS](https://github.com/FONIS) vratio nivo pristupa `none`. Administrator [repozitorijuma](https://github.com/NikolaKNS/larpoHZS-zadatak) treba da proveri pozive na čekanju i da doda FONIS kao saradnika ako poziv još nije poslat. Poslednji komit mora biti napravljen **pre 12 h u nedelju, 13. decembra 2026.**
- **18–20 · Prezentacija.** Poslati slajdove na [hzs@fonis.rs](mailto:hzs@fonis.rs) **do 12 h istog dana**. Za ideju, tehnologije i demonstraciju uživo tim ima ukupno **10 minuta**. Snimci rada aplikacije nisu dozvoljeni. Pitanja žirija slede posle izlaganja.

### Proba u četiri kartice

Automatska proba u četiri kartice prošla je u Chromium-u, uključujući očuvanje započete poruke dok stiže nova. Uputstvo za ponavljanje testa `node scripts/check-demo.js` je u README-u.

Pokrenuti [lokalnu probu](README.md) sa svežom bazom i izmišljenim podacima. U zasebnim karticama otvoriti naloge Mina, Vuk, Nordeus i **Una iz grupe mentora**.

1. Mina se prijavljuje za „Dizajn video-igara” u paru sa Vukom. Vuk otvara **Moje prijave** i potvrđuje. Tek tada Nordeus treba da vidi prijavu.
2. Nordeus bira Unu i prihvata prijavu. Mina otvara **Termin i razgovor** i predlaže termin. Una ga potvrđuje.
3. Una pita „Kako će početnik znati šta da uradi u prvom minutu igre?” Vuk menja rešenje i objašnjava zašto. Mina otvara **Portfolio** i pokazuje obe verzije.
4. Tokom probe pratiti da li se svaki otvoreni prikaz ažurira bez ručnog osvežavanja i da li neposlata poruka ostaje u polju dok stiže nova poruka. Objasniti uloge React klijenta, Node.js servera i SQLite baze.
