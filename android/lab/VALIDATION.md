# Évasion Lab — suivi de validation

## Référence conservée

V21.0.5, build 47826683844, artifact 16063536113, commit 975188d5665fbf75649ec45181beb7ee9049d259.
APK signé, compilation et téléchargement vérifiés. Stable/main hors périmètre.

## Retours utilisateur (V21.0.4)

| Fonction | Samsung réel | V21.0.5 automatisé |
|---|---|---|
| Week-end romantique de trois jours depuis Toulouse | Validé | Régression réussie |
| Deux étapes dans une même ville | Validé | Régression réussie |
| Pas d'option aller-retour pour destination unique | Validé | Régression réussie |
| Las Vegas et qualité photo globale | Bug, à revérifier | JPEG local, cache par compte, rendu Chromium et asset Las Vegas vérifiés |
| Météo automatique | Bug, à revérifier | Rendu UI, climat à dates éloignées, prévisions et repli simulés réussis |
| Connexion automatique empreinte | Bug, à revérifier | UI avec focus/enrôlement natifs simulés réussie |
| Budget proposé | Non testé | Calcul indicatif couvert par tests modèle |

Utilisateur indisponible pour tester : ne pas demander de nouveau test maintenant. Conserver ces quatre contrôles ouverts; les tests simulés ne valent pas une validation Samsung. Préserver les trois fonctions validées et toutes les données existantes.

## Suite

Exécuter des vérifications sur l'APK signé avec un émulateur Android sans compte personnel. Distinguer les résultats de démarrage/rendu WebView, les tests simulés des services et les validations réelles sur Samsung. Ne jamais injecter des identifiants ou des données de voyage réelles dans les tests CI.

## Android réel simulé (API 35)

Run 47833510820 terminé avec succès : installation de l’APK signé V21.0.5, écran de connexion WebView, deux démarrages à froid, aucun crash détecté. Artefact de preuve 16064269456. Aucun compte personnel utilisé. Ne valide pas l’empreinte physique ou les écrans authentifiés.

## V21.0.6 — budget

Préparation : réconciliation des totaux affichés, marge distincte, estimation de l'itinéraire après répartition des nuits, coût des transferts entre villes et du retour éventuel, sans doubler une étape dans la même ville. Hypothèses indicatives uniquement, aucune modification du budget saisi ni des dépenses existantes.

## V21.1.0 — concepteur de séjour

Cinquième étape de création et outil accessible dans les voyages existants : recherche combinée géolocalisée des hébergements et activités (OpenStreetMap), classement selon confort et intérêts, sélection explicite, hôtel daté par étape, visites proposées sur journées entières pour un nouveau voyage, choix non réservés. Rattachement aux lignes de budget libres sans écraser un montant saisi ; reprise locale après interruption. Service Lab evasion-experience-discovery v2 déployé, JWT et compte activé contrôlés. Aucun tarif/avis/disponibilité vérifié ; fournisseur cartographique limité. Tests serveur, modèle et interface avec données synthétiques, plus sonde fournisseur sans compte personnel. Conserver les contrôles Samsung différés des versions précédentes.

## V21.1.1 — recommandations documentées

Deux points d’accès Overpass fixes (respect des limites), recherche indépendante Wikipédia pour les visites, restaurants et marchés, raisons de classement et recherches externes de tarifs datés pour adultes, photo d'un lieu uniquement via article Wikipédia identifié et coordonnées concordantes. Les hôtels sans article associé ne reçoivent pas de photo approximative. Pas de prix ni d'avis récupérés directement ; les liens sont des recherches, pas des offres. Sonde V21.1.0 : fournisseur réel indisponible (503), tests simulés réussis. Les nouveaux tests et le déploiement restent à vérifier.

## V21.1.2 — programme automatique modifiable

La création présélectionne des lieux sourcés par étape selon le confort, les envies, la diversité et la proximité à vol d’oiseau. Journées entières seulement, dates proposées sans heures ; arrivée/départ libres, idées supplémentaires non datées. Aperçu issu du même modèle que les brouillons enregistrés, modification/retrait libre, régénération explicite par étape. Voyages existants : aucune modification automatique, hôtels existants préservés, filtre des activités existantes. Aucun achat ni montant de réservation automatique. Tests modèle et interface, contrôle du build à venir.

