import { describe, expect, test } from "vitest";
import { oeffneSeite, seiten } from "./hilfen/seite.js";

const basisJeSeite = [
    [seiten.startseite, ""],
    [seiten.impressum, ""],
    [seiten.begriff, "../"]
];

describe("Kopfleiste (logo.js)", () => {
    test.each(basisJeSeite)("%s: Logo und Startseitenlink mit Präfix „%s“", async (pfad, basis) => {
        const { document } = await oeffneSeite(pfad);
        const kopf = document.getElementById("site-topbar");
        const logo = kopf.querySelector("a.site-logo");

        expect(kopf.classList.contains("site-topbar")).toBe(true);
        expect(logo.getAttribute("href")).toBe(`${basis}index.html`);
        expect(logo.getAttribute("aria-label")).toBe("Zur Startseite");
        expect(logo.querySelector("img").getAttribute("src")).toBe(`${basis}logo.png`);
        expect(logo.querySelector("img").alt).toBe("Log7-Consult");
        expect(kopf.querySelector("#search").placeholder).toBe("Begriff suchen...");
        expect(kopf.querySelector("#results").childNodes).toHaveLength(0);
    });

    test("nutzt ohne data-base die Pfade der obersten Ebene", async () => {
        const { document } = await oeffneSeite(seiten.startseite, {
            html: (quelltext) => quelltext.replaceAll(' data-base=""', "")
        });

        expect(document.querySelector(".site-logo").getAttribute("href")).toBe("index.html");
        expect(document.querySelector(".footer-links a").getAttribute("href")).toBe("index.html");
    });

    test("baut data-base nur als Pfad ein, nicht als HTML", async () => {
        const { document } = await oeffneSeite(seiten.startseite, {
            html: (quelltext) => quelltext.replaceAll('data-base=""', 'data-base=\'"><b class="fremd">\'')
        });

        expect(document.querySelector(".fremd")).toBeNull();
    });
});

describe("Footer (footer.js)", () => {
    test.each(basisJeSeite)("%s: Links mit Präfix „%s“ und Copyright", async (pfad, basis) => {
        const { document } = await oeffneSeite(pfad);
        const footer = document.getElementById("site-footer");
        const links = [...footer.querySelectorAll(".footer-links a")];

        expect(footer.classList.contains("page-footer")).toBe(true);
        expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["Startseite", `${basis}index.html`],
            ["Datenschutz", `${basis}datenschutz.html`],
            ["Impressum", `${basis}impressum.html`]
        ]);
        expect(footer.querySelector(".footer-copyright").textContent).toBe(
            "© 2026 Log7-Consult GmbH. Alle Rechte vorbehalten."
        );
    });

    test("bleibt ohne Footer-Element still", async () => {
        const { document, skriptfehler } = await oeffneSeite(seiten.startseite, {
            html: (quelltext) => quelltext.replace('id="site-footer"', "")
        });

        expect(document.querySelector(".footer-links")).toBeNull();
        expect(skriptfehler).toEqual([]);
    });
});

describe("Letzte Speicherung (letzteSpeicherung.js)", () => {
    function mitDatum(wert) {
        return {
            vorbereiten: (window) =>
                Object.defineProperty(window.document, "lastModified", { get: () => wert })
        };
    }

    test("zeigt das Änderungsdatum der Seite auf Deutsch", async () => {
        const { document } = await oeffneSeite(seiten.startseite, mitDatum("03/09/2026 14:05:07"));

        expect(document.querySelector("[data-last-modified]").textContent).toMatch(
            /^Letzte Speicherung: 9\. März 2026.*14:05:07$/
        );
    });

    test("lässt die Zeile bei unlesbarem Datum leer", async () => {
        const { document } = await oeffneSeite(seiten.startseite, mitDatum("unbekannt"));

        expect(document.querySelector("[data-last-modified]").textContent).toBe("");
    });
});
