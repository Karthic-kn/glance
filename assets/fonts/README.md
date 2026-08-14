# Fonts

Drop **Baskerville Regular** here as:

```
assets/fonts/Baskerville-Regular.woff2
```

(A `.ttf` / `.otf` also works — see the fallback `src` entries in
`src/styles/base.css`. `.woff2` is preferred: it's ~3× smaller, which matters
because the published artifact embeds the font as a base64 data URI.)

Until that file exists, the `@font-face` rule resolves `local('Baskerville')`
first, so the serif renders correctly on any machine that already has
Baskerville installed — every Mac does. It will **not** render on Windows or
Android, and it will not survive into a published artifact, so the file is
still required for sharing.
