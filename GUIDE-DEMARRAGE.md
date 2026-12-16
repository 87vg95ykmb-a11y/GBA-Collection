# GBA Museum 3 — Guide pas à pas sur Mac

## 1. Ouvrir la nouvelle version

1. Télécharge GBA-Museum-v3.zip et double-clique dessus.
2. Ouvre le dossier gba-museum.
3. Double-clique sur index.html. Safari affiche les 41 références, les photos et les estimations déjà saisies.
4. Clique sur un jeu : sa fiche affiche la photo, la description, le prix indicatif, l'historique et les liens de recherche.

Garde TOUS les fichiers dans le même dossier. N'ouvre pas le fichier index.html directement depuis le ZIP.
Tes 41 références conservent leurs identifiants 001 à 041 : les anciens liens ?jeu=... restent valides sur le même hébergement.
La carte de Mario Kart présente les deux photos reçues ; le catalogue conserve une seule référence pour ce titre.

## 2. Essayer gratuitement le suivi eBay (sans compte développeur)

1. Ouvre une fiche et clique sur « Voir les annonces eBay ».
2. Repère les dix premiers résultats comparables dans l'ordre de pertinence :
   - même jeu, même plateforme et autant que possible même édition ;
   - cartouche seule, authentique, d'occasion ;
   - achat immédiat (pas de prix d'enchère provisoire) ;
   - exclure les reproductions, lots, boîtes seules, jeux complets et autres éditions.
3. Dans la fiche, développe « Enregistrer un relevé manuel ».
4. Recopie les prix affichés, hors port, en euros, dans les dix cases. Si seulement quatre offres conviennent, renseigne quatre cases ; les autres restent vides.
5. Clique « Calculer et enregistrer ». Le prix moyen s'affiche et la date est conservée.
6. Recommence le lendemain ou la semaine suivante. À partir de deux dates distinctes la courbe apparaît. Elle représente les observations réelles des huit dernières semaines.

Exemple purement mathématique : si les prix sont 20, 25, 30, 20, 25, 30, 20, 25, 30, 25 €, la moyenne est 25 €.
Aucun historique n'a été inventé et les estimations initiales ne sont pas comptées comme points eBay.
Un relevé de moins de 10 annonces est signalé comme partiel. Un relevé de plus de sept jours est marqué ancien.
Le calcul est une moyenne d'offres en cours, non un cours officiel ou des transactions conclues. Les ventes terminées sont accessibles par un lien distinct.

IMPORTANT : les relevés manuels et les ajouts faits dans l'interface sont sauvegardés dans le navigateur de cet appareil. Sur Mac, le stockage des pages ouvertes directement depuis des fichiers peut varier suivant les réglages de Safari. Pour une sauvegarde durable, exporte tes modifications, et publie-les (étape 4). Si tu effaces les données de navigation avant d'exporter, tu risques de les perdre.

## 3. Ajouter un jeu et sa photo sans coder

1. Sur la collection, clique « Ajouter un jeu ».
2. Renseigne le titre, la région, les informations que tu connais, une estimation si tu en as une, et les mots-clés eBay du titre exact.
3. Choisis une image de ta cartouche dans le champ Photo. JPEG et PNG sont les plus simples.
4. Clique « Enregistrer la fiche ». Le site crée un identifiant unique dans ton inventaire local et utilise la photo comme miniature.
5. Pour changer une fiche, ouvre-la et clique « Modifier la fiche ».

Ne change pas les identifiants déjà publiés. Le bouton Copier le lien QR utilise l'identifiant de la fiche.
Pour un nouveau jeu, le filtre automatique eBay est prudent : il peut renvoyer peu/pas de prix si le titre ou la région n'est pas explicitement indiqué. Le relevé manuel reste possible.

## 4. Mettre à jour ton site GitHub Pages et y accéder depuis l'iPhone

Si tu as déjà le dépôt gba-museum sur GitHub, garde le même dépôt et le même nom. Cela préserve les anciens QR codes.
Sinon crée un dépôt GitHub nommé gba-museum en utilisant https://github.com/new. GitHub Pages sur un dépôt public n'est pas un espace privé : ne publie pas d'informations que tu souhaites garder confidentielles. Les photos de cartouches sont incluses. Une copie locale reste disponible sans publication.

Méthode simple avec GitHub Desktop (conseillée pour transférer le dossier images et le dossier caché .github) :

1. Installe GitHub Desktop depuis https://desktop.github.com/ et connecte-toi à ton compte.
2. Dans GitHub Desktop : File > Clone repository, choisis gba-museum, sélectionne un dossier local et clique Clone.
3. Dans le Finder, ouvre ce dossier cloné et le dossier gba-museum de la nouvelle archive. Appuie sur Commande + Majuscule + point pour afficher les fichiers cachés.
4. Copie index.html, style.css, app.js, games.js, prices.js, pricecharting.js, images, scripts et .github du nouveau dossier vers le dépôt cloné. Conserve le dossier .git du dépôt. Si tu as déjà fait des ajouts, exporte d'abord ton games.js et prices.js pour ne pas écraser tes données ; ne remplace jamais un historique existant par le fichier vide de l'archive.
5. Dans GitHub Desktop, écris « Mise à jour GBA Museum 3 » comme résumé, clique Commit to main, puis Push origin.
6. Sur GitHub.com, ouvre ton dépôt > Settings > Pages. Dans Build and deployment > Source, choisis GitHub Actions (et non Deploy from a branch). Le workflow fourni se charge de publier les fichiers.
7. Va dans l'onglet Actions, ouvre « GBA Museum — publication et cotations », puis Run workflow > Run workflow. Si une demande d'approbation de publication apparaît, confirme-la. Une fois la publication réussie (coche verte), Settings > Pages donne l'adresse du site.
8. Ouvre cette adresse dans Safari sur ton iPhone. Ouvre un jeu, clique « Copier le lien QR », et utilise ton générateur QR habituel.

Une alternative sans GitHub Desktop : utilise Add file > Upload files dans ton dépôt, transfère les fichiers et dossiers du site, puis crée .github/workflows/museum.yml avec Add file > Create new file en copiant le contenu du fichier fourni. Choisis GitHub Actions dans Settings > Pages et lance le workflow. Aucun code à écrire.

**Synchroniser les changements manuels entre Mac et iPhone :**
- Ouvre la collection et la section « Sauvegarde et partage de mes modifications ».
- Clique Exporter games.js, Exporter prices.js et/ou Exporter pricecharting.js.
- Dans GitHub Desktop, remplace le(s) fichier(s) de même nom du dépôt par ces exports, Commit et Push.
- Pour les prix, exporte toujours depuis la version la plus récente de la page : le fichier exporté fusionne l'historique publié et tes points locaux. Évite de modifier le fichier simultanément sur plusieurs appareils.
- Sur l'iPhone, recharge Safari : les modifications publiées seront visibles. Les modifications propres à un appareil restent locales tant qu'elles n'ont pas été exportées.

## 5. Activer le prix automatique — sous réserve d'autorisation d'eBay

Cette partie est facultative. Le site et les relevés manuels fonctionnent sans elle.

Le Browse API d'eBay permet de rechercher des annonces, classées par pertinence. Les clés de production et l'autorisation de cet usage spécifique (calcul et historique des moyennes) sont indispensables. L'approbation n'est pas garantie. Ne récupère pas les pages eBay par scraping.

Documentation : https://developer.ebay.com/api-docs/buy/static/buy-requirements.html
Programme développeur : https://developer.ebay.com/
Conditions de licence : https://developer.ebay.com/develop/api-license-agreement

Une fois l'accès de production et l'usage de suivi de prix acceptés par eBay :

1. Dans le portail eBay Developer, récupère les deux clés de production App ID (Client ID) et Cert ID (Client Secret).
2. Dans TON dépôt GitHub : Settings > Secrets and variables > Actions > Secrets > New repository secret.
3. Nom : EBAY_CLIENT_ID. Valeur : ton App ID. Clique Add secret.
4. Ajoute EBAY_CLIENT_SECRET avec ton Cert ID. Ne mets jamais ces clés dans les fichiers du site et ne les communique pas dans un QR code.
5. Dans Settings > Secrets and variables > Actions > Variables > New repository variable :
   - Name : EBAY_PRICE_TRACKING_APPROVED
   - Value : yes
   N'active cette variable que lorsque cet usage a reçu l'accord d'eBay.
6. Dans Settings > Actions > General, vérifie que les règles du dépôt autorisent le workflow. Le workflow demande explicitement la permission d'écrire l'historique dans le dépôt et de publier Pages.
7. Dans l'onglet Actions, sélectionne « GBA Museum — publication et cotations », Run workflow.
8. Les logs indiquent, pour chaque fiche, combien de résultats comparables ont été retenus. Le workflow enregistrera la moyenne et republiera le site ; il se relancera quotidiennement vers 5 h 37 UTC (6 h 37 l'hiver en France, 7 h 37 l'été). GitHub peut retarder ou suspendre des déclenchements planifiés, notamment sur un dépôt public inactif.

Le script utilise le marché eBay France, les résultats Best Match, les prix en EUR hors livraison, les conditions d'occasion et les titres indiquant explicitement une cartouche seule et la région pertinente. Il examine les 100 premiers résultats renvoyés, garde les 10 premiers correspondant à ces critères, élimine certains mots signalant erreurs/contrefaçons/lots, puis calcule leur moyenne. Ce filtre est imparfait et ne peut garantir l'authenticité. Si moins de dix résultats conviennent, le point est marqué partiel ; si aucun, l'ancien relevé est conservé. Aucune annonce individuelle ni donnée de vendeur n'est mémorisée : uniquement la moyenne, la date, le nombre et la source. Vérifie que cette conservation et cet affichage sont couverts par l'autorisation eBay.

Lorsque tu scannes un QR code, la fiche affiche le dernier relevé publié. Un scan ne déclenche pas une nouvelle requête eBay en direct ; il lit le dernier relevé quotidien, ce qui évite d'exposer les clés ou de multiplier les appels.

### Dépannage
- « Aucun relevé » : aucun prix eBay enregistré, ou collecte pas activée.
- 401/403 dans GitHub Actions : clés non valides pour la production ou accès/usage refusé.
- Aucun comparable : recherche trop rare ou trop stricte ; fais un relevé manuel ou ajuste les mots-clés avec prudence.
- La cote n'apparaît pas sur le téléphone après un export : vérifie que le fichier prices.js a bien été poussé, que la publication a réussi, puis recharge la page.
- Pour suspendre la collecte, supprime la variable EBAY_PRICE_TRACKING_APPROVED. Le site reste consultable.

## Ce qui était déjà disponible dans l'ancienne version
Les montants antérieurs sont conservés sans nouvelle validation, comme estimations initiales seulement. Leur somme est 758 € pour 40 références renseignées (une référence sans estimation). Aucun prix eBay réel ni historique rétroactif n'est inclus dans la livraison. L'accès API et l'hébergement ne sont pas configurés en ton nom.


## 6. Nouveautés de la version 3 : synopsis, notes et PriceCharting

- Les 41 fiches comprennent un synopsis original en français, distinct du gameplay et des photos de la collection. Les jeux sans scénario ont une présentation de leur principe.
- Metacritic : note agrégée des critiques professionnels sur Game Boy Advance. Une note historique relayée par une source secondaire est signalée. Une note non vérifiée reste vide.
- GameRankings : scores historiques en pourcentage, avec nombre de critiques, tirés de l'archive https://gr.blade.sk/ (service fermé en décembre 2019). Pour Naruto 1 et 2 et WarioWare, les scores renvoient à leur édition occidentale équivalente. Pas de score artificiel pour les compilations.
- PriceCharting : cotes cartouche seule (Loose) en **dollars américains**, pour la région correspondante, France comprise dans le catalogue PAL. Les prix eBay en euros sont indépendants. Aucun taux de change fixe n'est inventé.
- Au 16 décembre 2026, 19 prix provenant d'index publics consultables ce jour ont été initialisés en observations datées. Les autres prix dont seul un index plus ancien était disponible apparaissent avec un avertissement et ne sont ni comptés dans le total ni tracés. Les correspondances non vérifiées restent vides.
- Pour chaque fiche, clique « Voir PriceCharting et son historique » pour retrouver l'historique déjà disponible sur le site de référence. Ton graphique du musée se constitue à partir des cotes datées réellement enregistrées. Il couvre jusqu'aux huit dernières semaines ; il n'y a pas de courbe simulée.
- Pour relever la cote gratuitement : ouvre la fiche, consulte le prix Loose en USD de la bonne région, puis utilise « Enregistrer une cote PriceCharting ». Avec au moins deux dates, le graphique dessine la tendance. Exporter pricecharting.js permet de conserver et partager ces observations.
- Les photos peuvent être ajoutées à toute nouvelle fiche via « Ajouter un jeu ». Elles sont également affichées dans la miniature. Le synopsis et les notes sont modifiables.

### Actualisation automatique PriceCharting (facultative)

La documentation officielle est https://www.pricecharting.com/api-documentation. L'accès API nécessite une formule compatible ; vérifie les conditions et le tarif de l'abonnement. Sans abonnement tu peux parfaitement utiliser le catalogue et les relevés manuels.

1. Obtiens ton jeton API PriceCharting.
2. Sur GitHub, dans ton dépôt, ouvre Settings > Secrets and variables > Actions > Secrets > New repository secret.
3. Nomme le secret PRICECHARTING_TOKEN et colle le jeton. Ne le mets jamais dans games.js ou dans une page publique.
4. Dans l'onglet Variables, crée PRICECHARTING_ENABLED avec la valeur yes.
5. Ouvre Actions > GBA Museum — publication et cotations > Run workflow.
6. Le script interroge uniquement l'API officielle pour la cote loose en cents de dollars, avec correspondance exacte du nom et de la région (ou identifiant validé). Si la correspondance est ambiguë, aucun prix n'est inventé, l'ancien est conservé. Pour un nouveau jeu, renseigne le nom de produit exact PriceCharting et sa région. L'API ne fournit pas d'historique de cotes : le workflow conserve les relevés successifs, quotidiennement.
7. Le workflow publie les jeux, leurs photos et les deux fichiers prices.js et pricecharting.js. Les QR existants gardent la même adresse et les mêmes identifiants si tu conserves le dépôt.

**Important avant remplacement des fichiers :** si tu as modifié la version 2, conserve tes exports de games.js et prices.js. Le fichier games.js de la version 3 contient toutes les nouvelles données ; remplacer ce fichier par un ancien export les supprimerait. Les modifications locales conservées dans le navigateur sont automatiquement fusionnées par identifiant. Si tu as déjà des ajouts publiés dans un ancien games.js, demande une fusion des deux versions plutôt que de perdre les informations. Aucune clé API ou publication GitHub n'a été activée par l'assistant.

Pour un nouvel utilisateur : décompresse le ZIP et ouvre index.html dans Safari. Tout le catalogue est accessible hors connexion, mais les liens vers les sources et l'actualisation nécessitent Internet.
