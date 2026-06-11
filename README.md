# Chat Mobile App

WhatsApp benzeri arayuze sahip, React Native ve Expo ile gelistirilmis mobil mesajlasma uygulamasi prototipi.

Bu proje staj/portfolyo calismasi olarak hazirlandi. Uygulamada telefon numarasi ile kayit/giris, profil duzenleme, sohbet listesi, kisi bilgileri, sohbetlere ozel duvar kagidi ve anlik mesajlasma altyapisi bulunur.

## Ozellikler

- Telefon numarasi ile kayit ve giris akisi
- Ulke kodu secimi olan giris ekrani
- Profil ekrani
- Profil fotografi ekleme/degistirme
- Isim ve hakkinda bilgisi duzenleme
- Kayitli telefon numarasini ayarlarda gosterme
- Cikis yapma
- Sohbet listesi
- Aramalar ekrani
- Kisi bilgileri ekrani
- Sohbete ozel duvar kagidi secimi
- Mesaj gonderme ve alma
- WebSocket ile anlik mesajlasma altyapisi
- Basit Node.js API sunucusu

## Kullanilan Teknolojiler

- React Native
- Expo
- TypeScript
- Node.js
- Express
- WebSocket (`ws`)
- AsyncStorage
- Expo Image Picker

## Proje Yapisi

```text
.
├── api
│   ├── src
│   │   └── server.js
│   ├── package.json
│   └── package-lock.json
├── mobile
│   ├── App.tsx
│   ├── assets
│   ├── package.json
│   └── package-lock.json
└── README.md
```

## Kurulum

Projeyi bilgisayara indirdikten sonra iki ayri terminal kullanmak gerekir: biri API icin, biri mobil uygulama icin.

### 1. API Sunucusunu Calistirma

```powershell
cd "C:\Users\ihsan\Documents\New project\api"
npm install
npm run dev
```

API varsayilan olarak su adreste calisir:

```text
http://localhost:4000
```

Android emulator icinden bu adres su sekilde kullanilir:

```text
http://10.0.2.2:4000
```

### 2. Mobil Uygulamayi Calistirma

Yeni bir PowerShell penceresi acip:

```powershell
cd "C:\Users\ihsan\Documents\New project\mobile"
npm install
npm run android
```

Android emulator aciksa Expo uygulamayi otomatik baslatir.

## Gelistirme Kodu

Bu projede SMS dogrulama yerine gelistirme amacli sabit kod kullanilir:

```text
123456
```

## Notlar

- Gercek SMS dogrulama henuz eklenmedi.
- Arama ve goruntulu arama ekranlari arayuz olarak hazirlandi, gercek arama altyapisi sonraki asama icin birakildi.
- Mesajlasma backend uzerinden calisir ve WebSocket ile anlik mesajlasma mantigi desteklenir.
- Veriler demo/prototip amacli yerel JSON dosyasinda tutulur.

## Ekranlar

- Giris / kayit ekrani
- Sohbetler ekrani
- Sohbet detay ekrani
- Aramalar ekrani
- Profil ekrani
- Ayarlar ekrani
- Kisi bilgileri ekrani
- Yeni mesaj / kisi secme ekrani

## Amac

Bu proje, mobil uygulama gelistirme, kullanici arayuzu tasarimi, temel backend entegrasyonu ve anlik mesajlasma mantigini gostermek icin hazirlanmistir.
