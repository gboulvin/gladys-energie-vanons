# Energie VanOns

Dynamic electricity prices of your Energie VanOns contract.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Energie VanOns**, click **Install** and wait for the container to start.

## Configuration

Open the **Configuration** tab. There is no account or API key: the hourly market prices come from EnergyZero, the supplier behind the Energie VanOns dynamic contract (Netherlands only, cloud). Choose whether prices include VAT, the _cheap_ and _expensive_ thresholds in €/kWh and the refresh interval (10 minutes by default). The **Test the price service** button checks the connection.

## Usage

The **Energie VanOns - electricity price** device appears in the discovery tab. Its sensors give the current price, the next hour, and the average, lowest and highest price of the day, in €/kWh. Tomorrow's prices are published by the market in the afternoon.

## Scenes and dashboards

- Trigger **Price level changed**: fires when the current hour becomes cheap, normal or expensive (filter on the new level; variables `level` and `price`).
- Action **Refresh electricity prices**: fetches the prices now and returns `current_price`, `level` and `cheapest_hour`.
- Widget **Electricity prices**: current and next price, level, cheapest hour left, price curve and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-energie-vanons/issues).
