# StudySprint

StudySprint is a browser-based study planner for the IAIB 2026 BUILD Education challenge. It helps students see where their study time goes, identify subjects that need revision, and work toward a weekly study goal.

## Try it locally

With Node.js 20 or later installed, start the local server.

```sh
npm start
```

Open `http://127.0.0.1:4173`. There are no application dependencies to install. For deployment, serve the project root on a static host with `index.html` as the entry point.

StudySprint opens with fictional sessions and an eight-hour goal. Use **Clear samples** to remove the example sessions. Sessions you add or edit are kept. The app stores sessions and your goal on the current browser and site.

## Features

| Requirement | How it works |
| --- | --- |
| Add a session | Log the date, subject, positive study minutes, and a confidence rating from 1 to 5. Future dates and invalid entries are rejected. |
| Saved history | See sessions newest first. Sessions and the goal persist after a refresh or when you reopen the app in the same browser. |
| Edit and delete | Correct any saved session or confirm its deletion. The dashboard and alerts update immediately. |
| Filter | Narrow history by subject, start date, end date, or any combination. Date endpoints are included. |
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

- **HTML, CSS and JavaScript** for the interface, inline icons, and subject chart. No frontend framework, charting library, or external font.
- **Web Storage and Web Locks APIs** for saving data and coordinating writes between tabs in supported browsers.
- **OpenAI Codex** for AI-assisted development and testing.
- **Node.js and npm** for the local static server and built-in test runner.
- **Playwright and Chromium** for browser checks, screenshots, and the walkthrough recording.
- **PowerShell, Windows Speech Synthesis, and FFmpeg** for producing the narrated walkthrough.
