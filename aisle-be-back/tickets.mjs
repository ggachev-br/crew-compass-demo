/**
 * Demo tickets for the Aisle Be Back service project, written the way store staff write them.
 * Each one exercises something Crew Compass has to get right; `why` says what (not sent to Jira).
 *
 * store:     the "Store" field (a location code from locations.md)
 * equipment: the "Equipment" cascading select, as [parent, child?]; null leaves it empty
 * priority:  Jira Priority; omitted = the site's default
 * status:    final status; omitted = the workflow's first status
 * comments:  added in order after the ticket is created
 * id/links:  `links: ['other-id']` adds a "Relates" link to the ticket with that id
 */

/** The "Equipment" field's options: parent -> children. "Price checker" and "Other" are not in the matrix on purpose. */
export const EQUIPMENT_OPTIONS = {
  'Tills': ['Receipt printer', 'Scanner', 'Customer display', 'Till PC'],
  'Self-checkouts': [],
  'Card terminals': [],
  'Refrigeration': ['Freezer', 'Fridge', 'Chiller cabinet'],
  'Scales': [],
  'Network': ['Router', 'Switch', 'Wi-Fi'],
  'Electronic shelf labels': [],
  'Printers': ['Label printer', 'Office printer'],
  'Handheld scanners': [],
  'Back-office PCs': ['PC', 'Monitor', 'Keyboard'],
  'CCTV': [],
  'Headsets': [],
  'In-store music': [],
  'Price checker': [],
  'Other': [],
};

/** Codes the "Store" field offers. AB99 is on no Locations page, on purpose. */
export const STORE_OPTIONS = [
  'HQ', 'AB01', 'AB02', 'AB03', 'AB04', 'AB05', 'AB06', 'AB07', 'AB08', 'AB09',
  'AB10', 'AB11', 'AB12', 'AB13', 'AB14', 'AB15', 'AB16', 'AB17', 'AB99',
];

