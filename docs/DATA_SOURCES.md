# Data sources

This file records where the data of MixMate comes from.

## Recipes and ingredients

`src/assets/data/cocktails.json` and `ingredients.json` were written for this project. The catalogue has two parts:

- The cocktails of the first version come mainly from the official cocktail list of the IBA (International Bartenders Association), plus Gin and Tonic, which is a classic for beginners and not an IBA cocktail.
- Step 13 added 28 cocktails, most of them European (Italian, French, Spanish, English, Scottish, Irish, German, Austrian, Hungarian and Czech) and not only IBA drinks. A few international classics that fit were added too (Paloma, Fernet con Coca, Mint Julep, Southside, Brandy Alexander, Champagne Cocktail).
- Step 14 changed the catalogue to the author's taste. Removed: Caipirinha, Kir, Kir Royale, Rusty Nail (they needed cachaça, crème de cassis or Drambuie, which the author does not want), and Bellini, Rossini, Negroni Sbagliato and Kalimotxo. The ingredient "coffee liqueur" became Kahlúa (the coffee liqueur of the Black Russian, White Russian and Espresso Martini), and the Espresso Martini became the author's own variant (see its row). Added: eight fruit drinks. Three of them have egg white (Blueberry Whiskey Sour, Clover Club and, optionally, New York Sour), and the others are Pornstar Martini, Strawberry Daiquiri, Lemon Drop Martini, Jungle Bird and Sangria. A recipe may follow the author's taste when its row says so.
- Afterwards six non-alcoholic drinks (mocktails) were added, so that the app can offer a "no alcohol" filter: Virgin Mojito, Shirley Temple, Roy Rogers, Arnold Palmer, Virgin Colada and Diabolo Menthe. None of their ingredients has an `abv`. Three ingredients were added for them: ginger ale, iced tea and mint syrup. The mocktails have no IBA page (the IBA list is alcoholic drinks only), so their sources are Wikipedia articles, which name the ingredients of each drink but give amounts only as a ratio (Arnold Palmer) or not at all. The serving sizes were chosen here and are from memory, and the rows say so.

Every recipe is a real, documented drink. The table below gives the origin of each drink (a general indication), the source of its recipe and a status:

