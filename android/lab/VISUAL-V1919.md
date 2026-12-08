# Évasion Lab — reprise visuelle V19.19

Référence vérifiée : `441748709d4e243de7885d3f0fa28e7643b91445`, `private-carnet/design-v1.css` et le carnet qui le charge. Base de travail : Lab 21.1.12. La couche visuelle ne réimporte pas le code, l'authentification ou les données du carnet historique.

| Écran | Repère V19.19 repris ou conservé | Adaptation Lab |
| --- | --- | --- |
| Connexion, navigation, compte | Logo, onglets bas séparés, cartes arrondies, titres éditoriaux | Doré discret, clair beige / marron, nuit prune ; paramètres, biométrie et liens inchangés |
| Mes voyages | Grandes photos naturelles et hiérarchie éditoriale | Conserve le format 16:9, le texte sous la photo et Sélectionner sous les voyages, validés depuis |
| Accueil | Photo pleine largeur, salutation avec Internet et prochain hôtel identifiable | Aucun voile sur l'image ; rappel en carte chaude à liseré doré |
| Mon voyage | Couverture de journée compacte et chronologie distincte | Conserve la rangée de dates, le jour doré, les heures et les cartes repliables de la version actuelle |
| Hôtels | Cartes photo, informations sur le visuel | Titres éditoriaux, filtres compacts et badges détachés |
| Explorer | Cadre de carte distingué des commandes et fiches | Onglets harmonisés ; pixels, couleurs géographiques, gestes et favoris inchangés |
| Budget et Transports | Totaux lisibles et métriques compactes | Grilles, contrôles et chiffres alignés ; aucun recalcul ni modification de données |
| Documents, Checklist et accès local | Cartes séparées et aperçu privé | Alignement des surfaces et contrôles ; règles d'accès inchangées |
| Création et concepteur | Hiérarchie des titres et commandes cohérente au carnet | Reprise des composants visuels, sans revenir à l'ancien parcours |
| Convertisseur | Bulle en bas à droite, deux devises affichées | Modale assortie ; conversion et fonctionnement hors ligne inchangés |

La référence de mise en page ne réintroduit pas le bleu ou le vert d'interface de la version historique. Les cartes « Mes voyages » ne reprennent pas son texte superposé, pour préserver la présentation validée depuis. Le test `visual-shell-render-test.cjs` utilise des données fictives, sans compte ni publication.
