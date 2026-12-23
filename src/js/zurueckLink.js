/*
Autor: Christopher Oelschläger
Erstelldatum: 29.03.2026
Änderungshistorie:
- Version 1.0: Initiale Version
*/

/*
Zweck:
- Verleiht dem Zurück-Pfeil auf Begriffsseiten ein browserbasiertes Zurück-Verhalten.

Fallback:
- Wenn kein sinnvoller Verlauf vorhanden ist, bleibt der normale Link zur Startseite aktiv.
*/

document.addEventListener("DOMContentLoaded", () => {
    const backLink = document.querySelector("[data-back-link]");

    if (!backLink) {
        return;
    }

    // Mit Verlauf geht es wirklich zurück, ohne Verlauf greift einfach der normale Link zur Startseite.
    // document.referrer zählt nicht als Verlauf: In einem neuen Tab ist er gesetzt, zurück geht es dort nicht.
    backLink.addEventListener("click", (event) => {
        const oeffnetNeuesFenster = event.ctrlKey || event.metaKey || event.shiftKey;

        if (!oeffnetNeuesFenster && window.history.length > 1) {
            event.preventDefault();
            window.history.back();
        }
    });
});
