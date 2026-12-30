<p align="center"><img src="docs/hero.png" alt="Ebar Serious!, a study group app where everyone can see how far everyone has come. Two phone screens show the group board and one task." width="100%"></p>

<p align="center">
<a href="https://github.com/ssfshad/ebar-serious/actions/workflows/build.yml"><img src="https://github.com/ssfshad/ebar-serious/actions/workflows/build.yml/badge.svg" alt="Build status"></a>
</p>

**Ebar Serious!** ("serious this time!") is an app for a few friends preparing for the same goal, such as IELTS. They share one task list. Everyone logs their own hours, and the board shows who is ahead and what it takes to catch up.

The app is in Bangla. It runs on Android and in any browser, and it stays within the free plans of Firebase and Cloudflare.

## What's new

**v1.2**
- Add many words at once from [one shared Google Sheet](#add-many-words-from-one-google-sheet).
- Each word can have a level from 1 to 3, and flashcards can show one level only.
- The board says which friends added words since your last visit.
- Words can have more than one example.

**v1.1**
- [Vocabulary](#vocabulary): shared words, flashcards, a daily challenge and a scoreboard.
- Everyone picks their own colour.
- New versions arrive as a notification, and install from inside the app.

**v1.0**
- The first version: shared tasks, hours, XP, notices, chat and pokes, on Android and in the browser.

All versions are in [Releases](https://github.com/ssfshad/ebar-serious/releases).

## Reading the board

Each person gets one row, and each block is a task.

<img src="docs/board.png" alt="Two example rows. Rafi is at 83%, Shihan at 58%. Wider blocks take more hours, filled blocks are finished, half filled ones are in progress, and outlined ones are tasks Rafi has finished but Shihan has not." width="100%">

In the app, Shihan's row also says it in words: *5 hours behind Rafi*.

## Screens

| Tap a block | Log your hours | Notice board | Chat and pokes |
|:---:|:---:|:---:|:---:|
| <img src="docs/screen-panel.png" alt="Task details: time spent, deadline, link, key points and where everyone is" width="200"> | <img src="docs/screen-log.png" alt="Form for hours, day, key points and where you are stuck" width="200"> | <img src="docs/screen-notice.png" alt="Monthly notices with mentions" width="200"> | <img src="docs/screen-chat.png" alt="Group chat with tabs for private chats" width="200"> |
| Time spent, the link, key points and where everyone is | Type the hours and what you learned | One page per month, with @mentions | Group and private chat, and one poke an hour |

The names and messages in these pictures are made up.

- **Notifications you choose.** Each kind can make a sound, stay silent or be off. Everyone picks their own time for deadline reminders.
- **Your own colour.** Ten to choose from, and each person's is different.
- **Simple accounts.** A name and a password. New members also need the group code, once.
- **Updates inside the app.** When a new version is out, the phone gets a notification. The app downloads it, and Android asks before installing. This works from v1.1 on, so v1.0 needs one update by hand.
- **Forgot your password?** A friend sends you a reset link that works once, for one hour. The group sees a notice when a password is changed this way.

## Vocabulary

Everyone adds the new words they learn, with an English meaning, synonyms, antonyms and an example. Together they make one shared list.

| Shared words | Flashcards | Daily challenge | Scoreboard |
|:---:|:---:|:---:|:---:|
| <img src="docs/screen-words.png" alt="Total words, and how many each person added in the last 14 days" width="200"> | <img src="docs/screen-card.png" alt="Back of a flashcard with meaning, synonym and antonym" width="200"> | <img src="docs/screen-quiz.png" alt="Question with four meanings to choose from" width="200"> | <img src="docs/screen-score.png" alt="Marks for this week, day by day" width="200"> |
| One block for each word, in the colour of the person who added it | Words you know wait longer each time. Missed ones come again in the same round, and tomorrow | 10 questions, the same for everyone, one try a day | Today, this week and all time |

The challenge picks from words saved before that day. Any word can come, but words somebody got wrong come back most. You choose a meaning, or type a synonym or antonym. Any saved one counts as correct.

### Add many words from one Google Sheet

The group can keep its words in a shared Google Sheet. When the app opens, it says how many new words are waiting there. Someone looks at the list and presses one button, and everyone has them.

<p align="center"><img src="docs/screen-sheet.png" alt="Words waiting in the sheet, each with its level and the person it belongs to, under one button that adds them all" width="240"></p>

- **Columns:** Word, Meaning, Synonym, Antonym, Example 1, Example 2, Level and Name. Only the first two are needed.
- **Name** decides who the word is counted for. If it is empty, that is the person who syncs.
- Rows with a problem are skipped, and the app says which row and why.
- A changed row updates its word. A deleted row changes nothing in the app.
- Anyone with the link can read the sheet, so it should hold only words.

Each word can have a level from 1 to 3, and flashcards can show just one level.

## How XP works

| You do this | You get |
|---|---|
| Finish a task | 10 XP for each planned hour, at least 10 |
| Finish it by the deadline | 20% extra |
| Finish in less time than planned, with key points written | 20% extra |
| Practise outside the list | 5 XP for every 30 minutes, up to 20 a day |
| Study 7 days in a row | 30 XP |
| Daily word challenge | 1 XP for each right answer |

Every 100 XP is a new level.

## How it works

<img src="docs/how.png" alt="The app reads and writes tasks, logs and chat in Firebase. For a poke or message it calls a Cloudflare Worker, which checks who is asking, reads notification choices from Firebase and sends through Firebase Messaging to the phone. The worker also checks deadlines every hour." width="100%">

| Folder | What is inside |
|---|---|
| `app/` | Android app. The screens are plain HTML, CSS and JavaScript in `app/src/main/assets/`, and `logic.js` holds the progress, XP and vocabulary rules |
| `web/` | The Firebase code, and extra files for the browser version |
| `worker/` | Sends notifications, reads the Google Sheet, and checks every hour for deadlines and new versions |
| `firestore.rules` | Who can read and write what |
| `tests/` | XP, vocabulary and sheet rules, screens, access rules, the worker, and two users sharing data |

Every push to `main` runs all the tests. If they pass, it builds the signed APK and adds it to [Releases](https://github.com/ssfshad/ebar-serious/releases/latest).

## Use it for your own group

The published app belongs to one private group, and you can't join without its code. To run your own copy:

1. **Firebase.** Create a project. Turn on Email/Password login and Firestore, then publish `firestore.rules`. Add an Android app and replace `app/google-services.json`. Put your project ID in `web/db.js` and `worker/worker.js`, and your web API key in `web/db.js`.
2. **Cloudflare.** Deploy `worker/` and add your Firebase service account as an encrypted secret named `SERVICE_ACCOUNT`.
3. **Addresses.** Put your worker and website addresses in `app/src/main/assets/config.js`, the website address in `APPS` in `worker/worker.js`, and the worker address in `web/site/_headers`.
4. **Signing.** Create an Android key with the alias `ebar`. Add it to your GitHub Actions secrets as `KEYSTORE_B64` (the file in base64) and `KEYSTORE_PASS`. Replace the key fingerprint in `.github/workflows/build.yml` with yours.
5. **Website.** Upload the contents of `Ebar-Serious-web.zip` from your release to Cloudflare as a static site.
6. **Start the group.** The first person to sign up leaves the group code empty and gets a new code to share.

To work on it locally:

```bash
npm ci
npm run bundle
node tests/logic.test.js
```

Never commit a service account or a signing key. The Firebase API key in this repo only identifies the project. `firestore.rules` is what protects the data.

## Credits

Made by [Sk Shihan Fardin](https://github.com/ssfshad). The font is [Anek Bangla](https://github.com/EkType/Anek), under the SIL Open Font License.
