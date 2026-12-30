/* Katalog der Vorschau. Preise in Cent, brutto (inkl. MwSt.).
   Alles, was der Inhaber noch festlegen muss, steht in ph:-Feldern
   und wird auf der Seite gelb markiert. Lagerbestände sind Beispielwerte. */
window.AW = window.AW || {};

AW.CATS = [
  { id: 'koerper', name: 'Wärme am Körper', intro: 'Heizdecken, Wärmeunterbetten und Fußwärmer für warme Abende auf dem Sofa und vorgewärmte Betten.' },
  { id: 'raumheizung', name: 'Raumheizung', intro: 'Heizlüfter, Infrarotheizung und Ölradiator, wenn ein einzelner Raum schnell oder dauerhaft mehr Wärme braucht.' },
  { id: 'raumklima', name: 'Raumklima', intro: 'Luftentfeuchter gegen zu feuchte Raumluft in Keller, Bad oder Schlafzimmer.' },
  { id: 'brennstoffe', name: 'Brennstoffe', intro: 'Holzpellets auf der Palette, Lieferung bis zur Bordsteinkante im Preis enthalten.' },
  { id: 'winterdienst', name: 'Winterdienst', intro: 'Streusalz gegen Glätte auf Gehweg, Einfahrt und Treppe.' }  // v35, 29.12.2026
];

/* Hinweis für jede Geräte-Produktseite (GPSR, Verordnung (EU) 2023/988) */
AW.GPSR_PH = {
  maker: 'Firmenname des Herstellers laut Typenschild',
  address: 'Postanschrift des Herstellers',
  email: 'E-Mail oder Website des Herstellers',
  safety: 'Warn- und Sicherheitshinweise auf Deutsch aus der Bedienungsanleitung übernehmen',
  ean: 'EAN / GTIN'
};

AW.SPEC_ROWS = ['Leistung', 'Empfohlene Raum- bzw. Liegefläche', 'Maße (B × H × T)', 'Gewicht', 'Kabellänge', 'Herstellergarantie'];
AW.SPEC_ROWS_PELLETS = ['Durchmesser', 'Sackgröße und Anzahl Säcke', 'Heizwert', 'Zertifizierung', 'Lieferant'];

AW.PRODUCTS = [
  {
    slug: 'beurer-hd-75-cosy', name: 'Beurer HD 75 Cosy', type: 'blanket', cat: 'koerper', kind: 'Heizdecke',
    brand: 'Beurer', model: 'HD 75', vat: 19, from: true,
    ph: { price: ["Endpreis je Farbe festlegen (Spanne „ab 50,00 €“)", "prix définitif par coloris à fixer (fourchette « à partir de 50,00 € »)", "set the final price per colour (range \"from €50.00\")", "fijar el precio final por color (rango «desde 50,00 €»)"], colors: ["Farbnamen sind Vorschläge nach den Fotos; bitte bestätigen (Lastenheft: 5 Farben, das Übersichtsbild zeigt zusätzlich Blau)", "noms des coloris proposés d'après les photos, à confirmer (cahier des charges : 5 coloris ; le visuel récapitulatif montre aussi un bleu)", "colour names suggested from the photos, please confirm (spec: 5 colours; the overview image also shows blue)", "nombres de color propuestos según las fotos, por confirmar (pliego: 5 colores; la imagen resumen también muestra azul)"], photo: ["Fotos vom Inhaber geliefert; schriftliche Zustimmung von Beurer noch bestätigen (Punkt L11)", "photos fournies par le propriétaire ; accord écrit de Beurer à confirmer (point L11)", "photos supplied by the owner; Beurer's written consent still to be confirmed (item L11)", "fotos aportadas por el propietario; falta confirmar el consentimiento escrito de Beurer (punto L11)"] },
    desc: ["Eine weiche Heizdecke zum Zudecken, für den Abend auf dem Sofa oder zum Aufwärmen nach dem Spaziergang. Die Wärmestufe stellst du am Schalter ein.", "Une couverture chauffante douce pour s'y emmitoufler, le soir sur le canapé ou pour se réchauffer après une promenade. Vous réglez le niveau de chaleur sur la commande.", "A soft heated blanket to wrap up in, for an evening on the sofa or to warm up after a walk. You set the heat level on the controller.", "Una manta eléctrica suave para taparte, para la tarde en el sofá o para entrar en calor después de un paseo. El nivel de calor se ajusta en el mando."],
    variantLabel: 'Farbe',
    /* Fotos je Variante: img/<slug>/<datei>. Die erste Datei der ersten Variante ist das Vorschaubild im Katalog. */
    variants: [
      { id: 'c1', label: 'Taupe', hex: '#8b7f76', price: 5000, photos: ['beurer-taupe.webp', 'taupe-nah.webp', 'taupe-verpackung.webp'] },
      { id: 'c2', label: 'Fell-Optik', hex: '#85796d', price: 5000, photos: ['fell-optik-1.webp', 'fell-optik-regler.webp', 'fell-optik-stoff.webp'] },
      { id: 'c3', label: 'Dunkelgrau / Hellgrau', hex: '#5b646d', price: 5000, photos: ['dunkelgrau-1.webp', 'dunkelgrau-regler.webp', 'dunkelgrau-verpackung.webp'] },
      { id: 'c4', label: 'Anthrazit / Grau', hex: '#3b3e44', price: 5000, photos: ['anthrazit-1.webp', 'anthrazit-regler.webp', 'anthrazit-stoff.webp'] },
      { id: 'c5', label: 'Creme', hex: '#ede7db', price: 5000, photos: ['weiss-1.webp', 'creme-regler.webp', 'creme-verpackung.webp'] }
    ]
  },
  {
    slug: 'medisana-hu-665', name: 'Medisana HU 665', type: 'underbed', cat: 'koerper', kind: 'Wärmeunterbett',
    brand: 'Medisana', model: 'HU 665', vat: 19,
    ph: { photo: ["Fotos vom Inhaber geliefert; schriftliche Zustimmung von Medisana noch bestätigen (Punkt L11)", "photos fournies par le propriétaire ; accord écrit de Medisana à confirmer (point L11)", "photos supplied by the owner; Medisana's written consent still to be confirmed (item L11)", "fotos aportadas por el propietario; falta confirmar el consentimiento escrito de Medisana (punto L11)"] },
    desc: ["Ein Wärmeunterbett, das unter das Laken kommt und das Bett vor dem Schlafengehen vorwärmt.", "Un chauffe-matelas qui se place sous le drap et préchauffe le lit avant le coucher.", "A heated underblanket that goes under the sheet and warms the bed before you go to sleep.", "Un calientacamas que va debajo de la sábana y precalienta la cama antes de dormir."],
    variants: [{ id: 'std', label: 'Standard', price: 2500, photos: ['gefaltet.webp', 'bedienteil.webp', 'lieferumfang.webp'] }]
  },
  {
    slug: 'beurer-fw-20-cosy', name: 'Beurer FW 20 Cosy', type: 'foot', cat: 'koerper', kind: 'Fußwärmer',
    brand: 'Beurer', model: 'FW 20', vat: 19, from: true,
    ph: { colors: ["Farbnamen sind Vorschläge nach den Fotos; bitte bestätigen", "noms des coloris proposés d'après les photos, à confirmer", "colour names suggested from the photos, please confirm", "nombres de color propuestos según las fotos, por confirmar"], photo: ["Fotos vom Inhaber geliefert; schriftliche Zustimmung von Beurer noch bestätigen (Punkt L11)", "photos fournies par le propriétaire ; accord écrit de Beurer à confirmer (point L11)", "photos supplied by the owner; Beurer's written consent still to be confirmed (item L11)", "fotos aportadas por el propietario; falta confirmar el consentimiento escrito de Beurer (punto L11)"] },
    desc: ["Ein gepolsterter Fußwärmer, in den du beide Füße steckst. Gut für den Schreibtisch oder das Sofa.", "Un chauffe-pieds rembourré où glisser les deux pieds. Idéal au bureau ou sur le canapé.", "A padded foot warmer you slip both feet into. Good at the desk or on the sofa.", "Un calientapiés acolchado donde metes los dos pies. Ideal para el escritorio o el sofá."],
    variantLabel: 'Farbe',
    variants: [
      { id: 'c1', label: 'Anthrazit', hex: '#4a4f56', price: 4299, photos: ['anthrazit.webp', 'anthrazit-regler.webp', 'anthrazit-fell.webp'] },
      { id: 'c2', label: 'Taupe', hex: '#7d6f66', price: 4299, photos: ['taupe.webp', 'taupe-regler.webp', 'taupe-fell.webp'] },
      { id: 'c3', label: 'Creme', hex: '#e8dcbc', price: 4299, photos: ['creme.webp', 'creme-regler.webp', 'creme-fell.webp'] }
    ]
  },
  {
    slug: 'dreo-atom-316', name: 'Dreo Atom 316', type: 'fan', cat: 'raumheizung', kind: 'Heizlüfter',
    brand: 'Dreo', model: 'Atom 316', vat: 19, nonEU: true,
    ph: { photo: ["Herstellerfoto; Zustimmung laut Inhaber am 23.12.2026 bestätigt (Punkt L11)", "photo du fabricant ; accord confirmé par le propriétaire le 23.12.2026 (point L11)", "manufacturer photo; consent confirmed by the owner on 23.12.2026 (item L11)", "foto del fabricante; consentimiento confirmado por el propietario el 23.12.2026 (punto L11)"] },
    desc: ["Ein kompakter Heizlüfter, der einen kleinen Raum schnell warm macht, zum Beispiel Bad oder Arbeitszimmer.", "Un radiateur soufflant compact qui réchauffe vite une petite pièce, comme la salle de bains ou le bureau.", "A compact fan heater that quickly warms a small room, such as a bathroom or study.", "Un calefactor compacto que calienta rápido una habitación pequeña, como el baño o el despacho."],
    photoCap: {  // v32: Fotos aus Dreos US-Shop zeigen die Anzeige in °F
      'silber.webp': ['Herstellerfoto von Dreo (US-Ausführung, Anzeige in °F).', 'Photo du fabricant Dreo (version américaine, affichage en °F).', 'Dreo product photo (US version, display in °F).', 'Foto del fabricante Dreo (versión de EE. UU., pantalla en °F).'],
      'silber-oben.webp': ['Herstellerfoto von Dreo (US-Ausführung, Anzeige in °F).', 'Photo du fabricant Dreo (version américaine, affichage en °F).', 'Dreo product photo (US version, display in °F).', 'Foto del fabricante Dreo (versión de EE. UU., pantalla en °F).'],
      'weiss.webp': ['Herstellerfoto von Dreo (US-Ausführung, Anzeige in °F).', 'Photo du fabricant Dreo (version américaine, affichage en °F).', 'Dreo product photo (US version, display in °F).', 'Foto del fabricante Dreo (versión de EE. UU., pantalla en °F).'],
      'weiss-oben.webp': ['Herstellerfoto von Dreo (US-Ausführung, Anzeige in °F).', 'Photo du fabricant Dreo (version américaine, affichage en °F).', 'Dreo product photo (US version, display in °F).', 'Foto del fabricante Dreo (versión de EE. UU., pantalla en °F).']
    },
    variantLabel: 'Farbe',  // Farben laut Inhaber (23.12.2026): Gold, Silber, Weiß
    variants: [
      { id: 'c2', label: 'Gold', hex: '#c8a96a', price: 4489, photos: ['gold.webp', 'gold-oben.webp'] },  // Herstellerfoto: Gehäuse schwarz, Ring gold
      { id: 'c1', label: 'Silber', hex: '#c9ccd1', price: 4489, photos: ['silber.webp', 'silber-oben.webp'] },  // v32: Herstellerfoto dreo.com (US-Shop), 28.12.2026
      { id: 'c3', label: 'Weiß', hex: '#f4f4f1', price: 4489, photos: ['weiss.webp', 'weiss-oben.webp'] }  // v32: Herstellerfoto dreo.com (US-Shop), 28.12.2026
    ]
  },
  {
    slug: 'koenighaus-p-serie-600-w', name: 'Könighaus P-Serie 600 W', type: 'panel', cat: 'raumheizung', kind: 'Infrarotheizung',
    brand: 'Könighaus', model: 'P-Serie 600 W', vat: 19,
    ph: { photo: ["Herstellerfoto; Zustimmung laut Inhaber am 23.12.2026 bestätigt (Punkt L11)", "photo du fabricant ; accord confirmé par le propriétaire le 23.12.2026 (point L11)", "manufacturer photo; consent confirmed by the owner on 23.12.2026 (item L11)", "foto del fabricante; consentimiento confirmado por el propietario el 23.12.2026 (punto L11)"] },
    desc: ["Eine flache Infrarotheizung für die Wand, die Wände, Möbel und Personen im Raum direkt erwärmt.", "Un panneau infrarouge plat à fixer au mur, qui réchauffe directement les murs, les meubles et les personnes de la pièce.", "A flat wall-mounted infrared heater that directly warms the walls, furniture and people in the room.", "Un panel de infrarrojos plano para la pared que calienta directamente paredes, muebles y personas de la habitación."],
    variantLabel: 'Farbe',  // Weiß und Schwarz (Schwarz auf Wunsch des Inhabers wieder aufgenommen, 25.12.2026)
    variants: [
      { id: 'c1', label: 'Weiß', hex: '#f4f4f1', price: 15000, photos: ['weiss.webp', 'weiss-thermostat.webp', 'thermostat-weiss.webp'] },  // Fotos vom Inhaber, 25.12.2026
      { id: 'c2', label: 'Schwarz', hex: '#1c1c1e', price: 15000, photos: ['schwarz.webp', 'thermostat-schwarz.webp'] }  // Preis 150 € vom Inhaber bestätigt (25.12.2026)
    ]
  },
  {
    slug: 'delonghi-radia-s-trrs0920', name: "De'Longhi Radia S TRRS0920", type: 'oil', cat: 'raumheizung', kind: 'Ölradiator',
    brand: "De'Longhi", model: 'TRRS0920', vat: 19, from: true,
    ph: { photo: ["Herstellerfoto; Zustimmung laut Inhaber am 23.12.2026 bestätigt (Punkt L11)", "photo du fabricant ; accord confirmé par le propriétaire le 23.12.2026 (point L11)", "manufacturer photo; consent confirmed by the owner on 23.12.2026 (item L11)", "foto del fabricante; consentimiento confirmado por el propietario el 23.12.2026 (punto L11)"], price: ["Endpreis festlegen (Spanne „ab 70,00 €“)", "prix définitif à fixer (fourchette « à partir de 70,00 € »)", "set the final price (range \"from €70.00\")", "fijar el precio final (rango «desde 70,00 €»)"] },
    desc: ["Ein Ölradiator auf Rollen, der die Wärme gleichmäßig und leise abgibt und sich von Raum zu Raum schieben lässt.", "Un radiateur à bain d'huile sur roulettes qui diffuse la chaleur de façon homogène et silencieuse et se déplace de pièce en pièce.", "An oil-filled radiator on castors that gives off heat evenly and quietly and can be wheeled from room to room.", "Un radiador de aceite con ruedas que reparte el calor de forma uniforme y silenciosa y se mueve de una habitación a otra."],
    variants: [{ id: 'std', label: 'Standard', price: 9289, photos: ['vorne.webp', 'seite.webp', 'rollen-detail.webp'] }]
  },
  {
    slug: 'comfee-mddf-20den7-wf', name: 'Comfee MDDF-20DEN7-WF', type: 'dehum', cat: 'raumklima', kind: 'Luftentfeuchter',
    brand: 'Comfee', model: 'MDDF-20DEN7-WF', vat: 19, nonEUcheck: true,
    ph: { photo: ["Herstellerfoto; Zustimmung laut Inhaber am 23.12.2026 bestätigt (Punkt L11)", "photo du fabricant ; accord confirmé par le propriétaire le 23.12.2026 (point L11)", "manufacturer photo; consent confirmed by the owner on 23.12.2026 (item L11)", "foto del fabricante; consentimiento confirmado por el propietario el 23.12.2026 (punto L11)"] },
    desc: ["Ein Luftentfeuchter für Räume mit zu feuchter Luft. Das gesammelte Wasser landet in einem Behälter, den du ausleerst.", "Un déshumidificateur pour les pièces à l'air trop humide. L'eau recueillie va dans un réservoir que vous videz.", "A dehumidifier for rooms with overly damp air. The collected water goes into a tank that you empty.", "Un deshumidificador para habitaciones con aire demasiado húmedo. El agua recogida va a un depósito que vacías."],
    variants: [{ id: 'std', label: 'Standard', price: 14000, photos: ['schraeg.webp', 'vorne.webp', 'bedienfeld.webp'] }]
  },
  {
    slug: 'holzpellets-palette', name: ["FireStixx Premium Pellets", "Granulés FireStixx Premium", "FireStixx Premium Pellets", "Pellets FireStixx Premium"], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
    brand: 'FireStixx', vat: 7, pellets: true, from: true,  // ersetzt die Palette ohne Marke (Entscheidung des Inhabers, 25.12.2026); Slug bleibt wegen Backend
    desc: ["FireStixx Premium Holzpellets aus reinem Nadelholz ohne Rinde, in Säcken à 15 kg für Pelletöfen und Pelletheizungen. Die Lieferung bis zur Bordsteinkante ist im Preis enthalten.", "Granulés de bois FireStixx Premium en résineux pur sans écorce, en sacs de 15 kg pour poêles et chaudières à granulés. La livraison jusqu'au trottoir est comprise dans le prix.", "FireStixx Premium wood pellets made from pure softwood without bark, in 15 kg bags for pellet stoves and pellet boilers. Kerbside delivery is included in the price.", "Pellets de madera FireStixx Premium de conífera pura sin corteza, en sacos de 15 kg para estufas y calderas de pellets. La entrega hasta el bordillo está incluida en el precio."],
    photoCap: {  // Fotos vom Inhaber, 25.12.2026
      'sack-vorne.webp': ['Ein 15-kg-Sack FireStixx Premium (Vorderseite).', 'Un sac FireStixx Premium de 15 kg (face avant).', 'One 15 kg bag of FireStixx Premium (front).', 'Un saco FireStixx Premium de 15 kg (parte delantera).'],
      'etikett.webp': ['Etikett auf dem Sack mit den Angaben von FireStixx und den Zeichen ENplus, DINplus und PEFC.', 'Étiquette du sac avec les données FireStixx et les labels ENplus, DINplus et PEFC.', 'Bag label with the FireStixx data and the ENplus, DINplus and PEFC marks.', 'Etiqueta del saco con los datos de FireStixx y los sellos ENplus, DINplus y PEFC.'],
      'saecke.webp': ['Gestapelte Säcke à 15 kg.', 'Sacs de 15 kg empilés.', 'Stacked 15 kg bags.', 'Sacos de 15 kg apilados.']
    },
    variantLabel: 'Menge',
    variants: [
      { id: '300', label: '300 kg', kg: 300, price: 14445, photos: ['sack-vorne.webp', 'etikett.webp', 'saecke.webp'] },
      { id: '990', label: '990 kg', kg: 990, price: 44940, photos: ['sack-vorne.webp', 'etikett.webp', 'saecke.webp'] },
      { id: '1980', label: '1.980 kg', kg: 1980, price: 86135, photos: ['sack-vorne.webp', 'etikett.webp', 'saecke.webp'] }
    ]
  },
  {
    slug: 'hoyer-pellets-990', name: ["Hoyer Holzpellets", "Granulés Hoyer", "Hoyer wood pellets", "Pellets Hoyer"], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
    brand: 'Hoyer', vat: 7, pellets: true, from: true,
    ph: { photo: ["Herstellerfoto von Hoyer (Säcke ohne sichtbares Markenlogo); Zustimmung laut Inhaber am 23.12.2026 bestätigt (Punkt L11)", "photo du fabricant Hoyer (sacs sans logo visible) ; accord confirmé par le propriétaire le 23.12.2026 (point L11)", "Hoyer's own photo (bags without a visible logo); consent confirmed by the owner on 23.12.2026 (item L11)", "foto propia de Hoyer (sacos sin logotipo visible); consentimiento confirmado por el propietario el 23.12.2026 (punto L11)"] },
    desc: ["Eine Palette Holzpellets der Marke Hoyer, geliefert bis zur Bordsteinkante.", "Une palette de granulés de bois de la marque Hoyer, livrée jusqu'au trottoir.", "A pallet of Hoyer wood pellets, delivered to the kerb.", "Un palé de pellets de madera de la marca Hoyer, entregado hasta el bordillo."],
    photoCap: {
      'sack-vorne.webp': ['Ein 15-kg-Sack aus der Palette (Vorderseite). Du wählst eine halbe Palette (33 Säcke) oder eine ganze Palette (66 Säcke).', 'Un sac de 15 kg de la palette (face avant). Vous choisissez une demi-palette (33 sacs) ou une palette entière (66 sacs).', 'One 15 kg bag from the pallet (front). You choose half a pallet (33 bags) or a full pallet (66 bags).', 'Un saco de 15 kg del palé (parte delantera). Elige medio palé (33 sacos) o un palé completo (66 sacos).'],
      'sack-hinten.webp': ['Ein 15-kg-Sack aus der Palette (Rückseite). Du wählst eine halbe Palette (33 Säcke) oder eine ganze Palette (66 Säcke).', 'Un sac de 15 kg de la palette (face arrière). Vous choisissez une demi-palette (33 sacs) ou une palette entière (66 sacs).', 'One 15 kg bag from the pallet (back). You choose half a pallet (33 bags) or a full pallet (66 bags).', 'Un saco de 15 kg del palé (parte trasera). Elige medio palé (33 sacos) o un palé completo (66 sacos).']
    },
    variantLabel: 'Menge',
    variants: [
      { id: '495', label: '495 kg', kg: 495, price: 23005, photos: ['sack-vorne.webp', 'sack-hinten.webp', 'palette.webp'] },  // halbe Palette
      { id: '990', label: '990 kg', kg: 990, price: 42265, photos: ['sack-vorne.webp', 'sack-hinten.webp', 'palette.webp'] }   // ganze Palette
    ]
  },
  {
    slug: 'excellent-pellets-1050', name: ["Excellent Pellets", "Excellent Pellets", "Excellent Pellets", "Excellent Pellets"], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
    brand: 'Excellent', vat: 7, pellets: true, from: true,
    desc: ["Eine Palette Holzpellets der Marke Excellent, geliefert bis zur Bordsteinkante.", "Une palette de granulés de bois de la marque Excellent, livrée jusqu'au trottoir.", "A pallet of Excellent wood pellets, delivered to the kerb.", "Un palé de pellets de madera de la marca Excellent, entregado hasta el bordillo."],
    photoCap: {  // Fotos vom Inhaber, 25.12.2026
      'sack.webp': ['Ein 15-kg-Sack aus der Palette. Du wählst eine halbe Palette (35 Säcke) oder eine ganze Palette (70 Säcke).', 'Un sac de 15 kg de la palette. Vous choisissez une demi-palette (35 sacs) ou une palette entière (70 sacs).', 'One 15 kg bag from the pallet. You choose half a pallet (35 bags) or a full pallet (70 bags).', 'Un saco de 15 kg del palé. Elige medio palé (35 sacos) o un palé completo (70 sacos).'],
      'palette-sack.webp': ['Die Palette mit einem 15-kg-Sack davor.', 'La palette avec un sac de 15 kg devant.', 'The pallet with a 15 kg bag in front.', 'El palé con un saco de 15 kg delante.'],
      'palette.webp': ['Die ganze Palette mit 70 Säcken à 15 kg.', 'La palette entière de 70 sacs de 15 kg.', 'The whole pallet of 70 bags of 15 kg.', 'El palé completo de 70 sacos de 15 kg.']
    },
    variantLabel: 'Menge',
    variants: [
      { id: '525', label: '525 kg', kg: 525, price: 16000, photos: ['sack.webp', 'palette-sack.webp', 'palette.webp'] },  // halbe Palette
      { id: '1050', label: '1.050 kg', kg: 1050, price: 31000, photos: ['sack.webp', 'palette-sack.webp', 'palette.webp'] }   // ganze Palette
    ]
  },
  {
    slug: 'olimp-premium-975', name: ["Olimp Premium", "Olimp Premium", "Olimp Premium", "Olimp Premium"], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
    brand: 'Olimp', vat: 7, pellets: true, from: true,
    desc: ["Eine Palette Holzpellets der Marke Olimp, geliefert bis zur Bordsteinkante.", "Une palette de granulés de bois de la marque Olimp, livrée jusqu'au trottoir.", "A pallet of Olimp wood pellets, delivered to the kerb.", "Un palé de pellets de madera de la marca Olimp, entregado hasta el bordillo."],
    photoCap: {
      'saecke.webp': ['Zwei 15-kg-Säcke Olimp. Du wählst eine halbe Palette (33 Säcke) oder eine ganze Palette (65 Säcke).', 'Deux sacs Olimp de 15 kg. Vous choisissez une demi-palette (33 sacs) ou une palette entière (65 sacs).', 'Two 15 kg Olimp bags. You choose half a pallet (33 bags) or a full pallet (65 bags).', 'Dos sacos Olimp de 15 kg. Elige medio palé (33 sacos) o un palé completo (65 sacos).'],
      'sack.webp': ['Ein 15-kg-Sack aus der Palette. Du wählst eine halbe Palette (33 Säcke) oder eine ganze Palette (65 Säcke).', 'Un sac de 15 kg de la palette. Vous choisissez une demi-palette (33 sacs) ou une palette entière (65 sacs).', 'One 15 kg bag from the pallet. You choose half a pallet (33 bags) or a full pallet (65 bags).', 'Un saco de 15 kg del palé. Elige medio palé (33 sacos) o un palé completo (65 sacos).']
    },
    variantLabel: 'Menge',
    variants: [
      { id: '495', label: '495 kg', kg: 495, price: 14445, photos: ['saecke.webp', 'sack.webp', 'pellets.webp'] },  // halbe Palette
      { id: '975', label: '975 kg', kg: 975, price: 28355, photos: ['saecke.webp', 'sack.webp', 'pellets.webp'] }   // ganze Palette
    ]
  },
  {
    slug: 'german-pellets-premium-975', name: ["German Pellets Premium", "German Pellets Premium", "German Pellets Premium", "German Pellets Premium"], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
    brand: 'German Pellets', vat: 7, pellets: true, from: true,
    desc: ["Eine Palette Holzpellets der Marke German Pellets, geliefert bis zur Bordsteinkante.", "Une palette de granulés de bois de la marque German Pellets, livrée jusqu'au trottoir.", "A pallet of German Pellets wood pellets, delivered to the kerb.", "Un palé de pellets de madera de la marca German Pellets, entregado hasta el bordillo."],
    photoCap: {  // Fotos vom Inhaber, 25.12.2026 (aktuelles Etikett ENplus A1)
      'sack-vorne.webp': ['Ein Sack aus der Palette (Vorderseite, Etikett ENplus A1). Du wählst eine halbe Palette (495 kg) oder eine ganze Palette (975 kg).', 'Un sac de la palette (face avant, étiquette ENplus A1). Vous choisissez une demi-palette (495 kg) ou une palette entière (975 kg).', 'One bag from the pallet (front, ENplus A1 label). You choose half a pallet (495 kg) or a full pallet (975 kg).', 'Un saco del palé (parte delantera, etiqueta ENplus A1). Elige medio palé (495 kg) o un palé completo (975 kg).'],
      'etikett.webp': ['Etikett mit ENplus-A1-Zeichen und den Angaben des Herstellers.', "Étiquette avec le label ENplus A1 et les données du fabricant.", "Label with the ENplus A1 mark and the maker's data.", 'Etiqueta con el sello ENplus A1 y los datos del fabricante.'],
      'pellets.webp': ['Die Pellets aus der Nähe.', 'Les granulés de près.', 'The pellets up close.', 'Los pellets de cerca.']
    },
    variantLabel: 'Menge',
    variants: [
      { id: '495', label: '495 kg', kg: 495, price: 28355, photos: ['sack-vorne.webp', 'etikett.webp', 'pellets.webp'] },  // halbe Palette
      { id: '975', label: '975 kg', kg: 975, price: 55105, photos: ['sack-vorne.webp', 'etikett.webp', 'pellets.webp'] }   // ganze Palette
    ]
  }
];

