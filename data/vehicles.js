// SERVER DATA: temporary in-memory fleet until a database is introduced.
const vehicles = [
  { id: 1, name: "Honda Click 125", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 900, driverFee: 300, available: true, icon: "🛵" },
  { id: 2, name: "Yamaha NMAX", category: "Motorcycle", subType: "Automatic scooter", capacity: "2 seats", dailyRate: 1300, driverFee: 300, available: true, icon: "🏍️" },
  { id: 3, name: "Mati Bao-Bao", category: "Bao-Bao", subType: "Local utility cab", capacity: "6 seats", dailyRate: 1500, driverFee: 300, available: true, icon: "🛺" },
  { id: 4, name: "City E-Bike", category: "E-Bike", subType: "Electric city ride", capacity: "2 seats", dailyRate: 700, driverFee: 300, available: true, icon: "🚲" },
  { id: 5, name: "Toyota Vios", category: "Four-Wheels", subType: "Sedan · Automatic", capacity: "5 seats", dailyRate: 2500, driverFee: 500, available: true, icon: "🚗" },
  { id: 6, name: "Toyota Fortuner", category: "Four-Wheels", subType: "SUV · Automatic", capacity: "7 seats", dailyRate: 4500, driverFee: 800, available: true, icon: "🚙" },
  { id: 7, name: "Toyota Hiace", category: "Four-Wheels", subType: "Passenger van · Manual", capacity: "12 seats", dailyRate: 4000, driverFee: 800, available: false, icon: "🚐" }
];

module.exports = vehicles;