## V21.1.3 — sélection de voyages et secours hôtels

V21.1.2 : tests et APK signé réussis (run 47841662113, artifact 16070186728) ; deux fournisseurs Overpass indisponibles lors de la sonde publique. V21.1.3 : appui long 550 ms, déplacement annule le geste, bouton accessible Sélectionner, compteur, tout sélectionner, confirmation d’archivage/restauration groupés via RPC existante, reprise après échec partiel sans suppression. Source Wikipédia étendue aux hôtels explicitement documentés, rejet des anciens hôtels et homonymes, sans prix ni étoiles inventés. Nouveau contrôle navigateur et sonde réelle Bordeaux/Las Vegas. Stable et données existantes inchangées ; validation Samsung différée.

## V21.1.4 — budget du concepteur

V21.1.3 validée en CI (run 47847987657, artefact APK 16071468234). Tests navigateur : appui long, annulation par déplacement, sélection multiple, échec partiel/reprise, restauration. Sonde OSM toujours indisponible ; Wikipédia a renvoyé des visites à Bordeaux et des hôtels documentés à Las Vegas, dont un ancien établissement : ne jamais présélectionner un hôtel uniquement documenté par Wikipédia, afficher un contrôle d’activité actuelle nécessaire. V21.1.4 : langue de recherche adaptée aux pays anglophones, enveloppe globale EUR répartie par étape, transport/transferts/imprévus séparés, objectifs hôtel/activités/repas et déplacements locaux, comparaison de devis saisis manuellement (total du séjour et de toutes les chambres), conservés dans le brouillon en cours lors d’une actualisation, pas d’écriture dans les dépenses ni de prix inventé. Tests modèle et interface ajoutés ; compilation à vérifier. Stable et données existantes inchangées.

## V21.1.5 — connecteur hôtelier en environnement de test

V21.1.4 validée en CI (run 47850864466, APK 16072808612). Recherche fournisseur : Booking Demand et Expedia Rapid exigent un accès partenaire ; Nuitée Connect propose un sandbox, mais l'usage de production et le ratio recherches/réservations restent soumis à ses conditions. Nouveau connecteur `evasion-hotel-sandbox`, strictement en lecture, désactivé sans `LITEAPI_SANDBOX_ENABLED=true` et `LITEAPI_SANDBOX_KEY` de test. Aucune clé stockée dans l'APK ni le dépôt. Aucun appel de production, pré-réservation, réservation ou paiement. Recherche déclenchée volontairement, dates précises, une chambre, 1–2 adultes sans enfant, nationalité explicitement renseignée. Les résultats du sandbox sont toujours identifiés comme tests et isolés des dépenses. Tests simulés prévus ; aucun compte fournisseur créé. Sources : https://docs.liteapi.travel/reference/post_hotels-rates ; https://docs.liteapi.travel/reference/api-pricing-usage-costs ; https://developers.booking.com/demand/docs/getting-started/prerequisites ; https://developers.expediagroup.com/rapid/setup .

## V21.1.6 — critères d’hébergement par étape

V21.1.5 : compilation réussie (run 47859898462, APK 16077876628). Nouveau filtre par étape : piscine, piscine privée, spa, villa indépendante, bord de plage, petit-déjeuner inclus, proximité du centre, chambre familiale et accessibilité. Classement par éléments documentés ; aucun équipement de chambre déduit de la piscine commune ni des étoiles. Les hôtels sans preuve de tous les critères ne sont pas présélectionnés lors de la génération ; restent consultables manuellement, avec recherches externes ciblées. Les choix déjà retenus et les devis manuels sont conservés à l’actualisation, les critères souhaités peuvent accompagner les notes non confirmées. Les critères non documentés restent à vérifier auprès de l’hôtel. Pas de nouvelle source de tarifs/photos, aucun accès LiteAPI activé. Tests modèle et interface ajoutés ; compilation et validation Samsung à vérifier. Stable et données existantes inchangées.

