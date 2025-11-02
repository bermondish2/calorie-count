# Calorie Counter — Mark 1
Apple-style, on-device calorie counter with OCR (Tesseract.js) and a simple meal estimator.

## Run
```bash
npm install
npm run dev
# open http://localhost:3000
```

## Build
```bash
npm run build && npm start
```

## Deploy
Vercel is recommended:
```bash
npx vercel && npx vercel --prod
```

## Notes
- No backend required.
- OCR runs in the browser; accuracy depends on photo quality.
