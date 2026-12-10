# Évasion Lab: plafond des appels LiteAPI Live

Aucune activation, migration ou modification de secret n’est faite par ce correctif. Avant une éventuelle activation explicitement approuvée :

- Préparer la migration SQL propre à Lab et vérifier le rôle serveur. Un seul compteur pour la période calendaire UTC en cours, partagé par tous les comptes et toutes les instances de ce projet. Aucun identifiant, date de voyage, âge ou autre contenu de recherche n’y est stocké.
- Garder le Live non configuré tant qu’un plafond compatible avec le contrat du fournisseur et la période de facturation n’a pas été choisi. Configurer `LITEAPI_LIVE_MONTHLY_CALL_LIMIT` uniquement côté serveur ; sans valeur valide, clé serveur ou RPC opérationnelle, aucun appel Live ne part. Le compteur ne couvre pas d’autres projets ou outils qui utilisent la même clé LiteAPI ; pour une vraie enveloppe commune, réserver la clé à ce projet.
- Chaque bloc de recherches est compté avant l’appel, avec un maximum de 12 appels de tarifs par recherche. Les métadonnées des photos consomment également le plafond global. Les tentatives qui échouent ou expirent restent comptées ; aucune autorisation locale de secours. Le bac à sable conserve son fonctionnement et ses clés séparés.
