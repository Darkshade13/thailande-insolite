# ÉVASION · application Android unique

Depuis la V21.1.22, installer EVASION-V21.1.22.apk sur Évasion Lab. Le nom affiché devient ÉVASION. Le paquet Android com.evasion.lab et la signature existante restent identiques. Le numéro de version apparaît dans Mon compte.

L’ancien paquet com.evasion.lab.sandbox reste indépendant. Ses données locales ne sont ni copiées ni supprimées. Conserver cette installation tant que les données utiles n’ont pas été vérifiées.

## Recherche hôtelière

Dans Mon compte, choisir le mode de recherche des hôtels et enregistrer les préférences avant de commencer un nouveau voyage. Ce réglage est local à chaque compte sur cet appareil.

- Test par défaut. Les offres LiteAPI sont simulées, mais les voyages sont réellement enregistrés.
- Réel. Le serveur doit autoriser les recherches réelles et disposer d’un quota. Si le fournisseur est indisponible, la création peut continuer sans offre. Aucune offre simulée ne remplace automatiquement une offre réelle.

Les deux modes utilisent le même compte et les mêmes voyages. Le changement de mode ne modifie pas les séjours existants et ne déclenche ni réservation ni paiement.

## Livraison

Le workflow evasion-lab.yml compile une seule application et vérifie la mise à jour depuis Évasion Lab V21.1.21 sur Android 15. Les archives dont le nom contient QA sont réservées au contrôle qualité.
