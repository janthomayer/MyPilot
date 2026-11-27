# MyPilot — Personal Aviation Companion

Status: development / pre-alpha

## Scope
Personal aviation training and record-keeping PWA. Initial milestone: responsive application shell and interactive VOR/ILS trainer. Later modules: logbook, aircraft, weather, planning, calculators, communications, training, qualifications and file integrations.

## Engineering principles
- Modular architecture; separate navigation mathematics from UI.
- Test course normalization, TO/FROM, CDI and glideslope indications against known cases.
- Clearly distinguish magnetic and true headings, units and simulated data.
- Never commit personal flight records, credentials or API keys to this public repository.
- Training and supplementary use only; not a certified navigation system.
- Maintain a changelog and document assumptions.

## Milestone 0.1.0
- [ ] Responsive application shell
- [ ] VOR trainer
- [ ] ILS trainer
- [ ] Navigation calculation tests
- [ ] PWA manifest and offline shell
- [ ] Deployment verification

Hosting and database choices remain provisional.