- **checked**: the ingredients and amounts were compared with the named page (the IBA page, Wikipedia or the producer) on 2026-11-27. Where a source gives only a ratio (for example 1 : 1), the serving size in ml was chosen here, and the row says so. Where the app differs from the IBA in some amount, the row says so (the amounts of the first 32 cocktails were not changed, except the Espresso Martini, which was corrected to the IBA recipe in step 13 and then changed to the author's variant in step 14).
- **from memory**: the ingredients are documented, but the amounts were written from the AI's knowledge and were not found on a page. Spot-check these before relying on them (risk R1 in `DESIGN.md`).

Ingredients are kept simple (`SPEC.md`, decided questions): a fresh fruit also covers its juice, varieties of one spirit are one ingredient, and there are no substitutes. So a recipe may say "Scotch whisky is the traditional choice" in its steps while it uses the ingredient `whiskey`.

| Cocktail | Origin | Recipe source | Status |
|---|---|---|---|
| Negroni | Italy | [IBA](https://iba-world.com/iba-cocktail/negroni/) | checked |
| Old Fashioned | USA | [IBA](https://iba-world.com/iba-cocktail/old-fashioned/) | checked |
| Manhattan | USA | [IBA](https://iba-world.com/iba-cocktail/manhattan/) (rye in IBA, any whiskey here) | checked |
| Dry Martini | USA | [IBA](https://iba-world.com/iba-cocktail/dry-martini/) | checked |
| Vodka Martini | USA | Variant of the Dry Martini, not on the IBA site | from memory |
| Daiquiri | Cuba | [IBA](https://iba-world.com/iba-cocktail/daiquiri/); differs: IBA 60 ml rum, 20 ml lime, 2 bar spoons sugar | checked |
| Margarita | Mexico / USA | [IBA](https://iba-world.com/iba-cocktail/margarita/) | checked |
| Whiskey Sour | USA | [IBA](https://iba-world.com/iba-cocktail/whiskey-sour/) | checked |
| Cosmopolitan | USA | [IBA](https://iba-world.com/iba-cocktail/cosmopolitan/) | checked |
| Mojito | Cuba | [IBA](https://iba-world.com/iba-cocktail/mojito/); differs: IBA 45 ml rum, 20 ml lime | checked |
| Moscow Mule | USA | [IBA](https://iba-world.com/iba-cocktail/moscow-mule/); differs: IBA 10 ml lime | checked |
| Gin Fizz | USA | [IBA](https://iba-world.com/iba-cocktail/gin-fizz/) | checked |
| John Collins | England / USA | [IBA](https://iba-world.com/iba-cocktail/john-collins/) | checked |
| Dark 'n' Stormy | Bermuda | [IBA](https://iba-world.com/iba-cocktail/dark-n-stormy/); differs: IBA has no lime | checked |
| Cuba Libre | Cuba | [IBA](https://iba-world.com/iba-cocktail/cuba-libre/) | checked |
| Screwdriver | USA | Not found on the IBA site | from memory |
| Sea Breeze | USA | [IBA](https://iba-world.com/iba-cocktail/sea-breeze/) | checked |
| Black Russian | Belgium | [IBA](https://iba-world.com/iba-cocktail/black-russian/) | checked |
| White Russian | USA | Not found on the IBA site | from memory |
| Tequila Sunrise | USA | [IBA](https://iba-world.com/iba-cocktail/tequila-sunrise/) | checked |
| Americano | Italy | [IBA](https://iba-world.com/iba-cocktail/americano/) | checked |
| Aperol Spritz | Italy | Not found on the IBA site | from memory |
| Mimosa | France | [IBA](https://iba-world.com/iba-cocktail/mimosa/) | checked |
| French 75 | France | [IBA](https://iba-world.com/iba-cocktail/french-75/); differs: IBA 15 ml syrup | checked |
| Sidecar | France | [IBA](https://iba-world.com/iba-cocktail/sidecar/) | checked |
| White Lady | England | [IBA](https://iba-world.com/iba-cocktail/white-lady/) | checked |
| Boulevardier | France | [IBA](https://iba-world.com/iba-cocktail/boulevardier/) | checked |
| Piña Colada | Puerto Rico | [IBA](https://iba-world.com/iba-cocktail/pina-colada/); differs: IBA 50 ml pineapple juice | checked |
| Long Island Iced Tea | USA | [IBA](https://iba-world.com/iba-cocktail/long-island-iced-tea/) | checked |
| Gin and Tonic | United Kingdom | Classic highball, not an IBA cocktail | from memory |
| Espresso Martini | England | The author's variant of the [IBA](https://iba-world.com/iba-cocktail/espresso-martini/) Espresso Martini (IBA, checked 2026-11-28: 50 ml vodka, 30 ml coffee liqueur, 10 ml sugar syrup, one strong espresso). Changed in step 14 to the author's taste: the coffee liqueur is Kahlúa (still 30 ml), 10 ml vanilla syrup replaces the sugar syrup, and two dashes of coffee bitters are added as an optional extra. Vodka (50 ml) and espresso (taken as 30 ml) are the IBA amounts | checked |
| Garibaldi | Italy | [IBA](https://iba-world.com/iba-cocktail/garibaldi/) | checked |
| Hugo | South Tyrol (Italy) / Austria | [de.wikipedia](https://de.wikipedia.org/wiki/Hugo_(Cocktail)) (original of Roland Gruber: 15 cl prosecco, 2 cl syrup, mint, soda), [Wikipedia](https://en.wikipedia.org/wiki/Hugo_(cocktail)) | checked |
| Between the Sheets | France (Paris) | [IBA](https://iba-world.com/iba-cocktail/between-the-sheets/) | checked |
| Champagne Cocktail | USA / England | [IBA](https://iba-world.com/iba-cocktail/champagne-cocktail/) (without the optional Grand Marnier) | checked |
| Corpse Reviver No. 2 | England (London, Savoy Cocktail Book) | [IBA](https://iba-world.com/iba-cocktail/corpse-reviver-2/) | checked |
| Tinto de Verano | Spain | [Wikipedia](https://en.wikipedia.org/wiki/Tinto_de_verano) (1 part red wine, 1 part lemon soda); the 100 ml serving is chosen here | checked |
| Pimm's Cup | England | [Wikipedia](https://en.wikipedia.org/wiki/Pimm's) (Pimm's No. 1 with lemonade and fruit, mint and cucumber); the amounts are from memory | from memory |
| Bramble | England (London) | [IBA](https://iba-world.com/iba-cocktail/bramble/) | checked |
| Hanky Panky | England (London) | [IBA](https://iba-world.com/iba-cocktail/hanky-panky/) | checked |
| Vesper | England (Casino Royale) | [IBA](https://iba-world.com/iba-cocktail/vesper/) | checked |
| Blood and Sand | Scotland / England (Savoy Cocktail Book, London) | [Wikipedia](https://en.wikipedia.org/wiki/Blood_and_Sand_(cocktail)) (Scotch, cherry liqueur, sweet vermouth, orange juice); equal parts from memory | from memory |
| Rob Roy | USA (New York), a Scotch whisky drink | [Wikipedia](https://en.wikipedia.org/wiki/Rob_Roy_(cocktail)) (Scotch, sweet vermouth, a dash of Angostura); the amounts are from memory | from memory |
| Irish Coffee | Ireland | [IBA](https://iba-world.com/iba-cocktail/irish-coffee/) | checked |
| Gin Basil Smash | Germany (Hamburg) | [IBA](https://iba-world.com/iba-cocktail/gin-basil-smash/) | checked |
| Wine Spritzer | Austria / Hungary / Central Europe | [Wikipedia](https://en.wikipedia.org/wiki/Spritzer) (Kisfröccs: 1 dl wine, 1 dl soda water) | checked |
| Becherovka Tonic (Beton) | Czech Republic | [Becherovka](https://www.becherovka.com/en/cocktails/original-beton/) (the producer: 40 ml, 100 ml tonic) | checked |
| Paloma | Mexico | [IBA](https://iba-world.com/iba-cocktail/paloma/) (without the pinch of salt) | checked |
| Fernet con Coca | Argentina (Italian fernet) | [IBA](https://iba-world.com/iba-cocktail/fernandito/) (Fernandito) | checked |
| Mint Julep | USA | [IBA](https://iba-world.com/iba-cocktail/mint-julep/) | checked |
| Southside | USA | [IBA](https://iba-world.com/iba-cocktail/south-side/) (without the optional egg white) | checked |
| Brandy Alexander | USA / England | [IBA](https://iba-world.com/iba-cocktail/alexander/) (the IBA lists it as Alexander) | checked |
| Blueberry Whiskey Sour | USA | Variant of the [Whiskey Sour](https://en.wikipedia.org/wiki/Whiskey_sour) with egg white (Wikipedia: "sometimes an egg white is included, which is sometimes called a Boston sour"). Muddling blueberries with the syrup is a widely published variant, but no page with exact amounts could be fetched, so the amounts (45 ml whiskey, 25 ml lemon juice, 15 ml simple syrup, 8 blueberries, 1 egg white) are the Whiskey Sour's with blueberries and egg white added | from memory |
| Clover Club | USA (Philadelphia) | [IBA](https://iba-world.com/iba-cocktail/clover-club/) (checked 2026-11-29: 45 ml gin, 15 ml raspberry syrup, 15 ml lemon juice, a few drops of egg white); differs: fresh raspberries and 15 ml simple syrup instead of the raspberry syrup, and one egg white instead of a few drops | checked |
| Pornstar Martini | United Kingdom (London, 2002) | [IBA](https://iba-world.com/iba-cocktail/porn-star-martini/) (checked 2026-11-29: 50 ml vanilla vodka, 20 ml passion fruit liqueur, 50 ml passion fruit puree, 2 bar spoons vanilla sugar, 50 ml champagne on the side), [Wikipedia](https://en.wikipedia.org/wiki/Porn_star_martini); differs: plain vodka, no passion fruit liqueur, 15 ml vanilla syrup instead of the vanilla sugar, 15 ml lime juice added (as in many published recipes), and the sparkling wine on the side is optional | checked |
| New York Sour | USA | [IBA](https://iba-world.com/iba-cocktail/new-york-sour/) (checked 2026-11-29: 60 ml rye whiskey or bourbon, 22.5 ml simple syrup, 30 ml lemon juice, a few drops of egg white, 15 ml red wine floated on top); differs: the egg white is optional here | checked |
| Strawberry Daiquiri | Cuba / USA (a variant of the Daiquiri) | [Wikipedia: Daiquiri](https://en.wikipedia.org/wiki/Daiquiri) ("a blender drink of puréed whole strawberries, rum, cane sugar and lime juice"); the amounts are the Daiquiri's 45 ml rum, 25 ml lime juice and 15 ml syrup with 6 strawberries, from memory | from memory |
| Lemon Drop Martini | USA (San Francisco) | [IBA](https://iba-world.com/iba-cocktail/lemon-drop-martini/) (checked 2026-11-29: 30 ml vodka, 20 ml triple sec, 15 ml lemon juice), [Wikipedia](https://en.wikipedia.org/wiki/Lemon_drop_(cocktail)) | checked |
| Jungle Bird | Malaysia (Kuala Lumpur, 1973) | [IBA](https://iba-world.com/iba-cocktail/jungle-bird/) (checked 2026-11-29: 45 ml blackstrap rum, 22.5 ml Campari, 45 ml pineapple juice, 15 ml lime juice, 15 ml demerara sugar syrup); differs: any rum and simple syrup | checked |
| Sangria | Spain / Portugal | [Wikipedia](https://en.wikipedia.org/wiki/Sangria) (a punch of red wine and chopped fruit, often with spirits); the single serving (150 ml wine, 20 ml brandy, 30 ml orange juice, 10 ml syrup) is chosen here, from memory | from memory |
| Virgin Mojito | Cuba (the Mojito without rum) | [Wikipedia: Mojito](https://en.wikipedia.org/wiki/Mojito) (checked 2026-11-29: "A mojito without alcohol is called a virgin mojito or nojito"); the amounts are those of the [IBA](https://iba-world.com/iba-cocktail/mojito/) Mojito (30 ml lime juice, 6 mint leaves, 2 tsp sugar, soda water) without the rum | checked |
| Shirley Temple | USA (Hollywood, 1930s) | [Wikipedia](https://en.wikipedia.org/wiki/Shirley_Temple_(drink)) (checked 2026-11-29: "ginger ale and a splash of grenadine, garnished with a maraschino cherry"); the amounts (150 ml ginger ale, 10 ml grenadine) are chosen here, from memory | from memory |
| Roy Rogers | USA (1940s) | [Wikipedia](https://en.wikipedia.org/wiki/Roy_Rogers_(drink)) (checked 2026-11-29: "cola and grenadine syrup, traditionally garnished with a maraschino cherry"); the amounts (150 ml cola, 10 ml grenadine) are chosen here, from memory | from memory |
| Arnold Palmer | USA | [Wikipedia](https://en.wikipedia.org/wiki/Arnold_Palmer_(drink)) (checked 2026-11-29: "combines iced tea and lemonade"; the mass-produced version is half and half, Palmer himself preferred three parts tea to one part lemonade); the half-and-half ratio and the 200 ml serving are chosen here. The lemonade is the ingredient "Lemonade (lemon soda)", so the drink is fizzy unless a still lemonade is used | checked |
| Virgin Colada | Puerto Rico (the Piña Colada without rum) | [Wikipedia: Piña colada](https://en.wikipedia.org/wiki/Pi%C3%B1a_colada) (checked 2026-11-29: "Virgin colada, a non-alcoholic variation: the ingredients are similar to a regular piña colada, simply omitting the rum"); the amounts (100 ml pineapple juice, 30 ml coconut cream) are chosen here, from memory | from memory |
| Diabolo Menthe | France | [Wikipedia](https://en.wikipedia.org/wiki/Diabolo_(drink)) (checked 2026-11-29: "a common lemon soda mixed with syrup. Popular flavors include mint (Diabolo Menthe)"); the amounts (20 ml mint syrup, 150 ml lemonade) are chosen here, from memory | from memory |

## Cocktail images

The images in `src/assets/images/cocktails/` were downloaded from Wikipedia / Wikimedia Commons: the lead image of the English Wikipedia article of each cocktail, or another Commons photo of that drink where the lead image was unsuitable (a person's face, a bottle or a can instead of a glass, or too much text). The table lists the Commons file page of every image, its author and its licence.

The images of steps 13 and 14 were resized to 600 px width and saved as JPEG, with one exception from step 13: the photo of Blood and Sand was cropped (a napkin with text was cut off). The images of the drinks removed in step 14 were deleted together with their rows. Of the step 14 images, only `pornstar-martini.jpg` was re-encoded (the 600 px version of the Commons file was 509 KB, which is over the 500 KB limit); the others are the 600 px versions that Commons generates. The photo of the Blueberry Whiskey Sour shows a plain whiskey sour with egg white foam, because Commons has no free photo of the blueberry variant (the drink in the glass is yellow, without the purple colour of the blueberries).

The photos of the six mocktails were added later. Except for the Shirley Temple (see below), they were saved as JPEG, 600 px wide. Three were cropped to the glass of the drink, because the Commons photo shows more (a second glass, a bar, shop signs and a TV): Virgin Mojito (the left glass of a photo of two drinks, which its author calls a virgin mojito), Virgin Colada (the front glass of two) and Diabolo Menthe (the right glass of two). Roy Rogers and Arnold Palmer are the whole photo, only resized. The photo of the Shirley Temple is the Commons original and only 365 px wide (it is the lead image of the Wikipedia article, and the other free photos of the drink were worse). The photo of the Virgin Colada shows a piña colada that the author did not label as virgin: the drink looks the same with or without rum.

The project is a school project and the app is not published, so the licences were not checked beyond recording them (see SPEC.md, "Out of scope"). Before publishing the app, the attribution that CC BY and CC BY-SA require must be shown in the app, and the images must be re-checked.

| Cocktail | File | Source (Commons file page) | Author | Licence |
|---|---|---|---|---|
| Negroni | `negroni.jpg` | [Cóctel_Negroni_Campari.jpg](https://commons.wikimedia.org/wiki/File:C%C3%B3ctel_Negroni_Campari.jpg) | Desdealbert00 | CC BY-SA 4.0 |
| Old Fashioned | `old-fashioned.jpg` | [Whiskey_Old_Fashioned1.jpg](https://commons.wikimedia.org/wiki/File:Whiskey_Old_Fashioned1.jpg) | Erich Wagner (www.eventografie.de) | CC BY-SA 4.0 |
| Manhattan | `manhattan.jpg` | [A_Manhattan.jpg](https://commons.wikimedia.org/wiki/File:A_Manhattan.jpg) | Graeme Maclean from Glasgow, UK | CC BY 2.0 |
| Dry Martini | `dry-martini.jpg` | [15-09-26-RalfR-WLC-0084.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0084.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Vodka Martini | `vodka-martini.jpg` | [Classic vodka martini lemon twist.jpg](https://commons.wikimedia.org/wiki/File:Classic_vodka_martini_lemon_twist.jpg) | Lewis Ronald | CC BY-SA 3.0 |
| Daiquiri | `daiquiri.jpg` | [Classic_Daiquiri_in_Cocktail_Glass.jpg](https://commons.wikimedia.org/wiki/File:Classic_Daiquiri_in_Cocktail_Glass.jpg) | Will Shenton | CC BY-SA 3.0 |
| Margarita | `margarita.jpg` | [MargaritaReal.jpg](https://commons.wikimedia.org/wiki/File:MargaritaReal.jpg) | Akke Monasso | CC BY-SA 3.0 |
| Whiskey Sour | `whiskey-sour.jpg` | [Whiskey_Sour.jpg](https://commons.wikimedia.org/wiki/File:Whiskey_Sour.jpg) | Jgilgamesh | CC BY-SA 3.0 |
| Cosmopolitan | `cosmopolitan.jpg` | [Cosmopolitan_(5076906532).jpg](https://commons.wikimedia.org/wiki/File:Cosmopolitan_(5076906532).jpg) | TheCulinaryGeek from Chicago, USA | CC BY 2.0 |
| Mojito | `mojito.jpg` | [15-09-26-RalfR-WLC-0072.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0072.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Moscow Mule | `moscow-mule.jpg` | [Cocktail_Moscow_Mule_im_Kupferbecher_mit_Min…](https://commons.wikimedia.org/wiki/File:Cocktail_Moscow_Mule_im_Kupferbecher_mit_Minze.jpg) | Gordito1869 | CC BY-SA 4.0 |
| Gin Fizz | `gin-fizz.jpg` | [Tropical Gin Fizz Cocktail.jpg](https://commons.wikimedia.org/wiki/File:Tropical_Gin_Fizz_Cocktail.jpg) | mkorcuska | CC BY-SA 2.0 |
| John Collins | `john-collins.jpg` | [VTR_-_Tom_Collins.jpg](https://commons.wikimedia.org/wiki/File:VTR_-_Tom_Collins.jpg) | Edsel L | CC BY-SA 2.0 |
| Dark 'n' Stormy | `dark-n-stormy.jpg` | [Dark 'N' Stormy.jpg](https://commons.wikimedia.org/wiki/File:Dark_%27N%27_Stormy.jpg) | Will Shenton | CC BY-SA 3.0 |
| Cuba Libre | `cuba-libre.jpg` | [15-09-26-RalfR-WLC-0056.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0056.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Screwdriver | `screwdriver.jpg` | [Screwdriver,_Birmingham-Shuttlesworth_Intern…](https://commons.wikimedia.org/wiki/File:Screwdriver,_Birmingham-Shuttlesworth_International_Airport,_Birmingham_AL.jpg) | John Phelan | CC BY-SA 3.0 |
| Sea Breeze | `sea-breeze.jpg` | [Cocktail_with_vodka.jpg](https://commons.wikimedia.org/wiki/File:Cocktail_with_vodka.jpg) | Wendy from Minneapolis, MN | CC BY 2.0 |
| Black Russian | `black-russian.jpg` | [Black_Russian.jpg](https://commons.wikimedia.org/wiki/File:Black_Russian.jpg) | Will Shenton | CC BY-SA 3.0 |
| White Russian | `white-russian.jpg` | [White-Russian.jpg](https://commons.wikimedia.org/wiki/File:White-Russian.jpg) | Marcelo Braga | CC BY 2.0 |
| Tequila Sunrise | `tequila-sunrise.jpg` | [Tequila_Sunrise_(5084102035).jpg](https://commons.wikimedia.org/wiki/File:Tequila_Sunrise_(5084102035).jpg) | TheCulinaryGeek from Chicago, USA | CC BY 2.0 |
| Americano | `americano.jpg` | [Americano_cocktail_at_Nightwood_Restaurant.j…](https://commons.wikimedia.org/wiki/File:Americano_cocktail_at_Nightwood_Restaurant.jpg) | Conrad and Peter | CC BY 2.0 |
| Aperol Spritz | `aperol-spritz.jpg` | [Aperol_Spritz_aboard_Viking_Mariella.jpg](https://commons.wikimedia.org/wiki/File:Aperol_Spritz_aboard_Viking_Mariella.jpg) | JIP | CC BY-SA 4.0 |
| Mimosa | `mimosa.jpg` | [Pool-side_Mimosas_at_The_Standard_Hotel.jpg](https://commons.wikimedia.org/wiki/File:Pool-side_Mimosas_at_The_Standard_Hotel.jpg) | vxla | CC BY 2.0 |
| French 75 | `french-75.jpg` | [French_75.jpg](https://commons.wikimedia.org/wiki/File:French_75.jpg) | https://www.flickr.com/people/garyjwood/ | CC BY-SA 2.0 |
| Sidecar | `sidecar.jpg` | [Sidecar-cocktail.jpg](https://commons.wikimedia.org/wiki/File:Sidecar-cocktail.jpg) | Evan Swigart from Chicago, USA | CC BY 2.0 |
| White Lady | `white-lady.jpg` | [White_Lady_-_Beefeater_gin,_Cointreau,_fresh…](https://commons.wikimedia.org/wiki/File:White_Lady_-_Beefeater_gin,_Cointreau,_fresh_lemon_juice_(12403540403).jpg) | City Foodsters | CC BY 2.0 |
| Boulevardier | `boulevardier.jpg` | [VTR_Happy_Hour_-_Boulevardier.jpg](https://commons.wikimedia.org/wiki/File:VTR_Happy_Hour_-_Boulevardier.jpg) | Edsel Little | CC BY-SA 2.0 |
| Piña Colada | `pina-colada.jpg` | [Piña_Colada.jpg](https://commons.wikimedia.org/wiki/File:Pi%C3%B1a_Colada.jpg) | User Barmix on de.wikipedia | Public domain |
| Long Island Iced Tea | `long-island-iced-tea.jpg` | [Long Island Iced Tea with Lemon and Straw.jpg](https://commons.wikimedia.org/wiki/File:Long_Island_Iced_Tea_with_Lemon_and_Straw.jpg) | Alisdair McDiarmid from Glasgow, United… | CC BY 2.0 |
| Gin and Tonic | `gin-and-tonic.jpg` | [Gin_and_Tonic_with_ingredients.jpg](https://commons.wikimedia.org/wiki/File:Gin_and_Tonic_with_ingredients.jpg) | NotFromUtrecht | CC BY-SA 3.0 |
| Espresso Martini | `espresso-martini.jpg` | [Bistrot_Bruno_Loubet,_Clerkenwell,_London_(4…](https://commons.wikimedia.org/wiki/File:Bistrot_Bruno_Loubet,_Clerkenwell,_London_(4574785649).jpg) | Ewan Munro from London, UK | CC BY-SA 2.0 |
| Garibaldi | `garibaldi.jpg` | [Garibaldi_cocktail_bright.jpg](https://commons.wikimedia.org/wiki/File:Garibaldi_cocktail_bright.jpg) | User:BanjoZebra | CC BY 4.0 |
| Hugo | `hugo.jpg` | [15-09-26-RalfR-WLC-0059.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0059.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Between the Sheets | `between-the-sheets.jpg` | [Between_The_Sheets_Cocktail.jpg](https://commons.wikimedia.org/wiki/File:Between_The_Sheets_Cocktail.jpg) | Zach | CC BY-SA 4.0 |
| Champagne Cocktail | `champagne-cocktail.jpg` | [Champagne_cocktail_-_Portal,_Clerkenwell,_London_(4356768748)_(cropped).jpg](https://commons.wikimedia.org/wiki/File:Champagne_cocktail_-_Portal,_Clerkenwell,_London_(4356768748)_(cropped).jpg) | Ewan Munro from London, UK | CC BY-SA 2.0 |
| Corpse Reviver No. 2 | `corpse-reviver-2.jpg` | [Corpse_Reviver_No._2.jpg](https://commons.wikimedia.org/wiki/File:Corpse_Reviver_No._2.jpg) | Farther Along | CC BY 2.0 |
| Tinto de Verano | `tinto-de-verano.jpg` | [Tinto_de_Verano_2.jpg](https://commons.wikimedia.org/wiki/File:Tinto_de_Verano_2.jpg) | Xemenendura | CC BY-SA 4.0 |
| Pimm's Cup | `pimms-cup.jpg` | [Pimm's_Cup.jpg](https://commons.wikimedia.org/wiki/File:Pimm%27s_Cup.jpg) | whitneyinchicago | CC BY 2.0 |
| Bramble | `bramble.jpg` | [Bramble_Cocktail1.jpg](https://commons.wikimedia.org/wiki/File:Bramble_Cocktail1.jpg) | Erich Wagner (www.eventografie.de) | CC BY-SA 4.0 |
| Hanky Panky | `hanky-panky.jpg` | [Hanky_Panky_cocktail.jpg](https://commons.wikimedia.org/wiki/File:Hanky_Panky_cocktail.jpg) | Tim Sackton from Somerville, MA | CC BY-SA 2.0 |
| Vesper | `vesper.jpg` | [Vesper_Cocktail.jpg](https://commons.wikimedia.org/wiki/File:Vesper_Cocktail.jpg) | TabascoMan77 (talk) | CC BY-SA 3.0 |
| Blood and Sand | `blood-and-sand.jpg` | [VTR_-_Blood_and_Sand.jpg](https://commons.wikimedia.org/wiki/File:VTR_-_Blood_and_Sand.jpg) | Edsel Little | CC BY-SA 2.0 |
| Rob Roy | `rob-roy.jpg` | [15-09-26-RalfR-WLC-0266.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0266.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Irish Coffee | `irish-coffee.jpg` | [Irish_coffee_glass.jpg](https://commons.wikimedia.org/wiki/File:Irish_coffee_glass.jpg) | jules / stone soup | CC BY 2.0 |
| Gin Basil Smash | `gin-basil-smash.jpg` | [Gin_Basil_Smash.jpg](https://commons.wikimedia.org/wiki/File:Gin_Basil_Smash.jpg) | Erich Wagner (www.eventografie.de) | CC BY-SA 4.0 |
| Wine Spritzer | `wine-spritzer.jpg` | [Heuriger_Zum_Renner_Wiener_Spritzer.jpg](https://commons.wikimedia.org/wiki/File:Heuriger_Zum_Renner_Wiener_Spritzer.jpg) | Geolina163 | CC BY-SA 4.0 |
| Becherovka Tonic (Beton) | `becherovka-tonic.jpg` | [Beton_-_Becherovka_+_tonik.jpg](https://commons.wikimedia.org/wiki/File:Beton_-_Becherovka_%2B_tonik.jpg) | Karlovarská Becherovka | CC BY-SA 3.0 |
| Paloma | `paloma.jpg` | [Paloma_Cocktail2.jpg](https://commons.wikimedia.org/wiki/File:Paloma_Cocktail2.jpg) | Erich Wagner (www.eventografie.de) | CC BY-SA 4.0 |
| Fernet con Coca | `fernet-con-coca.jpg` | [Fernet_and_Coke_(Fernet_con_Coca).jpg](https://commons.wikimedia.org/wiki/File:Fernet_and_Coke_(Fernet_con_Coca).jpg) | Will Shenton | CC BY-SA 3.0 |
| Mint Julep | `mint-julep.jpg` | [Mint_Julep_im_Silberbecher.jpg](https://commons.wikimedia.org/wiki/File:Mint_Julep_im_Silberbecher.jpg) | Cocktailmarler | CC BY-SA 3.0 |
| Southside | `southside.jpg` | [The_Southside_-_kind_of_a_gin_mojito.jpg](https://commons.wikimedia.org/wiki/File:The_Southside_-_kind_of_a_gin_mojito.jpg) | davidgiesberg | CC BY 2.0 |
| Brandy Alexander | `brandy-alexander.jpg` | [Brandy_alexander.jpg](https://commons.wikimedia.org/wiki/File:Brandy_alexander.jpg) | Jason Lam | CC BY 2.0 |
| Blueberry Whiskey Sour | `blueberry-whiskey-sour.jpg` | [Whiskey_Sour_Served_Up.jpg](https://commons.wikimedia.org/wiki/File:Whiskey_Sour_Served_Up.jpg) | Will Shenton | CC BY-SA 3.0 |
| Clover Club | `clover-club.jpg` | [15-09-26-RalfR-WLC-0120.jpg](https://commons.wikimedia.org/wiki/File:15-09-26-RalfR-WLC-0120.jpg) | Ralf Roletschek | CC BY-SA 3.0 |
| Pornstar Martini | `pornstar-martini.jpg` | [Pornstar_martini_cocktail_-_own_work.jpg](https://commons.wikimedia.org/wiki/File:Pornstar_martini_cocktail_-_own_work.jpg) | DobbAY | CC BY-SA 4.0 |
| New York Sour | `new-york-sour.jpg` | [New_York_Sour_01.jpg](https://commons.wikimedia.org/wiki/File:New_York_Sour_01.jpg) | Arnaud 25 | CC BY-SA 4.0 |
| Strawberry Daiquiri | `strawberry-daiquiri.jpg` | [Strawberry_Daiquiri.jpg](https://commons.wikimedia.org/wiki/File:Strawberry_Daiquiri.jpg) | Sirkopl | CC BY-SA 3.0 |
| Lemon Drop Martini | `lemon-drop-martini.jpg` | [Lemon_Drop_cocktail_2.jpg](https://commons.wikimedia.org/wiki/File:Lemon_Drop_cocktail_2.jpg) | Scott Veg | CC BY 2.0 |
| Jungle Bird | `jungle-bird.jpg` | [Jungle_Bird.jpg](https://commons.wikimedia.org/wiki/File:Jungle_Bird.jpg) | Atlantis Tiki Bar | CC BY-SA 4.0 |
| Sangria | `sangria.jpg` | [Red_Wine_Sangria_with_lemon,_lime,_apple,_and_ora…](https://commons.wikimedia.org/wiki/File:Red_Wine_Sangria_with_lemon,_lime,_apple,_and_orange_served_in_a_glass_-_Evan_Swigart.jpg) | Evan Swigart from Chicago, USA | CC BY 2.0 |
| Virgin Mojito | `virgin-mojito.jpg` | [Drinks_-_Virgin_Mojito,_Orange_Juice.jpg](https://commons.wikimedia.org/wiki/File:Drinks_-_Virgin_Mojito,_Orange_Juice.jpg) | Aditijuneja2023 | CC BY-SA 4.0 |
| Shirley Temple | `shirley-temple.jpg` | [Shirley_Temple_cocktail.jpg](https://commons.wikimedia.org/wiki/File:Shirley_Temple_cocktail.jpg) | cbgrfx123 | CC BY-SA 2.0 |
| Roy Rogers | `roy-rogers.jpg` | [Roy_Rogers_Drink.JPG](https://commons.wikimedia.org/wiki/File:Roy_Rogers_Drink.JPG) | Johnl4th | CC BY-SA 3.0 |
| Arnold Palmer | `arnold-palmer.jpg` | [My_new_obsession_the_arnold_palmer!!!_(5184944881).jpg](https://commons.wikimedia.org/wiki/File:My_new_obsession_the_arnold_palmer!!!_(5184944881).jpg) | irina slutsky from san francisco, USA | CC BY 2.0 |
| Virgin Colada | `virgin-colada.jpg` | [Pina_Colada_at_Aruba.jpg](https://commons.wikimedia.org/wiki/File:Pina_Colada_at_Aruba.jpg) | DDJJ | CC BY-SA 4.0 |
| Diabolo Menthe | `diabolo-menthe.jpg` | [Diabolo_menthe_à_Montmartre_(7499547216).jpg](https://commons.wikimedia.org/wiki/File:Diabolo_menthe_%C3%A0_Montmartre_(7499547216).jpg) | Gloria from Cuernavaca, Mexico | CC BY-SA 2.0 |
