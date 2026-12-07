# Dazzling Beauty Studio

ब्यूटी पार्लरको सेवा सूची र appointment request का लागि वेबसाइट। Node.js 24 को built-in SQLite प्रयोग गरिएको छ।

## Docker बाट चलाउने

यो फोल्डरमा Docker र Docker Compose उपलब्ध भएपछि चलाउनुहोस्।

```sh
docker compose up --build
```

ब्राउजरमा [http://localhost:8080](http://localhost:8080) खोल्नुहोस्।

## Booking request हेर्ने

```sh
docker compose exec parlour node server.mjs bookings
```

आदेशले ग्राहकको फोन नम्बर सहित request हरू JSON मा देखाउँछ। ग्राहकलाई फोन गरेर समय पुष्टि गर्नुहोस्। Booking request ले स्वतः समय आरक्षित गर्दैन वा सूचना पठाउँदैन। Request हरू SQLite मा रहन्छन् र Compose को `bookings` volume ले container फेरिँदा पनि डेटा राख्छ।

## Docker बिना स्थानीय विकास

Node.js 24 बाट `node server.mjs` चलाउनुहोस्। स्थानीय booking हरू `data/` मा रहन्छन् र `node server.mjs bookings` ले देखाउँछ।
