<img src="logo.svg" width="72" height="72" alt="">

# OpenProfessor

**A Socratic tutor that turns any subject into a path and makes you prove each idea.**

Type what you want to learn, or attach your own notes. OpenProfessor maps the ideas you cannot skip, teaches each one in short steps on a chalkboard, and then asks you to apply it to a new case without help. An idea counts as learned only when you do that. Reading it does not count.

**Try it now: <https://openprofessor.org/>**. **Try a sample lesson** works right away, with no key and no model; for your own topic, connect your own model.

*En español: [ver abajo](#en-español).*

| Each idea is taught in short steps, with visuals when they help | Then you prove it on a new case, and a wrong answer gets one Socratic hint |
|---|---|
| ![A lesson step about compound interest, with a chart comparing compound and simple interest](assets/shot-lesson.png) | ![A question on the chalkboard with a diagnosis of the learner's mistake and a hint](assets/shot-question.png) |
| **A guided course in four levels** | **Start from any question or your own notes** |
| ![A study path for SQL with levels, modules and prerequisites](assets/shot-path.png) | ![The home screen: "What do you want to learn?" on a chalkboard](assets/shot-home.png) |

## What it does

- **A sample lesson that needs nothing.** A short lesson on why a SQL join can inflate a total, written in advance and graded in the page: a prediction, a hint aimed at the likely mistake, and a new case in another domain. No key, no model, no network calls.
- **Three ways to study.** A quick session of 3 to 6 ideas; a guided course in 4 levels with lessons, practice, level exams and spaced review; or exam prep, built from the published content outline of a professional credential (case labs, mock exams, readiness by area). Exam prep prepares you; it does not grant or replace a credential.
- **Your own material.** Attach a PDF, text or Markdown file. Definitions then come only from it, with page citations, and every quote is checked against the source.
- **Starts from what you think.** Each idea opens with a prediction about a concrete case when the subject allows it. Right for the right reason: go straight to a harder case. Right for a shaky reason, or wrong: the explanation starts from that.
- **Proof, not reading.** Each idea ends with a check question and a transfer question on a case that looks nothing like the example. Wrong answers get one Socratic hint, then a direct explanation with a different example. Applying an idea once shows you can do it today; a review a few days later checks that it sticks.
- **Mistakes to revisit.** Each miss is diagnosed as a specific misconception, missing background, slip or misreading. Open items steer your next questions until you solve a new case without help.
- **Figures that check out.** Numbers in questions are recomputed before you see them. A lesson whose figures do not add up is written again once and then flagged; an exam or review question that fails the check is dropped.
- **Table questions the app computes itself.** A question that counts rows or adds up a column carries its tables and an explicit operation (count, sum, inner or left join, filters). The rows you see and the answer the grader accepts come from the same data; a question whose wording, options or explanation disagree with it is written again once, and if it still fails it is removed and never scored. See [what is checked](#what-is-checked-and-what-is-not).
- **Visuals, not decoration.** Charts, tables, flows, decision trees and small calculators with sliders, chosen by the tutor only when they help.
- **Audio lessons.** A spoken version of each lesson, read by your browser.
- **Easier to read** (smaller steps, helpful with ADHD), **English and Spanish**, light and dark themes, keyboard shortcuts.
- **No server, no account.** OpenProfessor is a static page. Your progress stays in your browser (or in your Claude account when it runs inside Claude). Backups are one JSON file.

## Run it

OpenProfessor is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python -m http.server 8000
```

Then open <http://localhost:8000>. (Opening `index.html` straight from disk mostly works, but PDF reading and local models need a real `http://` address.)

To publish it, put the folder on GitHub Pages, Netlify, Cloudflare Pages or any static host.

## Connect a model

Open **Model** in the left menu. OpenProfessor works with:

| Option | What you need | Notes |
|---|---|---|
| **Anthropic API** | A key from [console.anthropic.com](https://console.anthropic.com) | Each task gets the model it needs: Claude Haiku 5.5 to grade, Claude Sonnet 5.5 to teach, Claude Opus 5.5 for Pro plans. |
| **OpenAI** | A key from [platform.openai.com](https://platform.openai.com) | Newer reasoning models are handled: OpenProfessor sends `max_completion_tokens` and no `temperature`. |
| **Google Gemini** | A key from [aistudio.google.com](https://aistudio.google.com) | Uses Gemini's OpenAI-compatible endpoint. |
| **OpenRouter** | A key from [openrouter.ai](https://openrouter.ai) | One key for hundreds of models from many labs. |
| **Groq**, **Mistral**, **xAI**, **Together**, **DeepSeek** | A key from each provider's console (linked in the panel) | One button each in the panel. |
| **Ollama** (local, free) | Ollama running on your computer | OpenProfessor talks to Ollama's own API, asks for a 16k context and constrains replies to JSON, so no extra setup is needed when you run OpenProfessor locally. From the online demo, start Ollama with `OLLAMA_ORIGINS=https://openprofessor.org`. Use a capable model (14B or larger) on a GPU: in our test a 4B model on a laptop CPU took about 8 minutes per lesson and got an expected answer wrong. |
| **LM Studio** (local, free) | LM Studio's local server | Turn on CORS in the server settings; load the model with at least 16k tokens of context. |
| **Any other OpenAI-compatible server** | Its address, a model id and usually a key | It must stream `/chat/completions` and accept calls from web pages (CORS). |

In November 2026 every hosted provider above answered a browser preflight from the demo's address, so they work from the online demo as well as locally. **Load the list of models** in the panel asks the server which chat models it offers, so you do not have to know the exact names. If a server rejects a parameter (`max_tokens`, `temperature`, or an output limit that is too high), OpenProfessor retries once without it and remembers that for the rest of the visit. Switching providers in the panel keeps each provider's key and models separate.

Like inside Claude, OpenProfessor uses **three model levels**, and the Model panel lets you pick one model for each: **Quick** for instant responses and grading, **Standard** for lessons and explanations, **Maximum** for Pro paths, plan audits and mock exams. With the Anthropic API they default to Haiku 5.5, Sonnet 5.5 and Opus 5.5; with other servers, empty levels use the standard model. **Model usage** still lets you trade quality for cost across all tasks.

Bigger models give better lessons and fairer grading. For local use, a model with strong instruction following and reliable JSON output works best; reasoning models are fine (their `<think>` text is hidden).

**Inside Claude** (published as a Claude artifact), OpenProfessor uses the viewer's Claude account automatically and saves progress to it. Nothing needs to be set up.

### Privacy

- Your API key is stored only in your browser (`localStorage`) and is sent only to the address you typed.
- Lessons, answers and your attached material go to the model you chose, and nowhere else.
- There is no analytics and no backend.

## Project layout

```
index.html          the page shell
logo.svg            the mark: an open "O" in chalk on the slate board
css/openprofessor.css
                    all styles (design tokens, layout, components)
js/                 the app, as classic scripts loaded in order by index.html
  migrate.js        one-time move of data saved under earlier names ("may.", "sokra.")
  i18n.js           every interface string, English and Spanish
  util.js           escaping, Markdown, math (KaTeX) and a safe formula evaluator
  store.js          saving: your Claude account or this browser
  providers.js      Anthropic API and OpenAI-compatible connections, Model panel
  llm.js            the model call used by every feature, usage ledger
  material.js       reading PDFs and text, retrieval of relevant pages
  prompts.js        every prompt the tutor sends
  visuals.js        chart, table, flow, tree, hierarchy, KPI and calculator visuals
  practice.js       figure verification and guided practice
  dataq.js          table questions the app checks and computes itself
  ledger.js         mistakes to revisit
  cards.js          turning a model reply into a lesson card
  sample.js         the sample lesson: no model, graded in the page
  state.js, shell.js, home.js, session.js, course.js, runner.js, render.js,
  audio.js, wayfinding.js, boot.js
                    screens, navigation and start-up
lib/                KaTeX and pdf.js (see THIRD_PARTY_NOTICES.md)
dev/                tools for working on OpenProfessor without a real model
```

The scripts share one global scope on purpose, so there is nothing to build. Load order matters and lives in `index.html`.

## What is checked, and what is not

| Exercise | How it is graded | Checked before you see it |
|---|---|---|
| Table questions with `data` and `calc` (counts and sums over one table or one inner/left join) | The app computes the answer and has the last word: a number is graded in the page, with targeted hints for known wrong values. When the model writes the feedback, it can never accept a number other than the computed one ("3 rows" when the rows give 2 is wrong), and an answer with no number gets at most partial credit | Tables, keys, columns, join keys, filters and aggregation exist and are stated in the question; facts in the text come from the rows; exactly one option equals the result; the explanation states it |
| Other questions next to a displayed table | The model grades the reasoning | Sentences like "PO 100 has three items", and "how many" options, are compared with the rows shown on the same card. This is a narrow check: it cannot certify other prose |
| Questions with figures | The model grades | Each figure's arithmetic is recomputed |
| Guided practice steps | In the page | Each numeric step's arithmetic is recomputed; a first miss gets a hint |
| Choice questions | In the page when right; the model diagnoses a wrong pick | The right option is present exactly once |
| Open reasoning questions | The model | Nothing deterministic: the grader can be wrong, and **Report error** removes the question from your score |
| The sample lesson | In the page | Every number comes from its tables |

A question that fails its checks gets one rewrite. If the rewrite fails too, the question is removed, nothing is scored, and the idea comes back once at the end with a new card.

## Working on OpenProfessor

You can click through every screen without an API key:

- **Fake model in the page:** open the browser console on OpenProfessor and run `await import('./dev/mock-model.js')`.
- **Fake model server** (tests the real streaming code for both APIs): `node dev/mock-server.mjs`, then in **Model** choose *OpenAI-compatible* with address `http://localhost:8790/v1`, or *Anthropic API* with key `test-key` and the advanced address `http://localhost:8790`.

Each model call names its task (`feat: 'lesson'`, `'grading'`, …), which picks the model tier and labels the usage ledger. New prompts go in `js/prompts.js`; new interface text goes in both languages in `js/i18n.js`.

**Tests.** No packages needed: Node 20 or later, and Chrome or Chromium for the browser checks (set `CHROME` to its path if it is not found).

```
node --test dev/test/unit.mjs          # the checks that decide whether a question may be scored
python -m http.server 8000             # then, in another terminal:
node dev/test/e2e.mjs                  # sample lesson, home, Spanish, phone width, saved sessions, Model panel, fake-model lessons
node dev/test/capture.mjs captures     # screenshots of home and the sample at desktop, tablet and phone width
```

With the fake model, a goal containing "join" gets a lesson with checked table questions, and a goal containing "BUGDEMO" gets a card whose question contradicts its own table, to see it removed.

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), and open an issue first for anything large. Issues labelled [good first issue](https://github.com/josetrejor-cmyk/openprofessor/labels/good%20first%20issue) are a good place to start.

## Questions, ideas and feedback

- **Questions, ideas, or to show how you use it:** [GitHub Discussions](https://github.com/josetrejor-cmyk/openprofessor/discussions)
- **Something broken:** [open an issue](https://github.com/josetrejor-cmyk/openprofessor/issues/new/choose)
- **Anything else, or to talk to the author:** [hello@openprofessor.org](mailto:hello@openprofessor.org)
- **A security problem:** [report it privately](https://github.com/josetrejor-cmyk/openprofessor/security/advisories/new) or email hello@openprofessor.org (see [SECURITY.md](SECURITY.md))

Inside the app, **Send feedback** in the side menu leads to the same place.

## License

Copyright (C) 2026 josetrejor-cmyk

OpenProfessor is free software: you can redistribute it and/or modify it under the terms of the **GNU Affero General Public License, version 3** ([AGPL-3.0](LICENSE)), as published by the Free Software Foundation. It is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the [LICENSE](LICENSE) for details.

In short: you can use, study, change and share OpenProfessor, including commercially. If you offer a modified version to people over a network (for example as a website or a hosted service), you must also offer them the source code of your version under the same license.

Bundled libraries keep their own licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## En español

**OpenProfessor es un tutor socrático:** convierte cualquier tema en una ruta y te pide demostrar cada idea aplicándola a un caso nuevo, sin ayuda. Leer no cuenta.

- **Preguntas, ideas y opiniones:** en [GitHub Discussions](https://github.com/josetrejor-cmyk/openprofessor/discussions), o con **Envía tu opinión** en el menú de la app. Para todo lo demás: [hola@openprofessor.org](mailto:hola@openprofessor.org).
- **Pruébalo en línea:** <https://openprofessor.org/>. **Prueba una lección de muestra** funciona de inmediato, sin key ni modelo; para tu propio tema, conecta tu modelo.
- **Para usarlo en tu computadora:** sirve la carpeta con `python -m http.server 8000` y abre <http://localhost:8000>. No hace falta instalar ni compilar nada.
- **Modelo:** abre **Modelo** en el menú. Puedes usar tu API key de Anthropic, un modelo local con Ollama o LM Studio, o cualquier servidor compatible con OpenAI (OpenRouter, DeepSeek…). Dentro de Claude usa tu cuenta automáticamente.
- **Privacidad:** tu key y tu avance se guardan solo en tu navegador. Tus lecciones y tu material van únicamente al modelo que elijas.
- **Ollama:** OpenProfessor pide por sí solo el contexto y el formato que necesita. Desde la demo en línea, inicia Ollama con `OLLAMA_ORIGINS=https://openprofessor.org`. Usa un modelo de 14B o más, idealmente con tarjeta gráfica.
- **Licencia:** AGPL-3.0. Puedes usar, modificar y compartir OpenProfessor, incluso con fines comerciales; si ofreces una versión modificada en línea, debes publicar su código con la misma licencia.
- **Para contribuir:** lee la sección *Working on OpenProfessor*; los textos de la interfaz van en los dos idiomas en `js/i18n.js`.
