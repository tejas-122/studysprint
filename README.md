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
- **OpenAI Codex** for AI-assisted development and testing, with built-in **ImageGen** for the [study fox illustration](study-fox.webp).
- **Node.js and npm** for the local static server and built-in test runner.
- **Playwright and Chromium** for browser checks, screenshots, and the walkthrough recording.
- **PowerShell, Windows Speech Synthesis, and FFmpeg** for the narrated walkthrough. FFmpeg also encoded the illustration as WebP.

<details>
<summary>Illustration prompt</summary>

A single original spot illustration for the study planner dashboard, isolated on a genuinely TRANSPARENT background. Wide landscape 3:2 composition with a neat compact silhouette, comfortable clear space around every edge. A very appealing young rust-orange fox with pointy ears, cream cheek fur and a big bushy white-tipped tail sits at a desk in a three-quarter view looking down and slightly to the LEFT. Wears big charcoal/navy over-ear headphones, with ears poking up. Focused peaceful face, black nose, closed eyes, small pleased smile. The fox is studying a large open ivory textbook at center foreground, holding a yellow pencil against the page in its paw. A low stack of 3 differently colored textbooks on its left (sage, periwinkle, coral), and a little cream coffee mug with steam and a small leafy houseplant in a terracotta pot on its right. A couple of tiny twinkly four-point golden stars and short black emphasis lines above. The book, props and fox are a single cohesive grouping along a short grounding shadow, no furniture legs or large desk. Drawn by a skilled editorial illustrator for a premium independent stationery brand. Clean hand inked varied dark brown key lines, textured gouache fills, subtle colored pencil stippling, warm limited palette, chunky shapes, delightful silhouette, small carefully chosen details. Flat graphic 2D, charming and polished. NO background scene or color block, no words, no lettering, no logo, no watermark, no border, no 3D. Show the whole vignette with nothing cut off, maximize the illustration on the canvas.

</details>