/* Vom Inhaber festzulegen (Abschnitt 6 des Lastenhefts). null = noch offen. */
/* Angaben des Inhabers (Formular vom 23.12.2026). Fehlende Angaben bleiben gelb. */
/* Avis de situation SIRENE (INSEE, Stand 09.11.2026), vom Inhaber am 25.12.2026 geschickt; nicht im Register geprüft. */
AW.OWNER = {
  firm: 'ADEALTE BOIS',              // Nom commercial laut SIRENE
  owner: 'Giacomo Caprani',          // Entrepreneur individuel laut SIRENE
  form: ['Einzelunternehmer (entrepreneur individuel, Frankreich)', 'entrepreneur individuel', 'sole trader (entrepreneur individuel, France)', 'empresario individual (entrepreneur individuel, Francia)'],
  street: '20 rue Pasteur', city: '33200 Bordeaux',
  country: ['Frankreich', 'France', 'France', 'Francia'],
  siren: '132 441 437', siret: '132 441 437 00010', ape: '47.91B',
  rep: null,                         // Einzelunternehmer: nur der Inhaber wird genannt (Entscheidung 25.12.2026)
  mail: 'contact@adealteheizwelt.com',
  bank: { holder: null, iban: null, bic: null }   // Bankverbindung für Vorkasse, vom Inhaber einzutragen
};

AW.SHOP = {
  versandStandard: 0,        // Standardversand in Cent (5–7 Werktage), gilt für die ganze Bestellung
  versandExpress: 1000,      // Expressversand in Cent (2–3 Werktage)
  voucherPercent: 0,         // Willkommensgutschein: seit 30.12.2026 aus (ersetzt durch 10 % für 12 Stunden nach dem ersten Besuch)
  visitPercent: 10,          // 10 % auf alle Artikel, 12 Stunden ab dem ersten Besuch (Inhaber, 30.12.2026)
  visitHours: 12,
  voucherHours: 24,
  firstOrderPercent: 15,     // Rabatt auf die erste Bestellung (Wunsch des Inhabers, 30.12.2026) …
  firstOrderPalletKg: 900    // … nur mit mindestens einer ganzen Palette Granulat (ab 900 kg, nur Pellets; halbe Paletten zählen nicht)
};

/* Stimmungsfotos von Unsplash (Unsplash-Lizenz), direkt von images.unsplash.com eingebunden.
   Fällt ein Foto aus, bleibt die gezeichnete Szene sichtbar. Quellen: IMAGES.md */
AW.SCENE_PHOTOS = {
  cover: {  // v42 (30.12.2026): Wahl des Inhabers, Unsplash-Lizenz (kommerzielle Nutzung erlaubt), Original 6240 × 4160 px; frühere Titelbilder schneehaus.webp, flammen.webp, holzofen.webp bleiben
    src: 'https://images.unsplash.com/photo-1717497043712-e197abe15c28?ixlib=rb-4.1.0',
    file: 'img/cover/kamin.webp',  // 2000 × 1332 px, von der Unsplash-Fotoseite übernommen
    by: 'Vije Vijendranath', profile: 'https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-fire-place-cQeZDBoQrgs', page: 'https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-fire-place-cQeZDBoQrgs',
    alt: ['Wohnzimmer mit brennendem Kaminfeuer und gestapeltem Holz', 'Salon avec un feu de cheminée et du bois empilé', 'Living room with a lit fireplace and stacked firewood', 'Salón con la chimenea encendida y leña apilada']
  },
  hero: {
    src: 'https://images.unsplash.com/photo-1698933787134-af2d451985c7?ixid=M3wxMDE3MjIwfDB8MXxzZWFyY2h8NHx8ZmlyZXBsYWNlJTIwbGl2aW5nJTIwcm9vbSUyMHdpbnRlcnxlbnwwfHx8fDE3OTgwMzcyMDh8Mg&ixlib=rb-4.1.0',
    by: 'Clay Banks', profile: 'https://unsplash.com/@claybanks', page: 'https://unsplash.com/photos/a-living-room-with-a-fire-place-inside-of-it-f_6yPIgDxxs',
    alt: ['Wohnzimmer mit brennendem Kamin', 'Salon avec un feu de cheminée', 'Living room with a lit fireplace', 'Salón con la chimenea encendida']
  },
  koerper: {
    src: 'https://images.unsplash.com/photo-1612373914372-79a8a0311f78?ixid=M3wxMDE3MjIwfDB8MXxzZWFyY2h8Mnx8d29tYW4lMjBibGFua2V0JTIwY291Y2h8ZW58MHx8fHwxNzk4MDM3MjA4fDI&ixlib=rb-4.1.0',
    by: 'Egor Ivlev', profile: 'https://unsplash.com/@ger46', page: 'https://unsplash.com/photos/woman-in-white-shirt-lying-on-bed-0seRAP1mXgY',
    alt: ['Frau in eine Decke gekuschelt', 'Femme blottie dans un plaid', 'Woman snuggled up in a blanket', 'Mujer acurrucada en una manta']
  },
  raumheizung: {
    src: 'https://images.unsplash.com/photo-1558869110-18509129fed4?ixlib=rb-4.1.0',
    by: 'Nicolas Häns', profile: 'https://unsplash.com/@nhphoto', page: '',
    alt: ['Holzhaus im Schnee', 'Maison en bois sous la neige', 'Wooden house in the snow', 'Casa de madera bajo la nieve']
  },
  raumklima: {
    src: 'https://images.unsplash.com/photo-1773423391716-04e278b07b1b?ixid=M3wxMDE3MjIwfDB8MXxzZWFyY2h8MTh8fGNvenklMjBjYWJpbiUyMGJlZHJvb218ZW58MHx8fHwxNzk4MDM3MjA4fDI&ixlib=rb-4.1.0',
    by: 'Clay Banks', profile: 'https://unsplash.com/@claybanks', page: 'https://unsplash.com/photos/cozy-bedroom-with-wood-paneled-walls-and-a-view-0v7DOW9cT_o',
    alt: ['Gemütliches Schlafzimmer mit Holzwänden', 'Chambre chaleureuse aux murs lambrissés', 'Cosy bedroom with wood-panelled walls', 'Dormitorio acogedor con paredes de madera']
  },
  mood: {
    src: 'https://images.unsplash.com/photo-1794208248641-cacc6869edaf?ixid=M3wxMDE3MjIwfDB8MXxzZWFyY2h8MjF8fGZlZXQlMjBzb2NrcyUyMGNvenl8ZW58MHx8fHwxNzk4MDM3MjE1fDI&ixlib=rb-4.1.0',
    by: 'Vitaly Gariev', profile: 'https://unsplash.com/@silverkblack', page: 'https://unsplash.com/photos/feet-in-wool-socks-by-fireplace-WXiJHkJgii4',
    alt: ['Füße in Wollsocken am Kamin', 'Pieds en chaussettes de laine près de la cheminée', 'Feet in wool socks by the fireplace', 'Pies con calcetines de lana junto a la chimenea']
  }
};

/* „Auf einen Blick“: nur Aussagen, die schon in der Produktbeschreibung stehen */
const PEL_HL = [['Säcke auf der Palette', 'Sacs sur palette', 'Bags on a pallet', 'Sacos en palé'], ['Lieferung bis zur Bordsteinkante inklusive', 'Livraison jusqu\'au trottoir incluse', 'Delivery to the kerb included', 'Entrega hasta el bordillo incluida']];
AW.HL = {
  'beurer-hd-75-cosy': [['Zum Zudecken auf dem Sofa', 'Pour se couvrir sur le canapé', 'To snuggle under on the sofa', 'Para taparte en el sofá'], ['Wärmestufe am Schalter einstellbar', 'Niveau de chaleur réglable sur la commande', 'Heat setting adjustable on the switch', 'Nivel de calor regulable en el mando']],
  'medisana-hu-665': [['Kommt unter das Laken', 'Se place sous le drap', 'Goes under the sheet', 'Va debajo de la sábana'], ['Wärmt das Bett vor dem Schlafengehen vor', 'Préchauffe le lit avant le coucher', 'Warms the bed before you go to sleep', 'Precalienta la cama antes de dormir']],
  'beurer-fw-20-cosy': [['Gepolstert, für beide Füße', 'Rembourré, pour les deux pieds', 'Padded, for both feet', 'Acolchado, para los dos pies'], ['Für Schreibtisch oder Sofa', 'Pour le bureau ou le canapé', 'For the desk or the sofa', 'Para el escritorio o el sofá']],
  'dreo-atom-316': [['Kompakt', 'Compact', 'Compact', 'Compacto'], ['Für kleine Räume wie Bad oder Arbeitszimmer', 'Pour les petites pièces comme la salle de bains ou le bureau', 'For small rooms such as a bathroom or study', 'Para habitaciones pequeñas como el baño o el despacho']],
  'koenighaus-p-serie-600-w': [['Flach, für die Wand', 'Plat, à fixer au mur', 'Flat, for the wall', 'Plano, para la pared'], ['Erwärmt Wände, Möbel und Personen direkt', 'Réchauffe directement murs, meubles et personnes', 'Warms walls, furniture and people directly', 'Calienta directamente paredes, muebles y personas']],
  'delonghi-radia-s-trrs0920': [['Auf Rollen, von Raum zu Raum', 'Sur roulettes, de pièce en pièce', 'On castors, from room to room', 'Con ruedas, de habitación en habitación'], ['Gibt die Wärme gleichmäßig und leise ab', 'Diffuse la chaleur de façon homogène et silencieuse', 'Gives off heat evenly and quietly', 'Desprende el calor de forma uniforme y silenciosa']],
  'comfee-mddf-20den7-wf': [['Für Räume mit zu feuchter Luft', 'Pour les pièces à l\'air trop humide', 'For rooms with air that is too damp', 'Para habitaciones con aire demasiado húmedo'], ['Wasser sammelt sich im Behälter', 'L\'eau est recueillie dans un bac', 'Water collects in a tank', 'El agua se recoge en un depósito']],
  'holzpellets-palette': [['Reines Nadelholz ohne Rinde, Säcke à 15 kg', 'Résineux pur sans écorce, sacs de 15 kg', 'Pure softwood without bark, 15 kg bags', 'Conífera pura sin corteza, sacos de 15 kg'], ...PEL_HL],
  'hoyer-pellets-990': PEL_HL, 'excellent-pellets-1050': PEL_HL, 'olimp-premium-975': PEL_HL, 'german-pellets-premium-975': PEL_HL
};

