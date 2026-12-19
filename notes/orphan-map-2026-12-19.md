# Orphan map — 19 December 2026 (corrected)

What a visitor can reach by clicking from the homepage, on every URL in sitemap.xml.

## The finding

Three pages are unreachable from the homepage:

- /bio/
- /bio/kits/
- /bio/kits/en.html

That is all. They are the pages that exist for a bio link, and no page on the site links to them. Either that is fine — they are meant to be entered from a bio — or it is a decision nobody has made.

## What was fixed today

/sells/ was the fourth orphan until 12:39:08 on 19 Dec 2026: the page every letter points at, unreachable from the homepage. Three links were added to the homepage in commit d333787 — /sells/, /ar/, and the portfolio work index — each with a short label. /sells/ is now reachable. /ar/ and the portfolio work tree were reachable all along; the original list wrongly named them, see the method note.

## Method, and the error it caused

Fetch sitemap.xml, fetch every URL, collect every href, resolve each one against the page it was found on, keep only same-origin results, then breadth-first from /.

THE FIRST VERSION OF THIS MAP WAS WRONG, and the reason matters more than the number did. The crawler kept only hrefs that started with "/" or with the full domain, so every relative link — "work/facemark.html", "services.html" — was silently dropped. Pages reached only by relative links then looked exactly like orphans, and the first map reported 39 of them, including the entire portfolio work tree. The corrected map reports 3.

A parser's blind spot presents as a finding. If you build a map from this file, resolve relative hrefs against their own page before judging them same-origin, or you will reproduce the same error.

## Counts

- 72 URLs in the sitemap.
- 3 orphans now.
- 4 before the 19 Dec commit: those three plus /sells/.
