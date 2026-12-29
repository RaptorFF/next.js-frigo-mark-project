This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Let's go!

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Tema

Sajt podrazumevano prati svetlu ili tamnu temu sistema. Izbornik u zaglavlju omogućava ručni izbor, koji se čuva u lokalnom skladištu pregledača i ima prednost nad podešavanjem sistema. Izborom opcije „Sistemska tema“ uklanja se ručni izbor i sajt ponovo prati podešavanje sistema.

## Online zakazivanje

Primeni migraciju `supabase/migrations/20261228210000_online_booking_switch.sql` na Supabase bazu pre objavljivanja ove verzije. Migracija podrazumevano isključuje javno online zakazivanje; administrator ga uključuje i isključuje u admin panelu. Dok je isključeno, javna dugmad i obrazac nisu dostupni, a baza odbija javno kreiranje rezervacija. Telefonske rezervacije koje unosi administrator ostaju dostupne.

Podešavanje se čuva u bazi, pa utiče na sva okruženja koja koriste istu Supabase bazu, uključujući Vercel preview i produkciju. Za nezavisno testiranje koristi posebnu test bazu i testna email podešavanja. Promene u već otvorenim stranicama vide se nakon osvežavanja; pokušaji slanja sa zastarele stranice se i dalje proveravaju na serveru i u bazi.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Email obavestenja za rezervacije

Kada korisnik posalje rezervaciju, aplikacija cuva rezervaciju u bazi i salje email vlasniku firme.

Ako zelis da rezervacije idu samo na email (bez upisa u bazu), postavi:

- `RESERVATIONS_EMAIL_ONLY=true`

1. Napravi `.env.local` fajl na osnovu `.env.example`.
2. Popuni SMTP podatke i `OWNER_EMAIL`.

Obavezne promenljive:

- `DATABASE_URL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE` (`true` za port 465, inace `false`)
- `SMTP_USER`
- `SMTP_PASS`
- `OWNER_EMAIL`

Opcione promenljive:

- `MAIL_FROM` (ako nije postavljen, koristi se `SMTP_USER`)
- `RESERVATIONS_EMAIL_ONLY` (`true` za slanje samo email-a, bez baze)

## Obaveštenje korisniku o potvrdi rezervacije

Kada administrator promeni status rezervacije u „Potvrđeno“, korisniku se šalje
potvrda e-mailom ako je uneo adresu. Ako e-mail nije unet, status se sačuva i
administrator dobija podsetnik da korisnika pozove telefonom. Neuspešno slanje
e-maila ne poništava promenu statusa; administratoru se prikazuje upozorenje.
Za slanje e-maila koriste se postojeća SMTP podešavanja.