## V21.1.7 — bandeaux immersifs et diversification du concepteur

Retour utilisateur : miniature carrée trop petite sur Mes voyages, inspirations trop proches même pour les séjours longs. Les cartes utilisent la photo existante comme fond plein bandeau, avec un dégradé local pour la lisibilité et coins arrondis ; appui long et archivage conservés. Le moteur d’inspiration diversifie les distances selon la durée, exclut la ville de départ en mode ouvert, conserve le classement par envies et budget indicatif et élargit progressivement les temps de trajet admis. Les destinations explicitement demandées restent accessibles, même éloignées. Les distances et durées sont des estimations, pas des vols vérifiés. Tests 2, 4, 7 et 12 nuits, pagination, couverture photo, geste d’archivage. Stable inchangée.

## V21.1.8 — cartes éditoriales et couvertures touristiques

Référence utilisateur explicite : photo 16:9 pleine largeur en haut, sans texte ni voile, panneau d’information distinct en dessous avec titre doré et dates françaises. Suppression du doublon titre/destination, maintien appui long et archives. Trois couvertures Commons sélectionnées pour Florence, Dubaï et San Sebastián ; licence et auteur conservés, téléchargement de qualité à vérifier en CI. Cache automatique V2 (photos manuelles inchangées). Filtre général des sujets et classement des panoramas améliorés côté service ; heuristique de métadonnées, pas de reconnaissance visuelle ni de garantie esthétique. Tests de rendu et classement ajoutés. Service et compilation à vérifier. Stable inchangée.

### Corrections cumulatives après V21.1.8 — compilation différée à la demande de l’utilisatrice

- Mes voyages : titre principal suivi uniquement du sous-titre « Ton carnet personnel : retrouve tes escapades ou prépare la prochaine. » ; suppression du surtitre séparé.
- Bouton Sélectionner et aide d’appui long placés sous la liste des voyages ; barre de sélection active conservée pour l’archivage/restauration après appui long.
- Conserver les cartes éditoriales 16:9 non assombries, le panneau inférieur doré/prune, les dates françaises, le moteur photo, les choix manuels, le moteur de destinations et toutes les corrections précédentes. Test navigateur enrichi, non exécuté dans cette étape. Ne pas modifier BUILD_REQUEST.txt ni déclencher de nouveau build avant demande explicite.

- Connexion : suppression du déclenchement biométrique à l’ouverture ; demande d’empreinte exclusivement après clic volontaire sur le champ adresse e-mail ou mot de passe, si l’accès est activé et le téléphone prêt. Aucun déclenchement sur focus, retour au premier plan ou événement natif. Après annulation, saisie manuelle possible sans relance durant le même affichage. Pas de changement du stockage sécurisé ni de l’accès hors connexion. Tests de régression adaptés, non exécutés ; pas de nouveau build.

## V21.1.9 — compilation cumulative autorisée

L’utilisatrice a demandé l’APK. V21.1.8 compilée avec succès (run 47875970291, artefact 16083684418). V21.1.9 intègre en plus les deux corrections accumulées : en-tête simplifié et Sélectionner sous les voyages ; biométrie déclenchée uniquement au clic sur e-mail ou mot de passe, annulation permettant la saisie manuelle. Toutes les corrections précédentes conservées ; stable inchangée. Tests et compilation à vérifier.

### Correction cumulative — typographie Inter (choix provisoire, sans APK)

- Proposition 1 Inter retenue provisoirement pour toute l’interface Lab : titres modernes semi-gras, sous-titres plus légers, texte et champs homogènes ; conservation du logo, des couleurs, du format éditorial des cartes et des corrections biométriques.
- Police variable Inter sous SIL OFL, intégrée localement à la compilation depuis un commit Google Fonts fixé avec vérification des blobs et copie de la licence. CSP limitée aux polices locales. Aucun chargement de police externe à l’utilisation. Vérification du rendu dans l’APK à faire ; compilation non déclenchée.
