---
name: FESCO Bill Guide
description: Public-service reading surfaces framed by blue gradient navigation and footer.
colors:
  accent: "#0b4f8b"
  accent-dark: "#0b2d5b"
  surface-blue: "#edf6fd"
  chrome-text: "#fff"
  chrome-hover: "#c6e6ff"
  chrome-hover-bg: "rgb(198 230 255 / 14%)"
  chrome-rule: "rgb(198 230 255 / 30%)"
  chrome-header-top: "#0876c1"
  chrome-header-mid: "#0b4f8b"
  chrome-bottom: "#0b2d5b"
  chrome-header-border: "#0868c7"
  chrome-footer-top: "#0781ce"
  chrome-footer-mid: "#09558f"
  chrome-action: "#0084ff"
---

# Design direction

## Overview

An approachable public-service reading room: generous white space, strong navy typography, blue controls, fine rules and pale blue support surfaces. A single prominent bill form anchors the opening viewport. The tutorial's bill diagram provides visual evidence rather than decorative imagery.

Use an editorial serif for large English headings, a readable sans-serif for controls and body copy, and an Urdu-capable system stack. Keep text columns comfortable, route changes obvious, the footer useful, focus rings visible, and motion restrained. No commercial proof or fabricated live status.

The pinned approved plan settles composition and palette. Extend it consistently to content, contact and admin surfaces. Native disclosures handle FAQs and diagram enlargement without disruptive modals.

The header begins directly with the site name and navigation; there is no service strip above it. Download & print is a task surface with its own bill lookup, a choice of print or PDF guidance, and local saved-bill tools. Print actions must target a selected bill image in an isolated document or open the actual PDF, never print article or website content. Keep the external bill-tab save/print step explicit. Verify all public routes at phone, tablet and desktop widths.

The header pairs the user-supplied FESCO logo with the English/Urdu text wordmark. Keep it on the physical left in both languages, at 64px on desktop and 48px on phones. Footer and admin branding remain text-only; there is no favicon. Keep interface controls text-led, without decorative icons. Desktop navigation shares one row with the text wordmark and language switch, without a separate bill-check button. At tablet and phone widths, a labelled menu disclosure exposes all eight destinations with current-page states and Escape support. Do not expose separate links to external official sites; the bill form's direct submission remains the task handoff.

Blog listings pair editorial headings and fine rules with user-provided topic illustrations that clearly preview each starter guide. Keep the imagery square, responsive, optimized and subordinate to the article title. Offer a starting guide, labelled full-text search, counted filters, sorting, shareable filter URLs and pagination. Articles have section links, estimated reading time, copy-link and print controls. Print styles retain the article and its source. Public information pages end with contextual next steps; download instructions switch by device and FAQs support search and a single open answer per list; opening another question closes the previous answer.

## Colors

The public header and footer frame these reading surfaces with blue gradients and white text. The reusable `--chrome-*` variables and selectors in `src/app/site-chrome.css` are authoritative. Frontmatter records their current values; the main interface now shares the blue palette, replacing its former green accents and tinted surfaces.

The header uses a vertical gradient from `chrome-header-top` through `chrome-header-mid` to `chrome-bottom`, with stops at 0%, 50% and 100%. There is no header bottom border or navigation underline; current links use a subtle fill. The footer uses the same stops with `chrome-footer-top`, `chrome-footer-mid` and `chrome-bottom`. `chrome-text` supplies white text; `chrome-hover` supplies light-blue hover text and the current desktop navigation underline. `chrome-hover-bg` supplies subtle hover and mobile current-page fills; `chrome-rule` supplies dividers and control borders.

The existing contact-page submit button uses `chrome-action`, with `chrome-header-border` on hover and white bold text (1.1875rem / 19px, weight 700). Its existing white rounded fields and behavior remain intact. This button treatment does not add a contact form to the footer or recolor other main-content actions.

## Layout

The home opening is a centred stack: balanced heading and intro, then a bill form up to 660px wide, then the short benefits row. Keep form labels aligned for the active language; only the card heading is centred. Avoid a competing side-by-side text column or duplicate helper links above the form.

