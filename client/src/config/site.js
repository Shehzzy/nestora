export const site = {
  name: 'Nestora',
  tagline: 'Find homes, plots and commercial space for sale or rent across Pakistan.',
  authQuote: 'Every verified listing, on one map.',
  authImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=70',
  registerSubtitle: 'Save properties and contact agents, or list your own as an agent.',
  registerRoles: [
    { value: 'buyer', label: 'I’m looking for a property', description: 'Buyer or tenant' },
    { value: 'agent', label: 'I list properties', description: 'Agent or owner. Listings are reviewed before going live.' },
  ],
  homeFor: (user) => ({ admin: '/admin', agent: '/agent' })[user?.role] || '/',
  demoAccounts: [
    { label: 'Buyer', email: 'buyer@nestora.dev', password: 'Buyer@1234' },
    { label: 'Agent', email: 'agent@nestora.dev', password: 'Agent@1234' },
    { label: 'Admin', email: 'admin@nestora.dev', password: 'Admin@12345' },
  ],
};
