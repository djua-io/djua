# Sizing

## Purpose

This feature guides a sales representative from a customer and site through appliance collection, a solar recommendation, payment configuration, and quote generation.

## Current route flow

```text
/dimensionnements/nouveau
  -> /dimensionnements/:id/logement or /dimensionnements/:id/site
  -> /dimensionnements/:id/appareils
  -> /dimensionnements/:id/recommandation
  -> /dimensionnements/:id/paiement
```

## Migration target

The customer-details step uses the common `DetailLayout` and `DetailCard` components for a 340px right rail. The consumption recap reads `djua-items`, populated by both the appliance and building flows, and calls the existing `sizing` calculation. Missing equipment has an empty state instead of sample totals.

Selecting a Kinshasa commune loads a one-day forecast through Open-Meteo. Geocoding checks the country and Kinshasa administrative area before accepting an exact commune match; unresolved communes explicitly use the city forecast. Quartier text labels the selected sector locally and is not geocoded or sent to the provider. No customer identity or contact fields are transmitted. Forecast data is cached for ten minutes, requests time out, outdated selections are ignored, and errors offer a retry without blocking the form. Sunshine duration is converted from seconds to hours and is not used as peak sun hours or to alter the sizing calculation.

API references: https://open-meteo.com/en/docs and https://open-meteo.com/en/docs/geocoding-api. Weather data is attributed to Open-Meteo and place data to GeoNames in the card. These are current daily forecasts, not a historical solar resource assessment.

The payment route (`/dimensionnements/:id/paiement`, including `nouveau`) belongs to `payment/SizingPaymentPage`. It offers only cash or monthly payment, using the common choice cards and contextual rail. The system duration is centralized in `domain/financing.ts` (24 months); a previously selected duration cannot override it when this step saves. Both choices contain no monetary figures, including in the header and sidebar. Creating the quote saves the selected mode and system duration before navigation, preserving the existing quote status and history. Quote screens continue to show their financial details.

Move sizing route components and sizing-specific state here. Keep calculations in `src/domain/sizing.ts` until they are split into small deterministic modules with tests. Do not place localStorage, React state, or API requests in the domain module.
