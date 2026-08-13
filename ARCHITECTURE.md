# Architecture

LocalPDF Studio targets Windows only. Release automation, packaged native
runtimes, filesystem behavior, and desktop testing are all Windows-specific.

```text
React + shadcn-style local components
                 │
          typed preload bridge
                 │
Electron main process ─── background job progress
                 │
     ┌───────────┼───────────┐
     │           │           │
  pdf-lib    PDF.js      native runtime
  sharp      docx/xlsx   LibreOffice
  AES-256    pptxgenjs   UNO PDF/A export
```

## Security boundaries

- The renderer has no Node.js access.
- Context isolation is enabled.
- Only a small typed API is exposed by the preload script.
- User documents remain on the local filesystem.
- HTML-to-PDF is the only tool that can access the network, and only when the
  user explicitly supplies an HTTP(S) URL.
- Redaction rasterizes every page after applying black regions so the original
  text layer and covered objects are not retained in the output PDF.

## Conversion quality

Office-to-PDF uses bundled LibreOffice. PDF-to-Office is a best-effort,
open-source implementation: Word receives extracted paragraphs, PowerPoint
receives one high-resolution page image per slide, and Excel receives detected
text rows. Complex tables, equations, reading order, and fonts may differ from
the source. This limitation is deliberately shown in the UI. Multi-file jobs
run sequentially so a large batch does not render every document into memory at
the same time.

## Forms detection

The first implementation scans the PDF text layer for common Vietnamese and
English labels (name, email, address, phone, date, code, note) and places a
fillable text field after each label. This is deterministic and offline. A
later phase can add local OCR and layout models for image-only forms.
