# Orphan map — 19 December 2026

Crawled every URL in sitemap.xml (71 pages), followed every internal href, and worked out what a visitor can reach by clicking from the homepage.

## The finding

39 of 71 pages are reachable only by typing the URL or arriving from an outside link. The homepage does not link to any of the pages that sell: /sells/ (the page every letter points at), /ar/, /shop/ was linked but /sells/ was not, and the whole portfolio work tree.

## The 39

- /sells/
- /bio/
- /bio/kits/
- /bio/kits/en.html
- /ziad-taha-portfolio/work.html
- /ziad-taha-portfolio/15-checks.html
- /ziad-taha-portfolio/contributions.html
- /ziad-taha-portfolio/services-ar.html
- /ziad-taha-portfolio/service-ai-automation.html
- /ziad-taha-portfolio/service-angular-nestjs.html
- /ziad-taha-portfolio/service-storefront.html
- /ziad-taha-portfolio/projects/ecosculp-pet-store.html
- /ziad-taha-portfolio/projects/pawsn-play-store.html
- /ziad-taha-portfolio/projects/zatca-salla-bridge.html
- /ziad-taha-portfolio/work/akasia-storefront.html
- /ziad-taha-portfolio/work/akasiagum.html
- /ziad-taha-portfolio/work/al-baraa-academy.html
- /ziad-taha-portfolio/work/arosa-marketplace.html
- /ziad-taha-portfolio/work/as-shifa-ehr.html
- /ziad-taha-portfolio/work/bayt.html
- /ziad-taha-portfolio/work/celestial-cartographer.html
- /ziad-taha-portfolio/work/devdesk.html
- /ziad-taha-portfolio/work/doctor-clinic-portfolios.html
- /ziad-taha-portfolio/work/edubridge-community-hub.html
- /ziad-taha-portfolio/work/egylearn-hub.html
- /ziad-taha-portfolio/work/facemark.html
- /ziad-taha-portfolio/work/flowdesk-egypt.html
- /ziad-taha-portfolio/work/freelancer-billing-hub.html
- /ziad-taha-portfolio/work/geenora-marketplace.html
- /ziad-taha-portfolio/work/lumen-supply.html
- /ziad-taha-portfolio/work/mission-control.html
- /ziad-taha-portfolio/work/morrow-grain-bakery.html
- /ziad-taha-portfolio/work/omnicrm.html
- /ziad-taha-portfolio/work/qena-ai-landing.html
- /ziad-taha-portfolio/work/reels-studio.html
- /ziad-taha-portfolio/work/saas-builder.html
- /ziad-taha-portfolio/work/salla-twilight.html
- /ziad-taha-portfolio/work/signal-atlas.html
- /ziad-taha-portfolio/work/urbana-real-estate.html

## What this is

A worklist, not an accident. 36 portfolio pages that nothing links to is a decision about what the site is for: either the work index becomes the front door for the portfolio, or those pages are archived.

Three links were added to the homepage on 19 Dec 2026 (/sells/, /ar/, the work index). They make the selling pages reachable; they do not decide the portfolio question.

## Method

Fetch sitemap.xml, fetch each URL, collect every href="..." that is same-origin or starts with /, then breadth-first from /. Reachable means reachable by clicking, nothing else.