/* Technische Daten (Quellen und offene Punkte: SPECS.md). null = noch vom Inhaber bzw. Lieferanten zu bestätigen */
const L4 = (de, fr, en, es) => [de, fr, en, es];
const PCT = L4('≥ 4,6 kWh/kg (Mindestwert der Norm ENplus A1)', '≥ 4,6 kWh/kg (valeur minimale de la norme ENplus A1)', '≥ 4.6 kWh/kg (minimum under the ENplus A1 standard)', '≥ 4,6 kWh/kg (valor mínimo de la norma ENplus A1)');
const BSS = L4('Beurer Sicherheitssystem (Temperaturüberwachung, Sicherheitsabschaltung)', 'système de sécurité Beurer (surveillance de la température, coupure de sécurité)', 'Beurer safety system (temperature monitoring, safety switch-off)', 'sistema de seguridad Beurer (control de temperatura, desconexión de seguridad)');
AW.SPECS = {
  'beurer-hd-75-cosy': [
    ['Leistung', L4('ca. 100 W', 'env. 100 W', 'approx. 100 W', 'aprox. 100 W')],
    ['Temperaturstufen', '6'],
    ['Abschaltautomatik', L4('nach ca. 3 Stunden', 'après env. 3 heures', 'after approx. 3 hours', 'tras aprox. 3 horas')],
    ['Maße', L4('ca. 180 × 130 cm', 'env. 180 × 130 cm', 'approx. 180 × 130 cm', 'aprox. 180 × 130 cm')],
    ['Gewicht', L4('ca. 1,7 bis 1,9 kg (je nach Farbe)', 'env. 1,7 à 1,9 kg (selon le coloris)', 'approx. 1.7 to 1.9 kg (depending on colour)', 'aprox. 1,7 a 1,9 kg (según el color)')],
    ['Kabellänge', L4('2,3 m', '2,3 m', '2.3 m', '2,3 m')],
    ['Material', L4('Polyester-Velours, laut Beurer nach OEKO-TEX Standard 100 zertifiziert', 'velours de polyester, certifié OEKO-TEX Standard 100 selon Beurer', 'polyester velour, OEKO-TEX Standard 100 certified according to Beurer', 'terciopelo de poliéster, con certificado OEKO-TEX Standard 100 según Beurer')],
    ['Pflege', L4('maschinenwaschbar bei 30 °C, Schalter vorher abnehmen', 'lavable en machine à 30 °C, retirer la commande avant', 'machine washable at 30 °C, remove the switch first', 'lavable a máquina a 30 °C, quitar antes el mando')],
    ['Sicherheit', BSS],
    ['Herstellergarantie', L4('3 Jahre', '3 ans', '3 years', '3 años')]
  ],
  'medisana-hu-665': [
    ['Leistung', '60 W'],
    ['Temperaturstufen', '3'],
    ['Abschaltautomatik', L4('nach 180 Minuten', 'après 180 minutes', 'after 180 minutes', 'tras 180 minutos')],
    ['Empfohlene Raum- bzw. Liegefläche', L4('für Matratzen 200 × 90 bis 100 cm', 'pour matelas de 200 × 90 à 100 cm', 'for mattresses 200 × 90 to 100 cm', 'para colchones de 200 × 90 a 100 cm')],
    ['Maße', L4('ca. 150 × 80 cm', 'env. 150 × 80 cm', 'approx. 150 × 80 cm', 'aprox. 150 × 80 cm')],
    ['Gewicht', L4('ca. 1 kg', 'env. 1 kg', 'approx. 1 kg', 'aprox. 1 kg')],
    ['Stromversorgung', L4('220 bis 230 V, 50 Hz', '220 à 230 V, 50 Hz', '220 to 230 V, 50 Hz', '220 a 230 V, 50 Hz')],
    ['Pflege', L4('waschbar bei 30 °C, Bedienteil abnehmbar', 'lavable à 30 °C, commande amovible', 'washable at 30 °C, detachable control unit', 'lavable a 30 °C, mando extraíble')],
    ['Sicherheit', L4('Sicherheitssystem mit Überhitzungsschutz', 'système de sécurité avec protection contre la surchauffe', 'safety system with overheat protection', 'sistema de seguridad con protección contra sobrecalentamiento')],
    ['Kabellänge', null], ['Herstellergarantie', null]
  ],
  'beurer-fw-20-cosy': [
    ['Leistung', '100 W'],
    ['Temperaturstufen', L4('3, beleuchtet', '3, éclairés', '3, illuminated', '3, iluminados')],
    ['Abschaltautomatik', L4('nach ca. 90 Minuten', 'après env. 90 minutes', 'after approx. 90 minutes', 'tras aprox. 90 minutos')],
    ['Maße', L4('ca. 32 × 26 × 26 cm (L × B × H)', 'env. 32 × 26 × 26 cm (L × l × H)', 'approx. 32 × 26 × 26 cm (L × W × H)', 'aprox. 32 × 26 × 26 cm (la. × an. × al.)')],
    ['Gewicht', L4('ca. 420 bis 550 g (je nach Farbe)', 'env. 420 à 550 g (selon le coloris)', 'approx. 420 to 550 g (depending on colour)', 'aprox. 420 a 550 g (según el color)')],
    ['Kabellänge', L4('2,3 m', '2,3 m', '2.3 m', '2,3 m')],
    ['Ausstattung', L4('Schnellaufheizung, für Füße bis Schuhgröße 47 (EU)', 'chauffe rapide, pour pieds jusqu\'à la pointure 47 (EU)', 'fast heat-up, for feet up to EU shoe size 47', 'calentamiento rápido, para pies hasta la talla 47 (UE)')],
    ['Pflege', L4('Fußsack aus Teddy-Plüsch herausnehmbar und bei 30 °C waschbar, Fußwärmer selbst nicht waschbar', 'chausson en peluche amovible et lavable à 30 °C, le chauffe-pieds lui-même n\'est pas lavable', 'teddy plush footmuff removable and washable at 30 °C, the foot warmer itself is not washable', 'saco de peluche extraíble y lavable a 30 °C, el calientapiés en sí no es lavable')],
    ['Sicherheit', BSS],
    ['Herstellergarantie', L4('3 Jahre', '3 ans', '3 years', '3 años')]
  ],
  'dreo-atom-316': [
    ['Leistung', L4('max. 1.500 W', 'max. 1 500 W', 'max. 1,500 W', 'máx. 1500 W')],
    ['Leistungsstufen', L4('1.000 / 1.300 / 1.500 W', '1 000 / 1 300 / 1 500 W', '1,000 / 1,300 / 1,500 W', '1000 / 1300 / 1500 W')],
    ['Empfohlene Raum- bzw. Liegefläche', L4('bis ca. 20 m²', 'jusqu\'à env. 20 m²', 'up to approx. 20 m²', 'hasta aprox. 20 m²')],
    ['Thermostat', L4('elektronisch, ECO-Modus mit Zieltemperatur 5 bis 35 °C', 'électronique, mode ECO avec température cible de 5 à 35 °C', 'electronic, ECO mode with target temperature 5 to 35 °C', 'electrónico, modo ECO con temperatura objetivo de 5 a 35 °C')],
    ['Ausstattung', L4('Heizen, ECO, nur Lüfter; Timer bis 12 h; Kindersicherung; Tragegriff; keine Oszillation', 'chauffage, ECO, ventilation seule ; minuterie jusqu\'à 12 h ; sécurité enfants ; poignée ; pas d\'oscillation', 'heat, ECO, fan only; timer up to 12 h; child lock; carry handle; no oscillation', 'calor, ECO, solo ventilador; temporizador hasta 12 h; bloqueo infantil; asa; sin oscilación')],
    ['Sicherheit', L4('Kippschutz, Überhitzungsschutz', 'protection anti-basculement, protection contre la surchauffe', 'tip-over protection, overheat protection', 'protección antivuelco, protección contra sobrecalentamiento')],
    ['Maße', L4('ca. 15,3 × 24,5 × 15,3 cm (B × H × T)', 'env. 15,3 × 24,5 × 15,3 cm (l × H × P)', 'approx. 15.3 × 24.5 × 15.3 cm (W × H × D)', 'aprox. 15,3 × 24,5 × 15,3 cm (an. × al. × prof.)')],
    ['Gewicht', L4('ca. 1,74 kg', 'env. 1,74 kg', 'approx. 1.74 kg', 'aprox. 1,74 kg')],
    ['Kabellänge', null], ['Herstellergarantie', null]
  ],
  'koenighaus-p-serie-600-w': [
    ['Leistung', '600 W'],
    ['Empfohlene Raum- bzw. Liegefläche', L4('ca. 8 bis 16 m², je nach Dämmung und Raum', 'env. 8 à 16 m², selon l\'isolation et la pièce', 'approx. 8 to 16 m², depending on insulation and room', 'aprox. 8 a 16 m², según el aislamiento y la habitación')],
    ['Maße', L4('60 × 100 × 1,8 cm', '60 × 100 × 1,8 cm', '60 × 100 × 1.8 cm', '60 × 100 × 1,8 cm')],
    ['Oberflächentemperatur', L4('75 bis 125 °C, mit Überhitzungsschutz', '75 à 125 °C, avec protection contre la surchauffe', '75 to 125 °C, with overheat protection', '75 a 125 °C, con protección contra sobrecalentamiento')],
    ['Schutzart', 'IP44'],
    ['Ausstattung', L4('Wandmontage, Kabelausgang wahlweise links oder rechts, Hoch- oder Querformat', 'fixation murale, sortie de câble à gauche ou à droite, format portrait ou paysage', 'wall mounting, cable outlet left or right, portrait or landscape', 'montaje en pared, salida de cable a la izquierda o a la derecha, vertical u horizontal')],
    ['Kabellänge', L4('1,8 m', '1,8 m', '1.8 m', '1,8 m')],
    ['Gewicht', null],
    ['Herstellergarantie', L4('5 Jahre mit Garantiezertifikat von Könighaus', '5 ans avec le certificat de garantie Könighaus', '5 years with the Könighaus warranty certificate', '5 años con el certificado de garantía de Könighaus')]
  ],
  'delonghi-radia-s-trrs0920': [
    ['Leistung', L4('max. 2.000 W', 'max. 2 000 W', 'max. 2,000 W', 'máx. 2000 W')],
    ['Leistungsstufen', L4('3: 900 / 1.100 / 2.000 W', '3 : 900 / 1 100 / 2 000 W', '3: 900 / 1,100 / 2,000 W', '3: 900 / 1100 / 2000 W')],
    ['Empfohlene Raum- bzw. Liegefläche', L4('bis 60 m³ Raumvolumen', 'jusqu\'à 60 m³ de volume', 'up to 60 m³ room volume', 'hasta 60 m³ de volumen')],
    ['Thermostat', L4('mechanisch, einstellbar, mit Frostschutzstellung', 'mécanique, réglable, avec position hors-gel', 'mechanical, adjustable, with frost protection setting', 'mecánico, regulable, con posición antiheladas')],
    ['Ausstattung', L4('9 Heizrippen, vormontierte Rollen, Tragegriff, Kabelaufwicklung', '9 éléments, roulettes prémontées, poignée, range-cordon', '9 fins, pre-assembled castors, carry handle, cord storage', '9 elementos, ruedas premontadas, asa, recogecables')],
    ['Sicherheit', L4('Sicherheitsthermostat', 'thermostat de sécurité', 'safety thermostat', 'termostato de seguridad')],
    ['Stromversorgung', L4('230 V, 50 Hz', '230 V, 50 Hz', '230 V, 50 Hz', '230 V, 50 Hz')],
    ['Maße', L4('ca. 65 cm hoch, Grundfläche ca. 47,2 × 16 cm', 'env. 65 cm de haut, emprise au sol env. 47,2 × 16 cm', 'approx. 65 cm high, footprint approx. 47.2 × 16 cm', 'aprox. 65 cm de alto, base aprox. 47,2 × 16 cm')],
    ['Gewicht', L4('ca. 12,2 kg', 'env. 12,2 kg', 'approx. 12.2 kg', 'aprox. 12,2 kg')],
    ['Kabellänge', null],
    ['Herstellergarantie', L4('2 Jahre', '2 ans', '2 years', '2 años')]
  ],
  'comfee-mddf-20den7-wf': [
    ['Entfeuchtungsleistung', L4('20 l in 24 h (bei 30 °C und 80 % rel. Luftfeuchte)', '20 l en 24 h (à 30 °C et 80 % d\'humidité relative)', '20 l in 24 h (at 30 °C and 80 % relative humidity)', '20 l en 24 h (a 30 °C y 80 % de humedad relativa)')],
    ['Empfohlene Raum- bzw. Liegefläche', L4('bis 40 m² bzw. 100 m³', 'jusqu\'à 40 m² ou 100 m³', 'up to 40 m² or 100 m³', 'hasta 40 m² o 100 m³')],
    ['Wassertank', '3 l'],
    ['Kältemittel', 'R290'],
    ['Geräuschpegel', L4('41 / 43 / 46 dB(A) je Lüfterstufe', '41 / 43 / 46 dB(A) selon la vitesse', '41 / 43 / 46 dB(A) by fan speed', '41 / 43 / 46 dB(A) según la velocidad')],
    ['Einsatztemperatur', L4('5 bis 32 °C', '5 à 32 °C', '5 to 32 °C', '5 a 32 °C')],
    ['Ausstattung', L4('Steuerung per App über WLAN, Timer, Feuchtigkeitsregelung, Auto-Restart, Rollen', 'commande par appli via Wi-Fi, minuterie, régulation de l\'humidité, redémarrage auto, roulettes', 'app control via Wi-Fi, timer, humidity control, auto restart, castors', 'control por app vía wifi, temporizador, control de humedad, reinicio automático, ruedas')],
    ['Maße', L4('ca. 35 × 51 × 24,5 cm (B × H × T)', 'env. 35 × 51 × 24,5 cm (l × H × P)', 'approx. 35 × 51 × 24.5 cm (W × H × D)', 'aprox. 35 × 51 × 24,5 cm (an. × al. × prof.)')],
    ['Gewicht', L4('ca. 15,1 kg', 'env. 15,1 kg', 'approx. 15.1 kg', 'aprox. 15,1 kg')],
    ['Kabellänge', L4('1,5 m', '1,5 m', '1.5 m', '1,5 m')],
    ['Stromversorgung', L4('220 bis 240 V, 50 Hz', '220 à 240 V, 50 Hz', '220 to 240 V, 50 Hz', '220 a 240 V, 50 Hz')],
    ['Leistung', null], ['Herstellergarantie', null]
  ],
  'hoyer-pellets-990': [
    ['Durchmesser', '6 mm'],
    ['Sackgröße und Anzahl Säcke', L4('Säcke à 15 kg: halbe Palette 33 Säcke, ganze Palette 66 Säcke', 'sacs de 15 kg : demi-palette 33 sacs, palette entière 66 sacs', '15 kg bags: half pallet 33 bags, full pallet 66 bags', 'sacos de 15 kg: medio palé 33 sacos, palé completo 66 sacos')],
    ['Palettenmaß', L4('120 × 80 × 175 cm oder 120 × 90 × 150 cm', '120 × 80 × 175 cm ou 120 × 90 × 150 cm', '120 × 80 × 175 cm or 120 × 90 × 150 cm', '120 × 80 × 175 cm o 120 × 90 × 150 cm')],
    ['Holzart', L4('entrindetes Nadelholz', 'résineux écorcés', 'debarked softwood', 'madera de conífera descortezada')],
    ['Heizwert', PCT],
    ['Zertifizierung', L4('ENplus A1 und DINplus laut Hoyer', 'ENplus A1 et DINplus selon Hoyer', 'ENplus A1 and DINplus according to Hoyer', 'ENplus A1 y DINplus según Hoyer')],
    ['Lieferant', null]
  ],
  'excellent-pellets-1050': [
    ['Durchmesser', '6 mm'],
    ['Sackgröße und Anzahl Säcke', L4('Säcke à 15 kg: halbe Palette 35 Säcke, ganze Palette 70 Säcke', 'sacs de 15 kg : demi-palette 35 sacs, palette entière 70 sacs', '15 kg bags: half pallet 35 bags, full pallet 70 bags', 'sacos de 15 kg: medio palé 35 sacos, palé completo 70 sacos')],
    ['Holzart', L4('naturbelassenes Nadelholz', 'résineux naturels', 'untreated softwood', 'madera de conífera natural')],
    ['Heizwert', PCT],
    ['Zertifizierung', L4('ENplus A1 (BE 003), DINplus (7A145)', 'ENplus A1 (BE 003), DINplus (7A145)', 'ENplus A1 (BE 003), DINplus (7A145)', 'ENplus A1 (BE 003), DINplus (7A145)')],
    ['Lieferant', null]
  ],
  'olimp-premium-975': [
    ['Durchmesser', null],
    ['Sackgröße und Anzahl Säcke', L4('Säcke à 15 kg: halbe Palette 33 Säcke, ganze Palette 65 Säcke', 'sacs de 15 kg : demi-palette 33 sacs, palette entière 65 sacs', '15 kg bags: half pallet 33 bags, full pallet 65 bags', 'sacos de 15 kg: medio palé 33 sacos, palé completo 65 sacos')],
    ['Holzart', L4('Kiefer und Fichte', 'pin et épicéa', 'pine and spruce', 'pino y abeto')],
    ['Heizwert', PCT],
    ['Zertifizierung', L4('ENplus A1 (PL 001), DINplus (7A247)', 'ENplus A1 (PL 001), DINplus (7A247)', 'ENplus A1 (PL 001), DINplus (7A247)', 'ENplus A1 (PL 001), DINplus (7A247)')],
    ['Lieferant', null]
  ],
  'german-pellets-premium-975': [
    ['Durchmesser', '6 mm'],
    ['Sackgröße und Anzahl Säcke', null],
    ['Heizwert', PCT],
    ['Zertifizierung', L4('ENplus A1 laut German Pellets', 'ENplus A1 selon German Pellets', 'ENplus A1 according to German Pellets', 'ENplus A1 según German Pellets')],
    ['Lieferant', null]
  ]
};

