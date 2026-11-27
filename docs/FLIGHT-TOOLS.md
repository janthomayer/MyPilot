# Flight Tools

First tool: ULL Flight Time Assistant, based on user-supplied logbook_pwa.zip. Archive inspected; original Flask app serves templates/index.html, static/style.css, static/app.js, manifest, service worker and icons. Source import into GitHub pending.

Preserve original form, instructor toggle, date, pilot, departure/arrival, takeoff/landing times, takeoff count, VFR, prior aircraft operating counter, generated summary, copy and reset. Original computes elapsed airborne time across midnight, estimated engine start 5 minutes before takeoff and stop 5 minutes after landing, operating duration and cumulative counter. Clearly label estimates and allow actual engine times in future. Do not equate aircraft operating time with pilot logbook time. Future integration: prefill from selected ULL logbook flight and aircraft registration, with confirmation; do not create duplicate flight records. Aircraft counter must come from verified aircraft records, not personal pilot hours.

Static hosting adaptation: relative asset URLs, no Flask dependency, remove standalone service worker registration and manifest to avoid conflicts with MyPilot PWA. Test calculations and clipboard on HTTPS. Status: specification saved; source integration and tests pending.
