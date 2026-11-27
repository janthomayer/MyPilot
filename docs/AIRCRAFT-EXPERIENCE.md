# Aircraft Experience

Status: planned, not implemented.

## Data model
AircraftType: stable ID, manufacturer, model, optional variant. Aircraft: stable ID, normalized registration, type ID, GA/ULL category, optional photo and metadata. Flight: stable ID, aircraft ID, historical registration/type/category snapshot, date, total minutes, PIC, dual, night, instrument and other role/condition minutes, day/night landings. Registration changes must preserve historical identity. Normalize registration case and whitespace; do not merge distinct variants or aircraft automatically. Aircraft type and category are separate dimensions.

## Initial user-supplied mapping
- OK-DUI94: BRM Bristell NG5, ULL.
- OK-EUI21: BRM Bristell NG5, ULL.
No actual flight totals are supplied here. Do not seed demonstration hours into real logbooks.

## Views
Aircraft Experience: By Registration and By Type, GA/ULL/all filters, total time, PIC, DUAL, day/night hours and landings, VFR/IFR, instrument time, flight count, first and last flight, flight history, maps, checklists and manuals. Type detail expands to aircraft registrations. Sort by hours, name, or last flown; date range filters. Add aircraft on first use; auto-fill known type and category with user confirmation for corrections.

## Aggregation
Single source of truth: logbook flight records. Sum integer minutes, format HH:MM; aggregate each flight once per selected scope. Never add overlapping conditions or role columns to total. Edits/deletions/imports recompute statistics. Deduplicate imported flights with review of ambiguous matches. Combined GA/ULL experience is personal reporting, not regulatory credit. Keep personal records private, not in public repository.

## Acceptance tests
Two registrations of same type with 35:00 and 55:00 total produce 90:00 type total, not 180:00 overall. Verify PIC/DUAL, day/night landing counts, category filters, date filters, edits, deletions, duplicate imports, unknown types and registration changes. No fictitious hours in production.
