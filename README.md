# Connect Four

A free browser game against a five-ply alpha-beta AI. Click a column or press
1–7 to drop a red disc. Make four in a row before the computer does.

The game runs entirely on the visitor's device. No server, accounts, API keys,
tracking, paid services, dependencies, or build step. The AI runs in a Web Worker
so the interface stays responsive. New game cancels any search in progress.

## Local preview

Run `python3 -m http.server 8080` in this directory, then visit
http://localhost:8080. Serve over HTTP; opening index.html directly as a file
does not support the JavaScript modules and worker.

## Tests

Run `npm test` (Node.js 18 or later). No npm install is needed.
The checked-in oracle fixtures compare scores and moves against the original
Python engine for legal positions, both colors, several depths, and heuristic
variants. Additional tests cover wins, draws, gravity, traps, and input safety.

## Free GitHub Pages hosting

This project belongs in its own **public** repository, separate from any private
coursework repository. Push only this directory. In the new repository's
Settings → Pages, choose **Deploy from a branch**, **main**, **/ (root)** and Save.
The resulting `https://USERNAME.github.io/connect-four/` link works on phones
and computers. No custom domain or paid plan is needed for a public repository.

The source contains only the browser game and tests, with no private coursework
files or repository history. Scores last for the current page visit.
