# Flight Tools

First tool: ULL Flight Time Assistant, based on user-supplied logbook_pwa.zip. Archive inspected; original Flask app serves templates/index.html, static/style.css, static/app.js, manifest, service worker and icons. Source import into GitHub pending.

Preserve original form, instructor toggle, date, pilot, departure/arrival, takeoff/landing times, takeoff count, VFR, prior aircraft operating counter, generated summary, copy and reset. Original computes elapsed airborne time across midnight, estimated engine start 5 minutes before takeoff and stop 5 minutes after landing, operating duration and cumulative counter. Clearly label estimates and allow actual engine times in future. Do not equate aircraft operating time with pilot logbook time. Future integration: prefill from selected ULL logbook flight and aircraft registration, with confirmation; do not create duplicate flight records. Aircraft counter must come from verified aircraft records, not personal pilot hours.

Static hosting adaptation: relative asset URLs, no Flask dependency, remove standalone service worker registration and manifest to avoid conflicts with MyPilot PWA. Test calculations and clipboard on HTTPS. Status: specification saved; source integration and tests pending.

## Czech VFR kneeboard · 2026-12-28

The blank Study card and the Flight Tools editor share a single 148 × 210 mm canvas layout. It includes ATIS, arrival, departure, a full-width CTR crossing and three lines of notes. PDF export, A5 printing and centered A5 on A4 all use that canvas. Check the current AIP and ATC instructions before operational use. The prompts abbreviate the actual radio calls.

The editor reads the same flight records as MyHangar. Selecting a registration fills the callsign and spoken model throughout the sheet. B23 uses “Bristell B23” and NG5 uses “ultralehký Bristell”. Changes are local to the mounted editor. The standalone training example is fictional and cannot populate operational clearances. Run `node tests/flight-tools.test.mjs` to check the bindings.
