// English is the source of truth: every key must exist here. Other languages are typed against this object,
// so a missing key is a compile error, and `t()` also falls back to English at runtime.
export const en = {
  // Navigation
  "nav.menu": "Menu",
  "nav.forCustomers": "For customers",
  "nav.forBusinesses": "For businesses",
  "nav.logIn": "Log in",
  "nav.logInOrSignUp": "Log in or sign up",
  "nav.signUp": "Sign up",
  "nav.myBookings": "My bookings",
  "nav.findSalon": "Find a salon",
  "nav.help": "Help and support",
  "nav.logOut": "Log out",
  "nav.dashboard": "Dashboard",
  "nav.goToDashboard": "Go to dashboard",
  "nav.businessDashboard": "Business dashboard",
  "nav.home": "Home",
  "nav.features": "Features",
  "nav.pricing": "Pricing",
  "nav.language": "Language",

  // Search bar
  "search.treatments": "All treatments",
  "search.cityOrArea": "City or area",
  "search.button": "Search",

  // Home page
  "home.title": "Book local beauty and wellness services",
  "home.subtitle": "Discover top-rated salons, barbers, spas and makeup artists near you. Book instantly, 24/7.",
  "home.recommended": "Recommended",
  "home.seeAll": "See all",
  "home.empty": "Salons will appear here once businesses join.",
  "home.browseByCity": "Browse by city",
  "home.salonsIn": "Salons in {city}",
  "home.feature1.title": "Discover the best",
  "home.feature1.text": "Real reviews and photos from salons in your neighbourhood.",
  "home.feature2.title": "Book in seconds",
  "home.feature2.text": "See live availability and book 24/7, no phone calls.",
  "home.feature3.title": "Pay at the salon",
  "home.feature3.text": "No booking fees. Get reminders so you never miss a visit.",
  "home.biz.label": "{name} for business",
  "home.biz.title": "Run your salon, spa or barbershop with ease",
  "home.biz.text": "Online bookings, calendar, client records and reminders, with a {days}-day free trial.",
  "home.biz.cta": "Find out more",

  // Home page categories
  "category.Haircut": "Haircut",
  "category.Barbershop": "Barbershop",
  "category.Facial": "Facial",
  "category.Nail": "Nail",
  "category.Massage": "Massage",
  "category.Waxing": "Waxing",
  "category.Bridal": "Bridal",
  "category.Hair colour": "Hair colour",

  // Footer
  "footer.description": "Discover and book top salons, barbers and spas near you. Free, easy salon software for businesses to manage bookings, clients and staff.",
  "footer.forCustomers": "For customers",
  "footer.forBusiness": "For business",
  "footer.cancellations": "Cancellations & refunds",
  "footer.why": "Why {name}",
  "footer.listSalon": "List your salon",
  "footer.businessLogin": "Business login",
  "footer.popularCities": "Popular cities",
  "footer.popularServices": "Popular services",
  "footer.madeInIndia": "Made in India",
  "footer.securePayments": "Secure payments by Razorpay",
  "footer.terms": "Terms",
  "footer.privacy": "Privacy",
  "footer.refunds": "Refunds",
  "footer.contact": "Contact",

  // Footer popular services (same words as site.popularServices)
  "service.Haircut": "Haircut",
  "service.Facial": "Facial",
  "service.Bridal makeup": "Bridal makeup",
  "service.Manicure": "Manicure",
  "service.Massage": "Massage",
  "service.Beard trim": "Beard trim",
} as const;

export type MessageKey = keyof typeof en;
