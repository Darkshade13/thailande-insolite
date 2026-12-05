# ÉVASION — Design System V1.0

**Date :** 5 décembre 2026  
**Base technique inspectée :** V16.2, commit b7edfe11814c1bcd43a5d876490c1ae00145c03d.  
**Statut :** charte de référence proposée à partir de la direction artistique acceptée ; les valeurs techniques détaillées ci-dessous sont les choix de conception à appliquer et à vérifier. Aucun changement de l'application dans ce commit.

## 1. Intention et identité verrouillée
Atlas premium, magazine de voyage, assistant personnel. Immersion par la photographie et la carte, efficacité par la hiérarchie. Une identité indépendante de tout pays. Les couleurs spécifiques aux destinations enrichissent les contenus, pas la structure de navigation.
- Logo horizontal V0 : `private-carnet/evasion-logo-v0.png`, doré, transparent, ratio 1060:415. Utiliser uniquement cet original. Ne pas recolorer, déformer, recadrer les signes, redessiner ou substituer un titre.
- Icône officielle V0 sans Polaroid : `private-carnet/evasion-icon-192.png` et `private-carnet/evasion-icon-512.png`. Carte mondiale, avion, Terre lumineuse, cadre or. Ne pas confondre avec le logo horizontal. Ancienne version avec photos non utilisée.
- En-tête compact : logo aligné à gauche, outils existants à droite. Taille cible 132–180 px de largeur selon espace disponible ; conserver le ratio et une zone libre de 8 px. Sur écran très étroit, réorganiser les outils plutôt que masquer les éléments indispensables. Aucun autre mot-symbole dans le même en-tête.
- Les logos ne servent pas d'arrière-plan décoratif, ne sont pas répétés dans chaque carte, et ne sont pas animés. Vérifier visibilité sur fond clair et sombre.
- L'icône Android demeure distincte du logo dans l'interface ; pas d'icône en doublon dans la barre native si le logo web est déjà affiché.

## 2. Couleurs et rôles
| Rôle | Clair | Sombre |
|---|---|---|
| Fond général | #FAF5EB | #10272F |
| Surface principale | #FFFFFF | #1D3C45 |
| Surface secondaire | #E9F2EF | #25454D |
| Texte principal | #073D48 | #F6EBDD |
| Texte secondaire | #52686C | #AFC6C8 |
| Action principale, fond | #073D48 | #9CDBD7 |
| Action principale, texte | #FFFFFF | #10272F |
| Lien / action secondaire | #086C72 | #9CDBD7 |
| Or fonctionnel (texte) | #805A24 | #E4BF79 |
| Or signature décoratif | #D4AA62 | #D4AA62 |
| Turquoise décoratif | #159EA5 | #159EA5 |
| Ambre décoratif | #E9A64C | #E9A64C |
| Corail décoratif | #DC8070 | #DC8070 |
| Bordure de séparation | #D4E1DD | #45616A |
| Bordure de contrôle actif / focus | #086C72 | #9CDBD7 |
| Succès texte | #216447 | #A5E4B9 |
| Attention texte | #A54C1D | #FFD29B |
| Erreur texte | #A12E37 | #FFB8B8 |

Utiliser les couleurs par rôle et non par écran. L'or métallique reste réservé au logo ; pas de cadre doré systématique, d'effet 3D généralisé ni de fond sombre noir/violet. Les couleurs d'états doivent rester accompagnées d'un libellé et d'un pictogramme. Vérifier le contraste de tout état interactif.
Contrastes calculés (sRGB/WCAG, arrondis) : pétrole/ivoire 10,92:1 ; secondaire/ivoire 5,44:1 ; blanc/pétrole 11,86:1 ; lien foncé/blanc 6,18:1 ; or fonctionnel/ivoire 5,67:1 ; texte ivoire/nuit 13,19:1 ; secondaire/surface sombre 6,58:1 ; or clair/surface sombre 6,74:1. L'or décoratif sur blanc (2,16:1) et le turquoise décoratif sur blanc (3,25:1) ne servent donc pas aux petits textes. Cible AA : 4,5:1 pour texte courant, 3:1 pour grands textes et éléments graphiques essentiels.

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
Actions : primaire remplie pétrole ; secondaire contour ; tertiaire lien ou icône + libellé ; destructrice rouge explicite avec confirmation si irréversible. Cible tactile 44 × 44 px au minimum visé (48 pour commandes principales), y compris croix, chevrons, filtres, cartes. Pas de boutons factices ni de couleur seule pour signifier l'action.
Chaque bouton possède états repos, survol si souris, appui, focus visible, désactivé avec raison, chargement, succès, échec. Chargement empêche doubles soumissions. Les formulaires conservent la saisie lors d'erreur, labels persistants, messages près du champ, clavier adapté, validation non destructrice.
Icônes SVG cohérentes, traits 1,75–2 px, tailles 20/24 px, libellé ou nom accessible. Un pictogramme n'est pas un substitut à une information critique. Ne pas remplacer les icônes de navigation par des emojis.
Transitions 120–200 ms ; pas de mouvement décoratif infini. Respecter prefers-reduced-motion. Le contenu ne saute pas au chargement ; squelette à dimensions stables. Sur mobile, feuilles modales avec fermeture accessible, défilement interne, retour Android, focus restauré.

## 5. Photographie et destinations
Photographies authentiques et attribuées selon licence ; image réelle du lieu ou de l'hôtel, pas de confusion entre établissements. Pas de photographie inventée présentée comme réelle. Préférer une couverture immersive 16:9 ou 3:2 avec recadrage object-fit: cover et point focal adapté ; cartes hôtels 4:3 ; vignettes de parcours compactes. Texte sur photo uniquement si contraste garanti par voile dégradé local. Conserver lisibilité des paysages et des couleurs en mode sombre. Fallback neutre et nom du lieu quand image indisponible. Chargement différé sous la ligne de flottaison, dimensions déclarées, images optimisées, cache seulement pour ressources publiques autorisées.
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
Logo V0 et icône V0 verrouillés ; charte V1.0 évolutive séparément. Les choix majeurs de direction graphique sont soumis à validation ; les décisions techniques mineures restent documentées. Ajouter des composants à la charte au lieu de créer des variantes ad hoc. Aucun écran ni état ne doit être considéré secondaire dans la qualité de finition.
