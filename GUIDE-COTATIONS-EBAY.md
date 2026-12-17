# Cotations GBA Museum : le mode gratuit et l’option eBay

## Mode gratuit (par défaut)

Dans le catalogue et l’onglet À acheter, les liens PriceCharting et eBay ouvrent les recherches de l’édition indiquée. Comparer uniquement les cartouches authentiques, seules, de la même région. Les liens ne certifient pas les résultats. Pour eBay, la cote est la moyenne des prix **d’annonce**, hors port, et non le montant des ventes conclues.

Dans chaque miniature, ouvrir « Relever une cote », recopier le prix PriceCharting en dollars US ou jusqu’à dix annonces eBay en euros (les séparer par des points-virgules). Enregistrer. Les relevés restent dans le navigateur, sont datés et alimentent les tendances ; le fichier de sauvegarde du catalogue permet de les transférer vers un autre appareil. Dans la fiche, les autres régions sont également accessibles.

PriceCharting réserve son API et son export aux abonnements payants. Ne pas publier en masse ses données sans autorisation : https://www.pricecharting.com/page/terms-of-service.

## Option : eBay Browse API (facultative)

**Ne pas activer sans l’accord d’eBay pour cette utilisation précise, notamment la collecte, l’agrégation, la conservation de l’historique et l’affichage public sur GitHub Pages.** L’accès production n'est pas garanti. Voir https://developer.ebay.com/api-docs/buy/static/buy-requirements.html.

1. Demander l’accès production dans le programme [eBay Developers](https://developer.ebay.com/) et décrire précisément le projet.
2. Une fois la permission reçue, ouvrir le dépôt GBA-Collection, Settings → Secrets and variables → Actions → Secrets. Créer `EBAY_CLIENT_ID` et `EBAY_CLIENT_SECRET` avec les identifiants de production. Ne jamais coller les clés dans un fichier ou dans le site.
3. Dans Variables, ajouter `EBAY_PRICE_TRACKING_APPROVED` = `yes` uniquement si la permission couvre la collection. Ajouter `EBAY_CATALOGUE_APPROVED` = `yes` uniquement si elle couvre également le catalogue mondial et son historique.
4. Dans GitHub, Actions → GBA Museum — publication et cotations → Run workflow → main. L’option catalogue traite jusqu’à 150 couples titre/région par lancement manuel (en plus de la collection), puis reprend à la suite au lancement suivant. Elle ne s’exécute pas lors d’un simple push ni automatiquement la nuit.
5. Les prix proviennent de la Browse API, en euros, avec des filtres prudents (cartouche seule, région, titre, exclusion des lots et des reproductions). La première série comprend jusqu’à dix annonces comparables. Moins de dix signifie un relevé partiel ; aucun comparable signifie aucune valeur inventée. L’identification automatisée reste indicative et doit être vérifiée.

Les données manuelles restent privées ; les données API publiées ne sont pas privées. Sans autorisation et clés configurées, le mode gratuit fonctionne normalement. Pour désactiver la collecte, retirer les variables d’approbation.
