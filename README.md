# Korak · local MVP

[Product plan](MENTORSTVO-PLAN.md) · [HZS brief](PREZENTACIJAhzs.pdf) · [Earlier audit](MENTORSTVO-AUDIT.md)

Explore game development, web development and software testing in Serbian, register solo or in a pair, answer a company challenge and keep the work in a portfolio. A company publishes the offer and decides which applicants receive mentoring. The selected students can book a time, talk to the assigned mentor and revise their solution.

**Use fictional data on loopback only.** Anyone can switch to any demo role. Access checks separate the selected roles but the picker provides no identity verification. Debug mode, simulated employers, self-reported eligibility and local messages are for rehearsal only. There is no external communication, live video, real payment, adult verification or production supervision.

The **Nordeus** role hosts the sample game design workshop and mobile game competition. These are fictional HZS 9 examples using the company name with permission. No submission leaves the local app. **Most Softver** is a fictional company hosting a web internship, the **Lov na bagove** testing event and an open-topic competition.

## Start from the repository root

Use Python 3.13 and uv on Linux. Skip the first two commands if the environment is already installed. The example uses a separate database from the original rehearsal.

```bash
uv venv --python 3.13 .venv
uv pip sync demo/requirements.txt
export KORAK_DB_FILE=korak-preview.sqlite3
.venv/bin/python demo/manage.py migrate
.venv/bin/python demo/manage.py seed_demo
.venv/bin/python demo/manage.py runserver 127.0.0.1:8011 --noreload
```

Open [the feed](http://127.0.0.1:8011/). The first student is **Mina**. Switch roles by clicking the name at top right. To keep two roles open, use a regular and a private browser window. Tabs in one profile share a role. Use refresh to see changes from another window. JavaScript powers discovery, pair controls and tab-local drafts.

The seed adds five students, two companies, two mentors, four 30-minute slots, three offers and two idea competitions. Deadlines use Belgrade time. On an earlier preview, rerun the seed to update the sample companies and cards in place. Existing applications, mentor bookings and competitions with entries keep their records. To rehearse from scratch or replace expired examples, stop with Ctrl+C and repeat the export and last three commands using a new filename. Restarting clears role sessions. SQLite preserves projects, decisions and messages.

## Try the workflows

1. **Discover.** Use the arrows or swipe left or up on the poster to advance. Swipe right or use the bookmark to save privately. Try **Filteri**, grid view and **Sačuvano**. An open event has **Rezerviši mesto** for immediate solo registration.
2. **Apply.** As Mina choose **Dizajn video-igara → Odgovori i prijavi se**. Submit a short answer. For a pair, choose Vuk and describe your contribution. Switch to Vuk and confirm under **Moje prijave**. Pending invitations hold no seats. Only a confirmed submission appears in the inbox. Withdrawing a submitted entry is final in this demo.
3. **Review.** As **Nordeus**, open **Pregledaj**, read the answer and continue. Accept with Una or decline with a suggestion. Acceptance reserves mentoring capacity. A declined solution stays in the student portfolio. **Nova prilika** publishes another listing. Share its **Otvori oglas** link within the local rehearsal.
4. **Mentor.** As Mina open **Moje prijave → Termin i razgovor** and propose a time. As **Una**, confirm it and ask a question. As Mina return to the room, revise the answer and explain why. Verify both versions in **Portfolio**. The company can separately mark its promised benefit delivered.
5. **Reuse work.** After revision, Una can record one observation per student. Mina sees its author and date. When applying for **Veb razvoj**, she can opt in to sharing past observations and attach a solo project. **Most Softver** sees these only after reviewing the answer and before deciding. Students can revoke note sharing in **Moje prijave**. Paired projects stay private to the team.

## Pitch an idea

Open [Ideje](http://127.0.0.1:8011/ideas/) in the student navigation. If upgrading an earlier preview, run the migration and seed commands above using its existing database, then restart the server.

1. As Mina choose **Nova ideja**. Give the idea a title, describe a problem and your solution, and ask one question. Save privately or choose a company for feedback. Under **Moje ideje** you can send the same pitch to another company. The portfolio keeps one original.
2. Switch to the chosen company and open **Ideje → Zahtevi za savet**. Write a reply and optionally select one of the company's available mentors. Written feedback works even if all mentor slots are taken. As Mina, open **Ideje → Termin i razgovor** to schedule the review. Each mentoring conversation keeps its own revision in the portfolio.
3. Open **Prvi minut igre** to pitch the first 60 seconds of a mobile game to Nordeus, or **Ideja bez granica** to pitch any idea to Most Softver. Submit one saved or new idea. Only the organizer receives that entry. Under **Ideje → Novo takmičenje**, a company can set a topic or leave it blank, specify criteria, reward and deadline, and later review entries.
4. After the deadline, or after confirming early closure, the organizer can pick one winner. The choice is final. Each entrant sees their own outcome in **Ideje**. The winning project is marked in its owner's portfolio. A company may offer mentorship to any entrant independently of the prize.

The original [2:1 exercise](http://127.0.0.1:8011/challenge/) still supports voting, the two-button editor, a captain and a mentor in separate windows. Its bookings share mentor capacity with the new workflow. The new feed uses original [illustrations and prompts](demo/korak/static/ARTWORK.md).

## Verify

```bash
.venv/bin/python demo/manage.py check
.venv/bin/python demo/manage.py makemigrations --check --dry-run
.venv/bin/python demo/manage.py test korak
node --check demo/korak/static/feed.js
node --check demo/korak/static/student.js
node --check demo/korak/static/play.js
ruff check demo --exclude migrations
ruff format --check demo --exclude migrations
```

Node and Ruff are optional development tools. Django tests use an isolated database and exercise simultaneous requests for the last event seat and mentor opening. For a separate PostgreSQL test database, set `KORAK_PGDATABASE` and the usual local libpq environment settings. This takes precedence over SQLite. Use a dedicated development role allowed to create test databases.

This prototype was built with AI assistance. Check the event’s original-code rules before submitting. The student and provider study in the plan is still pending.

## Team and contact

| Name | Instagram | LinkedIn |
| --- | --- | --- |
| Nikola Kolarović | [nikolas.path](https://www.instagram.com/nikolas.path/) | TODO: LinkedIn URL is not known |
| Nikola Gnjatović | [apifailed](https://www.instagram.com/apifailed/) | TODO: LinkedIn URL is not known |
| Miloš Vuksan | [milos_vuksan08](https://www.instagram.com/milos_vuksan08/) | TODO: LinkedIn URL is not known |

Repository owner on GitHub: [NikolaKNS](https://github.com/NikolaKNS).
