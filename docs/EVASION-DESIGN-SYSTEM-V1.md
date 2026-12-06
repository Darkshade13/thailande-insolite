# ÉVASION — Design System V1.2

**Date :** 6 décembre 2026  
**Bases techniques inspectées :** stable V19.19 (`441748709d4e243de7885d3f0fa28e7643b91445`), Lab V20.1 (`f1aca66e1c17f0062078c9e7f94b218950f3ff75`).
**Statut :** référence commune Évasion / Évasion Lab. Direction verrouillée : beige-marron chaud en clair, marron prune en sombre, or signature et bleu sélectif. Icône V1 validée le 6 décembre 2026 (dernière variante au mot ÉVASION agrandi) ; logo horizontal V0 conservé. Mode clair Lab validé le 6 décembre. Les valeurs sont extraites du CSS existant ou explicitement identifiées comme règles d'harmonisation. Mise à jour documentaire uniquement : aucune modification des interfaces dans ce commit.

## 1. Intention et identité verrouillée
Atlas premium, magazine de voyage, assistant personnel. Immersion par la photographie et la carte, efficacité par la hiérarchie. Une identité indépendante de tout pays. Les couleurs spécifiques aux destinations enrichissent les contenus, pas la structure de navigation.
- Logo horizontal V0 : `private-carnet/evasion-logo-v0.png`, doré, transparent, ratio 1060:415. Utiliser uniquement cet original. Ne pas recolorer, déformer, recadrer les signes, redessiner ou substituer un titre.
- Icône officielle V1 : dernière variante validée le 6 décembre 2026, mot ÉVASION agrandi, fond prune, carte mondiale, avion, coucher de soleil, orchidées et cadre doré. Original RGBA 1254 × 1254 : `private-carnet/evasion-icon-v1.png` (SHA-256 `5b81ad5611541c48ddd5caa28bed85257d284c7ec651e5a34c11b1fd455f9867`). Transfert du PNG original requis sur la branche Lab avant compilation ; l'icône V0 reste archivée et la version stable n'est pas modifiée avant validation de Lab.
- En-tête compact : logo aligné à gauche, outils existants à droite. Taille cible 132–180 px de largeur selon espace disponible ; conserver le ratio et une zone libre de 8 px. Sur écran très étroit, réorganiser les outils plutôt que masquer les éléments indispensables. Aucun autre mot-symbole dans le même en-tête.
- Les logos ne servent pas d'arrière-plan décoratif, ne sont pas répétés dans chaque carte, et ne sont pas animés. Vérifier visibilité sur fond clair et sombre.
- L'icône Android demeure distincte du logo dans l'interface ; pas d'icône en doublon dans la barre native si le logo web est déjà affiché.

## 2. Couleurs et rôles — référence V1.2 (prioritaire sur V1.1)
L'ancienne palette structurelle pétrole/turquoise V1.0 est remplacée. Le mode clair est dominé par le beige-marron chaud ; le marron prune #49363F devient dominant uniquement en mode sombre. Or signature et bleu royal/marine réservé aux accents utiles. Les deux applications partagent cette identité, indépendamment du pays du voyage.

### 2.1 Palette sombre — valeurs de référence relevées dans V19.19
| Rôle | HEX |
|---|---|
| Marron prune signature / surface principale | #49363F |
| Fond de départ du dégradé stable | #42343E |
| Fond de formulaire | #302630 |
| Carte intérieure | #392D36 |
| Panneau / surface secondaire | #51404A |
| Surface relevée | #604955 |
| Sélection | #644C5B |
| Bordure | #9A7F8B |
| Texte principal | #F6EEE8 |
| Texte secondaire | #DDCCD2 |
| Action principale chaude (stable authentifiée) | #E8AD98 |
| Texte de l'action principale | #332320 |
| CTA création de voyage | #654B59 |
| Lien chaud | #E9C9AA |
| Or fonctionnel | #F0CD8D |
| Or signature décoratif | #D4AF70 |
| Or interrupteur actif | #B18A55 |