/* Ausführliche Beschreibung je Produkt, nach den Angaben der Hersteller (Herstellerseiten und Anleitungen, Stand 24.12.2026).
   Je Eintrag: Liste von Absätzen, jeder Absatz in [de, fr, en, es]. */
AW.LONG = {
  'beurer-hd-75-cosy': [
    ['Die Wärmezudecke HD 75 Cosy ist eine weiche Kuscheldecke aus Flauschfaser, die du auf dem Sofa oder im Bett auch ohne Wärme nutzen kannst. Mit dem Schalter wählst du zwischen 6 Temperaturstufen; nach etwa 3 Stunden schaltet sie sich von selbst ab.',
     'La couverture chauffante HD 75 Cosy est un plaid moelleux en fibre douce, que vous pouvez aussi utiliser sans chauffage sur le canapé ou au lit. La commande propose 6 niveaux de température ; elle s\'éteint seule après environ 3 heures.',
     'The HD 75 Cosy heated overblanket is a soft fleece throw you can also use unheated on the sofa or in bed. The switch offers 6 temperature settings, and it turns itself off after about 3 hours.',
     'La manta eléctrica HD 75 Cosy es una manta suave de fibra esponjosa que también puedes usar sin calor en el sofá o en la cama. El mando ofrece 6 niveles de temperatura y se apaga sola tras unas 3 horas.'],
    ['Das Beurer Sicherheitssystem überwacht die Temperatur und schaltet bei einem Fehler ab. Nach dem Abnehmen des Schalters kannst du die Decke bei 30 °C in der Maschine waschen. Der Stoff ist laut Beurer nach OEKO-TEX Standard 100 zertifiziert.',
     'Le système de sécurité Beurer surveille la température et coupe l\'appareil en cas de défaut. Une fois la commande retirée, la couverture se lave en machine à 30 °C. Selon Beurer, le tissu est certifié OEKO-TEX Standard 100.',
     'The Beurer safety system monitors the temperature and switches off if there is a fault. Once the switch is removed, the blanket can be machine washed at 30 °C. According to Beurer, the fabric is OEKO-TEX Standard 100 certified.',
     'El sistema de seguridad Beurer vigila la temperatura y apaga la manta si hay un fallo. Quitando el mando, se lava a máquina a 30 °C. Según Beurer, el tejido tiene la certificación OEKO-TEX Standard 100.']
  ],
  'beurer-fw-20-cosy': [
    ['Der Fußwärmer FW 20 Cosy wärmt kalte Füße schnell auf. Die Oberseite ist aus Flauschfaser, der Fußsack aus Teddy-Plüsch, und er passt bis Schuhgröße 47. Am beleuchteten Schalter wählst du eine von 3 Temperaturstufen.',
     'Le chauffe-pieds FW 20 Cosy réchauffe vite les pieds froids. Le dessus est en fibre douce, le chausson en peluche, et il convient jusqu\'à la pointure 47. La commande éclairée propose 3 niveaux de température.',
     'The FW 20 Cosy foot warmer quickly warms cold feet. The top is fleece fibre, the foot bag teddy plush, and it fits up to EU shoe size 47. The illuminated switch offers 3 temperature settings.',
     'El calientapiés FW 20 Cosy calienta rápido los pies fríos. La parte superior es de fibra suave, el interior de peluche, y sirve hasta la talla 47. El mando iluminado ofrece 3 niveles de temperatura.'],
    ['Nach etwa 90 Minuten schaltet er sich automatisch ab, und das Beurer Sicherheitssystem schützt vor Überhitzung. Den Fußsack nimmst du heraus und wäschst ihn bei 30 °C; der Fußwärmer selbst ist nicht waschbar.',
     'Il s\'éteint automatiquement après environ 90 minutes, et le système de sécurité Beurer protège contre la surchauffe. Le chausson se retire et se lave à 30 °C ; le chauffe-pieds lui-même ne se lave pas.',
     'It switches off automatically after about 90 minutes, and the Beurer safety system protects against overheating. The foot bag comes out and washes at 30 °C; the foot warmer itself is not washable.',
     'Se apaga solo tras unos 90 minutos y el sistema de seguridad Beurer protege contra el sobrecalentamiento. El forro se saca y se lava a 30 °C; el calientapiés en sí no es lavable.']
  ],
  'medisana-hu-665': [
    ['Das Wärmeunterbett HU 665 liegt unter dem Laken und wärmt das Bett vor dem Schlafen vor. Es passt auf Matratzen von 200 × 90 bis 100 cm und hat 3 Temperaturstufen.',
     'Le chauffe-matelas HU 665 se place sous le drap et préchauffe le lit avant le coucher. Il convient aux matelas de 200 × 90 à 100 cm et offre 3 niveaux de température.',
     'The HU 665 heated underblanket goes under the sheet and warms the bed before you sleep. It fits mattresses of 200 × 90 to 100 cm and has 3 temperature settings.',
     'El calientacamas HU 665 va bajo la sábana y calienta la cama antes de dormir. Sirve para colchones de 200 × 90 a 100 cm y tiene 3 niveles de temperatura.'],
    ['Nach 180 Minuten schaltet es sich automatisch ab, ein Sicherheitssystem schützt vor Überhitzung. Das Bedienteil lässt sich abnehmen, das Unterbett ist bei 30 °C waschbar.',
     'Il s\'éteint automatiquement après 180 minutes, et un système de sécurité protège contre la surchauffe. La commande est amovible et le chauffe-matelas se lave à 30 °C.',
     'It switches off automatically after 180 minutes, and a safety system protects against overheating. The control unit is detachable, and the underblanket is washable at 30 °C.',
     'Se apaga solo tras 180 minutos y un sistema de seguridad protege contra el sobrecalentamiento. El mando es extraíble y el calientacamas se lava a 30 °C.']
  ],
  'dreo-atom-316': [
    ['Der Heizlüfter Atom 316 ist klein und leicht, du trägst ihn am Griff von Raum zu Raum. Mit bis zu 1.500 W macht er Bad, Büro oder Schlafzimmer bis etwa 20 m² schnell warm.',
     'Le radiateur soufflant Atom 316 est petit et léger : vous le portez par sa poignée d\'une pièce à l\'autre. Avec jusqu\'à 1 500 W, il réchauffe vite une salle de bains, un bureau ou une chambre jusqu\'à environ 20 m².',
     'The Atom 316 fan heater is small and light, so you can carry it by the handle from room to room. With up to 1,500 W it quickly warms a bathroom, office or bedroom of up to about 20 m².',
     'El calefactor Atom 316 es pequeño y ligero: lo llevas por el asa de una habitación a otra. Con hasta 1500 W calienta rápido un baño, despacho o dormitorio de hasta unos 20 m².'],
    ['Du wählst zwischen 3 Heizstufen sowie den Modi Heizen, ECO und nur Lüfter. Im ECO-Modus hält das Thermostat die eingestellte Temperatur von 5 bis 35 °C, der Timer läuft bis 12 Stunden. Kippschutz, Überhitzungsschutz und Kindersicherung sind eingebaut.',
     'Vous choisissez entre 3 niveaux de chauffe et les modes chauffage, ECO et ventilation seule. En mode ECO, le thermostat maintient la température réglée entre 5 et 35 °C, et la minuterie va jusqu\'à 12 heures. Protection anti-basculement, protection contre la surchauffe et sécurité enfants sont intégrées.',
     'You choose between 3 heat settings and the heat, ECO and fan-only modes. In ECO mode the thermostat holds the set temperature from 5 to 35 °C, and the timer runs up to 12 hours. Tip-over protection, overheat protection and a child lock are built in.',
     'Eliges entre 3 niveles de calor y los modos calor, ECO y solo ventilador. En modo ECO el termostato mantiene la temperatura elegida entre 5 y 35 °C y el temporizador llega a 12 horas. Lleva protección antivuelco, protección contra el sobrecalentamiento y bloqueo infantil.']
  ],
  'koenighaus-p-serie-600-w': [
    ['Die Infrarotheizung P-Serie wird in Deutschland gefertigt und an die Wand montiert, im Hoch- oder Querformat. Sie erwärmt Wände, Möbel und Personen direkt und eignet sich mit 600 W für Räume von etwa 8 bis 16 m², je nach Dämmung.',
     'Le panneau infrarouge P-Serie est fabriqué en Allemagne et se fixe au mur, en portrait ou en paysage. Il chauffe directement les murs, les meubles et les personnes, et convient avec 600 W aux pièces d\'environ 8 à 16 m², selon l\'isolation.',
     'The P-Serie infrared heater is made in Germany and mounts on the wall, upright or landscape. It warms walls, furniture and people directly and, at 600 W, suits rooms of about 8 to 16 m², depending on insulation.',
     'El panel de infrarrojos P-Serie se fabrica en Alemania y se monta en la pared, en vertical o en horizontal. Calienta directamente paredes, muebles y personas y, con 600 W, sirve para habitaciones de unos 8 a 16 m², según el aislamiento.'],
    ['Laut Könighaus liegen Wandhalterung, ein 1,8 m langes Kabel und ein Steckdosenthermostat bei. Der Hersteller gibt 5 Jahre Garantie.',
     'Selon Könighaus, le support mural, un câble de 1,8 m et un thermostat sur prise sont fournis. Le fabricant offre 5 ans de garantie.',
     'According to Könighaus, the wall bracket, a 1.8 m cable and a plug-in thermostat are included. The maker gives a 5-year warranty.',
     'Según Könighaus, incluye el soporte de pared, un cable de 1,8 m y un termostato de enchufe. El fabricante da 5 años de garantía.']
  ],
  'delonghi-radia-s-trrs0920': [
    ['Der Ölradiator Radia S verteilt die Wärme gleichmäßig und leise. Das erwärmte Öl im Inneren hält die Temperatur und gibt auch nach dem Abschalten noch eine Weile Wärme ab.',
     'Le radiateur à bain d\'huile Radia S diffuse la chaleur de façon homogène et silencieuse. L\'huile chauffée à l\'intérieur garde la température et continue de chauffer un moment après l\'arrêt.',
     'The Radia S oil-filled radiator spreads heat evenly and quietly. The heated oil inside holds the temperature and keeps giving off heat for a while after you switch it off.',
     'El radiador de aceite Radia S reparte el calor de forma uniforme y silenciosa. El aceite caliente mantiene la temperatura y sigue dando calor un rato tras apagarlo.'],
    ['Mit zwei Drehreglern stellst du Leistung (bis 2.000 W) und Temperatur ein, eine Frostschutzstellung ist dabei. Er kommt gebrauchsfertig mit vormontierten Rollen, ohne Montage. De\'Longhi weist darauf hin, dass er nur für gut gedämmte Räume oder gelegentlichen Gebrauch geeignet ist.',
     'Deux boutons rotatifs règlent la puissance (jusqu\'à 2 000 W) et la température, avec une position hors-gel. Il arrive prêt à l\'emploi, roulettes prémontées, sans montage. De\'Longhi précise qu\'il ne convient qu\'aux pièces bien isolées ou à un usage occasionnel.',
     'Two dials set the power (up to 2,000 W) and the temperature, with a frost protection setting. It arrives ready to use with pre-fitted castors, no assembly needed. De\'Longhi notes that it is only suitable for well-insulated rooms or occasional use.',
     'Dos mandos giratorios ajustan la potencia (hasta 2000 W) y la temperatura, con posición antiheladas. Llega listo para usar, con ruedas premontadas y sin montaje. De\'Longhi indica que solo es apto para habitaciones bien aisladas o uso ocasional.']
  ],
  'comfee-mddf-20den7-wf': [
    ['Der Luftentfeuchter MDDF-20DEN7-WF zieht bis zu 20 Liter Wasser am Tag aus der Luft und eignet sich für Räume bis 40 m² bzw. 100 m³, etwa Keller, Bad oder Schlafzimmer. Der Wassertank fasst 3 Liter.',
     'Le déshumidificateur MDDF-20DEN7-WF retire jusqu\'à 20 litres d\'eau par jour de l\'air et convient aux pièces jusqu\'à 40 m² ou 100 m³, comme une cave, une salle de bains ou une chambre. Le réservoir contient 3 litres.',
     'The MDDF-20DEN7-WF dehumidifier removes up to 20 litres of water a day from the air and suits rooms of up to 40 m² or 100 m³, such as a cellar, bathroom or bedroom. The water tank holds 3 litres.',
     'El deshumidificador MDDF-20DEN7-WF extrae hasta 20 litros de agua al día del aire y sirve para estancias de hasta 40 m² o 100 m³, como un sótano, un baño o un dormitorio. El depósito tiene 3 litros.'],
    ['Du stellst die gewünschte Luftfeuchte am Gerät oder per App über WLAN ein, dazu gibt es Timer und automatischen Neustart nach Stromausfall. Er arbeitet mit dem Kältemittel R290 und lässt sich auf Rollen bewegen.',
     'Vous réglez l\'humidité voulue sur l\'appareil ou par l\'appli via Wi-Fi, avec minuterie et redémarrage automatique après une coupure de courant. Il fonctionne avec le réfrigérant R290 et se déplace sur roulettes.',
     'You set the humidity you want on the unit or in the app over Wi-Fi, with a timer and automatic restart after a power cut. It uses R290 refrigerant and moves on castors.',
     'Ajustas la humedad deseada en el aparato o con la app por Wi-Fi, con temporizador y reinicio automático tras un corte de luz. Usa refrigerante R290 y se desplaza sobre ruedas.']
  ],
  'hoyer-pellets-990': [
    ['Hoyer Holzpellets aus entrindetem Nadelholz, 6 mm Durchmesser, in 66 Säcken à 15 kg auf einer Palette. Laut Hoyer sind sie nach ENplus A1 und DINplus zertifiziert.',
     'Granulés Hoyer en résineux écorcés, 6 mm de diamètre, en 66 sacs de 15 kg sur une palette. Selon Hoyer, ils sont certifiés ENplus A1 et DINplus.',
     'Hoyer wood pellets made from debarked softwood, 6 mm in diameter, in 66 bags of 15 kg on one pallet. According to Hoyer, they are ENplus A1 and DINplus certified.',
     'Pellets Hoyer de madera de conífera descortezada, 6 mm de diámetro, en 66 sacos de 15 kg sobre un palé. Según Hoyer, tienen certificación ENplus A1 y DINplus.'],
    ['Die Säcke lassen sich gut tragen und trocken im Keller oder in der Garage lagern. Unser Lieferdienst bringt die Palette bis zur Bordsteinkante.',
     'Les sacs se portent facilement et se stockent au sec, à la cave ou au garage. Notre service de livraison apporte la palette jusqu\'au trottoir.',
     'The bags are easy to carry and store dry in a cellar or garage. Our delivery service brings the pallet to the kerb.',
     'Los sacos se llevan con facilidad y se guardan en seco en el sótano o el garaje. Nuestro servicio de reparto deja el palé en el bordillo.']
  ]
};

/* Produktinformationen je Produkt (v16, 24.12.2026): Anwendung, Lieferumfang, Verbrauch, Pflege, Sicherheit, Garantie.
   Quellen: Herstellerseiten und Anleitungen (siehe SPECS.md). null bzw. PH(...) = gelb, vom Inhaber/Lieferanten zu bestätigen. */
const PH = (...a) => Object.assign(L4(...a), { ph: true });
const KWH = (w) => L4(`höchstens ca. ${w} kWh pro Betriebsstunde auf höchster Stufe; mit Thermostat bzw. niedriger Stufe weniger`, `au maximum env. ${w.replace('.', ' ')} kWh par heure à la puissance maximale ; moins avec le thermostat ou une puissance plus basse`, `at most approx. ${w.replace(',', '.')} kWh per hour at the highest setting; less with the thermostat or a lower setting`, `como máximo aprox. ${w} kWh por hora en el nivel más alto; menos con el termostato o un nivel más bajo`);
const UNPLUG = L4('Vor dem Reinigen ausschalten, Netzstecker ziehen und abkühlen lassen', 'Avant le nettoyage, éteindre, débrancher et laisser refroidir', 'Before cleaning, switch off, unplug and let it cool down', 'Antes de limpiar, apagar, desenchufar y dejar enfriar');
const MANUAL = L4('Gebrauchsanleitung', 'Notice d\'utilisation', 'Instruction manual', 'Manual de instrucciones');
const READ = L4('Vor dem ersten Gebrauch die Sicherheitshinweise der Gebrauchsanleitung lesen und aufbewahren', 'Avant la première utilisation, lire et conserver les consignes de sécurité de la notice', 'Read and keep the safety instructions in the manual before first use', 'Antes del primer uso, leer y guardar las indicaciones de seguridad del manual');
const NOCOVER = L4('Gerät im Betrieb nicht abdecken und Abstand zu Vorhängen, Möbeln und brennbaren Dingen halten', 'Ne pas couvrir l\'appareil en marche et le tenir à distance des rideaux, meubles et objets inflammables', 'Do not cover the heater while in use and keep it away from curtains, furniture and anything flammable', 'No cubrir el aparato en funcionamiento y mantenerlo alejado de cortinas, muebles y objetos inflamables');
const PACE = L4('Träger eines Herzschrittmachers fragen laut Beurer vor dem Gebrauch ihren Arzt und den Hersteller des Herzschrittmachers', 'Selon Beurer, les porteurs de stimulateur cardiaque doivent consulter leur médecin et le fabricant du stimulateur avant utilisation', 'According to Beurer, people with a pacemaker should ask their doctor and the pacemaker maker before use', 'Según Beurer, los portadores de marcapasos deben consultar a su médico y al fabricante del marcapasos antes del uso');
const BEURER_ERR = L4('Hat das Sicherheitssystem wegen eines Fehlers abgeschaltet, das Gerät nicht weiter benutzen und an den Beurer-Service senden (laut Beurer kostenlose Prüfung)', 'Si le système de sécurité a coupé l\'appareil à cause d\'un défaut, ne plus l\'utiliser et l\'envoyer au service Beurer (contrôle gratuit selon Beurer)', 'If the safety system has switched off because of a fault, stop using the product and send it to Beurer service (free check according to Beurer)', 'Si el sistema de seguridad se ha apagado por un fallo, no seguir usándolo y enviarlo al servicio Beurer (revisión gratuita según Beurer)');
const PEL_USE = [
  L4('Für Pelletöfen und Pelletkessel, die für Holzpellets dieser Art zugelassen sind; Durchmesser siehe technische Daten, Angaben des Ofenherstellers beachten', 'Pour les poêles et chaudières à granulés adaptés à ce type de granulés ; diamètre dans les caractéristiques, suivre les indications du fabricant du poêle', 'For pellet stoves and boilers approved for this kind of pellet; see the technical data for the diameter and follow the stove maker\'s instructions', 'Para estufas y calderas aptas para este tipo de pellets; diámetro en los datos técnicos, seguir las indicaciones del fabricante de la estufa'),
  L4('Säcke à 15 kg lassen sich gut tragen und direkt in den Vorratsbehälter des Ofens füllen', 'Les sacs de 15 kg se portent facilement et se versent directement dans le réservoir du poêle', '15 kg bags are easy to carry and can be poured straight into the stove hopper', 'Los sacos de 15 kg se llevan fácilmente y se vierten directamente en el depósito de la estufa')];
