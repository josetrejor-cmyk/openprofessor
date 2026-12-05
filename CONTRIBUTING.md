# Contributing to OpenProfessor

Thanks for helping. OpenProfessor is plain HTML, CSS and JavaScript with no build step, so you can start in a minute.

*En español: puedes escribir issues y pull requests en español o en inglés.*

## Run it

```
git clone https://github.com/josetrejor-cmyk/openprofessor
cd openprofessor
python -m http.server 8000
```

Open <http://localhost:8000>. Any static server works.

## Work without an API key

- **Fake model in the page:** open the browser console and run `await import('./dev/mock-model.js')`. Every feature then answers with fixed content, and nothing is sent anywhere.
- **Fake model server:** `node dev/mock-server.mjs` starts a local server that speaks both the Anthropic API and the OpenAI-style API, so you can test the **Model** panel and streaming. In **Model**, choose *Other* with address `http://localhost:8790/v1`, or *Anthropic API* with key `test-key` and the advanced address `http://localhost:8790`. It also has models named `strict-*` and `small-cap-*` that reject parameters the way some real servers do.

## Where things live

The [README](README.md#project-layout) lists every file. The short version:

- Interface text: `js/i18n.js`. **Every string goes in both English and Spanish.**
- Prompts: `js/prompts.js`. Prompts are written in English and ask for output in the learner's language.
- Model connections and the Model panel: `js/providers.js`. The call every feature uses: `js/llm.js`.
- Screens: `js/home.js`, `js/session.js`, `js/course.js`, `js/runner.js`, `js/render.js`.
- Styles: `css/openprofessor.css`.

The scripts share one global scope on purpose and load in the order listed in `index.html`.

## Rules of thumb

- **No build step and no dependencies at runtime** beyond what is in `lib/`. If you think one is needed, open an issue first.
- **Every model call names its task**, for example `LLM.json(prompt, {feat: 'lesson', tier: 'default'})`. The task picks the model level and labels the usage ledger.
- **Model replies are untrusted.** Escape anything shown on the page (`esc`, `md`, `richI` in `js/util.js`), and validate structured replies before using them.
- **Keys stay in the browser** and go only to the address the person typed.
- **Accessibility:** controls are real buttons or inputs with a visible label or `aria-label`, and everything works with the keyboard.
- **Both themes, both languages, phone and desktop:** check a visual change in light and dark, in English and Spanish, and at phone width.

## Before you open a pull request

1. Open the app and click through what you changed with the fake model.
2. Check the browser console has no errors.
3. Run the tests: `node --test dev/test/unit.mjs`, and with the folder served, `node dev/test/e2e.mjs` (see the README, *Tests*).
4. Keep the pull request about one thing, and say how you tested it.

For anything large (a new feature, a new provider, a change to how learning is scored), please open an issue first so we can agree on the approach.

## License of contributions

OpenProfessor is licensed under the [GNU AGPL-3.0](LICENSE). By opening a pull request you agree that your contribution is licensed under the same terms.

## Reporting a security problem

Please do not open a public issue. Use GitHub's **Report a vulnerability** button on the repository's Security tab, or email [hello@openprofessor.org](mailto:hello@openprofessor.org). See [SECURITY.md](SECURITY.md).

## Questions

Ask in [GitHub Discussions](https://github.com/josetrejor-cmyk/openprofessor/discussions), or email [hello@openprofessor.org](mailto:hello@openprofessor.org) (en español: [hola@openprofessor.org](mailto:hola@openprofessor.org)).
