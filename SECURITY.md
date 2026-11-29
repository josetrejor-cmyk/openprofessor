# Security policy

Thanks for helping keep OpenProfessor and its users safe.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately in either of these ways:

- GitHub: [Report a vulnerability](https://github.com/josetrejor-cmyk/openprofessor/security/advisories/new) on this repository's Security tab
- Email: [hello@openprofessor.org](mailto:hello@openprofessor.org)

Include what you found, how to reproduce it, and what an attacker could do with it. You will get an answer within a few days.

## Scope

OpenProfessor is a static web page that runs in the browser. Useful reports include, for example:

- content from a model reply, an uploaded file or an imported backup that can run script on the page (cross-site scripting)
- an API key or other data sent anywhere other than the model address the person entered
- a way for a page or file to change the person's saved settings or connection without them knowing

The model providers themselves (Anthropic, OpenAI, Ollama and others) are out of scope; please report issues in their services to them.

*En español: puedes reportar en privado a [hola@openprofessor.org](mailto:hola@openprofessor.org).*