const PEL_BOX = [
  L4('Eine Palette mit Säcken à 15 kg', 'Une palette de sacs de 15 kg', 'One pallet of 15 kg bags', 'Un palé de sacos de 15 kg'),
  L4('Lieferung mit unserem eigenen Lieferdienst; Palette danach kostenlos zurückgeben', 'Livraison par notre propre service ; reprise gratuite de la palette ensuite', 'Delivered by our own delivery service; the pallet can be returned free of charge afterwards', 'Entrega con nuestro propio servicio; después devolución gratuita del palé')];
const PEL_CARE = [
  L4('Trocken und geschützt vor Regen und Bodenfeuchte lagern, zum Beispiel im Keller oder in der Garage', 'Stocker au sec, à l\'abri de la pluie et de l\'humidité du sol, par exemple à la cave ou au garage', 'Store dry, protected from rain and ground moisture, for example in a cellar or garage', 'Almacenar en lugar seco, protegido de la lluvia y la humedad del suelo, por ejemplo en el sótano o el garaje'),
  L4('Säcke bis zum Gebrauch geschlossen lassen; feucht gewordene Pellets zerfallen und sollten nicht verfeuert werden', 'Garder les sacs fermés jusqu\'à l\'usage ; des granulés humides se désagrègent et ne doivent pas être brûlés', 'Keep bags closed until use; pellets that got damp crumble and should not be burned', 'Mantener los sacos cerrados hasta el uso; los pellets húmedos se deshacen y no deben quemarse')];
const PEL_SAFE = [L4('Von Zündquellen fernhalten', 'Tenir à l\'écart des sources d\'inflammation', 'Keep away from sources of ignition', 'Mantener alejado de fuentes de ignición')];
const PEL_KWH = (kg, tot) => [L4(`Heizwert mindestens 4,6 kWh/kg (Mindestwert ENplus A1)${kg ? ': ein Sack à 15 kg mindestens ca. 69 kWh' : ''}${kg ? `, die Palette mit ${kg} kg mindestens ca. ${tot} kWh` : ''}`, `Pouvoir calorifique d'au moins 4,6 kWh/kg (minimum ENplus A1)${kg ? ' : un sac de 15 kg donne au moins env. 69 kWh' : ''}${kg ? `, la palette de ${kg} kg au moins env. ${tot.replace('.', ' ')} kWh` : ''}`, `Heating value at least 4.6 kWh/kg (ENplus A1 minimum)${kg ? ': one 15 kg bag gives at least approx. 69 kWh' : ''}${kg ? `, the ${kg} kg pallet at least approx. ${tot.replace('.', ',')} kWh` : ''}`, `Poder calorífico mínimo de 4,6 kWh/kg (mínimo ENplus A1)${kg ? ': un saco de 15 kg da al menos aprox. 69 kWh' : ''}${kg ? `, el palé de ${kg} kg al menos aprox. ${tot} kWh` : ''}`)];
AW.INFO = {
  'beurer-hd-75-cosy': {
    use: [
      L4('Zum Zudecken auf dem Sofa, im Sessel oder im Bett', 'Pour se couvrir sur le canapé, dans un fauteuil ou au lit', 'To cover yourself on the sofa, in an armchair or in bed', 'Para taparte en el sofá, en un sillón o en la cama'),
      L4('6 Temperaturstufen am abnehmbaren Schiebeschalter', '6 niveaux de température sur la commande à curseur amovible', '6 temperature settings on the detachable slide switch', '6 niveles de temperatura en el mando deslizante extraíble'),
      L4('Spürbar warm nach bis zu 15 Minuten, volle Temperatur frühestens nach ca. 30 Minuten (laut Beurer)', 'Chaleur perceptible après 15 minutes au plus, température maximale au plus tôt après env. 30 minutes (selon Beurer)', 'Noticeably warm within 15 minutes, full temperature after about 30 minutes at the earliest (according to Beurer)', 'Se nota el calor en 15 minutos como máximo, temperatura máxima a partir de unos 30 minutos (según Beurer)'),
      L4('Endtemperatur im Kern 40 bis 50 °C, gemessen nach Norm IEC EN 60335-2-17 bei 20 °C Raumtemperatur', 'Température au centre de 40 à 50 °C, mesurée selon la norme IEC EN 60335-2-17 à 20 °C ambiants', 'Core temperature 40 to 50 °C, measured to IEC EN 60335-2-17 at a room temperature of 20 °C', 'Temperatura en el centro de 40 a 50 °C, medida según la norma IEC EN 60335-2-17 a 20 °C ambiente')],
    box: [L4('Wärmezudecke, ca. 180 × 130 cm', 'Couverture chauffante, env. 180 × 130 cm', 'Heated overblanket, approx. 180 × 130 cm', 'Manta eléctrica, aprox. 180 × 130 cm'),
      L4('Abnehmbarer Schalter mit Netzkabel (2,3 m, Eurostecker)', 'Commande amovible avec câble (2,3 m, fiche Europe)', 'Detachable switch with power cord (2.3 m, Euro plug)', 'Mando extraíble con cable (2,3 m, enchufe europeo)'),
      L4('Gebrauchsanleitung, unter anderem auf Deutsch, Französisch, Englisch und Spanisch', 'Notice, entre autres en allemand, français, anglais et espagnol', 'Manual, including German, French, English and Spanish', 'Manual, entre otros en alemán, francés, inglés y español')],
    energy: [KWH('0,1')],
    care: [L4('In der Waschmaschine bei 30 °C waschbar, vorher den Schalter abnehmen', 'Lavable en machine à 30 °C, retirer d\'abord la commande', 'Machine washable at 30 °C, remove the switch first', 'Lavable a máquina a 30 °C, quitar antes el mando'),
      L4('Material Polyester-Velours, OEKO-TEX Standard 100 zertifiziert (laut Beurer)', 'Matière velours de polyester, certifiée OEKO-TEX Standard 100 (selon Beurer)', 'Polyester velour, OEKO-TEX Standard 100 certified (according to Beurer)', 'Terciopelo de poliéster con certificado OEKO-TEX Standard 100 (según Beurer)')],
    safe: [L4('Schaltet nach 3 Stunden automatisch ab', 'S\'éteint automatiquement après 3 heures', 'Switches off automatically after 3 hours', 'Se apaga automáticamente a las 3 horas'),
      L4('Beurer Sicherheitssystem: Temperaturüberwachung und Sicherheitsabschaltung gegen Überhitzung', 'Système de sécurité Beurer : surveillance de la température et coupure contre la surchauffe', 'Beurer safety system: temperature monitoring and safety switch-off against overheating', 'Sistema de seguridad Beurer: control de temperatura y apagado contra sobrecalentamiento'),
      BEURER_ERR, PACE, READ],
    warr: [L4('3 Jahre Herstellergarantie von Beurer', '3 ans de garantie fabricant Beurer', '3-year Beurer manufacturer\'s warranty', '3 años de garantía del fabricante Beurer'),
      L4('Hersteller: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Deutschland', 'Fabricant : Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Allemagne', 'Manufacturer: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Germany', 'Fabricante: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Alemania')]
  },
  'beurer-fw-20-cosy': {
    use: [L4('Für beide Füße, bis Schuhgröße 47 (EU), am Schreibtisch oder auf dem Sofa', 'Pour les deux pieds, jusqu\'à la pointure 47, au bureau ou sur le canapé', 'For both feet, up to EU shoe size 47, at the desk or on the sofa', 'Para los dos pies, hasta la talla 47, en el escritorio o en el sofá'),
      L4('3 beleuchtete Temperaturstufen, Schnellaufheizung', '3 niveaux de température éclairés, chauffe rapide', '3 illuminated temperature settings, fast heat-up', '3 niveles de temperatura iluminados, calentamiento rápido'),
      L4('Auf einen Teppich oder eine isolierende Unterlage stellen, dann wird er schneller warm; volle Temperatur frühestens nach ca. 30 Minuten (laut Beurer)', 'Le poser sur un tapis ou un support isolant pour qu\'il chauffe plus vite ; température maximale au plus tôt après env. 30 minutes (selon Beurer)', 'Place it on a rug or insulating mat so it warms up faster; full temperature after about 30 minutes at the earliest (according to Beurer)', 'Colocarlo sobre una alfombra o base aislante para que caliente antes; temperatura máxima a partir de unos 30 minutos (según Beurer)'),
      L4('Endtemperatur im Kern 45 bis 50 °C (Normmessung nach IEC EN 60335-2-17)', 'Température au centre de 45 à 50 °C (mesure selon IEC EN 60335-2-17)', 'Core temperature 45 to 50 °C (measured to IEC EN 60335-2-17)', 'Temperatura en el centro de 45 a 50 °C (medida según IEC EN 60335-2-17)')],
    box: [L4('Fußwärmer mit herausnehmbarem Fußsack aus Teddy-Plüsch', 'Chauffe-pieds avec chausson amovible en peluche', 'Foot warmer with removable teddy plush footmuff', 'Calientapiés con forro extraíble de peluche'),
      L4('Schalter mit Netzkabel (2,3 m)', 'Commande avec câble (2,3 m)', 'Switch with power cord (2.3 m)', 'Mando con cable (2,3 m)'), MANUAL],
    energy: [KWH('0,1')],
    care: [L4('Fußsack herausnehmen und bei 30 °C in der Waschmaschine waschen; der Fußwärmer selbst ist nicht waschbar', 'Retirer le chausson et le laver en machine à 30 °C ; le chauffe-pieds lui-même n\'est pas lavable', 'Take out the footmuff and machine wash it at 30 °C; the foot warmer itself is not washable', 'Sacar el forro y lavarlo a máquina a 30 °C; el calientapiés en sí no es lavable')],
    safe: [L4('Schaltet nach ca. 90 Minuten automatisch ab', 'S\'éteint automatiquement après env. 90 minutes', 'Switches off automatically after approx. 90 minutes', 'Se apaga automáticamente tras unos 90 minutos'),
      L4('Beurer Sicherheitssystem: Temperaturüberwachung und Sicherheitsabschaltung', 'Système de sécurité Beurer : surveillance de la température et coupure de sécurité', 'Beurer safety system: temperature monitoring and safety switch-off', 'Sistema de seguridad Beurer: control de temperatura y apagado de seguridad'),
      BEURER_ERR, PACE, READ],
    warr: [L4('3 Jahre Herstellergarantie von Beurer', '3 ans de garantie fabricant Beurer', '3-year Beurer manufacturer\'s warranty', '3 años de garantía del fabricante Beurer'),
      L4('Hersteller: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Deutschland', 'Fabricant : Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Allemagne', 'Manufacturer: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Germany', 'Fabricante: Beurer GmbH, Söflinger Straße 218, 89077 Ulm, Alemania')]
  },
  'medisana-hu-665': {
    use: [L4('Wird unter das Bettlaken auf die Matratze gelegt, passend für Matratzen 200 × 90 bis 100 cm', 'Se place sur le matelas, sous le drap, pour matelas de 200 × 90 à 100 cm', 'Lies on the mattress under the sheet, for mattresses 200 × 90 to 100 cm', 'Se coloca sobre el colchón, bajo la sábana, para colchones de 200 × 90 a 100 cm'),
      L4('Wärmt das Bett vor dem Schlafengehen vor; 3 Temperaturstufen am Bedienteil', 'Préchauffe le lit avant le coucher ; 3 niveaux sur la commande', 'Warms the bed before you go to sleep; 3 settings on the control unit', 'Precalienta la cama antes de dormir; 3 niveles en el mando')],
    box: [L4('Wärmeunterbett, ca. 150 × 80 cm', 'Chauffe-matelas, env. 150 × 80 cm', 'Heated underblanket, approx. 150 × 80 cm', 'Calientacamas, aprox. 150 × 80 cm'),
      L4('Abnehmbares Bedienteil mit Netzkabel', 'Commande amovible avec câble', 'Detachable control unit with power cord', 'Mando extraíble con cable'), MANUAL],
    energy: [KWH('0,06')],
    care: [L4('Bei 30 °C waschbar, vorher das Bedienteil abnehmen', 'Lavable à 30 °C, retirer d\'abord la commande', 'Washable at 30 °C, remove the control unit first', 'Lavable a 30 °C, quitar antes el mando')],
    safe: [L4('Schaltet nach 180 Minuten automatisch ab', 'S\'éteint automatiquement après 180 minutes', 'Switches off automatically after 180 minutes', 'Se apaga automáticamente a los 180 minutos'),
      L4('Sicherheitssystem mit Überhitzungsschutz', 'Système de sécurité avec protection contre la surchauffe', 'Safety system with overheat protection', 'Sistema de seguridad con protección contra sobrecalentamiento'), READ],
    warr: [null]
  },
  'dreo-atom-316': {
    use: [L4('3 Modi: Heizen, ECO (hält die Zieltemperatur von 5 bis 35 °C) und nur Lüfter', '3 modes : chauffage, ECO (maintient la température cible de 5 à 35 °C) et ventilation seule', '3 modes: heat, ECO (keeps a target temperature of 5 to 35 °C) and fan only', '3 modos: calor, ECO (mantiene la temperatura objetivo de 5 a 35 °C) y solo ventilador'),
      L4('3 Heizstufen (1.000 / 1.300 / 1.500 W), Timer bis 12 Stunden', '3 puissances (1 000 / 1 300 / 1 500 W), minuterie jusqu\'à 12 heures', '3 heat levels (1,000 / 1,300 / 1,500 W), timer up to 12 hours', '3 niveles (1000 / 1300 / 1500 W), temporizador hasta 12 horas'),
      L4('Für Räume bis ca. 20 m², etwa Bad, Arbeits- oder Kinderzimmer; leise, laut Dreo ab 34 dB', 'Pour les pièces jusqu\'à env. 20 m², comme la salle de bains ou le bureau ; silencieux, dès 34 dB selon Dreo', 'For rooms up to approx. 20 m², such as a bathroom or study; quiet, from 34 dB according to Dreo', 'Para habitaciones de hasta unos 20 m², como el baño o el despacho; silencioso, desde 34 dB según Dreo'),
      L4('Auf eine ebene, feste Fläche stellen', 'Poser sur une surface plane et stable', 'Place on a flat, firm surface', 'Colocar sobre una superficie plana y firme')],
    box: [L4('Heizlüfter', 'Radiateur soufflant', 'Fan heater', 'Calefactor'),
      L4('Fernbedienung mit Batterie (CR2), laut Dreo im Lieferumfang', 'Télécommande avec pile (CR2), incluse selon Dreo', 'Remote control with battery (CR2), included according to Dreo', 'Mando a distancia con pila (CR2), incluido según Dreo'),
      L4('Benutzerhandbuch', 'Manuel d\'utilisation', 'User manual', 'Manual de usuario')],
    energy: [KWH('1,5'), L4('Im ECO-Modus regelt das Gerät die Leistung über das Thermostat', 'En mode ECO, l\'appareil régule sa puissance avec le thermostat', 'In ECO mode the heater adjusts its output via the thermostat', 'En modo ECO el aparato regula la potencia con el termostato')],
    care: [UNPLUG],
    safe: [L4('Laut Dreo 8-stufiger Sicherheitsschutz, darunter Kippschutz und Überhitzungsschutz', 'Selon Dreo, protection de sécurité à 8 niveaux, dont protection anti-basculement et contre la surchauffe', 'According to Dreo, 8-stage safety protection including tip-over and overheat protection', 'Según Dreo, protección de seguridad de 8 niveles, entre ellas antivuelco y contra sobrecalentamiento'),
      L4('Kindersicherung für das Bedienfeld; Heizelement aus PTC-Keramik', 'Sécurité enfants pour le panneau de commande ; élément chauffant en céramique PTC', 'Child lock for the control panel; PTC ceramic heating element', 'Bloqueo infantil del panel; elemento calefactor de cerámica PTC'),
      NOCOVER, READ],
    warr: [null]
  },
  'koenighaus-p-serie-600-w': {
    use: [L4('Infrarotheizung für die Wand, im Hoch- oder Querformat; erwärmt Wände, Möbel und Personen direkt', 'Panneau infrarouge mural, en portrait ou en paysage ; réchauffe directement murs, meubles et personnes', 'Infrared wall panel, portrait or landscape; warms walls, furniture and people directly', 'Panel infrarrojo de pared, en vertical u horizontal; calienta directamente paredes, muebles y personas'),
      L4('600 W für ca. 8 bis 16 m², je nach Dämmung und Raum', '600 W pour env. 8 à 16 m², selon l\'isolation et la pièce', '600 W for approx. 8 to 16 m², depending on insulation and room', '600 W para aprox. 8 a 16 m², según el aislamiento y la habitación'),
      L4('Nach den EU-Ökodesign-Vorgaben mit einem Raumthermostat betreiben', 'Selon les règles européennes d\'écoconception, utiliser avec un thermostat d\'ambiance', 'Under EU ecodesign rules, operate with a room thermostat', 'Según las normas europeas de ecodiseño, usar con un termostato de ambiente')],
    box: [L4('Infrarot-Heizpaneel 60 × 100 × 1,8 cm, weiß', 'Panneau chauffant infrarouge 60 × 100 × 1,8 cm, blanc', 'Infrared heating panel 60 × 100 × 1.8 cm, white', 'Panel calefactor infrarrojo 60 × 100 × 1,8 cm, blanco'),
      L4('Wandhalterung mit Montagematerial', 'Fixation murale avec matériel de montage', 'Wall bracket with mounting hardware', 'Soporte de pared con material de montaje'),
      L4('Anschlusskabel 1,8 m mit Stecker', 'Câble de 1,8 m avec fiche', '1.8 m power cord with plug', 'Cable de 1,8 m con enchufe'),
      PH('Thermostat: Ausführung laut Lieferant bestätigen', 'Thermostat : modèle à confirmer avec le fournisseur', 'Thermostat: version to be confirmed with the supplier', 'Termostato: modelo por confirmar con el proveedor')],
    energy: [KWH('0,6'), L4('Das Thermostat schaltet das Paneel ab, sobald die Wunschtemperatur erreicht ist', 'Le thermostat coupe le panneau dès que la température voulue est atteinte', 'The thermostat switches the panel off once the set temperature is reached', 'El termostato apaga el panel en cuanto se alcanza la temperatura deseada')],
    care: [UNPLUG, L4('Oberfläche mit einem trockenen oder leicht feuchten Tuch abwischen', 'Essuyer la surface avec un chiffon sec ou légèrement humide', 'Wipe the surface with a dry or slightly damp cloth', 'Limpiar la superficie con un paño seco o ligeramente húmedo')],
    safe: [L4('Oberfläche im Betrieb 75 bis 125 °C heiß: nicht berühren, Kinder fernhalten', 'Surface à 75 à 125 °C en marche : ne pas toucher, tenir les enfants à l\'écart', 'Surface reaches 75 to 125 °C in use: do not touch, keep children away', 'La superficie alcanza 75 a 125 °C: no tocar, mantener alejados a los niños'),
      L4('Mit Überhitzungsschutz; Schutzart IP44 (spritzwassergeschützt)', 'Avec protection contre la surchauffe ; indice IP44 (protégé contre les projections d\'eau)', 'With overheat protection; IP44 rating (splash-proof)', 'Con protección contra sobrecalentamiento; grado IP44 (protegido contra salpicaduras)'),
      NOCOVER, READ],
    warr: [L4('5 Jahre Herstellergarantie mit Garantiezertifikat von Könighaus', '5 ans de garantie fabricant avec le certificat Könighaus', '5-year manufacturer\'s warranty with the Könighaus certificate', '5 años de garantía del fabricante con el certificado de Könighaus'),
      L4('Hergestellt in Deutschland (laut Könighaus)', 'Fabriqué en Allemagne (selon Könighaus)', 'Made in Germany (according to Könighaus)', 'Fabricado en Alemania (según Könighaus)')]
  },
  'delonghi-radia-s-trrs0920': {
    use: [L4('Ölradiator für Räume bis 60 m³ Raumvolumen, auf Rollen von Raum zu Raum', 'Radiateur à bain d\'huile pour pièces jusqu\'à 60 m³, sur roulettes de pièce en pièce', 'Oil-filled radiator for rooms up to 60 m³, on castors from room to room', 'Radiador de aceite para habitaciones de hasta 60 m³, con ruedas de habitación en habitación'),
      L4('3 Heizstufen (900 / 1.100 / 2.000 W) und einstellbares Thermostat mit Frostschutzstellung', '3 puissances (900 / 1 100 / 2 000 W) et thermostat réglable avec position hors-gel', '3 heat levels (900 / 1,100 / 2,000 W) and adjustable thermostat with frost protection', '3 niveles (900 / 1100 / 2000 W) y termostato regulable con posición antiheladas'),
      L4('Gibt die Wärme lange und leise ab, weil das Öl die Wärme speichert', 'Diffuse la chaleur longtemps et en silence, car l\'huile la stocke', 'Gives off heat for a long time and quietly, as the oil stores the heat', 'Desprende el calor durante mucho tiempo y en silencio, porque el aceite lo acumula')],
    box: [L4('Ölradiator mit 9 Heizrippen und vormontierten Rollen', 'Radiateur à 9 éléments avec roulettes prémontées', 'Radiator with 9 fins and pre-assembled castors', 'Radiador de 9 elementos con ruedas premontadas'), MANUAL],
    energy: [KWH('2'), L4('Auf Stufe 900 W höchstens ca. 0,9 kWh pro Stunde', 'En position 900 W, au maximum env. 0,9 kWh par heure', 'At the 900 W level, at most approx. 0.9 kWh per hour', 'En el nivel de 900 W, como máximo aprox. 0,9 kWh por hora')],
    care: [UNPLUG, L4('Kabel zum Verstauen an der Kabelaufwicklung aufrollen', 'Enrouler le câble sur le range-cordon pour le rangement', 'Wind the cord on the cord storage for putting away', 'Enrollar el cable en el recogecables para guardarlo')],
    safe: [L4('Sicherheitsthermostat gegen Überhitzung', 'Thermostat de sécurité contre la surchauffe', 'Safety thermostat against overheating', 'Termostato de seguridad contra sobrecalentamiento'),
      L4('Aufrecht auf den Rollen betreiben', 'Utiliser debout, sur ses roulettes', 'Use upright, standing on its castors', 'Usar en posición vertical, sobre sus ruedas'), NOCOVER, READ],
    warr: [L4('2 Jahre Herstellergarantie', '2 ans de garantie fabricant', '2-year manufacturer\'s warranty', '2 años de garantía del fabricante')]
  },
  'comfee-mddf-20den7-wf': {
    use: [L4('Entzieht der Raumluft bis zu 20 l Wasser in 24 Stunden (bei 30 °C und 80 % Luftfeuchte), für Räume bis 40 m²', 'Retire jusqu\'à 20 l d\'eau de l\'air en 24 heures (à 30 °C et 80 % d\'humidité), pour des pièces jusqu\'à 40 m²', 'Removes up to 20 l of water from the air in 24 hours (at 30 °C and 80 % humidity), for rooms up to 40 m²', 'Extrae hasta 20 l de agua del aire en 24 horas (a 30 °C y 80 % de humedad), para habitaciones de hasta 40 m²'),
      L4('Zielfeuchte einstellen, Timer, Auto-Restart; Steuerung auch per App über WLAN', 'Réglage de l\'humidité voulue, minuterie, redémarrage auto ; commande aussi par appli via Wi-Fi', 'Set the target humidity, timer, auto restart; also controlled by app via Wi-Fi', 'Humedad objetivo, temporizador, reinicio automático; control también por app vía Wi-Fi'),
      L4('Betrieb bei Raumtemperaturen von 5 bis 32 °C; auf Rollen leicht zu bewegen', 'Fonctionne entre 5 et 32 °C ; se déplace facilement sur roulettes', 'Works at room temperatures from 5 to 32 °C; easy to move on castors', 'Funciona entre 5 y 32 °C; fácil de mover con ruedas')],
    box: [L4('Luftentfeuchter mit Wassertank (3 l)', 'Déshumidificateur avec bac à eau (3 l)', 'Dehumidifier with water tank (3 l)', 'Deshumidificador con depósito de agua (3 l)'), MANUAL,
      PH('Ablaufschlauch: laut Lieferant bestätigen', 'Tuyau d\'évacuation : à confirmer avec le fournisseur', 'Drain hose: to be confirmed with the supplier', 'Manguera de desagüe: por confirmar con el proveedor')],
    energy: [PH('Leistungsaufnahme laut Datenblatt bestätigen (Angaben zwischen 360 und 440 W)', 'Puissance à confirmer sur la fiche technique (entre 360 et 440 W selon les sources)', 'Power input to be confirmed on the data sheet (sources say 360 to 440 W)', 'Potencia por confirmar en la ficha técnica (entre 360 y 440 W según las fuentes)')],
    care: [L4('Wassertank regelmäßig leeren und ausspülen', 'Vider et rincer régulièrement le bac à eau', 'Empty and rinse the water tank regularly', 'Vaciar y enjuagar el depósito con regularidad'), UNPLUG],
    safe: [L4('Enthält das natürliche Kältemittel R290 (Propan); die Hinweise der Anleitung zu Aufstellort und Raumgröße beachten', 'Contient le fluide frigorigène naturel R290 (propane) ; respecter les indications de la notice sur l\'emplacement et la taille de la pièce', 'Contains the natural refrigerant R290 (propane); follow the manual on placement and room size', 'Contiene el refrigerante natural R290 (propano); seguir el manual sobre ubicación y tamaño de la habitación'), READ],
    warr: [null]
  },
  'hoyer-pellets-990': { use: PEL_USE, box: PEL_BOX, energy: PEL_KWH(990, '4.554'), care: PEL_CARE, safe: PEL_SAFE },
  'excellent-pellets-1050': { use: PEL_USE, box: PEL_BOX, energy: PEL_KWH(1050, '4.830'), care: PEL_CARE, safe: PEL_SAFE },
  'olimp-premium-975': { use: PEL_USE, box: PEL_BOX, energy: PEL_KWH(975, '4.485'), care: PEL_CARE, safe: PEL_SAFE },
  'german-pellets-premium-975': { use: PEL_USE, box: PEL_BOX, energy: PEL_KWH(975, '4.485'), care: PEL_CARE, safe: PEL_SAFE },
  'holzpellets-palette': { use: PEL_USE,
    box: [L4('Säcke à 15 kg: 300 kg = 20 Säcke, 990 kg = eine Palette mit 66 Säcken, 1.980 kg = zwei Paletten', 'Sacs de 15 kg : 300 kg = 20 sacs, 990 kg = une palette de 66 sacs, 1 980 kg = deux palettes', '15 kg bags: 300 kg = 20 bags, 990 kg = one pallet of 66 bags, 1,980 kg = two pallets', 'Sacos de 15 kg: 300 kg = 20 sacos, 990 kg = un palé de 66 sacos, 1.980 kg = dos palés'), PEL_BOX[1]],
    energy: [L4('Heizwert laut FireStixx ca. 4,9 kWh/kg: ein Sack à 15 kg ca. 73 kWh, eine Palette mit 990 kg ca. 4.850 kWh (etwa 485 Liter Heizöl)', 'Pouvoir calorifique selon FireStixx env. 4,9 kWh/kg : un sac de 15 kg env. 73 kWh, une palette de 990 kg env. 4 850 kWh (environ 485 litres de fioul)', 'Calorific value according to FireStixx approx. 4.9 kWh/kg: one 15 kg bag approx. 73 kWh, a 990 kg pallet approx. 4,850 kWh (about 485 litres of heating oil)', 'Poder calorífico según FireStixx aprox. 4,9 kWh/kg: un saco de 15 kg aprox. 73 kWh, un palé de 990 kg aprox. 4.850 kWh (unos 485 litros de gasóleo)')],
    care: PEL_CARE, safe: PEL_SAFE }
};

