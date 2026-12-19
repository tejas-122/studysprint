# StudySprint

[Open the live study planner](https://studysprint-1.netlify.app/)

StudySprint is a browser-based study planner for the IAIB 2026 BUILD Education challenge. It helps students see where their study time goes, identify subjects that need revision, and work toward a weekly study goal.

## Try it locally

With Node.js 20 or later installed, start the local server.

```sh
npm start
```

Open `http://127.0.0.1:4173`. There are no application dependencies to install. For deployment, serve the project root on a static host with `index.html` as the entry point.

## What the app stores

StudySprint starts with fictional sessions and an eight-hour weekly goal. **Clear samples** removes the original examples. Sessions you add or edit are kept.

StudySprint saves your weekly goal and sessions in this browser’s local storage for this site. Each session has a date, subject, duration in minutes, confidence rating, ID, creation time, and sample flag. The app calculates charts, alerts, and streaks from those records.

Use the same browser profile and site address to see your saved history. Clearing site data removes it. If the browser blocks storage, StudySprint shows a warning and keeps changes only while the page is open.

## Features

| Requirement | How it works |
| --- | --- |
| Add a session | Log the date, subject, positive study minutes, and a confidence rating from 1 to 5. Future dates and invalid entries are rejected. |
| Saved history | See sessions newest first. With local storage available, sessions and the goal survive a refresh or reopening the site. |
| Edit and delete | Correct any saved session or confirm its deletion. The dashboard and alerts update immediately. |
| Filter | Select a chart segment or subject name to see that subject’s sessions for the last week. Select a day on the streak tracker to review its sessions. You can also set the subject and inclusive date range in the history filters. |
| Weekly goal and dashboard | Set a target in hours. See your study total, subject chart, lowest recorded confidence, and progress bar. |
| Smart alerts | Get a revision prompt when a tracked subject goes three or more calendar days without a session. A second alert shows the time left to reach your target or confirms you reached it. |
| Study streak | See how many consecutive days you have studied. A streak can still continue today if you studied yesterday. |

The weekly goal and chart use today and the previous six local calendar days. Lowest confidence uses all saved sessions. If ratings tie, the most recent session with that rating determines the subject shown.

## Screenshots

![Desktop dashboard with weekly progress, subject chart, alerts, lowest confidence, and the start of session history](screenshots/desktop.png)

<img src="screenshots/mobile.png" width="390" alt="Mobile StudySprint dashboard with a single-column layout">

## Testing

```sh
npm test
```

The Node test suite covers the rolling window, calendar boundaries, validation, revision alerts, goal calculations, lowest confidence, filters, and study streaks. The app was also exercised in fresh Chromium browser contexts on desktop and at a 320-pixel phone width, including refresh persistence and updates between two tabs.

## Tools used

- **HTML, CSS, JavaScript and SVG** for the interface, fox logo, icons, and interactive subject chart.
- **DM Sans** from Fontsource for typography. The [font](dm-sans.woff2) is served locally with its [SIL Open Font License](dm-sans-LICENSE.txt).
- **Web Storage and Web Locks APIs** for saving data and coordinating writes between tabs in supported browsers.
- **OpenAI Codex** assisted with development and testing. **OpenAI ImageGen** created the [study fox illustration](study-fox.webp).
- **Git** for version control and **GitHub** for the public repository.
- **Netlify** hosts the live app shown in the walkthrough. **GitHub Pages** hosts a second deployment.
- **Node.js and npm** for the local static server and built-in test runner.
- **Playwright and Chromium** for browser checks, screenshots, and the walkthrough recording.
- **ElevenLabs** for the final video’s AI voiceover. **Windows Speech Synthesis** provided the draft narration.
- **PowerShell and FFmpeg** for the walkthrough and WebP image conversion.

The app was built without a separate app builder.
