# Translations

One JSON file per language. `en.json` is the reference: any key missing from
another file falls back to English.

| Group      | What it covers                                                    |
| ---------- | ----------------------------------------------------------------- |
| `app`      | Window title, header, footer                                      |
| `common`   | Words reused across screens                                       |
| `model`    | Model bar, downloads, model names and descriptions                |
| `single`   | Single-image mode, clipboard, preview                             |
| `batch`    | Batch mode                                                        |
| `output`   | "Save to" section                                                 |
| `refine`   | Refine editor: brush and edge controls                            |
| `bg`       | Background editor: colors, gradients, size presets, shadow        |
| `settings` | Settings dialog                                                   |
| `status`   | Status line and toasts                                            |
| `backend`  | Errors raised by the Rust side                                    |

## Adding a language

1. Copy `en.json` to `<code>.json` (for example `id.json`) and translate the values.
2. Add `{ code, label }` to `LANGUAGES` in `../i18n.js`, with the label written in that language.
3. Add the code to `LANGUAGES` in `../../src-tauri/src/settings.rs`.
4. If "Auto" should pick it from the system language, extend `resolveLanguage` in `../i18n.js`.
5. Run `npm test`.

Keep `{placeholders}` as they are; you may move them within the sentence.

The `backend` entries in `en.json` must match the messages in the Rust source
word for word, because they are also used to recognize them. Change them only
together with the Rust code (`npm test` checks this).
