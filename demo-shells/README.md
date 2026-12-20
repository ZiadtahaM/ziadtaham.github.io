# Demo shells — one per vertical

Three static demo pages, each driven by a JSON file. A "yes" from a prospect means editing one
file and pushing, not building a site.

| Vertical | Who it is for | Live page |
| --- | --- | --- |
| Gulf storefront | Salla / Zid merchants | `/gulf/` |
| Egyptian business site | local business site-fix leads | `/egypt/` |
| School ICT page | schools and ICT teaching letters | `/school/` |

Every page opens with a **قبل / بعد** switch. "قبل" reproduces the defect the prospect has
(a popup over the products, a clipped tab bar, prices sitting on the product name, a
desktop-width page shrunk on a phone, a scanned timetable instead of a lesson). "بعد" is the
same content with the defect fixed. Add `?state=before` to a URL to open it on the defect.

## How a page loads its content

`index.html` fetches `config.json` in its own folder. `?c=<slug>` loads `configs/<slug>.json`
instead, so a per-prospect version is one file and one URL:

```
https://ziadtaham.github.io/demo-shells/gulf/?c=rawa
```

The page is plain HTML, CSS and JS. No build step, no dependencies, no framework.

## Config fields

**gulf** — `name`, `tagline`, `initials` (or `logo` URL), `accent`, `accentInk`, `announce`,
`hero{kicker,title,sub,cta}`, `categories[]`, `currency`,
`items[{name,price,oldPrice,tag,image,category}]`. A chip filters the grid by `category`; the first
chip is "all". `أضف للسلة` increments the cart badge.

**egypt** — `name`, `tagline`, `initials` (or `logo`), `accent`, `accentInk`, `phone`,
`whatsapp`, `chips[]`, `hero{lines[],sub}`, `services[{name,detail}]`, `steps[]`,
`address{label,line}`.

**school** — `name`, `tagline`, `initials` (or `logo`), `accent`, `accentInk`, `stage`,
`hero{kicker,title,sub}`, `lesson{meta[],title,goal,steps[{what,note}],output}`, `topics[{name,detail}]`.

## Make the fourth one — one command

```
node demo-shells/make-shell.mjs --vertical school --slug noor-prep \
     --name "مدرسة النور الإعدادية" --phone 01001234567
```

It copies the template for that vertical into `noor-prep/`, fills `config.json` (name, initials
from the name, accent, phone, whatsapp derived from the phone), commits, pushes, waits for Pages
and prints the live URL and the elapsed time. `--accent #7c3a2d` overrides the vertical's colour.

**The phone is required for egypt and school, and checked.** For those two the command refuses to
run without `--phone`, refuses a number shorter than 8 digits, and refuses an all-zero placeholder,
so a demo cannot go out with a dialer that calls nobody. `whatsapp` defaults to the same number in
international form (`01…` → `201…`). If a hand-edited `config.json` has no `phone`/`whatsapp`, the
page itself shows a red "رقم التواصل غير مضبوط" banner and disables the call and WhatsApp buttons.
The gulf shell has no contact field, so it takes no `--phone`; passing one anyway is refused only if
it is all zeros.

`--wait <seconds>` (default 240) caps how long the command waits for Pages before it gives up.

Manual route, if you prefer: copy a template folder, edit its `config.json`, commit, push, open the
URL. Same result, one minute longer.

## What each "قبل" state reproduces

- **gulf** — all three defects the merchant letters name: the popup becomes a card over the
  products, the bottom tab bar clips its labels and cuts the fifth tab, and the price sits on top
  of the product name with the old price hidden.
- **egypt** — the desktop page shrunk onto a phone: tiny text, the number as underlined text with
  no tap target, no sticky call/WhatsApp bar.
- **school** — a scanned timetable image instead of a readable lesson, plus three dead PDF links.

For a one-off prospect without a new folder: copy `config.json` to `configs/<slug>.json`, change
it, push, and send `?c=<slug>`. A worked example is already in the repo: `gulf/?c=rawa` — a per-prospect config with no new folder.

## Rules that keep a demo honest

- **Sample data only.** Every config is marked `_note: SAMPLE DATA` and the page carries a
  "نموذج عرض — بيانات تجريبية" strip. Replace the sample items with the prospect's real items
  before showing them their own version, or leave the strip in place.
- **No invented numbers.** No lost bookings, no revenue, no visitor counts, no "500+ clients".
  The only numbers on these pages are prices and durations from the config.
- **Not a clone.** The layout is ours. Nothing is scraped from the prospect's site, and no
  prospect's design, logo or photos are copied in.
- **The fix is the message.** The قبل/بعد switch shows the defect and the fix side by side on the
  prospect's own content, so the page explains itself without a sales paragraph.