/* v22 (25.12.2026): Verkaufsrelevante Kennwerte je Produkt ergänzt. Stromverbrauch = Nennleistung × 1 Stunde (Rechnung, keine Messung).
   Pellets: Grenzwerte der Norm ENplus A1 (ISO 17225-2), keine Messwerte der Charge. */
(function () {
  const S = AW.SPECS;
  const after = (slug, key, rows) => { const a = S[slug]; const i = a.findIndex(r => r[0] === key); a.splice(i < 0 ? a.length : i + 1, 0, ...rows); };
  const kwh = (max, steps) => ['Stromverbrauch', L4(`max. ca. ${max} kWh pro Betriebsstunde${steps ? ` (${steps} kWh je Stufe)` : ''}; mit Thermostat oder Abschaltautomatik weniger`, `max. env. ${max} kWh par heure${steps ? ` (${steps} kWh selon la puissance)` : ''} ; moins avec le thermostat ou l'arrêt automatique`, `max. approx. ${max.replace(',', '.')} kWh per hour${steps ? ` (${steps.replace(/,/g, '.')} kWh by level)` : ''}; less with the thermostat or auto shut-off`, `máx. aprox. ${max} kWh por hora${steps ? ` (${steps} kWh según el nivel)` : ''}; menos con el termostato o el apagado automático`)];
  after('beurer-hd-75-cosy', 'Leistung', [kwh('0,1'), ['Endtemperatur', L4('40 bis 50 °C im Kern der Decke (Normmessung bei 20 °C Raumtemperatur, laut Beurer)', '40 à 50 °C au centre de la couverture (mesure normalisée à 20 °C, selon Beurer)', '40 to 50 °C at the centre of the blanket (standard test at 20 °C room temperature, according to Beurer)', '40 a 50 °C en el centro de la manta (medición normalizada a 20 °C, según Beurer)')]]);
  after('beurer-fw-20-cosy', 'Leistung', [kwh('0,1'), ['Endtemperatur', L4('45 bis 50 °C im Kern (Normmessung, laut Beurer)', '45 à 50 °C au centre (mesure normalisée, selon Beurer)', '45 to 50 °C at the core (standard test, according to Beurer)', '45 a 50 °C en el centro (medición normalizada, según Beurer)')]]);
  after('medisana-hu-665', 'Leistung', [kwh('0,06')]);
  after('dreo-atom-316', 'Leistungsstufen', [kwh('1,5', '1,0 / 1,3 / 1,5')]);
  after('koenighaus-p-serie-600-w', 'Leistung', [kwh('0,6'), ['Wärmeabgabe', L4('Infrarot-Strahlungswärme: erwärmt Wände, Möbel und Personen direkt, kaum Luftbewegung', 'chaleur rayonnante infrarouge : chauffe directement murs, meubles et personnes, peu de mouvement d\'air', 'infrared radiant heat: warms walls, furniture and people directly, little air movement', 'calor radiante infrarrojo: calienta directamente paredes, muebles y personas, poco movimiento de aire')]]);
  after('delonghi-radia-s-trrs0920', 'Leistungsstufen', [kwh('2,0', '0,9 / 1,1 / 2,0'), ['Wärmeabgabe', L4('Ölgefüllt: speichert die Wärme und gibt sie gleichmäßig und geräuschlos ab, auch kurz nach dem Abschalten', 'Bain d\'huile : stocke la chaleur et la diffuse de façon homogène et silencieuse, même peu après l\'arrêt', 'Oil-filled: stores the heat and gives it off evenly and silently, even shortly after switching off', 'Relleno de aceite: acumula el calor y lo desprende de forma uniforme y silenciosa, incluso poco después de apagarlo')]]);
  after('comfee-mddf-20den7-wf', 'Entfeuchtungsleistung', [['Stromverbrauch', null]]);
  const A1 = (bags, kg) => [
    ['Wassergehalt', L4('≤ 10 % (Grenzwert ENplus A1)', '≤ 10 % (limite ENplus A1)', '≤ 10 % (ENplus A1 limit)', '≤ 10 % (límite ENplus A1)')],
    ['Aschegehalt', L4('≤ 0,7 % (Grenzwert ENplus A1): wenig Asche, seltener leeren', '≤ 0,7 % (limite ENplus A1) : peu de cendres, à vider moins souvent', '≤ 0.7 % (ENplus A1 limit): little ash, less emptying', '≤ 0,7 % (límite ENplus A1): poca ceniza, se vacía menos a menudo')],
    ['Länge', L4('3,15 bis 40 mm (ENplus A1)', '3,15 à 40 mm (ENplus A1)', '3.15 to 40 mm (ENplus A1)', '3,15 a 40 mm (ENplus A1)')],
    ['Mechanische Festigkeit', L4('≥ 98 % (ENplus A1): Pellets zerbröseln kaum', '≥ 98 % (ENplus A1) : les granulés s\'effritent peu', '≥ 98 % (ENplus A1): pellets hardly crumble', '≥ 98 % (ENplus A1): los pellets apenas se desmenuzan')],
    ['Feinanteil', L4('≤ 1 % (ENplus A1)', '≤ 1 % (ENplus A1)', '≤ 1 % (ENplus A1)', '≤ 1 % (ENplus A1)')],
    ['Schüttdichte', L4('600 bis 750 kg/m³ (ENplus A1)', '600 à 750 kg/m³ (ENplus A1)', '600 to 750 kg/m³ (ENplus A1)', '600 a 750 kg/m³ (ENplus A1)')],
    ['Ascheschmelzverhalten', L4('ab 1.200 °C (ENplus A1): wenig Schlacke im Brenntopf', 'à partir de 1 200 °C (ENplus A1) : peu de mâchefer dans le creuset', 'from 1,200 °C (ENplus A1): little clinker in the burner pot', 'desde 1200 °C (ENplus A1): poca escoria en el quemador')],
    ['Energiegehalt der Palette', L4(`mindestens ca. ${kg[0]} kWh (${bags} Säcke à 15 kg), entspricht etwa ${kg[1]} Litern Heizöl`, `au moins env. ${kg[0].replace('.', ' ')} kWh (${bags} sacs de 15 kg), soit environ ${kg[1].replace('.', ' ')} litres de fioul`, `at least approx. ${kg[0].replace('.', ',')} kWh (${bags} bags of 15 kg), roughly ${kg[1].replace('.', ',')} litres of heating oil`, `al menos aprox. ${kg[0]} kWh (${bags} sacos de 15 kg), unos ${kg[1]} litros de gasóleo`)],
    ['Lagerung', L4('trocken, vor Regen und Bodenfeuchte geschützt; Säcke bis zum Gebrauch geschlossen lassen', 'au sec, à l\'abri de la pluie et de l\'humidité du sol ; garder les sacs fermés', 'dry, protected from rain and ground moisture; keep bags closed until use', 'en lugar seco, protegido de la lluvia y la humedad del suelo; sacos cerrados hasta el uso')]];
  // 1 l Heizöl ≈ 10 kWh
  after('hoyer-pellets-990', 'Heizwert', A1(66, ['4.554', '455']));
  after('excellent-pellets-1050', 'Heizwert', A1(70, ['4.830', '483']));
  after('olimp-premium-975', 'Heizwert', A1(65, ['4.485', '449']));
  after('german-pellets-premium-975', 'Heizwert', A1(65, ['4.485', '449']).filter(r => r[0] !== 'Energiegehalt der Palette').concat([['Energiegehalt der Palette', L4('mindestens ca. 4.485 kWh (975 kg), entspricht etwa 449 Litern Heizöl', 'au moins env. 4 485 kWh (975 kg), soit environ 449 litres de fioul', 'at least approx. 4,485 kWh (975 kg), roughly 449 litres of heating oil', 'al menos aprox. 4485 kWh (975 kg), unos 449 litros de gasóleo')]]));
  const od = S['olimp-premium-975'].find(r => r[0] === 'Durchmesser'); if (od) od[1] = L4('6 mm (laut Aufdruck auf dem Sack)', '6 mm (selon l\'inscription sur le sac)', '6 mm (as printed on the bag)', '6 mm (según lo impreso en el saco)');
})();

