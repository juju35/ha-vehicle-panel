# Changelog

## 2.14.0 - 2027-01-02

### Features
- **GMC, Chevrolet, Buick and Cadillac** with [OnStar2MQTT](https://github.com/BigThunderSR/onstar2mqtt): the car can be picked, with its fuel, range, mileage, location, picture, tyres and buttons; a tyre the car itself reports is shown as one to check, whatever the threshold (juju35/ha-vehicle-card#156)

## 2.13.0 - 2027-01-01

### Features
- **Charging**: the charge limit of a car (target SOC) is a slider on its battery bar, when its integration has a `number` entity for it: found by itself (MG / SAIC, BMW, Renault, Škoda, Tesla, Kia / Hyundai…) or chosen in the settings, asked before it is sent (#77)

## 2.12.0 - 2026-12-30

### Features
- **Fuel**: the logos of the main brands of stations in Germany come with the panel, on the map and in the list, without Carburants France: Aral, Shell, Esso, TotalEnergies, Circle K, Avia, JET, star / ORLEN, Eni, Agip, HEM, Tamoil, OMV, Westfalen, OIL!, Hoyer, Q1, bp, Gulf and Elf (#71)
- **Fuel**: the stations of [Fuel Compare](https://github.com/italo-lombardi/Home-Assistant-FuelCompare) (United Kingdom, Ireland, Italy, Austria, Switzerland, Netherlands, Australia, Canada and many other countries) are shown too, found by themselves: price of each fuel in the currency of the station, 30-day line, brand, address, open or closed, map, distance and directions, with the logos of Texaco, Mobil, Repsol, Caltex, Chevron, ARCO, Aramco, Pemex and Fina

### Fixes
- **Fuel**: the head of the price totem ("PRIX") is in your language, on the tab and in the top bar (#71)
- **Fuel**: a car whose fuel is SP95-E10, SP95 or SP98 in Vehicle Consumption 1.15 is given the price of that fuel again, not the one of the first fuel followed; without any station selling the car's fuel, no price is given rather than that of another
- **Fuel**: a station is no longer given the logo of a brand its name only begins like

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 2.11.0 - 2026-12-30

### Features
- **Fuel**: the stations of [Tankerkönig](https://www.home-assistant.io/integrations/tankerkoenig/) (Germany, built into Home Assistant) are shown like those of Carburants France, found by themselves: Super E10, Super E5 and Diesel by price with their 30-day line, open or closed, the cheapest of each on the totem, what a fill-up costs and, with Tankerkönig's *Show stations on map* option, the map, the distance and the directions (juju35/ha-carburants-france#114)

### Performance
- The panel no longer works its page out again when the state that changed is of an entity it does not show, and reads the entity registry once instead of dozens of times for each drawing: much less work on a phone or a wall tablet, above all in a house with thousands of entities
- **Fuel**: another fuel picked asks for the prices of its stations alone, not for the whole history again

## 2.10.1 - 2026-12-29

### Performance
- The panel and its map open faster the first time after an update, away from home above all: Home Assistant now sends the files of the integration compressed, 680 KB instead of 2.3 MB

## 2.10.0 - 2026-12-29

### Features
- **Charging**: the car plugged in is shown with its own picture, the one of **Overview**, instead of the same drawn car for everyone, in the tab and in its header (#55). A car without a picture keeps the drawn one.
- **Overview**: what is open, by name (*Door open: front right*, *Window open: rear left*, boot, bonnet, sunroof), with the car seen from above while something is, and whether the alarm is armed (juju35/ha-vehicle-panel#55). For the cars that tell: BMW and MINI (BavarianData), Renault, Volvo, Kia and Hyundai, Tesla…

### Fixes
- **Settings → Lease**: when the lease comes from Vehicle Consumption, the settings say so, show its figures and link to it, and their own fields are off. Changing them had no effect, without a word (#62).

## 2.9.0 - 2026-12-29

### Features
- **Several chargers** in **Charging**: a card each, with its state, the car plugged in, its session and its controls, and the electric cars that are on none of them. Add them in **Settings → General → Chargers**; those already chosen for a car are there by themselves. With a single charger and its car, the tab does not change.
- **Charging: how long is left and when it is done** (#55), on the car's tile in **Overview** and in **Charging**, for the cars that tell: *38 min left · done at 13:16*. The end stays put between two readings of the car. "Full at" becomes "done at", since a car can be set to stop before 100 %.

### Fixes
- **Volkswagen group**: the engine oil level, in litres, is no longer taken for the fuel in the tank, as in Vehicle Card (juju35/ha-vehicle-card#145). The AdBlue and the litres of the last fill-up are left out too.
- A page scrolled to its end no longer moves up when it gets shorter, for example when a car no longer answers.
- **Overview**, **Fuel** and the gauges: a level or a range that becomes unavailable for a while keeps its place, with a dash and an empty bar. A value unknown since the panel was opened is still not shown.

## 2.8.0 - 2026-12-28

### Features
- **Country on the plate**, a setting per vehicle: the plate is drawn with that country's band, the euroband (12 stars and the country code) for an EU country, else its flag where it is stripes or a cross, or the code alone. The plates of Belgium, Luxembourg, the Netherlands, Italy, Portugal, Austria, Switzerland and the United Kingdom have their own colours and bands, and a registration in the usual format of its country is written as on its plates (`AB123CD` → `AB 123 CD` in Italy), as in Vehicle Card. France stays the default and keeps its department band: existing plates are unchanged.
- **Electric vehicle**, a setting per vehicle with a Ukrainian plate: the registration is drawn in green (off by default).
- **Trips: where from and where to** (#47). Each trip tells the Home Assistant zones it started and ended in, from the history of the car's tracker. With BavarianData (BMW, MINI), it tells the places this integration filed, streets included, and the trip's electric consumption when Vehicle Consumption has none. The panel itself sends no position to any address service, and users who may not see the vehicles' location or trips don't see the places either.
- **BMW and MINI** (#48): the fuel level, ranges, battery, charging cable, charging state, door lock and tyre pressures of BavarianData are found by themselves. The range of a plug-in hybrid counts the fuel once when the car only gives its total range.
- **Entities**, a group of each vehicle's settings: the mileage, fuel level, battery level, ranges, location, charging cable and lock can be picked by hand when the one found is not the right one.
- The tile of a car with a charging cable also says when it is **unplugged**.

### Fixes
- **Trips: the period picked changes the chart** (#52): the last 7 days, the last 30 days day by day, or the last 12 months, with the total. It only filtered the list of trips before, which Vehicle Consumption limits to the 20 latest. The last 7 days are picked at first, and the CSV follows the period as before.
- **Fuel at 100 %**: a counter of the fuel used since the car was built is no longer taken for the fuel in the tank.
- **A panel left open** (a wall tablet): the charts and the stations' prices are read again every 10 minutes; they stayed as they were when it was opened.
- The days of the 7-day charts are the right ones in the week the clocks change.

## 2.7.1 - 2026-12-28

### Fixes
- **Pictures**: when jsDelivr does not answer, the integration's picture stays shown while a car of the catalogue is asked again, instead of blinking with the generic car; a car in its own paint falls back to it too.
- **Settings**: the car picked in the catalogue stays in sight, and "Close" works at the first click after an address is typed. The catalogue is changed in place instead of drawn again.

## 2.7.0 - 2026-12-28

### Features
- **Catalogue of 456 cars** from 38 brands, in their factory paints or any other colour, for a vehicle's picture. The drawings are served by jsDelivr and loaded only when a car is chosen; without a choice nothing changes, the integration's picture is still shown. Your own picture can be sent to Home Assistant too.
- **Settings tab reworked** for several vehicles: the list of the vehicles on the left, the one picked beside it with its picture and its settings in folded groups, the general settings apart. Same settings, nothing to set again.

## 2.6.1 - 2026-12-27

### Fixes
- **Pictures**: a vehicle without a picture and the car at the charger are drawn as a new, more detailed car.

## 2.6.0 - 2026-12-26

### Features
- Add **Vehicles' trips for administrators only** to Settings (off by default): the other users don't see the Trips tab, the lists of trips, their number, the distance of the current trip or the figures of the last 7 days and of the current month. The last complete month, named and dashed, stands in for the current one; the totals of the past months stay shown.

### Fixes
- The settings saved by an administrator reach the panels already open, without reloading the page.

## 2.5.1 - 2026-12-25

### Fixes
- Pinching on a trackpad zooms the maps of the Overview, Map and Fuel tabs, in Safari too, instead of the page. Scrolling with two fingers still scrolls the page on the Overview and Fuel tabs.

## 2.5.0 - 2026-12-25

### Features
- **The stations map of the Carburants France card, on the Fuel tab**: a pin per station with its logo and price, the best one in green; a tap shows every price with its age, the opening hours, the address and directions.
- Search the stations of a town or a postcode, or those around you within 1 to 50 km, without following them.
- Pick the fuel the pins show (the cheapest one in stock of each station by default) and the base map; show the stations out of stock; zoom and full screen.
- The list of stations shows the logos of the brands, and the day a closed station opens again.

### Fixes
- A station open past midnight is no longer said closed, nor left out of the cheapest and the nearest open ones. The hours are read at the station's local time, whatever the browser's.

## 2.4.1 - 2026-12-22

### Fixes
- The pictures of the Charging and Garage tabs have a night sky in the dark theme, as the header does.
- The header of the Charging tab shows the charging power when only the home charger gives it.

## 2.4.0 - 2026-12-22

### Features
- **A header of its own for every tab**, with the tab's name, status and main figures: the cars in front of the house, the map with the cars as pins, a country road with the last trips on its signs, the dashboard, the fuel station and its price totem, the charger under a solar carport, the garage doors, the workshop, the showroom with the lease, and the car's plan. The scenes follow the state: a car driving, a door open, a charge, a low tyre, a task overdue, a price under your target.
- The cars are drawn larger, with their own photo.
- A car left unlocked or low on range is told in the header of every tab, not only on the overview.
- The tall header on phones is 128 px high, and shows the line under the title.

## 2.3.0 - 2026-12-22

### Features
- Add **Header on phones** to Settings: Tall gives phones a 118 px header, with the scene under the title and the buttons.
- Draw the header, the tabs and the folded bar up to the edges of the screen on phones with a status bar, a camera or a status capsule, their content staying clear of it.

## 2.2.0 - 2026-12-22

### Features
- **The map of the vehicle card, on the overview and the Map tab**: a pin per car with its picture, name and range; a tap shows its photo, place and last update, gauges, mileage, directions and details. Home is on the map, and cars parked at the same place are stacked rather than hidden behind one another.
- Full screen button, zoom in the theme's colours, dark maps in the dark theme, and Home Assistant's own vector map as the default base map everywhere. The base map picked on the Map tab is used on the overview too.
- The OpenStreetMap base map goes through Home Assistant's map tiles proxy instead of asking openstreetmap.org from the browser.

## 2.1.1 - 2026-12-22

### Fixes
- The panel no longer redraws itself on every update of Home Assistant: only the texts and values that changed are updated, so the pictures, the map, the scroll position of the tabs and the focus stay as they are.

## 2.1.0 - 2026-12-22

### Features
- Detail the default vehicle drawings with wheel spokes, reflections and distinct paint colors. Configured photos still take priority.

## 2.0.1 - 2026-12-21

### Fixes
- The vehicles of the supported integrations can be picked even when they give no location, such as a SEAT, CUPRA or Volkswagen that VW Group Connect reads through the EU Data Act portal only (#27). Without a location, the Map tab stays hidden.

## 2.0.0 - 2026-12-20

- Add conditional Map, Garage and Charging tabs, local illustrations and Leaflet.
- Show both energy sources on plug-in hybrids and allow logging both refuels and charges.
- Add trip filters, CSV exports, history import and vehicle-specific actions and thresholds.
- Localize the new tabs, commands and settings in all 22 supported locales.
- Keep existing settings and apply location restrictions to the dedicated map.


## 1.5.1 - 2026-12-17

### Fixes
- Electric vehicles now show energy consumption in recent trips and monthly figures even when Vehicle Consumption also reports zero fuel consumption (#22).

## 1.5.0 - 2026-12-13

### Features
- New icon, in the shared style of the ha-* integrations: a rounded tile in the colour of its family, a white pictogram that says what it does and a round badge for the detail (mdi:car + mdi:view-dashboard). The sidebar entry now shows `mdi:car` (was `mdi:car-multiple`), the same pictogram as the icon.

## 1.4.4 - 2026-12-12

### Fixes
- **The top bar folds on scroll, as on the other ha-\* panels**: past a few pixels of scroll the illustrated bar and the text tabs fold into one sticky bar — icon, title and line, the tabs as round icon pills and the status pill — and unfold back at the top; the content does not jump. On a narrow screen the pills take a row of their own under the bar and the status pill turns into a dot.

## 1.4.3 - 2026-12-12

### Fixes
- **Outline buttons, as on the other ha-* cards and panels**: the buttons have a thin outline on a see-through face (the main ones no longer have a tinted face); the main action of a block has an accent outline and text, a risky one (lock, a confirmed action) the same in red, a hovered button a light accent face. 13 px text and 18 px radius, same height.
- **Tabs**: grey text, the active one in the accent and underlined, instead of a filled pill; the chosen option of a selector has an accent outline instead of a filled face.
- The confirmation dialog opens at the top of the page, as the cards' popups, instead of in its middle; the tiles have the 10 px radius of the other ha-* tiles.

## 1.4.2 - 2026-12-09

### Fixes
- With a theme that paints a page background behind every page (`ha-panel-background`, e.g. the ha-christmas scenery), that background now shows behind the panel: Home Assistant's custom panel wrapper and the panel's own page tint are made transparent while the theme sets one. Unchanged with other themes.

## 1.4.1 - 2026-11-29

### Fixes
- Contrast: the panel's cards stand out from the page with a deeper soft shadow (raised cards with a thin edge in a dark theme) and their rows from the cards, as in the other ha-* panels.

## 1.4.0 - 2026-11-28

### Features
- Fuel: the price totem of the Carburants France card shows the cheapest price of every fuel followed, with the station, whether it is open, its distance and the directions.

## 1.3.2 - 2026-11-28

### Fixes
- After an update, the panel no longer shows English words ("Yesterday", "Recent trips"…) in another language: the language file is fetched with the version, so the browser never keeps an older one.

## 1.3.1 - 2026-11-28

### Fixes
- The sidebar's menu button shows in the header on a phone (narrow screen) and when the sidebar is hidden.

## 1.3.0 - 2026-11-28

### Features
- Settings: the vehicles' location can be for administrators only. The other users then don't see the place, the map or the directions to the cars in the panel.

## 1.2.0 - 2026-11-28

### Features
- The plate is drawn like the real one, as on the vehicle card: EU band, the department on the right band, and the traditional emblem of Brittany, Occitania, Île-de-France, Provence, Corsica and Burgundy.
- The plate comes from the device's name when it is a French registration; a plate typed in Settings gets its dashes.
- Settings: the department on the plate.

## 1.1.1 - 2026-11-28

### Fixes
- The fill-up cost, the cheapest station and the low range check use each car's own fuel (from Vehicle Consumption), no longer the first fuel followed.
- The best and target prices of SP95 no longer pick those of SP95-E10.
- An unlocked car is in the list of what to check with a lock sensor only, too (not while it is driving).
- The last 7 days show kWh/100 km for an electric car.
- A name with "$" from Home Assistant is shown as it is in the panel's texts.
- Maintenance items of a device show their short name next to it; card headers wrap on narrow screens.

## 1.1.0 - 2026-11-28

### Features
- Overview: each car's plate, chips (lock, place and last update, driving with a pulsing dot, outside temperature, doors, charging), the cost of a full tank and the data plan's renewal, and every button of the car; where the cars are, on Home Assistant's map, with directions; one list of what to check with its action (Done, Directions, Lock, Log); the last 7 days and the last trips.
- Every action is asked first in the panel.
- Consumption, with Vehicle Consumption: the month against the average, cost per km, CO₂, trips and next service; a 12-month chart of the consumption, distance, cost or CO₂; the recent trips; the refuels or charges, with Log a refuel.
- Trips: each car's recent trips under its 7-day bars.
- Fuel, with Carburants France: the stations of a fuel with their brand, opening hours, distance, 30-day price line, shortages and directions; the best price against the month; the target price; each car's fill-up and the nearest open station; charging for electric and plug-in cars and a home charger.
- Maintenance: the vehicle tasks with Done, the next service with Log, the tyre pressures around the car seen from above (no longer on the overview's tiles).
- Lease: only the cars with a contract, the tab hidden without one; the gap to the pace, kilometres left this month and per month to the end, the projection at the recent pace, the excess cost and the mileage against the contract.
- Settings: the plate, the price of an extra km and the home charger of each car.

## 1.0.0 - 2026-11-27

### Features
- A **Vehicles** panel in the sidebar, for every user, for connected cars of any brand: the integration registers it, and the panel finds each vehicle's entities from its device (18 car integrations, whatever the entity IDs or the language).
- An illustrated header with the cars parked by the road (their own photo when the integration gives one) and a status pill: all locked, unlocked, low range.
- Overview: a tile per car (picture, range, fuel or battery level, mileage, tyres, data plan, location, action buttons) and the consumption, lease, fuel and maintenance cards.
- Trips: kilometres driven today, this week and day by day over 7 days, from the mileage history.
- Consumption: the week's figures and an 8-week chart, with Vehicle Consumption.
- Fuel: the stations sorted by price and the cost of a full tank, with Carburants France.
- Maintenance: the Maintenance integration's tasks, overdue and due soon first, and the tyre pressures.
- Lease: kilometres driven against the contract, expected at this date, the end-of-contract projection and the monthly allowance left.
- Settings: name, lease contract, tank, picture and optional devices per car, and the low range alert (administrators only); the vehicles, stations and maintenance entities are picked in the integration's setup and options.
- 22 languages, light and dark themes.
