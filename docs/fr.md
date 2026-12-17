# Energie VanOns

Prix dynamiques de l'électricité de votre contrat Energie VanOns.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **Energie VanOns**, cliquez sur **Installer** et attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration**. Ni compte ni clé d'API : les prix horaires du marché viennent d'EnergyZero, le fournisseur derrière le contrat dynamique Energie VanOns (Pays-Bas uniquement, cloud). Choisissez si les prix incluent la TVA, les seuils _bas_ et _élevé_ en €/kWh et l'intervalle de rafraîchissement (10 minutes par défaut). Le bouton **Tester le service de prix** vérifie la connexion.

## Utilisation

L'appareil **Energie VanOns - electricity price** apparaît dans l'onglet de découverte. Ses capteurs donnent le prix actuel, celui de l'heure suivante, la moyenne, le minimum et le maximum du jour, en €/kWh. Les prix du lendemain sont publiés par le marché dans l'après-midi.

## Scènes et tableaux de bord

- Déclencheur **Niveau de prix changé** : se déclenche quand l'heure en cours devient basse, normale ou élevée (filtre sur le nouveau niveau ; variables `level` et `price`).
- Action **Actualiser les prix de l'électricité** : récupère les prix maintenant et renvoie `current_price`, `level` et `cheapest_hour`.
- Widget **Prix de l'électricité** : prix actuel et suivant, niveau, heure la moins chère restante, courbe des prix et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-energie-vanons/issues).
