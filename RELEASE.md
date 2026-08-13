# Windows 0.3.0

This Windows release contains all 23 agreed offline tools. It is
available in three formats:

- `LocalPDF-Studio-Setup-0.3.0-x64.exe`: guided Windows installer.
- `LocalPDF-Studio-Portable-0.3.0-x64.exe`: single-file portable build.
- `LocalPDF-Studio-0.3.0-win-x64.zip`: unpack and run `LocalPDF Studio.exe`.

## Changes in 0.3.0

- Rebuilt the interface with a professional three-column file workflow,
  balanced information density, and a new coral LocalPDF icon.
- Vietnamese is the default language with an instant English switch.
- Light and dark modes follow Windows by default and can be overridden.
- Batch PDF/Office conversions show per-file pending, running, completed, and
  failed states, with a retry action for each failed file.
- Merge PDF supports a custom output name. A blank name defaults to the first
  PDF's name, and name collisions receive a numeric suffix.
- Removed application-level cross-platform branches and release configuration;
  this project now develops and packages Windows x64 only.

The release includes the official LibreOffice 26.2.5 Windows MSI. It is
extracted privately on the first Office/PDF-A job, so those first runs require
additional disk space and take longer. It does not install LibreOffice
system-wide.

The binaries are currently unsigned. Windows SmartScreen may ask users to
confirm that they want to run them. A future public release should be signed
with an Authenticode certificate.

## Verification

Run `Get-FileHash <file> -Algorithm SHA256` in PowerShell and compare the value
with `release/CHECKSUMS.txt`.
