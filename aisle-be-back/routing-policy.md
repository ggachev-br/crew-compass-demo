# Aisle Be Back - Store support routing policy

How the store support team decides what gets fixed first and which crew goes where.
Crew Compass reads this page every time it answers, so a change here applies to the very next plan.

## Settings

| Setting | Value |
|---|---|
| Jira project | ABB |
| Location field | Store |
| Category field | Equipment |
| Depot | HQ |
| Old ticket after days | 3 |
| Crews per day | 4 |
| Max visits per crew | |
| Ticket filter | |
| Unclassified priority | Medium (3) |
| History days | 30 |
| SLA field | |
| Time zone | Europe/London |
| Location source | confluence |

## Priority matrix

Priority 1 is the most urgent.
When a ticket is critical under the rules below, it moves to its "Critical priority".
"Dispatch rank" breaks ties between tickets of the same priority: anything that stops customers paying or puts food at risk goes first.

| Category | Aliases | Normal priority | Critical priority | Dispatch rank |
|---|---|---|---|---|
| Tills | Till, Checkouts, Cash registers | High (2) | Highest (1) | 1 |
| Self-checkouts | Self-checkout, SCO | High (2) | Highest (1) | 1 |
| Card terminals | Card terminal, PIN pads, Payment terminals | High (2) | Highest (1) | 1 |
| Refrigeration | Fridges, Freezers, Chillers, Fridge, Freezer | High (2) | Highest (1) | 1 |
| Scales | Scale | High (2) | Highest (1) | 2 |
| Network | Internet, Wi-Fi, Router | High (2) | Highest (1) | 2 |
| Electronic shelf labels | ESL, Shelf labels | Medium (3) | High (2) | 2 |
| Printers | Printer, Label printers | Medium (3) | High (2) | 2 |
| Handheld scanners | Handhelds, PDA | Medium (3) | High (2) | 2 |
| Back-office PCs | Computer, PC, Monitor, Keyboard | Medium (3) | High (2) | 3 |
| CCTV | Cameras | Medium (3) | High (2) | 3 |
| Headsets | Headset, Radios | Low (4) | Medium (3) | 3 |
| In-store music | Music, PA, Speakers | Lowest (5) | Low (4) | 3 |

## Crews

Four crews leave the support centre every morning, one per zone.
The Fridge Club also covers Clapham, where most of our refrigeration lives, so Clapham goes to whichever of the two crews has fewer visits that day.

| Crew | Email | Atlassian team | Locations | Zones |
|---|---|---|---|---|
| Aisle Runners | aisle-runners@example.com | | | North |
| Scan-Do Crew | scan-do@example.com | | | East |
| Bag to the Future | bag-to-the-future@example.com | | | South |
| The Fridge Club | fridge-club@example.com | | AB10 | West |

## When a ticket is critical

A ticket is critical when any of these is true:

- A whole store, or a whole system at a store, is down: no till works, no card payments go through, or the store is offline.
- More than 80% of one kind of device at a store is down. 2 of 6 scales is not critical; 5 of 6 is.
- Food safety: a fridge or freezer that holds stock is above its safe temperature (fridges above 8°C, freezers above -15°C). One unit is enough.
- A problem affects every user of a system, not one person or one feature.

Not critical, however loudly it is reported: one device out of several, a cosmetic fault, one person's account, or anything with a working spare in the store.
