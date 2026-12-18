# The Aisle Be Back demo

Demo data and a one-command setup for **Crew Compass**, a Rovo agent that plans the day for field crews keeping many sites running.

Aisle Be Back is a made-up supermarket chain with 17 stores across London and four crews that fix their equipment.
This folder holds everything Crew Compass needs to plan their day, and a script that puts it on your site.

| File | What it is |
|---|---|
| [aisle-be-back/routing-policy.md](aisle-be-back/routing-policy.md) | The policy page: settings, priority matrix, crews and the criticality rules in plain English |
| [aisle-be-back/locations.md](aisle-be-back/locations.md) | The locations page: stores, zones and coordinates |
| [aisle-be-back/tickets.mjs](aisle-be-back/tickets.mjs) | 30 open and 11 resolved tickets, each there to test something |
| [setup.mjs](setup.mjs) | Creates the Jira project, the Confluence pages and the tickets |

## What the tickets show

- **Brixton (AB09)**: three tickets, one till each, and the latest comment says no till works any more. The agent should mark them critical.
- **Stratford (AB05)**: 5 of 6 scales down, so critical under the 80% rule. Wimbledon (AB12) has 2 of 6 down, which is not.
- **Finchley (AB03)**: a freezer at -9°C full of stock, critical under the food-safety rule. Ealing's fridge (AB14) is torn but cold, and Hammersmith's chiller (AB13) runs warm but under the limit.
- **Canary Wharf (AB06)**: the whole store is offline, with a linked ticket about card payments.
- **Jira Priority disagreements**: a headset ticket marked High, a till display marked Low, and a printer marked Highest. The agent asks about the first two and sends the Highest one first.
- **Tickets without a usable category** (empty, "Other", "Price checker"): the agent infers one from the text and past tickets, or says why it can't.
- **Waiting tickets**: one on hold and one waiting for a supplier. They are planned, and the agent points them out so the dispatcher can decide whether a visit helps.
- **Edge cases**: a ticket for an unknown store (AB99) and one for a store that has no coordinates yet (AB17). Neither is dropped.

## Set it up

You need a Jira Service Management and Confluence site with Rovo, and a Jira admin account.

1. Install Crew Compass on the site, on both Jira and Confluence, from the installation link, and grant all permissions.
2. Create an API token at https://id.atlassian.com/manage-profile/security/api-tokens and put it in a file outside the repository:

   ```
   ATLASSIAN_SITE=https://your-site.atlassian.net
   ATLASSIAN_EMAIL=you@example.com
   ATLASSIAN_API_TOKEN=your-token
   ```

3. From the folder that holds `setup.mjs`, run the setup with Node.js 20 or newer:

   ```bash
   node setup.mjs --env ~/aisle-be-back.env
   ```

   It creates the service project `ABB` (fields "Store" and "Equipment", a workflow and a request type), the Confluence space `ABB` with both pages, and the tickets.
   Use `--project` or `--space` to pick other keys, and `--only jira,confluence,tickets` to run some steps.
   Running it again adds only what is missing and refreshes the two pages from the files here.
   Crew Compass finds the two pages by their labels, `crew-compass-policy` and `crew-compass-locations`, which the script adds.
   To use your own pages instead, put the same labels on them.

4. In Rovo chat, pick **Crew Compass** and ask "Is the Crew Compass setup correct?", then "Plan today's visits".

The demo policy leaves "SLA field" empty, so tickets count as old after "Old ticket after days".
The template's "Time to resolution" SLA gives every ticket the same goal and doesn't pause for "On Hold" or "Waiting for Supplier", and SLAs can't be changed through the API.
To try the SLA handling, set the SLA's goals and pause conditions in the project settings, then put "Time to resolution" in "SLA field".

The Store and Equipment fields are created as global custom fields.
If the site already has a field with one of those names but another type, the script stops and says so.