### 2.2 Palette claire — beige-marron chaud
| Rôle | HEX |
|---|---|
| Fond général | #F4EDE7 |
| Surface claire | #FFFAF6 |
| Texte principal | #46353E |
| Texte secondaire | #715F68 |
| Bordure | #E4D7CE |
| Or fonctionnel (Lab actuel, contraste à vérifier) | #A47B44 |
| Or fonctionnel foncé stable (préférer pour petits textes si nécessaire) | #80521D |
| Brun chaud principal | #765342 |
| Brun moyen | #8A6753 |
| Beige marron | #C8B19D |
| Sélection douce stable | #EFE1E4 |
| Champ stable | #F8F1EF |
| Bleu bouton Lab actuel | #284C78 |
| Reflet bleu bouton Lab actuel | #597CA2 |

Conserver les surfaces ivoire et la structure claire validées dans Lab ; remplacer les dominantes prune par le beige et le brun chaud. La composante prune apparaît surtout au passage en sombre. Le bleu reste un accent sélectif.

### 2.3 Accents et usages spécifiques (V19.19)
| Usage | HEX |
|---|---|
| Bleu royal | #294E91 |
| Bleu marine | #233956 |
| Bleu intermédiaire | #304B76 |
| Reflet bleu | #416AA7 |
| Bleu clair de sélection ciblée | #A8C4F1 |
| Cartes devises claires THB / EUR | #DCE7F8 / #E7EEF9 |
| Cartes devises sombres THB / EUR | #304B76 / #233956 |
| Texte doré cartes devises sombres | #E5C48F |
| Texte brun cartes devises claires | #61431E |
| Fond carte géographique clair / sombre | #F5EBDD / #B3A58D |
| Eau cartographique clair / sombre | #B6D3E5 / #214E69 |
| Repère cartographique or | #E7BF7E |
| Végétation cartographique sombre | #607958 |

