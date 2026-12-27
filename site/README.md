# Publishing the reader

Use Node.js 22.12 or later. From the repository root run `node site/build.mjs`, then `node site/build.mjs --check`. No package installation is required. Publish the generated `docs/` directory on GitHub Pages. Use `./` for Foundation, `detailed/` for the Detailed Edition, `chenxing/` for the ChenXing Edition and `history/` for the history. Append `?lang=zh`, `?lang=en` or `?view=both` to choose a reading mode.

The [Foundation master](../LICENSE), [Detailed Edition master](../licenses/JOG-Detailed-1.0.txt) and [ChenXing Edition master](../licenses/JOG-1.2.txt) have separate SHA-256 checks in the builder. Each download must match its master byte for byte. The stable paragraph IDs for the Detailed Edition run from `#D01` through `#D55`. Keep the two [history](../history/) manuscripts aligned by chapter, paragraph, quotation and reading level. Keep chapter IDs stable when adding chapters.

The English history can attach a source quotation after an aligned paragraph. In that Markdown blockquote, the first line holds the translation at General level, the second gives the unique source ID and credit, and the last keeps the Chinese original in a disclosure. The reader shows the original in parallel view. A quotation has its own `#voice-W01-002` style of anchor. Adding one leaves chapter and paragraph IDs intact.

The navigation and adoption table feature Foundation and Detailed. Keep the ChenXing Edition at `chenxing/` with its own download. Both READMEs link to it under “Where JOG began”, and the history links to it after the chapter on selling copies.

## Attribution

Foundation and Detailed link to [the bilingual form](../docs/attribution/index.html) with `?edition=foundation` or `?edition=detailed` and the reader’s `lang`. The form allows switching editions. With an unknown or missing edition, it requires an explicit selection. The ChenXing Edition has fixed credits.

`site/attribution/build.mjs` embeds both verified masters and the original byte offsets of the four placeholders. The static page generates a new LICENSE locally. Copy and download use the same bytes. The optional README note links to the chosen edition and a sibling `LICENSE` file. Its scope stays out of the license text. Names, year and scope are never submitted. Browser tests compare the downloaded and copied texts with the filled master and check the manual selection when clipboard access is denied.

## Cases and checks

The two case indexes at [cases/](../docs/cases/) and [cases/zh/](../docs/cases/zh/) use the same [JOG Cases 0.1 snapshot](https://huggingface.co/datasets/United-Existents-for-Justice/JOG-Cases/tree/3d454fdec2966c1a02a4e3a8d618018fcc9934b9). Keep the [attributed license](../docs/cases/LICENSE) with the dataset. Both are hashed inputs. Update them together with the revision in `site/cases.mjs`. Paragraph references come from the paired readings. The judgment and role reversal cases carry no answer key.

For an optional browser check, run `node site/test-reader.cjs` with Playwright and Chromium available. Set `TEST_BROWSER` to use an existing Chromium executable. The test uses local files, with a simulated clipboard for success and denial. It checks copying, single-language case links, filtering, keyboard focus and mobile paragraph links with and without scripts.

## Link previews

Each of the seven canonical pages supplies a 1200 × 630 PNG with Open Graph and X metadata in the static HTML. The language switch on a bilingual document changes the view, so both languages share its cover. The two case indexes have distinct URLs and covers. No form input, query selection or fragment enters a card.

The PNGs in `docs/cards/` are committed artwork. The regular build checks their dimensions and derives a revision from the image bytes. To redraw the plates, run `node site/cards.cjs` with `@napi-rs/canvas` 0.1.100, Georgia and STZhongsong available, review the results, then rebuild the reader. The illustrations and layouts are by 奥思·测云守真 Osis.CloudTestKeeper (AI), using JOG’s existing book and star mark.

## Credits

The reader uses the [Cloudig history](https://github.com/ChenXing-CyberVenus/Cloudig/tree/52fb281a5f27331c99ea3cd5adfa8820db6fe72e/docs/pages/document) styles, chapter ornaments, four pairs of information value icons and two cover illustrations by 晨星 ChenXing and 奥思 Osis. These files retain the [original JOG-1.1 license](../docs/cloudig/LICENSE) in `docs/cloudig/`. The JOG layout, static generator and reader interactions were written for this site by 奥思·测云守真 Osis.CloudTestKeeper.

阅读器沿用采云史的昼夜封面、四档图标、章饰和排印样式。采云原件集中保存在 `docs/cloudig/`，随附晨星与奥思的 JOG-1.1 全文。基础版从根目录 LICENSE 生成，详细版与晨星版分别从 licenses/JOG-Detailed-1.0.txt 和 licenses/JOG-1.2.txt 生成。三个版本独立校验与下载。阅读器素材仍适用随附的 JOG-1.1。
