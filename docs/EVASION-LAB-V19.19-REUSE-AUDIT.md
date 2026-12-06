# Audit de réutilisation V19.19 → V20.17

Source : commit stable 441748709d4e243de7885d3f0fa28e7643b91445, private-carnet/app.js et docs/EVASION-TRAVEL-GENERATION-CONTRACT.md. Aucune copie des données Thaïlande.

| Mécanisme V19.19 | Statut V20 |
|---|---|
| paymentState / totalsFor | Adaptés V20.17 au champ paid_amount, centimes entiers, paiement inconnu distinct de zéro |
| renderBudget, budgetSelect, budgetOpenGroups/Rows | Adaptés V20.17 : recherche, filtres, sous-totaux, groupes repliables, état de session |
| editFromBudget / restoreBudgetEdit | Adaptés V20.17 : retour à la ligne éditée, filtres conservés, option si masquée |
| dayEventDetails | Reprise partielle V20.17 : date visible dans résumé et mémoire des détails |
| privateBudgetPlan | Équivalent relationnel déjà présent : 4 catégories par destination |
| eventOnDay / eventRange / eventSliceText | À porter après ajout des heures de fin et durées ; dates inclusives déjà présentes |
| euroRow / euroTotals / rates | À porter après source de taux universelle ; pas de taux Thaïlande codé en dur |
| Explorer OpenLayers / fiches / photos | À adapter au nouveau modèle destinations et points d'intérêt |
| Offline / documents / notifications natives / biométrie | À auditer et adapter avec isolation par compte et voyage |
| Design et navigation V19.19 | Référence conservée ; composants et styles à porter dans la phase UX |

Pas de modification production. La V20.17 utilise des devises originales séparées sans inventer de conversions. Tests sur téléphone et CI à confirmer. Ce document est un inventaire ciblé des composants inspectés, pas une certification exhaustive de parité.
