/* =====================================================================
   ELÉRHETŐ PROJEKTEK — Google Táblázatból töltődnek be.

   A honlap tulajdonosának NEM kell ehhez a fájlhoz nyúlnia!
   A projekteket egy Google Táblázatban lehet szerkeszteni.
   Részletes útmutató: szerkesztes.html (a honlap mappájában,
   vagy a lap alján a "Szerkesztési útmutató" linken).

   EGYSZERI beállítás (ezt egyszer kell megcsinálni):
   1. Készíts Google Táblázatot az útmutató szerinti oszlopokkal.
   2. Fájl → Megosztás → Közzététel az interneten → CSV → link másolása.
   3. A linket illeszd be ide az idézőjelek közé:
   ===================================================================== */

var PROJECTS_SHEET_CSV = "";

/* A táblázat NORMÁL címe (amit a böngésző címsorából másolsz ki,
   docs.google.com/spreadsheets/d/…/edit). Ettől működik a
   Projektkezelő oldal (admin.html) beágyazott szerkesztője: */

var PROJECTS_SHEET_EDIT_URL = "";

/* Amíg a fenti sorok üresek, a honlap a HTML-be beépített három
   alapprojektet mutatja. Amint link kerül ide, a táblázat tartalma
   jelenik meg helyettük. */

(function () {
    "use strict";

    if (!PROJECTS_SHEET_CSV) return;

    document.addEventListener("DOMContentLoaded", function () {
        fetch(PROJECTS_SHEET_CSV, { cache: "no-store" })
            .then(function (r) {
                if (!r.ok) throw new Error("HTTP " + r.status);
                return r.text();
            })
            .then(function (text) {
                var rows = parseCSV(text.replace(/^﻿/, ""));
                var projects = rowsToProjects(rows);
                if (projects.length) renderProjects(projects);
            })
            .catch(function (err) {
                // Ha a táblázat nem érhető el, marad a beépített lista.
                console.warn("A projektlista nem töltődött be a táblázatból:", err);
            });
    });

    /* --- CSV feldolgozás (idézőjeles mezőket, vesszőt, sortörést kezel) --- */
    function parseCSV(text) {
        var rows = [], row = [], field = "", inQuotes = false;
        for (var i = 0; i < text.length; i++) {
            var c = text[i];
            if (inQuotes) {
                if (c === '"') {
                    if (text[i + 1] === '"') { field += '"'; i++; }
                    else inQuotes = false;
                } else field += c;
            } else if (c === '"') {
                inQuotes = true;
            } else if (c === ",") {
                row.push(field); field = "";
            } else if (c === "\n" || c === "\r") {
                if (c === "\r" && text[i + 1] === "\n") i++;
                row.push(field); field = "";
                if (row.length > 1 || row[0] !== "") rows.push(row);
                row = [];
            } else field += c;
        }
        row.push(field);
        if (row.length > 1 || row[0] !== "") rows.push(row);
        return rows;
    }

    /* --- Oszlopnevek: magyarul és angolul is működnek, ékezet nem számít --- */
    var HEADER_MAP = {
        cim: "title", title: "title",
        cimke: "tag", tag: "tag",
        datum: "date", date: "date",
        leiras: "description", description: "description",
        megjegyzes: "note", note: "note",
        helyek: "spots", spots: "spots",
        link: "link",
        gomb: "linktext", linktext: "linktext",
        kiemelt: "featured", featured: "featured",
        emoji: "emoji",
        kep: "image", image: "image",
        aktiv: "active", active: "active"
    };

    function normalizeHeader(h) {
        return h.trim().toLowerCase()
            .normalize("NFD").replace(/[̀-ͯ]/g, "");
    }

    function isYes(v) {
        v = (v || "").trim().toLowerCase();
        return v === "igen" || v === "yes" || v === "true" || v === "1" || v === "x";
    }

    function rowsToProjects(rows) {
        if (rows.length < 2) return [];
        var keys = rows[0].map(function (h) {
            return HEADER_MAP[normalizeHeader(h)] || null;
        });
        var projects = [];
        for (var r = 1; r < rows.length; r++) {
            var p = {};
            for (var c = 0; c < keys.length; c++) {
                if (keys[c]) p[keys[c]] = (rows[r][c] || "").trim();
            }
            if (!p.title) continue;                       // cím nélkül nincs kártya
            if (p.active && !isYes(p.active)) continue;    // aktiv = nem → elrejtve
            projects.push(p);
        }
        return projects;
    }

    /* --- Kártyák kirajzolása a meglévő dizájnnal --- */
    var FB_URL = "https://www.facebook.com/ytahungary/";
    var THEMES = ["thumb-eco", "thumb-social", "thumb-event"];

    function esc(s) {
        return String(s || "").replace(/[&<>"']/g, function (ch) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
        });
    }

    function cardHTML(p, i) {
        var featured = isYes(p.featured);
        var link = p.link || FB_URL;
        var linkText = p.linktext || (featured ? "Register →" : "Read more →");
        var theme = THEMES[i % THEMES.length];

        var thumbInner = "";
        if (p.image) {
            thumbInner += '<img src="' + esc(p.image) + '" alt="" class="opp-thumb-img" ' +
                'onerror="this.style.display=\'none\'">';
        }
        if (p.tag) {
            thumbInner += '<span class="opp-tag' + (featured ? " opp-tag-featured" : "") + '">' +
                esc(p.tag) + "</span>";
        }
        if (!p.image && p.emoji) {
            thumbInner += '<span class="opp-thumb-icon">' + esc(p.emoji) + "</span>";
        } else if (p.image && featured) {
            thumbInner += '<span class="opp-thumb-title">' + esc(p.title) + "</span>";
        }

        var body = "";
        if (p.date) body += '<div class="opp-date">' + esc(p.date) + "</div>";
        body += '<h3><a href="' + esc(link) + '" target="_blank" rel="noopener">' +
            esc(p.title) + "</a></h3>";
        if (p.description) body += "<p>" + esc(p.description) + "</p>";
        if (p.note) body += '<p class="opp-note">' + esc(p.note) + "</p>";
        body += '<div class="opp-foot">' +
            (p.spots
                ? '<span class="opp-spots' + (featured ? " opp-spots-featured" : "") + '">' +
                  esc(p.spots) + "</span>"
                : "<span></span>") +
            '<a href="' + esc(link) + '" target="_blank" rel="noopener" class="link-arrow">' +
            esc(linkText) + "</a></div>";

        return '<article class="opp' + (featured ? " opp-featured" : "") + '">' +
            '<a class="opp-thumb ' + theme + '" href="' + esc(link) +
            '" target="_blank" rel="noopener" aria-label="' + esc(p.title) + '">' +
            thumbInner + "</a>" +
            '<div class="opp-body">' + body + "</div></article>";
    }

    function renderProjects(projects) {
        var container = document.querySelector(".opportunities");
        if (!container) return;
        container.innerHTML = projects.map(cardHTML).join("");
    }
})();