export const OPEN = [
  // Brixton: three till tickets, and the latest comment says no till works at all.
  { store: 'AB09', equipment: ['Tills', 'Till PC'], summary: "AB09 Brixton - Till 2 won't start",
    description: 'Till 2 has been stuck on a black screen since we opened. We restarted it twice.', why: 'critical cluster' },
  { store: 'AB09', equipment: ['Tills', 'Receipt printer'], summary: 'AB09 Brixton - Till 4 not printing receipts',
    description: 'The receipt printer on till 4 stopped printing. The display says "Error 21".', why: 'critical cluster' },
  { store: 'AB09', equipment: ['Tills', 'Scanner'], summary: 'AB09 Brixton - Scanner on till 1 not reading barcodes',
    description: 'The scanner on till 1 does not read barcodes, so the cashier is typing every code by hand.',
    comments: ['Update 10:40 - now none of the tills work. We are taking cash at the customer service desk only and the queue is out the door.'],
    why: 'critical by the latest comment' },

  // The 80% rule, both ways.
  { store: 'AB05', equipment: ['Scales'], summary: 'AB05 Stratford - 5 of 6 scales down',
    description: 'Since this morning 5 of our 6 scales show "Err 04". Only the one at the deli counter works.',
    comments: ['A remote restart did nothing.'], why: '83% of scales: critical' },
  { store: 'AB12', equipment: ['Scales'], summary: 'AB12 Wimbledon - Two scales not working',
    description: '2 of our 6 scales are down (fish counter and cheese counter). The other four are fine.', why: '33%: not critical' },

  // Food safety, both ways.
  { store: 'AB03', equipment: ['Refrigeration', 'Freezer'], summary: 'AB03 Finchley - Ice cream freezer in aisle 7 is warm',
    description: 'The ice cream freezer in aisle 7 reads -9°C and it is still rising. It is full of stock.',
    comments: ['We moved what fits into the back freezer. About half of the stock is still in there.'], why: 'critical: freezer above -15°C with stock' },
  { store: 'AB14', equipment: ['Refrigeration', 'Fridge'], summary: 'AB14 Ealing - Dairy fridge door seal torn',
    description: 'The door seal on the dairy fridge is torn at the bottom. The temperature is still fine at 4°C.', why: 'not critical: temperature fine' },
  { store: 'AB13', equipment: ['Refrigeration', 'Chiller cabinet'], summary: 'AB13 Hammersmith - Meat chiller running warm',
    description: 'The meat chiller reads 7°C. It is usually at 3°C.', why: 'borderline: below the 8°C limit, not critical' },

  // Whole store offline, with a linked ticket.
  { id: 'cw-network', store: 'AB06', equipment: ['Network', 'Router'], summary: 'AB06 Canary Wharf - No internet in the whole store',
    description: 'Since 7:30 the whole store is offline. The tills run in offline mode and card payments fail.', why: 'critical: whole store' },
  { store: 'AB06', equipment: ['Card terminals'], summary: 'AB06 Canary Wharf - Card payments declined on every till',
    description: 'Every card terminal says "No connection". We are cash only.', links: ['cw-network'], why: 'linked to the outage' },
  { store: 'AB02', equipment: ['Card terminals'], summary: 'AB02 Islington - Contactless not working on till 3',
    description: "Till 3's card terminal declines contactless. Chip and PIN still works.", why: 'one function: not critical' },

  // Jira Priority disagrees with the policy.
  { store: 'AB01', equipment: ['Headsets'], summary: "AB01 Camden - Headsets won't charge", priority: 'High',
    description: '4 of our Vocovo headsets do not charge on the base. The rest work.', why: 'Jira High vs policy Low: ask' },
  { store: 'AB13', equipment: ['Printers', 'Label printer'], summary: 'AB13 Hammersmith - Warehouse label printer not printing', priority: 'Highest',
    description: 'The label printer in the warehouse will not print pallet labels, and a big delivery arrives at 2pm.', why: 'Jira Highest: urgent, goes first' },
  { store: 'AB10', equipment: ['Tills', 'Customer display'], summary: 'AB10 Clapham - Customer display on till 3 is dark', priority: 'Low',
    description: 'The customer-facing display on till 3 does not light up. The till itself works.', why: 'Jira Low vs policy High: ask' },

  // Categories the agent has to infer.
  { store: 'AB07', equipment: ['Price checker'], summary: "AB07 Walthamstow - Price checker by entrance 2 says 'No connection'",
    description: 'The price checker next to entrance 2 shows "No connection" for every product.', why: 'no matrix row: classify' },
  { store: 'AB11', equipment: null, summary: "AB11 Croydon - Shelf labels in aisle 4 show last week's prices",
    description: "The electronic labels in aisle 4 still show last week's promotion prices. Customers are arguing at the till.", why: 'no category: Electronic shelf labels' },
  { store: 'AB15', equipment: ['Other'], summary: "AB15 Richmond - Manager's keyboard is dead",
    description: "The keyboard on the store manager's PC stopped responding. We tried another USB port.", why: 'Other: Back-office PCs' },
  { store: 'AB04', equipment: null, summary: 'AB04 Wood Green - Christmas song stuck on repeat',
    description: 'The in-store music has played the same Christmas song on a loop since 6am. Staff morale is at an all-time low.', why: 'no category: In-store music' },

  // Ordinary work for every crew.
  { store: 'AB16', equipment: ['Self-checkouts'], summary: 'AB16 Shepherd\'s Bush - Self-checkout 5 keeps calling for help',
    description: 'Self-checkout 5 asks for assistance on every single item. The other 7 self-checkouts work.', why: 'one of eight: not critical' },
  { store: 'AB08', equipment: ['Handheld scanners'], summary: "AB08 Greenwich - Two handhelds won't sync",
    description: 'Two of the stock-count handhelds will not sync with the back office.', why: 'medium' },
  { store: 'AB12', equipment: ['Electronic shelf labels'], summary: 'AB12 Wimbledon - Shelf labels blank in the bakery aisle',
    description: 'About 30 labels in the bakery aisle are blank.', why: 'medium' },
  { store: 'AB03', equipment: ['Printers', 'Office printer'], summary: 'AB03 Finchley - Office printer jams on every page',
    description: 'The back-office printer jams on every page. We can still print from the till PCs.', why: 'medium, shares a visit with the freezer' },
  { store: 'AB05', equipment: ['Back-office PCs', 'Monitor'], summary: 'AB05 Stratford - Cash office monitor flickers',
    description: 'The monitor in the cash office flickers every few seconds.', why: 'medium, shares a visit with the scales' },
  { store: 'AB01', equipment: ['Tills', 'Scanner'], summary: "AB01 Camden - Scanner on till 6 beeps but doesn't add items",
    description: 'The scanner on till 6 beeps but the item never appears on the till. The other 7 tills are fine.', why: 'one till: High, not critical' },
  { store: 'AB14', equipment: ['Headsets'], summary: 'AB14 Ealing - One headset has a broken mic',
    description: 'One headset has a broken microphone. We have spares.', why: 'low' },
  { store: 'AB11', equipment: ['Network', 'Wi-Fi'], summary: 'AB11 Croydon - Customer Wi-Fi down',
    description: 'The free customer Wi-Fi is down. The staff network and the tills are fine.', why: 'one feature: not critical' },

  // Waiting on someone else (the SLA pauses).
  { store: 'AB16', equipment: ['CCTV'], summary: 'AB16 Shepherd\'s Bush - Camera 5 not recording', status: 'On Hold',
    description: 'Camera 5 (warehouse door) has not recorded for two days.',
    comments: ['On hold until the building electrician replaces the camera power supply.'], why: 'on hold' },
  { store: 'AB15', equipment: ['Tills', 'Receipt printer'], summary: 'AB15 Richmond - Receipt printer on till 1 says out of paper', status: 'Waiting for Supplier',
    description: 'The receipt printer on till 1 says "Out of paper" even with a new roll.',
    comments: ['A spare paper sensor is ordered. The supplier promises Friday.'], why: 'waiting for supplier' },

  // Edge cases the plan must not drop.
  { store: 'AB99', equipment: ['Scales'], summary: 'AB99 - Scale at the deli counter shows the wrong weight',
    description: 'The deli scale shows 20 g more than the test weight.', why: 'unknown store' },
  { store: 'AB17', equipment: ['Network', 'Wi-Fi'], summary: 'AB17 Battersea - Wi-Fi for the fit-out team',
    description: 'The fit-out team at the new store needs the Wi-Fi switched on before opening.', why: 'store without coordinates: not routed' },
];

