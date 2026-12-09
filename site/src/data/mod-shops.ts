// Specialist -> mod shop (guide table "GTA VI car mod shops and their specialties"; Fausto 27.11.2026).
// Shared by regular car pages and standout pages (standouts use the same specialist shops, Fausto 03.12.2026).
export const SPECIALIST_SHOP: Record<string, string> = {
  Tuner: 'Vice Auto Customs', Luxury: 'Euroform Automotive', 'Off-Road': 'Wasteland Off-Road', Muscle: 'Capri Classic',
  Donks: 'Rideout Customs (Ultimate Edition)', Lowriders: 'Lowballers Customs', 'Hot Rods': 'Stockyard Speedshop',
};

// Specialist -> section on /guide/mod-shops/ (Fausto 09.12.2026). Off-Road goes to Wasteland (open to everyone).
export const SPECIALIST_SHOP_SLUG: Record<string, string> = {
  Tuner: 'vice-auto-customs', Luxury: 'euroform-automotive', 'Off-Road': 'wasteland-off-road', Muscle: 'capri-classic',
  Donks: 'rideout-customs', Lowriders: 'lowballers-customs', 'Hot Rods': 'stockyard-speedshop',
};
