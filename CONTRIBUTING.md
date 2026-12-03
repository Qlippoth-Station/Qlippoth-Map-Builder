# Contributing

## Reporting issues

- Search [existing issues](https://github.com/Qlippoth-Station/Qlippoth-Map-Builder/issues) first; comment on a
  matching one instead of opening a duplicate.
- One problem or idea per issue, with a short, specific title (e.g. "Fill ignores the selection in Station mode").
- For bugs, give the steps, what you expected and what happened, plus the mode, codebase and browser.
- Attach the file that shows the problem (`.domain.json`, map `.yml` or project file) and a screenshot if it helps.
  Errors from the browser console (F12) help a lot.
- A codebase (fork) added by its link does not work: use the **Codebase problem** form and include the fork's link.
- Problems in the game itself, not in the editor, belong in the
  [game repository](https://github.com/Qlippoth-Station/Qlippoth-station-14).
- Write in English.

## Adding domains or templates

1. Build it in the editor (Domain mode) and **Save** the `.domain.json` file.
2. Open a pull request in the game repository with the file (location will be documented once the game side exists).
3. Make sure the *Checks* panel is clean, or explain in the PR why a warning is fine.

## Changing the editor

- Keep the editor fully client-side: no backend, no tracking, no external requests besides its own files. Local files
  and the linked game folder are only read or written when the user asks for it. The only other requests go to
  GitHub (api.github.com, raw.githubusercontent.com), and only while building a codebase the user added by its link.
- To serve another codebase with the site, add it to `codebases.json` (`id`, `name`, `repository` as owner/repo,
  optional `ref`).
- Any change to the file format needs a `version` bump in `src/document.ts` and an update to `docs/format.md`.
- Run `npm run build` before opening a pull request; CI runs the same command.
- Do not commit `public/palette/`; it is generated from the game repository.