Public pages include a share rail below the header with accessible SVG icons for WhatsApp, Facebook and X, plus a Share button. At 1320px and wider, it sits vertically on the physical left. Below 1320px, it occupies a compact horizontal row in normal flow so it does not cover page content. These actions share the current public pathname, excluding query strings and fragments; they are not links to operator social profiles. Native share falls back to copy-link and a selectable URL when clipboard access is unavailable. The rail is hidden in print. Styling is in `src/app/home-share.css`.

The header keeps the logo and bilingual wordmark on the physical left in English and Urdu. Its inner row is at least 84px tall with a 24px gap. Above 1100px, navigation shares the row with the brand and language switch. At 1100px and below, the labelled menu replaces desktop navigation and the same navigation element displays its links in two columns below the header row. At 800px and below, the header row is at least 80px tall. At 540px and below, it is at least 76px tall, its gap is 12px, the logo is 48px, and menu links form one column. The logo is 64px at wider sizes. Urdu desktop navigation reads RTL while the brand stays left.

The footer has three desktop columns: brand/description, Useful links, and Website information. The brand column is 1.4 fractions wide and the others are one fraction each, with a 48px gap and vertical padding of 36px above and 24px below. At 800px and below, use two equal columns with the brand spanning both, 24px row and 32px column gaps, and 28px top / 20px bottom padding. At 540px and below, stack sections in one column with a 24px gap and 28px top / 16px bottom padding; links inside each resource group form two columns. Copyright and the existing closing line remain centered without a divider; this bottom area has 14px top / 20px bottom padding, reduced to 12px top / 18px bottom on phones.

## Elevation & Depth

Header and footer depth comes from their blue gradients with no horizontal divider lines. Keep this chrome free of shadows and animations; hover and focus states change immediately.

## Shapes

The header has no bottom border or link underlines. Its language-switch group has gently rounded corners (6px), with smaller selected-language corners (3px); the labelled menu button has a 5px radius. Preserve the circular logo image and keep the footer bottom free of divider lines.

The shared `--brand-gradient` matches the header and is reused by primary actions, the sample-bill section, energy strip, featured guide, download checklist and next-step sections. These panels use white text. Subtle support surfaces use pale blue, and document previews and input fields stay white. Supplied poster and blog image colors remain intact.

## Components

On the home page, social sharing follows the bill form's vertical position but sits at the physical left edge of the viewport, rather than next to the centred form. From 900px upward, use a vertical rail aligned with the form top. Below 900px, place the horizontal row at the page's left margin immediately above the form. Other public pages retain their existing share placement. Keep a single visible set of share controls per page.

Social sharing uses local Font Awesome brand SVG assets with attribution in `public/social/LICENSE.txt`. WhatsApp uses green, Facebook blue and X black; the generic Share control retains the site blue. The desktop rail begins 72px below the header, while the compact mobile/tablet row has 24px top spacing. Preserve the current page-sharing behavior and accessible link labels.

### Header navigation

Preserve the existing identity, all eight destinations, current-page states, language switch and menu disclosure behavior. Desktop links use compact text (.8125rem), a minimum 44px link height and a subtle current-page background fill. Use one shared navigation for desktop and the mobile menu. The selected language uses the deep-blue bottom color behind white text. Menu links have a minimum 44px height; their current page uses the subtle blue fill and stronger text weight. Escape support remains part of the existing disclosure.

### Footer

Preserve the existing text-only brand, guidance description, independence notice, resource links, website-information links, copyright and closing line. Footer headings use 1.125rem text, 1.5 line height and weight 650; links and description use .875rem. Footer links have a minimum 36px height, increasing to 44px on phones. Hover uses light-blue text and underlining. Do not add social links or a contact form as part of this chrome treatment.

### Focus and print

Header and footer links and buttons use a white visible-focus outline (2px) offset by 3px. Keep current-page indication distinct from hover. Both public chrome surfaces are hidden in print.

## Do's and Don'ts

- **Do** reuse the authoritative chrome variables and preserve the English/Urdu identity, content and navigation.
- **Do** retain the responsive footer columns and centered copyright.
- **Do** use the shared blue palette for action buttons, links, focus states and formerly green support surfaces.
- **Don't** add shadows, animations, social links or contact forms to the header/footer redesign.
