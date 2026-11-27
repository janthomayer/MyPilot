# Flight Time Calculator

Location: Flight Tools, second tool after ULL Flight Time Assistant.

Add and subtract arbitrary flight durations in HH:MM, using integer minutes internally. Hours may exceed 24; minutes must be 00–59. Support adding/removing rows, bulk paste, reset, copy total, total minutes, decimal hours conversion (round decimal input to nearest minute with explicit rounding), and optional read-only selection of GA/ULL logbook flights. No automatic creation or modification of flight records. Distinguish durations from clock times. Support signed subtraction results. Test 00:45 + 00:30 = 01:15; 01:25 + 02:45 + 00:55 + 03:40 = 08:45; 25:59 + 00:01 = 26:00; 01:00 - 01:30 = -00:30; reject 01:60. Status: specification saved; interactive chat prototype only, application implementation pending.
