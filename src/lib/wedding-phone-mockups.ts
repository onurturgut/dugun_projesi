export const weddingPhoneMockups = [
  ["01", "Siyah Editorial", "01_Siyah_Editorial_Telefon.png"],
  ["02", "Lacivert Şampanya", "02_Lacivert_Sampanya_Telefon.png"],
  ["03", "Krem Bordo", "03_Krem_Bordo_Telefon.png"],
  ["04", "Gazete", "04_Gazete_Telefon.png"],
  ["05", "Dergi Krem Bordo", "05_Dergi_Krem_Bordo_Telefon.png"],
  ["06", "Dergi Lacivert", "06_Dergi_Lacivert_Telefon.png"],
  ["07", "Sinema Afişi", "07_Sinema_Afisi_Telefon.png"],
  ["08", "Polaroid Albüm", "08_Polaroid_Album_Telefon.png"],
  ["09", "Afterparty Neon", "09_Afterparty_Neon_Telefon.png"],
  ["10", "Kraliyet Zümrüt", "10_Kraliyet_Zumrut_Telefon.png"],
  ["11", "Fotoğraf Sergisi", "11_Fotograf_Sergisi_Telefon.png"],
  ["12", "Anılara Bilet", "12_Anilara_Bilet_Telefon.png"],
  ["13", "Romantik Pudra", "13_Romantik_Pudra_Telefon.png"],
  ["14", "Romantik Gece Mavisi", "14_Romantik_Gece_Mavisi_Telefon.png"],
  ["15", "Romantik Bordo", "15_Romantik_Bordo_Telefon.png"],
].map(([number, name, file]) => ({
  id: `wedding-phone-${number}`,
  number,
  name,
  image: `/design-center/mockups/wedding-phone/vector-set/${file}`,
})) as readonly {
  id: string;
  number: string;
  name: string;
  image: string;
}[];