/* v27 (25.12.2026): FireStixx Premium ersetzt die Palette ohne Marke (Wunsch des Inhabers). Werte laut FireStixx-Shop (shop.firestixx.org) und Sacketikett, Stand 25.12.2026. */
(function () {
  const L = L4;
  AW.SPECS['holzpellets-palette'] = [
    ['Durchmesser', '6 mm'],
    ['Sackgröße und Anzahl Säcke', L('Säcke à 15 kg; eine Palette = 66 Säcke (990 kg)', 'sacs de 15 kg ; une palette = 66 sacs (990 kg)', '15 kg bags; one pallet = 66 bags (990 kg)', 'sacos de 15 kg; un palé = 66 sacos (990 kg)')],
    ['Holzart', L('reines Nadelholz ohne Rinde (laut Sacketikett)', 'résineux pur sans écorce (selon l\'étiquette du sac)', 'pure softwood without bark (according to the bag label)', 'conífera pura sin corteza (según la etiqueta del saco)')],
    ['Heizwert', L('ca. 4,9 kWh/kg laut FireStixx (Norm ENplus A1: mindestens 4,6); bis ca. 5,3 kWh/kg in Anlagen mit Brennwerttechnik', 'env. 4,9 kWh/kg selon FireStixx (norme ENplus A1 : au moins 4,6) ; jusqu\'à env. 5,3 kWh/kg avec une chaudière à condensation', 'approx. 4.9 kWh/kg according to FireStixx (ENplus A1 standard: at least 4.6); up to approx. 5.3 kWh/kg with condensing systems', 'aprox. 4,9 kWh/kg según FireStixx (norma ENplus A1: al menos 4,6); hasta aprox. 5,3 kWh/kg con calderas de condensación')],
    ['Wassergehalt', L('ca. 6 bis 8 % laut FireStixx (Grenzwert ENplus A1: 10 %)', 'env. 6 à 8 % selon FireStixx (limite ENplus A1 : 10 %)', 'approx. 6 to 8 % according to FireStixx (ENplus A1 limit: 10 %)', 'aprox. 6 a 8 % según FireStixx (límite ENplus A1: 10 %)')],
    ['Aschegehalt', L('≤ 0,5 % laut FireStixx (Grenzwert ENplus A1: 0,7 %): wenig Asche, seltener leeren', '≤ 0,5 % selon FireStixx (limite ENplus A1 : 0,7 %) : peu de cendres, à vider moins souvent', '≤ 0.5 % according to FireStixx (ENplus A1 limit: 0.7 %): little ash, less emptying', '≤ 0,5 % según FireStixx (límite ENplus A1: 0,7 %): poca ceniza, se vacía menos a menudo')],
    ['Mechanische Festigkeit', L('≥ 98,5 % laut FireStixx (Norm: 98 %): wenig Abrieb und Staub', '≥ 98,5 % selon FireStixx (norme : 98 %) : peu de poussière', '≥ 98.5 % according to FireStixx (standard: 98 %): little dust', '≥ 98,5 % según FireStixx (norma: 98 %): poco polvo')],
    ['Feinanteil', L('≤ 0,5 % (laut Sacketikett)', '≤ 0,5 % (selon l\'étiquette du sac)', '≤ 0.5 % (according to the bag label)', '≤ 0,5 % (según la etiqueta del saco)')],
    ['Schüttdichte', L('≥ 650 kg/m³ (laut Sacketikett)', '≥ 650 kg/m³ (selon l\'étiquette du sac)', '≥ 650 kg/m³ (according to the bag label)', '≥ 650 kg/m³ (según la etiqueta del saco)')],
    ['Länge', L('3,15 bis 40 mm (ENplus A1)', '3,15 à 40 mm (ENplus A1)', '3.15 to 40 mm (ENplus A1)', '3,15 a 40 mm (ENplus A1)')],
    ['Energiegehalt der Palette', L('ca. 4.850 kWh (990 kg), entspricht etwa 485 Litern Heizöl', 'env. 4 850 kWh (990 kg), soit environ 485 litres de fioul', 'approx. 4,850 kWh (990 kg), about 485 litres of heating oil', 'aprox. 4.850 kWh (990 kg), unos 485 litros de gasóleo')],
    ['Lagerung', L('trocken, vor Regen und Bodenfeuchte geschützt; Säcke bis zum Gebrauch geschlossen lassen', 'au sec, à l\'abri de la pluie et de l\'humidité du sol ; garder les sacs fermés', 'dry, protected from rain and ground moisture; keep bags closed until use', 'en lugar seco, protegido de la lluvia y la humedad del suelo; mantener los sacos cerrados')],
    ['Zertifizierung', L('ENplus A1 laut FireStixx; Zeichen DINplus und PEFC auf dem Sack', 'ENplus A1 selon FireStixx ; labels DINplus et PEFC sur le sac', 'ENplus A1 according to FireStixx; DINplus and PEFC marks on the bag', 'ENplus A1 según FireStixx; sellos DINplus y PEFC en el saco')],
    ['Lieferant', null]
  ];
  AW.LONG['holzpellets-palette'] = [
    L('FireStixx Premium Pellets bestehen laut Hersteller aus reinem Nadelholz ohne Rinde, haben 6 mm Durchmesser und sind nach ENplus A1 zertifiziert. FireStixx gibt einen Wassergehalt von ca. 6 bis 8 % und höchstens 0,5 % Asche an, beides besser als die Grenzwerte der Norm.', 'Selon le fabricant, les granulés FireStixx Premium sont en résineux pur sans écorce, ont 6 mm de diamètre et sont certifiés ENplus A1. FireStixx indique une humidité d\'env. 6 à 8 % et au plus 0,5 % de cendres, deux valeurs meilleures que les limites de la norme.', 'According to the maker, FireStixx Premium pellets are made from pure softwood without bark, are 6 mm in diameter and are ENplus A1 certified. FireStixx states a moisture content of approx. 6 to 8 % and at most 0.5 % ash, both better than the limits of the standard.', 'Según el fabricante, los pellets FireStixx Premium son de conífera pura sin corteza, tienen 6 mm de diámetro y la certificación ENplus A1. FireStixx indica una humedad de aprox. 6 a 8 % y como máximo 0,5 % de ceniza, ambos mejores que los límites de la norma.'),
    L('Wenig Feuchte heißt mehr Wärme pro Kilo, wenig Asche heißt seltener leeren. Die Säcke à 15 kg lassen sich gut tragen und trocken im Keller oder in der Garage lagern. Unser Lieferdienst bringt die Ware bis zur Bordsteinkante.', 'Peu d\'humidité, c\'est plus de chaleur par kilo ; peu de cendres, c\'est moins de vidages. Les sacs de 15 kg se portent facilement et se stockent au sec, à la cave ou au garage. Notre service de livraison apporte la marchandise jusqu\'au trottoir.', 'Low moisture means more heat per kilo, low ash means less emptying. The 15 kg bags are easy to carry and store dry in a cellar or garage. Our delivery service brings the goods to the kerb.', 'Poca humedad significa más calor por kilo y poca ceniza, vaciar menos a menudo. Los sacos de 15 kg se llevan con facilidad y se guardan en seco en el sótano o el garaje. Nuestro servicio de reparto deja la mercancía en el bordillo.')
  ];
})();

/* v35 (29.12.2026): Vier neue Artikel auf Wunsch des Inhabers, zu den Preisen von Startfrost (Endpreise inkl. MwSt., Stand 29.12.2026).
   Texte in eigenen Worten nach den Herstellerseiten (heizfuxx.com, flammingo.eu, kpluss.com, Stand 29.12.2026); keine Texte, Fotos oder Bewertungen von Startfrost.
   Versand für Salz und Anzünder: gleiche Bedingungen wie alle Artikel (Entscheidung des Inhabers vom 29.12.2026).
   Fotos: vom Inhaber am 29.12.2026 geschickt (Herstellerfotos), auf weißen Hintergrund gebracht.
   Steuersätze: Pellets und Holzbriketts 7 % (Anlage 2 Nr. 48 b UStG); Streusalz 19 % (nur Speisesalz ist ermäßigt, Nr. 39); Anzünder aus Holzwolle und Wachs 19 % (nicht in Anlage 2). */
