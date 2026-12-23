import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

export const srcOrdner = fileURLToPath(new URL("../../src/", import.meta.url));

export const seiten = {
    startseite: "index.html",
    begriff: "begriffe/testfall.html",
    impressum: "impressum.html"
};

// Antwortet wie ein Webserver mit den echten Dateien aus src/.
export async function ladeVonPlatte(url) {
    const inhalt = await readFile(fileURLToPath(url), "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(inhalt) };
}

// Antwortet mit einer eigenen Begriffsliste statt mit src/begriffe.json.
export function antworteMit(begriffe) {
    return async () => ({ ok: true, status: 200, json: async () => ({ begriffe }) });
}

/*
Öffnet eine echte HTML-Seite aus src/ in jsdom. Die Skripte werden wie im Browser als klassische
Skripte in der Reihenfolge der <script>-Tags geladen, nicht als Module importiert. jsdom kennt weder
fetch noch Sprachausgabe; beides wird hier ersetzt.

Optionen:
- fetch: Ersatz für window.fetch
- html: Funktion, die den Quelltext vor dem Laden verändert
- vorbereiten: Funktion, die das window vor dem ersten Skript verändert
- sprachausgabe: false für Browser ohne Sprachausgabe
- warten: false, um die Seite zu erhalten, bevor die Glossardaten da sind
*/
export async function oeffneSeite(seite, optionen = {}) {
    const { fetch = ladeVonPlatte, html, vorbereiten, sprachausgabe = true, warten = true } = optionen;
    const datei = path.join(srcOrdner, seite);
    const quelltext = await readFile(datei, "utf8");
    const meldungen = { fehler: [], warnungen: [], skriptfehler: [] };
    const gesprochen = [];
    const konsole = new VirtualConsole();

    konsole.on("error", (...teile) => meldungen.fehler.push(teile));
    konsole.on("warn", (...teile) => meldungen.warnungen.push(teile));
    konsole.on("jsdomError", (fehler) => meldungen.skriptfehler.push(fehler));

    const dom = new JSDOM(html ? html(quelltext) : quelltext, {
        url: pathToFileURL(datei).href,
        runScripts: "dangerously",
        resources: "usable",
        virtualConsole: konsole,
        beforeParse(window) {
            window.fetch = fetch;

            if (sprachausgabe) {
                window.SpeechSynthesisUtterance = class {
                    constructor(text) {
                        this.text = text;
                    }
                };
                window.speechSynthesis = {
                    cancel: () => gesprochen.push("abbruch"),
                    speak: (ausgabe) => gesprochen.push(ausgabe)
                };
            }

            vorbereiten?.(window);
        }
    });
    const { window } = dom;

    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));

    if (warten) {
        await datenVerarbeitet(window);
    }

    return { window, document: window.document, gesprochen, ...meldungen };
}

// Wartet, bis die Skripte auf die geladenen (oder fehlgeschlagenen) Glossardaten reagiert haben.
export async function datenVerarbeitet(window) {
    await window.glossarDatenPromise;
    await new Promise((resolve) => setTimeout(resolve, 0));
}

export function texte(elemente) {
    return [...elemente].map((element) => element.textContent.trim());
}