Dégradés et reflets : préserver le fond chaud V19.19 (reflet cuivre #A26A596B, dégradé #42343E → #3B3947 → #344F4D et reflet discret #458A8177) là où déjà validé ; pas de panneau ni bandeau système vert, pas de vert comme couleur d'action générique. Le vert reste autorisé pour les cartes géographiques, les photographies, la nature et les états de succès. Le bleu n'est pas la dominante du fond ou du thème sombre ; il sert aux accents ciblés (convertisseur, cartes de devises, Spotify, transports, etc.). Les deux devises du convertisseur utilisent la famille bleue, non des palettes opposées.

### 2.4 Règles d'application
- Barres système Android haut et bas synchronisées avec le thème (clair : ivoire chaud ; sombre : prune). Référence d'harmonisation Lab : haut #49363F, bas #352930 en sombre ; haut #FFFAF6, bas #F4EDE7 en clair.
- Connexion : palette chaude et or, sans bleu dominant ; préserver le rendu stable validé. Boutons principaux et sélection utilisent les tokens prune/chauds, sauf accents bleus explicitement validés.
- Logo horizontal V0 et icône V1 restent distincts et intacts ; centrage optique du mot ÉVASION, adaptation technique du masque Android sans redessin. Cadre or régulier sans découpage ni grand anneau extérieur. Validation sur téléphone requise.
- Photos réelles en HD ; texte sur image avec couleur adaptée et ombre de police, sans rectangle noir systématique. Préserver la vraie carte et sa palette géographique indépendante ; pas de motif hexagonal ajouté sur la carte.
- Couleurs sémantiques (référence V1 conservée, à vérifier sur nouvelles surfaces) : succès clair #216447 / sombre #A5E4B9 ; attention clair #A54C1D / sombre #FFD29B ; erreur clair #A12E37 / sombre #FFB8B8. Toujours associer un libellé et un pictogramme.
- L'or métallique reste réservé au logo ; or décoratif ≠ or fonctionnel. Vérifier WCAG AA sur chaque combinaison effective : 4,5:1 pour texte courant, 3:1 pour grands textes et éléments graphiques essentiels. Les anciens ratios V1.0 ne valident pas les nouvelles couleurs.
- Centraliser les tokens pour les nouveaux composants et les vérifier dans les modes clair, sombre et automatique. Toute nouvelle couleur structurelle doit être documentée ; ne pas créer de palette concurrente dans Lab.

## 3. Typographie
Titres éditoriaux : Georgia, serif, 500–600, interligne 1,1–1,2. Interface : system-ui, sans-serif (Roboto sur Android), 400–650, interligne 1,4–1,55. Polices système pour disponibilité hors connexion. Pas de manuscrite ni d'italique généralisé. Logo = image officielle, jamais du texte reconstitué.
| Niveau | Taille mobile | Usage |
|---|---|---|
| Hero | 32–38 px | Destination, en couverture |
| H1 | 25–30 px | Titre de rubrique |
| H2 | 20–23 px | Section |
| H3 | 16–18 px | Carte |
| Corps | 14–16 px | Informations essentielles |
| Secondaire | 12–13 px | Métadonnées |
| Navigation | 11–12 px | Libellés courts, sans ambiguïté |
Prix/heures : chiffres tabulaires ; devise explicite ; pas de troncature des montants. Texte courant aligné à gauche. Majuscules espacées réservées aux petits repères éditoriaux. Autoriser zoom texte 200 %, retours à la ligne et reflow.

## 4. Grille et composants
Unité 4 px. Espacements autorisés : 4, 8, 12, 16, 20, 24, 32, 40. Marges latérales 16 px (12 sur écran étroit), 8–12 px entre cartes, 20–24 px entre sections. Grille 2 colonnes uniquement si chaque carte reste lisible ; une colonne sinon. Sur grand écran limiter les longues lignes et adapter la grille au contenu plutôt qu'étirer l'interface.
Rayons : 8 px pour petites vignettes ; 12 px pour champs, boutons et filtres ; 16 px pour cartes ; 20 px pour couvertures. Pilules uniquement pour filtres courts et états. Ombres fines, une seule profondeur dominante. Bordures discrètes. Pas de décorations sans fonction.
Actions : primaire remplie prune/chaude, ou accent bleu ciblé selon la section 2 ; secondaire contour ; tertiaire lien ou icône + libellé ; destructrice rouge explicite avec confirmation si irréversible. Cible tactile 44 × 44 px au minimum visé (48 pour commandes principales), y compris croix, chevrons, filtres, cartes. Pas de boutons factices ni de couleur seule pour signifier l'action.
Chaque bouton possède états repos, survol si souris, appui, focus visible, désactivé avec raison, chargement, succès, échec. Chargement empêche doubles soumissions. Les formulaires conservent la saisie lors d'erreur, labels persistants, messages près du champ, clavier adapté, validation non destructrice.
Icônes SVG cohérentes, traits 1,75–2 px, tailles 20/24 px, libellé ou nom accessible. Un pictogramme n'est pas un substitut à une information critique. Ne pas remplacer les icônes de navigation par des emojis.
Transitions 120–200 ms ; pas de mouvement décoratif infini. Respecter prefers-reduced-motion. Le contenu ne saute pas au chargement ; squelette à dimensions stables. Sur mobile, feuilles modales avec fermeture accessible, défilement interne, retour Android, focus restauré.

## 5. Photographie et destinations
Photographies authentiques et attribuées selon licence ; image réelle du lieu ou de l'hôtel, pas de confusion entre établissements. Pas de photographie inventée présentée comme réelle. Préférer une couverture immersive 16:9 ou 3:2 avec recadrage object-fit: cover et point focal adapté ; cartes hôtels 4:3 ; vignettes de parcours compactes. Texte sur photo uniquement si contraste garanti par couleur adaptative et ombre portée de la police, sans fond noir systématique. Conserver lisibilité des paysages et des couleurs en mode sombre. Fallback neutre et nom du lieu quand image indisponible. Chargement différé sous la ligne de flottaison, dimensions déclarées, images optimisées, cache seulement pour ressources publiques autorisées.
Palettes de contenu, jamais utilisées comme couleurs de texte sans contrôle de contraste :
- Khao Yai : #214E3B #527E57 #B9C990 #D9BA7C
- Ayutthaya : #864C36 #BD7652 #E2B17A #F4E4CE
- Chiang Mai : #31564B #769D85 #C3D0C2 #B69B7B
- Koh Lanta : #127C85 #6ECBC4 #EAD5AD #E39780
- Bangkok : #152F49 #48758C #C49A55 #F0D8AD
Les futures destinations ajoutent leurs palettes et photos sans modifier les tokens permanents. Ne jamais figer le logo ou la navigation dans une identité thaïlandaise.

## 6. Composition des écrans
### Connexion
Logo V0, titre explicite, champs email et mot de passe, état Internet et accès hors connexion selon disponibilité réelle. Aucun contenu privé avant authentification. Ne pas multiplier les modes hors connexion.
### Accueil
Ordre : identité discrète ; voyage actuel et couverture ; prochain événement/hôtel réellement pertinent ; recommandations contextuelles ; raccourcis utiles non redondants. Les fonctions « Explorer » ou « Mon voyage » ne doivent pas être dupliquées si déjà accessibles immédiatement en navigation. Pas de long texte générique ni d'affichage systématique des prix. Le contenu varie avec le jour et les données, pas de compteur fictif. Une carte ne s'affiche que si elle apporte une information ou action utile.
### Explorer
Conserver la vraie carte interactive originale et les propositions déjà présentes. Pas de carte statique de remplacement. Carte utilisable par pincement, déplacement, zoom, boutons accessibles et noms géographiques. La carte ne doit pas capturer les gestes de défilement de toute la page. Contrôles compacts, filtres par zone, catégorie, proximité si autorisée. Clusters lisibles, marqueurs différenciés par catégorie, sélection et fiche reliées, retour de fiche sans perte de contexte. Les recommandations affichent photo, lieu, raison de sélection, durée/distance uniquement si données fiables, et action existante. Distinguer favoris, lieux disponibles, données manquantes et lieux sélectionnés. Offline : carte en cache si disponible, sinon indiquer clairement ce qui manque ; garder la liste de lieux disponible si déjà enregistrée.
### Planning
Sélecteur de journée compact ; chronologie avec heure, activité, lieu et état. Détail extensible/repliable ; événements sur plusieurs jours visibles chaque jour concerné. Repères de temps cohérents, intervalle max 3 h quand pertinent. Programme du jour et hébergement en rappel plus bas, non en doublon au-dessus. Modifications des départs et durées accessibles et vérifiées. Préserver le contexte de navigation après sauvegarde. Aucun prix hors Budget sauf si nécessaire à l'édition.
### Hôtels
Photos réelles, dates, état de réservation ; fiches avec informations essentielles, adresse, contact, transfert et accès aux justificatifs déjà existants. Prix centralisés dans Budget. Ne pas masquer des informations confirmées derrière des interactions décoratives. Après retour d'une fiche, restaurer la liste et la position.
### Transports
Cartes billet : départ, arrivée, heure, destination, référence si disponible, informations confirmées distinguées des estimations. Départ/arrivée sur jours différents correctement affichés. Actions modifier, ouvrir document et rappel là où elles existent.
### Budget
Vue d'ensemble, filtres hôtel/transport/activité/autres, montants en devise originale et équivalent EUR avec taux/date si disponible. Un budget unifié, statuts payé/à payer explicites. Parking classé « autres ». Modification reste dans Budget. Graphiques seulement s'ils aident à décider, total cohérent avec les lignes. Pas de prix répétés sur tous les onglets.
### Recommandations
Zone contextuelle visible, pas un onglet vide ni une fausse génération. Recommandations distinctes par destination, raisons et informations sourcées lorsque présentes ; ne pas inventer disponibilité, distance, horaires ou tarifs. Préférer les suggestions utiles à la journée courante et permettre d'explorer davantage. Préserver les données de sélection existantes.
### Checklist et documents
Tâches terminées repliables, statut explicite, actions visibles et ordonnées. Documents classés, aperçu et téléchargement lorsque permis. États vide, indisponible, erreur et hors ligne. Aucune exposition de documents privés par le cache public.
### Convertisseur, notifications, paramètres
Conserver le placement fonctionnel approuvé le plus récent du convertisseur flottant ; ombre légère, symboles € / ฿ lisibles, pas de recouvrement du contenu ou des boutons. Conversion instantanée dans les deux sens, taux hors ligne daté, mise à jour en ligne. Centre de rappels accessible ; préférences par type, délais existants, état de permission et test réels ; ne pas mélanger icône de notification Android monochrome et icône de lancement. Thèmes auto/clair/sombre et seul contrôle logique du mode hors connexion, accessible en connexion et dans l'application. Respecter les réglages natifs, pas de modification de l'authentification.

## 7. États et comportement
Chaque écran doit être spécifié en états normal, vide, en chargement, erreur, hors connexion, contenu partiel et données périmées, quand applicables. Exemples : « Aucun transfert enregistré » + action Ajouter ; « Carte indisponible hors connexion » + accès à la liste ; « Impossible de synchroniser » + Réessayer ; « Dernière mise à jour… » avec date réelle.
Statuts confirmés, à organiser, en attente, terminé, payé et à payer restent des concepts distincts. Pas d'animation qui suggère une action accomplie sans résultat confirmé. Confirmer les suppressions destructrices. Actions hors ligne limitées à celles réellement supportées. Afficher l'état d'accès à la copie chiffrée, jamais les données privées non autorisées.

## 8. Mise en œuvre sans régression
1. Cartographier les composants, styles et états existants sur la version la plus récente avant tout changement. Ne pas remettre la V16.2 si une version plus récente est disponible.
2. Introduire des tokens centralisés, documentés et mappés progressivement aux styles historiques (notamment --green utilisé comme couleur sémantique historique). Supprimer les anciennes surcharges en vérifiant leur portée, pas simplement ajouter des couches CSS contradictoires.
3. Harmoniser structure, logo, navigation, boutons, cartes et formulaires, puis chaque rubrique séparément. Préserver la carte originale, les propositions, les filtres et les actions. Aucun changement de logique métier pour une refonte purement graphique.
4. Mettre à jour ensemble version HTML, app.js, offline.js et service worker si publication ; intégrer les nouveaux fichiers statiques au cache public autorisé uniquement ; garder intact le stockage privé chiffré et les mécanismes de sécurité.
5. Tests automatiques + captures visuelles avant/après, puis validation sur téléphone avant fusion d'une refonte. Les captures n'ont pas valeur de test fonctionnel.

## 9. Grille d'acceptation
- 320, 360, 390, 412, 768 px et desktop ; portrait et paysage ; modes clair, sombre, auto ; zoom texte ; préférence mouvement réduit.
- Pas de débordement horizontal non intentionnel, de texte coupé, de chevauchement avec convertisseur/navigation, de bouton trop petit ou invisible.
- Logo original lisible ; aucune icône ancienne ni duplication inutile ; photos légitimes avec fallback.
- Parcours de bout en bout : connexion, accueil, explorer (carte, pincement, filtre, fiche, retour), planning (édition, jours suivants), hôtels, transports, budget (édition sans quitter), checklist, documents, notifications, mode avion, resynchronisation.
- Vérifier les états d'erreur, vide, attente, et permissions refusées. Tests de contraste des couleurs appliquées, focus clavier, lecteur d'écran, et conservation des données.
- Tester sur les appareils Android utilisés, PWA et APK. Vérifier compilation, identité du package et compatibilité de signature avant mise à jour APK ; ne pas demander de désinstallation qui ferait perdre des données.
- Aucune régression de sécurité, confidentialité, accès restreint, données chiffrées ou notifications. Aucune information privée dans les exemples ou les captures du dépôt public.
- Une version n'est déclarée terminée que sur preuves : commit, tests, publication et test réel distincts. Identifier explicitement tout écart restant.

## 10. Gouvernance
Logo horizontal V0 et icône V1 verrouillés ; charte V1.2 commune évolutive séparément. Les choix majeurs de direction graphique sont soumis à validation ; les décisions techniques mineures restent documentées. Ajouter des composants à la charte au lieu de créer des variantes ad hoc. Aucun écran ni état ne doit être considéré secondaire dans la qualité de finition.


### Adaptation Android — Lab V20.4
Retour Samsung : cadre de V20.2 trop carré par rapport au masque. Le PNG V1 original reste verrouillé. Le dérivé Android utilise un remappage périphérique vers une superellipse d'exposant 2,7, avec centre protégé et calque de 69 dp dans les 108 dp adaptatifs. Cette adaptation ne constitue pas un nouveau logo. Validation du rendu réel sur Samsung requise ; les autres masques peuvent différer. Le logo horizontal V0 reste inchangé.