(function () {
  const L = L4;
  // Säcke je Palette für alle Pellets (Angaben des Inhabers, 25. und 28.12.2026): Anzeige „20 Säcke à 15 kg“ bei der Mengenwahl
  const BAGS = { 'holzpellets-palette': { 300: 20, 990: 66, 1980: 132 }, 'hoyer-pellets-990': { 495: 33, 990: 66 }, 'excellent-pellets-1050': { 525: 35, 1050: 70 }, 'olimp-premium-975': { 495: 33, 975: 65 }, 'german-pellets-premium-975': { 495: 33, 975: 65 } };
  AW.PRODUCTS.forEach(p => { const b = BAGS[p.slug]; if (b) p.variants.forEach(v => { if (b[v.kg]) { v.bags = b[v.kg]; v.bagKg = 15; } }); });

  const PRICE_PH = ['Preis wie bei Startfrost, Wahl des Inhabers vom 29.12.2026', 'prix identique à Startfrost, choix du propriétaire du 29.12.2026', 'same price as Startfrost, owner\'s choice of 29.12.2026', 'mismo precio que Startfrost, elección del propietario del 29.12.2026'];

  AW.PRODUCTS.push(
    {
      slug: 'heizfuxx-pellets-blue', name: ['Heizfuxx Holzpellets Blue', 'Granulés Heizfuxx Blue', 'Heizfuxx Blue wood pellets', 'Pellets Heizfuxx Blue'], type: 'pallet', cat: 'brennstoffe', kind: 'Holzpellets, Sackware',
      brand: 'Heizfuxx', vat: 7, pellets: true, from: true,
      ph: { price: PRICE_PH },
      desc: ['Holzpellets aus Nadelholz der Marke Heizfuxx, zertifiziert nach ENplus A1, in Säcken à 15 kg auf der Palette bis zur Bordsteinkante geliefert.', 'Granulés de bois résineux de la marque Heizfuxx, certifiés ENplus A1, en sacs de 15 kg sur palette, livrés jusqu\'au trottoir.', 'Softwood pellets from the Heizfuxx brand, certified to ENplus A1, in 15 kg bags on a pallet, delivered to the kerb.', 'Pellets de madera de conífera de la marca Heizfuxx, certificados ENplus A1, en sacos de 15 kg sobre palé, entregados hasta el bordillo.'],
      variantLabel: 'Menge',
      variants: [
        { id: '300', label: '300 kg', kg: 300, bags: 20, bagKg: 15, price: 25990, photos: ['palette.webp', 'sack-palette.webp'] },
        { id: '495', label: '495 kg', kg: 495, bags: 33, bagKg: 15, price: 34900, photos: ['palette.webp', 'sack-palette.webp'] },
        { id: '975', label: '975 kg', kg: 975, bags: 65, bagKg: 15, price: 53090, photos: ['palette.webp', 'sack-palette.webp'] }
      ]
    },
    {
      slug: 'heizfuxx-ruf-blue-960', name: ['Heizfuxx Holzbriketts RUF Original Blue', 'Briquettes Heizfuxx RUF Original Blue', 'Heizfuxx RUF Original Blue wood briquettes', 'Briquetas Heizfuxx RUF Original Blue'], type: 'pallet', cat: 'brennstoffe', kind: 'Holzbriketts',
      brand: 'Heizfuxx', vat: 7, freight: true, consumable: true,
      ph: { price: PRICE_PH },
      desc: ['Eckige Holzbriketts in RUF-Form aus reinem Weichholz, für Kaminöfen und andere Feuerstätten. Eine Palette mit 96 Paketen à 10 kg, geliefert bis zur Bordsteinkante.', 'Briquettes de bois rectangulaires (forme RUF) en résineux pur, pour poêles à bois et autres foyers. Une palette de 96 paquets de 10 kg, livrée jusqu\'au trottoir.', 'Rectangular RUF-shaped briquettes made of pure softwood, for wood stoves and other fireplaces. One pallet of 96 packs of 10 kg, delivered to the kerb.', 'Briquetas rectangulares tipo RUF de madera blanda pura, para estufas de leña y otros hogares. Un palé de 96 paquetes de 10 kg, entregado hasta el bordillo.'],
      variantLabel: 'Menge',
      variants: [{ id: '960', label: '960 kg', kg: 960, bags: 96, bagKg: 10, packWord: 'Pakete', price: 57990, photos: ['palette.webp'] }]
    },
    {
      slug: 'flammingo-holzwolle-anzuender-5kg', name: ['Flammingo Anzünder aus Holzwolle', 'Allume-feu Flammingo en laine de bois', 'Flammingo wood wool firelighters', 'Pastillas Flammingo de lana de madera'], type: 'box', cat: 'brennstoffe', kind: 'Kaminanzünder',
      brand: 'Flammingo', vat: 19, consumable: true,
      ph: { price: PRICE_PH, vat: ['19 % gewählt: Anzünder aus Holzwolle und Wachs stehen nicht in Anlage 2 UStG. Manche Händler berechnen 7 %; bitte mit dem Steuerberater bestätigen', '19 % retenu : les allume-feu en laine de bois et cire ne figurent pas à l\'annexe 2 de l\'UStG. Certains vendeurs appliquent 7 % ; à confirmer avec le comptable', '19 % chosen: wood wool and wax firelighters are not in Annex 2 of the UStG. Some sellers charge 7 %; please confirm with the tax adviser', '19 % elegido: las pastillas de lana de madera y cera no están en el anexo 2 de la UStG. Algunos vendedores aplican el 7 %; confirmar con el asesor fiscal'] },
      desc: ['Anzünder aus Holzwolle und pflanzlichem Wachs für Kamin, Kaminofen, Grill und Feuerschale. Ein Anzünder reicht, um ein Feuer zu entfachen. Karton mit 5 kg, rund 400 Stück.', 'Allume-feu en laine de bois et cire végétale pour cheminée, poêle, barbecue et brasero. Un seul suffit pour allumer un feu. Carton de 5 kg, environ 400 pièces.', 'Firelighters made of wood wool and plant wax for fireplaces, stoves, barbecues and fire bowls. One is enough to start a fire. 5 kg box, about 400 pieces.', 'Pastillas de lana de madera y cera vegetal para chimenea, estufa, barbacoa y brasero. Basta una para encender el fuego. Caja de 5 kg, unas 400 unidades.'],
      variantLabel: 'Menge',
      variants: [{ id: '5', label: '5 kg', kg: 5, pack: ['Karton, ca. 400 Stück', 'carton, env. 400 pièces', 'box, approx. 400 pieces', 'caja, aprox. 400 unidades'], price: 2999, photos: ['karton.webp'] }]
    },
    {
      slug: 'ks-auftausalz-25kg', name: ['K+S Auftausalz', 'Sel de déneigement K+S', 'K+S de-icing salt', 'Sal de deshielo K+S'], type: 'bag', cat: 'winterdienst', kind: 'Streusalz',
      brand: 'K+S', vat: 19, consumable: true,
      ph: { price: PRICE_PH },
      desc: ['Auftausalz aus deutschem Steinsalz gegen Glätte auf Gehweg, Einfahrt und Treppe. Feine Kristalle tauen sofort, gröbere wirken länger. Sack mit 25 kg.', 'Sel de déneigement en sel gemme allemand contre le verglas sur le trottoir, l\'allée et les escaliers. Les cristaux fins agissent tout de suite, les plus gros plus longtemps. Sac de 25 kg.', 'De-icing salt made from German rock salt against ice on pavements, driveways and steps. Fine crystals thaw at once, coarser ones work longer. 25 kg bag.', 'Sal de deshielo de sal gema alemana contra el hielo en aceras, entradas y escaleras. Los cristales finos actúan al instante, los gruesos durante más tiempo. Saco de 25 kg.'],
      variantLabel: 'Menge',
      variants: [{ id: '25', label: '25 kg', kg: 25, pack: ['Sack', 'sac', 'bag', 'saco'], price: 1624, photos: ['sack-ks.webp', 'sack.webp'] }]
    }
  );

  AW.HL['heizfuxx-pellets-blue'] = [['Nadelholz, ENplus A1, Säcke à 15 kg', 'Résineux, ENplus A1, sacs de 15 kg', 'Softwood, ENplus A1, 15 kg bags', 'Conífera, ENplus A1, sacos de 15 kg'], ...PEL_HL];
  AW.HL['heizfuxx-ruf-blue-960'] = [['Reines Weichholz, eckige RUF-Form', 'Résineux pur, forme RUF rectangulaire', 'Pure softwood, rectangular RUF shape', 'Madera blanda pura, forma RUF rectangular'], ['96 Pakete à 10 kg auf der Palette', '96 paquets de 10 kg sur palette', '96 packs of 10 kg on a pallet', '96 paquetes de 10 kg en palé'], ['Lieferung bis zur Bordsteinkante inklusive', 'Livraison jusqu\'au trottoir incluse', 'Delivery to the kerb included', 'Entrega hasta el bordillo incluida']];
  AW.HL['flammingo-holzwolle-anzuender-5kg'] = [['Holzwolle und pflanzliches Wachs', 'Laine de bois et cire végétale', 'Wood wool and plant wax', 'Lana de madera y cera vegetal'], ['8 bis 10 Minuten Brenndauer je Anzünder', '8 à 10 minutes de combustion par pièce', '8 to 10 minutes burning time each', '8 a 10 minutos de combustión cada una'], ['Rund 400 Stück im Karton', 'Environ 400 pièces par carton', 'About 400 pieces per box', 'Unas 400 unidades por caja']];
  AW.HL['ks-auftausalz-25kg'] = [['Steinsalz aus drei deutschen Bergwerken', 'Sel gemme de trois mines allemandes', 'Rock salt from three German mines', 'Sal gema de tres minas alemanas'], ['Entspricht DIN EN 16811-1', 'Conforme à la norme DIN EN 16811-1', 'Meets DIN EN 16811-1', 'Cumple la norma DIN EN 16811-1'], ['Sack mit 25 kg', 'Sac de 25 kg', '25 kg bag', 'Saco de 25 kg']];

  const pelBase = AW.SPECS['olimp-premium-975'].filter(r => !['Durchmesser', 'Sackgröße und Anzahl Säcke', 'Holzart', 'Heizwert', 'Zertifizierung', 'Lieferant', 'Energiegehalt der Palette', 'Aschegehalt', 'Feinanteil'].includes(r[0]));
  AW.SPECS['heizfuxx-pellets-blue'] = [
    ['Durchmesser', null],
    ['Sackgröße und Anzahl Säcke', L('Säcke à 15 kg: 300 kg = 20 Säcke, 495 kg = 33 Säcke, 975 kg = 65 Säcke', 'sacs de 15 kg : 300 kg = 20 sacs, 495 kg = 33 sacs, 975 kg = 65 sacs', '15 kg bags: 300 kg = 20 bags, 495 kg = 33 bags, 975 kg = 65 bags', 'sacos de 15 kg: 300 kg = 20 sacos, 495 kg = 33 sacos, 975 kg = 65 sacos')],
    ['Holzart', L('Weichholz (Nadelholz) laut Heizfuxx', 'résineux selon Heizfuxx', 'softwood according to Heizfuxx', 'madera blanda según Heizfuxx')],
    ['Heizwert', L('≥ 4,6 kWh/kg laut Heizfuxx', '≥ 4,6 kWh/kg selon Heizfuxx', '≥ 4.6 kWh/kg according to Heizfuxx', '≥ 4,6 kWh/kg según Heizfuxx')],
    ['Aschegehalt', L('≤ 0,70 % laut Heizfuxx', '≤ 0,70 % selon Heizfuxx', '≤ 0.70 % according to Heizfuxx', '≤ 0,70 % según Heizfuxx')],
    ['Feinanteil', L('≤ 0,5 % laut Heizfuxx', '≤ 0,5 % selon Heizfuxx', '≤ 0.5 % according to Heizfuxx', '≤ 0,5 % según Heizfuxx')],
    ...pelBase,
    ['Energiegehalt der Palette', L('mindestens ca. 4.485 kWh bei 975 kg (65 Säcke), entspricht etwa 449 Litern Heizöl', 'au moins env. 4 485 kWh pour 975 kg (65 sacs), soit environ 449 litres de fioul', 'at least approx. 4,485 kWh for 975 kg (65 bags), about 449 litres of heating oil', 'al menos aprox. 4.485 kWh con 975 kg (65 sacos), unos 449 litros de gasóleo')],
    ['Zertifizierung', L('ENplus A1 laut Heizfuxx', 'ENplus A1 selon Heizfuxx', 'ENplus A1 according to Heizfuxx', 'ENplus A1 según Heizfuxx')],
    ['Lieferant', null]
  ];
  AW.SPECS['heizfuxx-ruf-blue-960'] = [
    ['Material', L('reines Weichholz ohne chemische Zusätze laut Heizfuxx', 'résineux pur sans additifs chimiques selon Heizfuxx', 'pure softwood without chemical additives according to Heizfuxx', 'madera blanda pura sin aditivos químicos según Heizfuxx')],
    ['Form und Maße', L('RUF-Brikett, ca. 15 × 7 × 10 cm laut Heizfuxx', 'briquette RUF, env. 15 × 7 × 10 cm selon Heizfuxx', 'RUF briquette, approx. 15 × 7 × 10 cm according to Heizfuxx', 'briqueta RUF, aprox. 15 × 7 × 10 cm según Heizfuxx')],
    ['Packung', L('Pakete à 10 kg, 96 Pakete je Palette (960 kg)', 'paquets de 10 kg, 96 paquets par palette (960 kg)', '10 kg packs, 96 packs per pallet (960 kg)', 'paquetes de 10 kg, 96 por palé (960 kg)')],
    ['Aschegehalt', L('≤ 1 % laut Heizfuxx', '≤ 1 % selon Heizfuxx', '≤ 1 % according to Heizfuxx', '≤ 1 % según Heizfuxx')],
    ['Rohdichte', L('≥ 1 g/cm³ laut Heizfuxx', '≥ 1 g/cm³ selon Heizfuxx', '≥ 1 g/cm³ according to Heizfuxx', '≥ 1 g/cm³ según Heizfuxx')],
    ['Prüfung', L('laborgeprüft nach DIN EN ISO 17225-3 laut Heizfuxx', 'testé en laboratoire selon DIN EN ISO 17225-3 d\'après Heizfuxx', 'lab-tested to DIN EN ISO 17225-3 according to Heizfuxx', 'probado en laboratorio según DIN EN ISO 17225-3 según Heizfuxx')],
    ['Heizwert', null],
    ['Einsatz', L('alle Feuerstätten, die Holzbriketts zulassen, besonders Kaminöfen', 'tous les foyers qui acceptent les briquettes, surtout les poêles', 'any fireplace that allows briquettes, especially wood stoves', 'cualquier hogar que admita briquetas, sobre todo estufas')],
    ['Lagerung', L('trocken lagern, mit Abstand zur Feuerstätte', 'stocker au sec, à distance du foyer', 'store dry, away from the fireplace', 'guardar en seco, lejos del hogar')]
  ];
  AW.SPECS['flammingo-holzwolle-anzuender-5kg'] = [
    ['Material', L('Holzwolle und pflanzliches Wachs, ohne Duft- und Farbstoffe, Holz aus Europa (laut Flammingo)', 'laine de bois et cire végétale, sans parfum ni colorant, bois d\'Europe (selon Flammingo)', 'wood wool and plant wax, no fragrance or dye, wood from Europe (according to Flammingo)', 'lana de madera y cera vegetal, sin perfume ni colorante, madera de Europa (según Flammingo)')],
    ['Inhalt', L('5 kg, ca. 400 Anzünder, im Karton mit Frischebeutel', '5 kg, env. 400 allume-feu, en carton avec sachet fraîcheur', '5 kg, approx. 400 firelighters, in a box with a resealable bag', '5 kg, aprox. 400 pastillas, en caja con bolsa de frescura')],
    ['Brenndauer', L('8 bis 10 Minuten je Anzünder (laut Flammingo)', '8 à 10 minutes par pièce (selon Flammingo)', '8 to 10 minutes each (according to Flammingo)', '8 a 10 minutos cada una (según Flammingo)')],
    ['Größe', L('ca. 8 cm lang, 2 bis 3 cm Durchmesser', 'env. 8 cm de long, 2 à 3 cm de diamètre', 'approx. 8 cm long, 2 to 3 cm across', 'aprox. 8 cm de largo, 2 a 3 cm de diámetro')],
    ['Einsatz', L('Kamin, Kachelofen, Grill, Pizzaofen, Feuerschale', 'cheminée, poêle en faïence, barbecue, four à pizza, brasero', 'fireplace, tiled stove, barbecue, pizza oven, fire bowl', 'chimenea, estufa de azulejos, barbacoa, horno de pizza, brasero')],
    ['Haltbarkeit', L('unbegrenzt haltbar, nicht selbstentzündend (laut Flammingo)', 'se conserve sans limite, non auto-inflammable (selon Flammingo)', 'keeps indefinitely, not self-igniting (according to Flammingo)', 'se conserva sin límite, no autoinflamable (según Flammingo)')]
  ];
  AW.SPECS['ks-auftausalz-25kg'] = [
    ['Material', L('Steinsalz mit hohem Natriumchlorid-Gehalt aus drei deutschen Bergwerken (laut K+S)', 'sel gemme à forte teneur en chlorure de sodium, de trois mines allemandes (selon K+S)', 'rock salt with a high sodium chloride content from three German mines (according to K+S)', 'sal gema con alto contenido de cloruro sódico, de tres minas alemanas (según K+S)')],
    ['Körnung', L('Mischung aus feinen und groben Kristallen: sofortige und lang anhaltende Tauwirkung', 'mélange de cristaux fins et gros : action immédiate et durable', 'mix of fine and coarse crystals: immediate and long-lasting thawing', 'mezcla de cristales finos y gruesos: efecto inmediato y duradero')],
    ['Norm', 'DIN EN 16811-1'],
    ['Lagerung', L('mit Antibackmittel, bleibt lange rieselfähig; trocken im geschlossenen Sack lagern', 'avec antiagglomérant, reste fluide longtemps ; stocker au sec dans le sac fermé', 'with anti-caking agent, stays free-flowing; store dry in the closed bag', 'con antiaglomerante, se mantiene suelta; guardar en seco en el saco cerrado')],
    ['Verpackung', L('Sack aus PE-Folie, 25 kg', 'sac en film PE, 25 kg', 'PE film bag, 25 kg', 'saco de film PE, 25 kg')],
    ['Hinweis', L('nicht als Speisesalz verwenden; Abstand zu Rasen, Beeten und Bäumen halten', 'ne pas utiliser comme sel de table ; tenir à distance des pelouses, massifs et arbres', 'not for use as table salt; keep away from lawns, beds and trees', 'no usar como sal de mesa; mantener lejos de césped, parterres y árboles')]
  ];

  AW.LONG['heizfuxx-pellets-blue'] = [
    L('Heizfuxx Blue sind Pellets aus Weichholz und nach ENplus A1 zertifiziert. Heizfuxx gibt einen Heizwert von mindestens 4,6 kWh/kg, höchstens 0,70 % Asche und höchstens 0,5 % Feinanteil an. Weichholzpellets brennen schnell an und eignen sich gut zum zügigen Aufheizen.', 'Les granulés Heizfuxx Blue sont en résineux et certifiés ENplus A1. Heizfuxx indique un pouvoir calorifique d\'au moins 4,6 kWh/kg, au plus 0,70 % de cendres et au plus 0,5 % de fines. Les granulés de résineux s\'allument vite et chauffent rapidement.', 'Heizfuxx Blue pellets are made of softwood and certified to ENplus A1. Heizfuxx states a calorific value of at least 4.6 kWh/kg, at most 0.70 % ash and at most 0.5 % fines. Softwood pellets light quickly and heat up fast.', 'Los pellets Heizfuxx Blue son de madera blanda y tienen certificación ENplus A1. Heizfuxx indica un poder calorífico de al menos 4,6 kWh/kg, como máximo 0,70 % de ceniza y 0,5 % de finos. Los pellets de conífera prenden rápido y calientan enseguida.'),
    L('Du wählst 300 kg (20 Säcke), eine halbe Palette mit 495 kg (33 Säcke) oder eine ganze Palette mit 975 kg (65 Säcke). Je größer die Menge, desto günstiger das Kilo. Unser Lieferdienst bringt die Palette bis zur Bordsteinkante.', 'Vous choisissez 300 kg (20 sacs), une demi-palette de 495 kg (33 sacs) ou une palette entière de 975 kg (65 sacs). Plus la quantité est grande, moins le kilo coûte cher. Notre service livre la palette jusqu\'au trottoir.', 'Choose 300 kg (20 bags), a half pallet of 495 kg (33 bags) or a full pallet of 975 kg (65 bags). The bigger the amount, the lower the price per kilo. Our delivery service brings the pallet to the kerb.', 'Eliges 300 kg (20 sacos), medio palé de 495 kg (33 sacos) o un palé entero de 975 kg (65 sacos). Cuanto mayor la cantidad, más barato el kilo. Nuestro reparto lleva el palé hasta el bordillo.')
  ];
  AW.LONG['heizfuxx-ruf-blue-960'] = [
    L('Die RUF Original Blue von Heizfuxx sind Holzbriketts aus reinem Weichholz, unter hohem Druck in die typische eckige RUF-Form gepresst. Sie fangen schnell Feuer und lassen sich platzsparend stapeln. Heizfuxx gibt höchstens 1 % Asche an.', 'Les RUF Original Blue de Heizfuxx sont des briquettes en résineux pur, pressées sous haute pression dans la forme rectangulaire RUF. Elles prennent feu vite et s\'empilent facilement. Heizfuxx indique au plus 1 % de cendres.', 'Heizfuxx RUF Original Blue are briquettes made of pure softwood, pressed under high pressure into the typical rectangular RUF shape. They catch fire quickly and stack neatly. Heizfuxx states at most 1 % ash.', 'Las RUF Original Blue de Heizfuxx son briquetas de madera blanda pura, prensadas a alta presión en la típica forma rectangular RUF. Prenden rápido y se apilan bien. Heizfuxx indica como máximo un 1 % de ceniza.'),
    L('Holzbriketts dehnen sich beim Abbrand aus: den Brennraum nur bis zur Hälfte füllen und nur geeignete Anzünder verwenden.', 'Les briquettes gonflent en brûlant : ne remplir le foyer qu\'à moitié et n\'utiliser que des allume-feu adaptés.', 'Briquettes expand as they burn: fill the firebox only halfway and use only suitable firelighters.', 'Las briquetas se expanden al arder: llenar el hogar solo hasta la mitad y usar solo encendedores adecuados.')
  ];
  AW.LONG['flammingo-holzwolle-anzuender-5kg'] = [
    L('Die Anzünder von Flammingo bestehen aus Holzwolle und pflanzlichem Wachs, ohne zugesetzte Duft- und Farbstoffe. Sie brennen laut Hersteller geruchlos und fast ohne Rückstände, je 8 bis 10 Minuten lang. Ein Stück reicht meist, um Holz, Briketts oder Kohle anzuzünden.', 'Les allume-feu Flammingo sont en laine de bois et cire végétale, sans parfum ni colorant ajouté. Selon le fabricant, ils brûlent sans odeur et presque sans résidu, 8 à 10 minutes chacun. Une pièce suffit en général pour allumer bois, briquettes ou charbon.', 'Flammingo firelighters are made of wood wool and plant wax, with no added fragrance or dye. According to the maker they burn without smell and almost without residue, for 8 to 10 minutes each. One piece is usually enough to light wood, briquettes or charcoal.', 'Las pastillas Flammingo son de lana de madera y cera vegetal, sin perfume ni colorante añadido. Según el fabricante arden sin olor y casi sin residuos, de 8 a 10 minutos cada una. Una suele bastar para encender leña, briquetas o carbón.')
  ];
  AW.LONG['ks-auftausalz-25kg'] = [
    L('Das Auftausalz von K+S ist Steinsalz aus drei deutschen Bergwerken. Die feinen Kristalle tauen sofort, die gröberen wirken auch bei dickeren Eis- und Schneeschichten länger. Ein Antibackmittel hält das Salz rieselfähig, auch über längere Lagerzeit.', 'Le sel de déneigement K+S est un sel gemme issu de trois mines allemandes. Les cristaux fins agissent tout de suite, les plus gros plus longtemps, même sur une couche épaisse de glace ou de neige. Un antiagglomérant le garde fluide, même stocké longtemps.', 'K+S de-icing salt is rock salt from three German mines. The fine crystals thaw at once, the coarser ones keep working on thicker layers of ice and snow. An anti-caking agent keeps it free-flowing, even after long storage.', 'La sal de deshielo K+S es sal gema de tres minas alemanas. Los cristales finos actúan al instante y los gruesos siguen actuando en capas gruesas de hielo y nieve. Un antiaglomerante la mantiene suelta, incluso tras mucho tiempo almacenada.'),
    L('Erst Schnee räumen, dann sparsam streuen. Prüfe vorher, ob deine Gemeinde Streusalz auf Gehwegen erlaubt.', 'Déblayez d\'abord la neige, puis salez avec modération. Vérifiez avant si votre commune autorise le sel sur les trottoirs.', 'Clear the snow first, then spread sparingly. Check beforehand whether your town allows salt on pavements.', 'Primero quita la nieve y luego echa la sal con moderación. Comprueba antes si tu municipio permite la sal en las aceras.')
  ];

  AW.INFO['heizfuxx-pellets-blue'] = { use: PEL_USE, box: PEL_BOX, energy: PEL_KWH(975, '4.485'), care: PEL_CARE, safe: PEL_SAFE };
})();

/* v36 (29.12.2026): Veröffentlichte Bewertungen Dritter, auf Wunsch des Inhabers.
   Nur Sternwert und Anzahl, gelesen auf der genannten Seite am angegebenen Tag; keine Bewertungstexte übernommen.
   Es sind KEINE Bewertungen dieses Shops: Anzeige mit Quelle, Datum und Hinweis nach § 5b Abs. 3 UWG, nicht in den strukturierten Daten.
   Artikel ohne gefundene Bewertung bekommen keinen Eintrag. Angezeigt wird eine Note erst ab 10 Bewertungen (30.12.2026). Quellen und Links: site/BEWERTUNGEN.md. */
AW.RATINGS = {
  'beurer-hd-75-cosy': { value: 4.2, count: 9296, source: 'Amazon.de', date: '2026-12-29' },
  'medisana-hu-665': { value: 4.2, count: 26928, source: 'Amazon.de', date: '2026-12-29' },
  'beurer-fw-20-cosy': { value: 4.1, count: 2045, source: 'Amazon.de', date: '2026-12-29' },
  'dreo-atom-316': { value: 4.5, count: 12622, source: 'Amazon.de', date: '2026-12-29' },
  'delonghi-radia-s-trrs0920': { value: 4.5, count: 7152, source: 'Amazon.de', date: '2026-12-29' },
  'comfee-mddf-20den7-wf': { value: 4.4, count: 7223, source: 'Amazon.de', date: '2026-12-29' },
  'heizfuxx-pellets-blue': { value: 4.2, count: 224, source: 'Amazon.de', date: '2026-12-29', note: ['Bewertung für dieselben Pellets im Angebot mit 2 Säcken à 15 kg, nicht für die Palette', 'avis portant sur les mêmes granulés vendus par 2 sacs de 15 kg, pas sur la palette', 'rating for the same pellets sold as 2 bags of 15 kg, not for the pallet', 'valoración de los mismos pellets en la oferta de 2 sacos de 15 kg, no del palé'] },
  'heizfuxx-ruf-blue-960': { value: 4.5, count: 193, source: 'Amazon.de', date: '2026-12-29' },
  'flammingo-holzwolle-anzuender-5kg': { value: 4.4, count: 372, source: 'Amazon.de', date: '2026-12-30' },  // derselbe Karton 5 kg (vorher flammingo.eu, 1 Bewertung)
  'ks-auftausalz-25kg': { value: 4.8, count: 80, source: 'Kaufland.de', date: '2026-12-30' },  // derselbe Sack 25 kg (vorher altruan.de, 5 Bewertungen)
  'koenighaus-p-serie-600-w': { value: 4.0, count: 38, source: 'OTTO', date: '2026-12-30', note: ['Bewertung für die P-Serie in allen Leistungsstufen, nicht nur 600 W', 'avis portant sur toute la P-Serie, toutes puissances confondues, pas seulement le 600 W', 'rating for the whole P-Serie across all wattages, not only 600 W', 'valoración de toda la P-Serie en todas las potencias, no solo 600 W'] },
  'hoyer-pellets-990': { value: 4.4, count: 16, source: 'Amazon.de', date: '2026-12-30', note: ['Bewertung für dieselben Hoyer-Pellets im Angebot mit 2 Säcken à 15 kg, nicht für die Palette', 'avis portant sur les mêmes granulés Hoyer vendus par 2 sacs de 15 kg, pas sur la palette', 'rating for the same Hoyer pellets sold as 2 bags of 15 kg, not for the pallet', 'valoración de los mismos pellets Hoyer en la oferta de 2 sacos de 15 kg, no del palé'] },
  'olimp-premium-975': { value: 4.4, count: 71, source: 'Amazon.de', date: '2026-12-30', note: ['Bewertung für dieselben Olimp-Pellets im Angebot mit 2 Säcken à 15 kg, nicht für die Palette', 'avis portant sur les mêmes granulés Olimp vendus par 2 sacs de 15 kg, pas sur la palette', 'rating for the same Olimp pellets sold as 2 bags of 15 kg, not for the pallet', 'valoración de los mismos pellets Olimp en la oferta de 2 sacos de 15 kg, no del palé'] }
};
