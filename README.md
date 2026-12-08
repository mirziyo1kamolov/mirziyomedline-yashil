# Medline Care Portal

qara mana shu saitimdagi qara har bir sahifa ko'proq narsa bo'lsin shifokorlarni rasmini https://akfamedline.uz/ru mana shundan ol hammmasi zo'r bo'lsin bu saitimda til bo'limi va hamma qismi ishlasin botni ula saita bot ko'rinmasin botni arizalari kelib tursin men bot tokenni connect qilib ulay iltimos hammasini to'g'irla

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5a763c4d-ddbb-4713-b77a-e428c17936fc).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Lokal admin panel

VS Code terminalida `npm i` va `npm run dev` bajaring. Terminal ko'rsatgan
manzilga `/admin` qo'shing (masalan, `http://localhost:3000/admin`).
Lokal `/admin` xavfsiz onlayn admin panelga yo'naltiradi; login va parol
o'sha yerda tekshiriladi, o'zgarishlar haqiqiy saytga saqlanadi. Internet kerak.
Bu to'liq lokal yoki oflayn admin emas. Saytning boshqa sahifalari lokal ishlaydi.

Lokal nusxaga maxfiy kalit yoki admin parolini yozish kerak emas.
Lovable'dagi yangi kod va sirlar onlayn manzilda ishlashi uchun saytni qayta
Publish qilish va kompyuterga kodning oxirgi nusxasini olish kerak.

## Localhostda ishga tushirish

1. Loyihani GitHub orqali yuklab oling (`.env` fayli ham birga keladi — unda faqat ochiq kalitlar bor).
2. `bun install` (yoki `npm install`)
3. `bun run dev` (yoki `npm run dev`)
4. Brauzerda `http://localhost:8080/admin` ni oching.

Admin panel shu yerda, localhostda ishlaydi — hech qayerga yo'naltirilmaydi. Barcha o'zgarishlar bulutdagi bazaga saqlanadi.
