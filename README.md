# Career Circus

Keep track of every job and internship you apply to: how far you got, what it
pays and what happened. It is free, needs no account, and your data stays in
your own browser.

**Live site:** <https://careercircus.pages.dev/>

![The applications list, with totals, filters and a table](docs/screenshots/applications.png)

## What it does

- **Track applications** in two sections, College Placements and Off Campus,
  with status, recruitment stage, stipend and CTC.
- **Find things quickly** with search, sorting, and filters for role type,
  status, stage and pay range.
- **Import a spreadsheet** (XLSX, XLS, XLSM or CSV, up to 20 MB). You match the
  columns, check a preview, and fix rows that could not be read.
- **Export** to CSV or Excel.
- **See your progress** on the Analytics page.
- **Use it anywhere:** it works on phones, by keyboard, and in light or dark
  mode.

New here? Choose **Try sample data** on the empty page to look around. You can
remove it with one click.

| Analytics in dark mode | On a phone |
| --- | --- |
| ![Analytics page with status and stage charts](docs/screenshots/analytics.png) | <img src="docs/screenshots/phone.png" alt="Applications shown as cards on a phone" width="260"> |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/zaidbinshams/career-circus.git
cd career-circus
npm install
npm run dev
```

Then open the address shown in the terminal.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app and reloads it when you change the code |
| `npm test` | Runs the automated tests |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm run preview` | Opens the built site, to check it before deploying |

## How your data is stored

There is no server and no database. Everything is saved in your browser's
`localStorage`, under these names:

| Name | What it holds |
| --- | --- |
| `career-circus-applications-v1` | Your applications |
| `career-circus-unreadable-v1` | A backup of saved data the app could not read, if there is any |
| `career-circus-preferences` | Which sections are shown, and the default one |
| `career-circus-theme` | Light or dark mode |
| `career-circus-view` | List or grid view |

Each application is checked when it is loaded. Anything that cannot be read is
set aside, and the app offers it as a download. Spreadsheets are read inside the
browser and are never uploaded. The page does load its fonts from Google Fonts.

## Limits

- Your data is **not synced**. Another browser or device starts empty.
- Clearing your browser's site data **deletes your applications**. Private
  windows forget them when closed. Export a copy now and then as a backup.
- Use one tab at a time. If two are open, the last one to save wins.
- Sorting by pay compares the numbers only and does not convert currencies.
- Importing an exported file gives the entries a new "Added" date.

## How the code is organised

| Folder | What is inside |
| --- | --- |
| `src/App.tsx` | Decides which page and dialog are open, and connects the parts |
| `src/components` | The parts of the page |
| `src/hooks` | Shared state, such as the saved applications and the filters |
| `src/utils` | Plain functions for validation, filtering, import and export, with their tests |
| `src/data` | The sample data |

Built with React, TypeScript and Vite. Spreadsheets are handled by
[SheetJS](https://sheetjs.com), which is only downloaded when you open Import or
Export.

## Deploying

The site is plain static files, so any static host works. On Cloudflare Pages,
use the build command `npm run build` and the output directory `dist`.

## License

[MIT](LICENSE)
