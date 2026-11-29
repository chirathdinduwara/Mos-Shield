# Mos Shield Burner Companion

A mobile companion app for **Mos Shield Herbal Essential Oil**, built with React Native and Expo.
It helps users get the most out of the oil-burner routine: when to light it, how many drops to use,
how long to burn, and how much oil is left.

Developed as a contribution to the **Faculty of Management, Uwa Wellassa University**.

## Features

- **Evening activity estimate:** local weather (temperature, humidity, rain chance) shown as a simple Low / Medium / High estimate
- **Burn timer:** pick how long to burn, with a halfway safety check-in and an "extinguish" alert
- **Drops calculator:** suggested number of drops based on room size
- **Dusk reminder:** a daily notification before sunset to start the evening routine
- **Refill tracker:** estimates how much of the 20 ml bottle is left from logged burns
- **Scent guide:** plain-language notes on mint, lemongrass, cinnamon and clove
- **Safety corner:** candle and burner safety rules
- **Scan the bottle:** QR scan for batch and usage info (demo data only)

## Tech stack

React Native, Expo SDK, Expo Router, JavaScript (JSX), AsyncStorage,
expo-notifications, expo-camera, expo-location, Open-Meteo API, SunCalc

## Getting started

    npm install
    npx expo start

Scan the QR code with Expo Go, or build with EAS (`npx eas build`).

## Project status

Prototype. The following are placeholders pending confirmation from the product team:
drops per room size, burn duration, drops-per-ml estimate, and scent descriptions.
Bottle verification uses a demo list and needs a backend before it can confirm authenticity.

## Disclaimer

This app is a routine and information companion. It does not replace the product label or
professional advice, and it makes no medical or disease-prevention claims.

## Author

Chirath, developer