/** Resolved tickets: store history and examples of how each category is worded. */
export const RESOLVED = [
  { store: 'AB09', equipment: ['Tills', 'Receipt printer'], summary: 'AB09 Brixton - Till 3 receipt printer jammed',
    description: 'A receipt got stuck in the printer of till 3.' },
  { store: 'AB09', equipment: ['Tills', 'Till PC'], summary: 'AB09 Brixton - Till 5 froze during the evening rush',
    description: 'Till 5 froze with a customer half way through paying.' },
  { store: 'AB05', equipment: ['Scales'], summary: 'AB05 Stratford - Fish counter scale not taring',
    description: 'The scale at the fish counter does not go back to zero.' },
  { store: 'AB03', equipment: ['Refrigeration', 'Freezer'], summary: 'AB03 Finchley - Freezer alarm going off in aisle 7',
    description: 'The temperature alarm on the aisle 7 freezer beeps every ten minutes.' },
  { store: 'AB06', equipment: ['Network', 'Switch'], summary: 'AB06 Canary Wharf - Switch in the comms room beeping',
    description: 'The network switch in the comms room beeps and one light is orange.' },
  { store: 'AB11', equipment: ['Electronic shelf labels'], summary: 'AB11 Croydon - Shelf labels in aisle 2 not updating',
    description: 'The electronic labels in aisle 2 did not pick up the new prices overnight.' },
  { store: 'AB04', equipment: ['In-store music'], summary: 'AB04 Wood Green - Music far too loud in the morning',
    description: 'The store music starts at full volume at 6am.' },
  { store: 'AB15', equipment: ['Back-office PCs', 'Keyboard'], summary: 'AB15 Richmond - Cash office keyboard missing keys',
    description: 'The keyboard in the cash office is missing the 7 and the Enter key.' },
  { store: 'AB07', equipment: ['Network', 'Wi-Fi'], summary: 'AB07 Walthamstow - Devices lose Wi-Fi at the back of the store',
    description: 'Handhelds and the price checkers lose the Wi-Fi near the back wall.' },
  { store: 'AB13', equipment: ['Printers', 'Label printer'], summary: 'AB13 Hammersmith - Label printer out of ribbon',
    description: 'The warehouse label printer needs a new ribbon.' },
  { store: 'AB01', equipment: ['Headsets'], summary: 'AB01 Camden - Headset base not charging',
    description: 'The headset charging base shows no lights.' },
];
