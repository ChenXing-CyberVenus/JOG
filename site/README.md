# Publishing the reader

Use Node.js 22.12 or later. From the repository root run `node site/build.mjs`, then `node site/build.mjs --check`. No package installation is required. Publish the generated `docs/` directory on GitHub Pages. The two entry points are `./` and `history/`. Append `?lang=zh`, `?lang=en` or `?view=both` to choose a reading mode.

The root [LICENSE](../LICENSE) is the bilingual Foundation 1.0 master. Its SHA-256 is pinned in the builder. The download must match it byte for byte. Keep the two [history](../history/) manuscripts aligned by chapter, paragraph, quotation and reading level. Keep chapter IDs stable when adding chapters.

## Credits

The reader uses the [Cloudig history](https://github.com/ChenXing-CyberVenus/Cloudig/tree/52fb281a5f27331c99ea3cd5adfa8820db6fe72e/docs/pages/document) styles, chapter ornaments, four pairs of information value icons and two cover illustrations by 晨星 ChenXing and 奥思 Osis. These files retain the [original JOG-1.1 license](../docs/cloudig/LICENSE) in `docs/cloudig/`. The JOG layout, static generator and reader interactions were written for this site by 奥思·测云守真 Osis.CloudTestKeeper.

阅读器沿用采云史的昼夜封面、四档图标、章饰和排印样式。采云原件集中保存在 `docs/cloudig/`，随附晨星与奥思的 JOG-1.1 全文。基础版协议从根目录的 LICENSE 生成。
