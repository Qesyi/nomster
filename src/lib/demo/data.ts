export interface DemoPlace {
  name: string
  cuisine: string
  rating: number
  price: 1 | 2 | 3 | 4
  address: string
}

export const DEMO_PLACES: DemoPlace[] = [
  { name: 'Luigi’s Trattoria', cuisine: 'italian', rating: 4.6, price: 2, address: '12 Olive St' },
  { name: 'Pasta Fresca', cuisine: 'italian', rating: 4.4, price: 2, address: '48 Harbor Rd' },
  { name: 'Il Forno', cuisine: 'italian', rating: 4.7, price: 3, address: '3 Bakers Ln' },
  { name: 'Golden Dragon', cuisine: 'chinese', rating: 4.3, price: 2, address: '88 Lantern Ave' },
  { name: 'Dumpling House', cuisine: 'chinese', rating: 4.5, price: 1, address: '21 Market St' },
  { name: 'Sichuan Spice', cuisine: 'chinese', rating: 4.2, price: 2, address: '7 River Walk' },
  { name: 'El Camino Tacos', cuisine: 'mexican', rating: 4.5, price: 1, address: '90 Sun Blvd' },
  { name: 'Casa Verde', cuisine: 'mexican', rating: 4.1, price: 2, address: '15 Palm Ct' },
  { name: 'Cantina Roja', cuisine: 'mexican', rating: 4.4, price: 2, address: '62 Salt Rd' },
  { name: 'Sakura Sushi', cuisine: 'japanese', rating: 4.7, price: 3, address: '5 Cherry Ln' },
  { name: 'Ramen Kuro', cuisine: 'japanese', rating: 4.6, price: 2, address: '34 Neon St' },
  { name: 'Izakaya Moon', cuisine: 'japanese', rating: 4.3, price: 3, address: '71 Alley Way' },
  { name: 'Taj Garden', cuisine: 'indian', rating: 4.5, price: 2, address: '19 Spice Rd' },
  { name: 'Masala Corner', cuisine: 'indian', rating: 4.2, price: 1, address: '26 Curry Ln' },
  { name: 'Saffron Table', cuisine: 'indian', rating: 4.6, price: 3, address: '9 Palace St' },
  { name: 'Burger Barn', cuisine: 'fastfood', rating: 4.0, price: 1, address: '100 Highway 9' },
  { name: 'Crispy Chicken Co.', cuisine: 'fastfood', rating: 3.9, price: 1, address: '55 Drive-Thru Dr' },
  { name: 'Slice & Co.', cuisine: 'fastfood', rating: 4.1, price: 1, address: '8 Corner Plaza' },
  { name: 'Bean There Café', cuisine: 'cafe', rating: 4.5, price: 1, address: '2 Roast St' },
  { name: 'Morning Glory', cuisine: 'cafe', rating: 4.4, price: 2, address: '40 Sunrise Ave' },
  { name: 'The Corner Bistro', cuisine: 'other', rating: 4.3, price: 3, address: '17 Main St' },
  { name: 'Harvest Table', cuisine: 'other', rating: 4.6, price: 3, address: '31 Farm Rd' },
  { name: 'Blue Fin Seafood', cuisine: 'other', rating: 4.5, price: 4, address: '1 Wharf End' },
  { name: 'Smokehouse 66', cuisine: 'other', rating: 4.4, price: 2, address: '66 Route Rd' },
  { name: 'Green Bowl', cuisine: 'other', rating: 4.2, price: 2, address: '23 Leaf St' },
  { name: 'Night Owl Diner', cuisine: 'other', rating: 4.0, price: 1, address: '99 Late Ave' },
  { name: 'Mediterraneo', cuisine: 'other', rating: 4.5, price: 3, address: '14 Olive Grove' },
  { name: 'Pho Real', cuisine: 'other', rating: 4.4, price: 1, address: '53 Steam St' },
  { name: 'Bangkok Street', cuisine: 'other', rating: 4.6, price: 2, address: '77 Basil Rd' },
  { name: 'Kimchi House', cuisine: 'other', rating: 4.3, price: 2, address: '28 Seoul St' },
]
