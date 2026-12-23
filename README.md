# Glossar - Softwaretest

[![CI](https://github.com/chrisoel/DLBECGP01/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisoel/DLBECGP01/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/Coverage-100%25-brightgreen)](vitest.config.js)
[![ESLint](https://img.shields.io/badge/ESLint-recommended-4B32C3?logo=eslint)](eslint.config.js)
[![Stylelint](https://img.shields.io/badge/Stylelint-standard-263238?logo=stylelint)](.stylelintrc.json)
[![html-validate](https://img.shields.io/badge/html--validate-recommended-blue)](.htmlvalidate.json)
[![Prettier](https://img.shields.io/badge/Prettier-gepr%C3%BCft-F7B93E?logo=prettier&logoColor=black)](.prettierrc.json)

> **Studienprojekt:** Dieses Projekt ist im Rahmen meines Studiums entstanden.

Dieses Projekt ist ein webbasiertes Glossar-Prototyp für die Log7-Consult GmbH, entstanden im Rahmen der Fallstudie des Moduls `DLBECGP01`. Die Anwendung wurde als statische Multi-Page-Webseite mit HTML, CSS und JavaScript umgesetzt und bietet eine Startseite, fünf fachlich verknüpfte Begriffsseiten, eine clientseitige Suche sowie eine zentrale Pflege der Glossardaten über `begriffe.json`.

Ziel des Projekts ist ein schneller, strukturierter Zugriff auf verständliche Erklärungen zentraler Fachbegriffe aus dem Softwaretest bei gleichzeitig einfacher Wartbarkeit und Erweiterbarkeit.

## Tests und Linter

Die Seite in `src/` läuft ohne Installation und ohne Build-Schritt. Nur wer am Projekt entwickelt, braucht Node.js 26 oder neuer:

```bash
npm ci
npm run check
```

`npm run check` führt dieselben Prüfungen aus wie die CI: ESLint, Stylelint, html-validate, Prettier und die Tests mit Vitest. Die Tests öffnen die echten HTML-Seiten in jsdom und prüfen außerdem, ob `begriffe.json`, Begriffsseiten und interne Links zusammenpassen. Sinkt die Testabdeckung von `src/js/` unter 100 %, schlägt die CI fehl. Einzeln lassen sich die Prüfungen mit `npm run lint`, `npm run format:check` und `npm test` starten; `npm run format` formatiert die Dateien.

## SBOM

Die Software-Stückliste (SBOM) liegt in `sbom.cdx.json` im Format CycloneDX 1.7 vor. Die ausgelieferte Seite verwendet keine Drittanbieter-Abhängigkeiten; die Pakete in `package.json` sind reine Entwicklungswerkzeuge, werden nicht ausgeliefert und stehen deshalb nicht in der Stückliste. Bei neuen Versionen oder hinzugefügten Bibliotheken ist die Datei anzupassen.
