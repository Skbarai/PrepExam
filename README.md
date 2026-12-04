# 🎯 PrepExam

**PrepExam is one browser extension that lets you prepare for your exam the way you want.** Set your exam date, upload your syllabus, track every topic, study with a focus timer, block distracting websites, and get spoken reminders to drink water and start your study blocks.

Everything stays on your computer. No account, no server, no tracking.

> **Free to download and use for personal and other noncommercial purposes.** You may not sell PrepExam or publish it (or any modified version) commercially, for example on the Chrome Web Store or as a paid app. See [License](#license).

![Home](screenshots/home.png)

## Features

- **Your own profile** – name, exam name, exam date, exam time and daily study goal. Nothing is hard-coded.
- **Countdown** – days, hours, minutes and seconds to your exam, on the home page and in the top bar (*Exam in 89d 16h 31m*). A progress ring shows how much of today's goal you have reached.
- **Study hours chart** – your study time for the last 14 days, with your daily goal as a dashed line.
- **Quick stats** – next water reminder, study streak, daily goal and days left to the exam, always visible on Home.
- **Syllabus builder** – upload one or **several** files at once (or add more one by one on the review screen) – a **PDF, Word (.docx), text file or a photo/scan** (or paste text). PrepExam builds subjects and topics for you. You check them before importing.
- **Built-in OCR** – PDFs use their own text first; scanned pages and photos are read with OCR automatically. If the results look wrong, click **Build with OCR** on the review screen to re-read the whole file with OCR (English and Nepali). This handles scans and old Nepali fonts too. It runs offline inside the extension, and you can switch it off.
- **Stage for every topic** – Not started → Learning → Practicing → Revision → Mastered. Each stage adds 25% (0 / 25 / 50 / 75 / 100%) to your progress, and every subject has a checkbox to mark it completed. Search topics, hide mastered ones, or expand and collapse all subjects.
- **Daily routine + focus timer** – plan blocks with a time, subject and length, tick them off, and log study time.
- **Voice reminders** – water, study blocks, and an optional "say the time" every hour. Choose a **Boy** or **Girl** voice and set the voice speed.
- **Quote of the hour** – a new exam motivation quote every hour on the home page.
- **Notification panel** – click the bell to see the next water time, next study block, days left to your exam and the last alert. Pause all reminders with one switch.
- **Website blocker** – open **Block sites** in the top bar, type a website and press Enter. It is blocked and saved straight away, and subdomains are blocked too.
- **Deep blue UI** (with a light mode).

## Install (Developer mode)

You need Google Chrome 120 or newer. Edge and Brave work too.

1. **Download** this project from GitHub: click the green **Code** button, then **Download ZIP**, and unzip it.
   (Or run `git clone https://github.com/YOUR-USERNAME/PrepExam.git`.)
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked**.
5. Select the folder that contains `manifest.json`. After unzipping from GitHub this folder is usually called `PrepExam-main`.
6. Click the puzzle icon in the toolbar and **pin PrepExam** 📌.
7. Click the PrepExam icon. The app opens in a new tab.

> Using Edge? Open `edge://extensions`. Using Brave? Open `brave://extensions`. The steps are the same.

> Keep the unzipped folder where it is. Chrome loads the extension from that folder, so if you move or delete it the extension stops working.

## First-time setup

A short 3-step setup opens the first time:

1. **Your details** – your name, exam name, exam date, exam time and daily goal (in hours).
2. **Reminders** – water, hourly time announcement, study-block voice.
3. **Syllabus** – upload or paste it.

Not in the mood? Click **Skip** or the **✕** (top right) to skip everything. You can change all of it later in **Settings**, or run the setup again from **Settings → Setup & data → Run setup again**.

![Setup](screenshots/setup.png)

## Using PrepExam

The top bar has the main pages, the exam countdown, the bell and your profile. The ☰ button on the left opens the menu, and the ‹ › arrows go back and forward.

| Page | What it does |
| --- | --- |
| **Home** | Greeting, study hours chart, countdown, today's routine, quick stats, quote of the hour |
| **Timer** | Focus timer. Time is logged to a subject you pick, or one you type yourself |
| **Syllabus** | Subjects and topics. Pick a stage for each topic |
| **Routine** | Your daily study blocks |
| **Block sites** | Websites that are blocked in this browser |
| **History** | Past study time |
| **Mistakes** | Notes on questions you got wrong |
| **Settings** | Profile, reminders, voice, backup |

### Upload your syllabus

Go to **Syllabus → Upload**. PrepExam works out the structure of your syllabus by itself, so it does not need one fixed format. It understands:

- **Groups:** *Paper*, *Part* and *Section* headings (also in Nepali, such as *प्रथम पत्र* and *खण्ड*). These are shown as a label on each subject, for example *Paper II · Section A*.
- **Subjects:** *Unit*, *Chapter* or *Module* headings, numbered subjects (`1. Computer Networks`), Word or Markdown headings, ALL CAPS headings, plain headings above a list, `I.` / `A.` lists, and indented outlines.
- **Topics:** `1.1`, `1.1.1`, `a)`, `i)`, bullets, `Label: description` lines, and `Subject: topic; topic; topic` lines. If a level is missing (for example `UNIT 1` followed directly by `1.1`), it still works.
- **Nepali digits** such as `१.१`.
- **Clean-up:** it removes page headers and footers, marks and hours such as *(20 Marks)* or *(4 hrs)*, exam-scheme lines, and sections such as *References*, *Notes* and summary tables.

You then see a review screen. Each subject shows its number of topics (and its section weight, if the syllabus has one). Rename subjects, open **View / edit topics** to change the topics (one topic per line), untick anything you don't want, then import.

![Review](screenshots/syllabus.png)

After importing, use the stage buttons to track every topic: **Not started → Learning → Practicing → Revision → Mastered**. Use the search box to find a topic, **Hide mastered** to focus on what is left, and **Expand** / **Collapse** to open or close all subjects. Click ✕ to delete a topic.

![Syllabus stages](screenshots/syllabus-review.png)

### Scans, photos and broken letters (OCR)

Some PDFs are only pictures of pages, and some Nepali PDFs use an old font, so the text comes out wrong (for example `k|yd kq` instead of `प्रथम पत्र`). By default PrepExam reads **every page of every PDF with OCR** (Tesseract.js, English + Nepali), because it gives better results than the PDF's own text for many syllabi. Word and text files are not read with OCR, since their text is exact.

- OCR runs **on your computer**. Nothing is uploaded, and it works offline.
- It takes several seconds per page. A progress bar shows the page being read, and you can cancel.
- After the import, the review screen tells you which pages were read with OCR. Check those topics for small spelling mistakes (for example a `1.8 The` read as `1.8 116`).
- You can also upload a **photo or screenshot** (PNG, JPG, WebP, BMP). Use a sharp, straight, well-lit photo.
- To use the PDF's own text instead (faster), untick **Always read PDFs with OCR** on the **Paste text** screen. PrepExam then uses OCR only for pages with no text or broken letters.

Tips:
- Old `.doc` files aren't supported. Save as `.docx` or PDF.
- No headings? Put **one topic per line**.

### Daily routine

Go to **Routine**. Pick a time, choose a subject (or type your own, no syllabus needed), set the length in minutes, add an optional label, then press **Add** (or Enter). The page shows your planned hours per day. Tick blocks off on the **Home** page.

### Block websites

Go to **Block sites**.

1. Type a website, for example `youtube.com`, and press **Enter** (or click **Block**).
2. It is blocked and saved straight away. Subdomains are blocked too (`youtube.com` also blocks `m.youtube.com`).
3. Tabs that are already open on a blocked site are closed off automatically.

A site can only be removed with its **Remove** button, after two warnings. This makes it harder to give in to a distraction.

![Blocked sites](screenshots/blockedsites.png)

## Reminders – how they work

Reminders run in the background and speak aloud using your computer's voice. They work **even when the PrepExam tab is closed**, as long as **Chrome is running**.

To keep Chrome running in the background:

1. Open `chrome://settings/system`.
2. Turn on **Continue running background apps when Google Chrome is closed**.

### Reminder settings

Go to **Settings** to set up each reminder:

- **Study reminders** – remind me at each routine block, and how many minutes before the block starts.
- **Water reminder** – remind me to drink water every 30 minutes to 4 hours, between a **From** and an **Until** time. The reminders repeat on the clock. For example, from 8:00 every 2 hours gives 8:00, 10:00 and so on.
- **Hourly time announcement** – an optional "say the time" every hour.
- **Quiet hours** – no reminders between the times you choose.
- **Voice speed** – make the voice slower or faster.
- **Voice** – choose **Boy** or **Girl**. Tap each one to hear it, then press **Set**.

![Choose a voice](screenshots/voice-reminders.png)

### Notification panel

Click the **bell** to see what is coming. The panel shows the next water reminder, the next study block, the days left to your exam and the last alert. Use the **On** switch to pause all reminders, **Test voice** to hear a reminder, and **Settings** to change them.

![Reminders](screenshots/reminders.png)

Tips:
- Turn your volume up and make sure your computer has a text-to-speech voice (Windows and macOS have one built in).
- Use the **Test** buttons in Settings to hear each reminder.
- The toolbar icon shows the days left to your exam.

## Backup and moving to another computer

Your data is saved in the browser. To back it up:

1. Go to **Settings → Setup & data**.
2. Copy the backup text and save it in a file.
3. On the other computer, paste it in the same box and click **Import**.

**Reset all** deletes your data from this browser, so make a backup first.

> Removing the extension or clearing site data deletes your data. Make a backup first.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your profile and progress |
| `alarms` | Time the reminders |
| `notifications` | Show reminder pop-ups |
| `tts` | Speak reminders aloud |
| `offscreen` | Play the reminder chime in the background |
| `declarativeNetRequest` | Block the websites on your block list |
| `tabs` | Close or redirect tabs that are open on a blocked website |

No data leaves your computer. OCR needs no extra permission.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| No voice | Check volume. Click **Test voice** in the bell panel or **Test** in Settings. Make sure Chrome isn't muted and your system has a speech voice |
| Reminders don't come | Chrome must be running (see above). Check the bell panel is switched **On**, and that the time isn't inside your quiet hours |
| PDF says "No readable text" | OCR could not find text on the page. Try a sharper PDF or photo, or paste the text |
| OCR does not start | Reload the extension in `chrome://extensions`. Make sure the `lib/tesseract` folder is complete (about 6 MB). The review screen shows the reason when OCR fails |
| Topics look wrong after upload | Edit them on the review screen (one topic per line). If a layout is read wrongly, open an issue and attach the text. See `tests/` for how layouts are tested |
| A site is not blocked | Check that it is in the list on **Block sites**. Type only the domain, for example `youtube.com` |
| Extension errors after an update | Go to `chrome://extensions` and click the ⟳ reload button on PrepExam |

## Updating

Download the new version from GitHub (**Code → Download ZIP**, or `git pull` if you cloned it) and replace the old files. Then click the ⟳ reload button on PrepExam in `chrome://extensions`. Your data is kept.

## Project structure

```
PrepExam/
├── manifest.json        Chrome extension manifest (MV3)
├── background.js        Alarms, voice, notifications
├── app.html             The app page
├── offscreen.html/js    Plays the reminder chime
├── blocked.html         Page shown when a blocked website is opened
├── alert.html/js        Backup reminder window
├── css/app.css          Styles
├── js/
│   ├── app.js           Main app (pages, timer, syllabus, routine)
│   ├── extras.js        Top bar, menu, notification panel, navigation
│   ├── features.js      Website blocker and extra features
│   ├── wizard.js        First-time setup
│   ├── syllabus_parser.js  Turns syllabus text into subjects/topics
│   ├── syllabus_ui.js   Upload / review screens
│   ├── readers.js       Reads PDF, Word, text and image files (with OCR)
│   ├── quotes.js        Motivation quotes
│   └── bridge.js        Chrome API helper
├── lib/
│   ├── pdf.min.mjs, pdf.worker.min.mjs   pdf.js (PDF reader, Apache-2.0)
│   └── tesseract/       Tesseract.js OCR, English + Nepali data (Apache-2.0)
├── sounds/chime.wav
├── icons/
├── screenshots/
├── tests/
│   └── parser.test.js   Syllabus layouts that must keep working (run: node tests/parser.test.js)
├── LICENSE              PolyForm Noncommercial License 1.0.0
└── README.md
```

## Credits

- PDF reading uses [pdf.js](https://github.com/mozilla/pdf.js) by Mozilla (Apache-2.0, license in `lib/`).
- OCR uses [Tesseract.js](https://github.com/naptha/tesseract.js) and [tesseract.js-core](https://github.com/naptha/tesseract.js-core) (Apache-2.0), with the English and Nepali models from [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) (Apache-2.0). Licenses are in `lib/tesseract/`.

## License

PrepExam is **source-available**, not open source in the strict sense. It is released under the [PolyForm Noncommercial License 1.0.0](LICENSE).

**You can:**
- Download, install and use PrepExam on your own computer, for free.
- Read the code, learn from it and change it for your own use.
- Share it with others, as long as you keep the `LICENSE` file and the copyright notice.
- Use it in a school, university, charity, public research or government setting.

**You cannot, without written permission from the author:**
- Sell PrepExam, or any version of it.
- Publish it, or any modified version, commercially. This includes the Chrome Web Store, Edge Add-ons, other app stores and paid websites.
- Use it as part of a paid product or service.

Third-party code keeps its own license: pdf.js in `lib/` and Tesseract.js in `lib/tesseract/` are Apache-2.0 (see `lib/pdfjs-LICENSE.txt` and the license files in `lib/tesseract/`).

For commercial use, contact the author through GitHub.
